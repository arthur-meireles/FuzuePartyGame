import { DurableObject } from 'cloudflare:workers';
import { CLOSE, type ClientMsg, type ServerMsg } from '../shared/types';
import type { ActResult } from './game';
import { Room, type RoomState } from './room';
import type { Env } from './worker';

interface Seat { role: 'new' | 'tv' | 'player'; pid?: string }

/** Nada fica guardado: a sala some 10 min depois de todos saírem, ou após 3 h parada. */
const EMPTY = 10 * 60 * 1000, EXPIRE = 3 * 60 * 60 * 1000;
const MAX_SOCKETS = 24, MAX_MSG = 8_192, MAX_PER_SEC = 45;

/** Uma sala = um Durable Object. Cuida de conexões, relógio e gravação; as regras ficam em Room. */
export class RoomDO extends DurableObject<Env> {
  private room: Room | null = null;
  private saveTimer: ReturnType<typeof setTimeout> | null = null;
  private alarmAt: number | null = null;
  /** Último desenho completo enviado a cada conexão. */
  private sent = new WeakMap<WebSocket, number>();
  private rate = new WeakMap<WebSocket, { at: number; n: number }>();

  constructor(ctx: DurableObjectState, env: Env) {
    super(ctx, env);
    // Responde ao "ping" sem acordar o objeto (não gera custo).
    ctx.setWebSocketAutoResponse(new WebSocketRequestResponsePair('ping', 'pong'));
    ctx.blockConcurrencyWhile(async () => {
      const s = await ctx.storage.get<RoomState>('room');
      if (!s) return;
      this.room = new Room(s);
      this.alarmAt = await ctx.storage.getAlarm();
      // Depois de um deploy as conexões somem sem aviso: refaz a presença do zero.
      const on = new Set(ctx.getWebSockets().map((w) => this.seat(w).pid));
      for (const p of s.players) p.online = on.has(p.id);
      if (!on.size) s.emptyAt ??= Date.now();
    });
  }

  async create(code: string): Promise<boolean> {
    if (this.room) return false;
    this.room = new Room(Room.fresh(code, Date.now()));
    this.room.s.emptyAt = Date.now();
    await this.save();
    return true;
  }

  async exists(): Promise<boolean> { return this.room !== null; }

  async fetch(_req: Request): Promise<Response> {
    const { 0: client, 1: server } = new WebSocketPair();
    this.ctx.acceptWebSocket(server);
    server.serializeAttachment({ role: 'new' } satisfies Seat);
    if (!this.room) server.close(CLOSE.noRoom, 'sala inexistente');
    else if (this.ctx.getWebSockets().length > MAX_SOCKETS) server.close(CLOSE.abuse, 'conexoes demais');
    else if (this.room.s.emptyAt) { this.room.s.emptyAt = null; await this.save(); }
    return new Response(null, { status: 101, webSocket: client });
  }

  async webSocketMessage(ws: WebSocket, raw: string | ArrayBuffer) {
    const room = this.room;
    if (!room) return ws.close(CLOSE.noRoom, 'sala encerrada');
    if (typeof raw !== 'string' || raw.length > MAX_MSG || this.flooding(ws)) return ws.close(CLOSE.abuse, 'mensagem recusada');
    let m: ClientMsg;
    try { m = JSON.parse(raw); } catch { return; }
    if (!m || typeof m !== 'object') return;
    const seat = this.seat(ws);

    if (m.t === 'hello') {
      if (seat.role !== 'new') return;
      if (m.role === 'tv') {
        ws.serializeAttachment({ role: 'tv' } satisfies Seat);
        this.sendState(ws);
        this.sendDrawing(ws);
        return;
      }
      const p = room.byToken(m.token);
      if (p) return this.sit(ws, p.id, p.token);
      return this.send(ws, { t: 'need-join', taken: room.taken(), full: room.s.players.length >= 8 });
    }

    if (m.t === 'join') {
      if (seat.role !== 'new') return;
      const p = room.join(m.name, m.avatar);
      if (typeof p !== 'string') return this.sit(ws, p.id, p.token);
      this.send(ws, { t: 'toast', text: p });
      return this.send(ws, { t: 'need-join', taken: room.taken(), full: room.s.players.length >= 8 });
    }

    if (seat.role === 'tv' && (m.t === 'pick' || m.t === 'lobby')) return this.apply(ws, room.command(m));
    if (seat.role !== 'player' || !seat.pid) return;

    if (m.t === 'leave' || (m.t === 'kick' && seat.pid === room.hostId && m.pid !== seat.pid)) {
      const pid = m.t === 'kick' ? m.pid : seat.pid;
      if (!room.remove(pid)) return;
      for (const w of this.socketsOf(pid)) {
        w.serializeAttachment({ role: 'new' } satisfies Seat);
        w.close(CLOSE.kicked, m.t === 'kick' ? 'removido' : 'saiu');
      }
      return this.publish();
    }

    await this.apply(ws, room.handle(seat.pid, m));
  }

  private async apply(ws: WebSocket, r: ActResult) {
    if (r.toast) this.send(ws, { t: 'toast', ...r.toast });
    if (r.draw) for (const tv of this.sockets('tv')) this.send(tv, { t: 'draw', ...r.draw });
    if (r.changed) await this.publish();
    else if (r.quiet) this.saveSoon();
  }

  private async sit(ws: WebSocket, pid: string, token: string) {
    for (const old of this.socketsOf(pid)) {
      old.serializeAttachment({ role: 'new' } satisfies Seat);
      old.close(CLOSE.replaced, 'aberto em outro lugar');
    }
    ws.serializeAttachment({ role: 'player', pid } satisfies Seat);
    this.room!.setOnline(pid, true);
    this.send(ws, { t: 'welcome', id: pid, token });
    await this.publish();
    // Quem espera na tela de entrada precisa ver os personagens que sobraram.
    const taken = this.room!.taken();
    for (const w of this.sockets('new')) this.send(w, { t: 'need-join', taken, full: taken.length >= 8 });
  }

  async webSocketClose(ws: WebSocket) { await this.gone(ws); }
  async webSocketError(ws: WebSocket) { await this.gone(ws); }

  private async gone(ws: WebSocket) {
    const { pid } = this.seat(ws);
    if (this.room && !this.room.s.emptyAt && !this.ctx.getWebSockets().some((w) => w !== ws)) {
      this.room.s.emptyAt = Date.now();
      await this.save();
    }
    if (!pid || !this.room || this.socketsOf(pid).some((w) => w !== ws)) return;
    if (this.room.setOnline(pid, false)) await this.publish();
  }

  async alarm() {
    this.alarmAt = null;
    const room = this.room;
    if (!room) return;
    if (Date.now() >= this.expiry(room.s)) {
      for (const w of this.ctx.getWebSockets()) {
        this.send(w, { t: 'gone', reason: 'A sala ficou parada e foi encerrada.' });
        w.close(CLOSE.noRoom, 'expirou');
      }
      this.room = null;
      if (this.saveTimer) clearTimeout(this.saveTimer);
      await this.ctx.storage.deleteAll();
      return;
    }
    if (room.tick()) await this.publish();
    else await this.schedule();
  }

  // --- gravação e relógio ---

  private async save() {
    if (this.saveTimer) { clearTimeout(this.saveTimer); this.saveTimer = null; }
    if (!this.room) return;
    await this.ctx.storage.put('room', this.room.s);
    await this.schedule();
  }

  /** Rascunhos e traços chegam às dezenas por segundo; agrupa a gravação. */
  private saveSoon() {
    this.saveTimer ??= setTimeout(() => { this.saveTimer = null; void this.save(); }, 2_000);
  }

  private expiry(s: RoomState) { return Math.min(s.lastActive + EXPIRE, s.emptyAt ? s.emptyAt + EMPTY : Infinity); }

  private async schedule() {
    const s = this.room!.s, expire = this.expiry(s);
    // Só remarca a expiração quando ela venceria cedo demais, para poupar gravações.
    const want = Math.min(s.wakeAt ?? Infinity, expire);
    if (this.alarmAt !== null && (s.wakeAt === null && !s.emptyAt ? this.alarmAt > Date.now() + 60_000 && this.alarmAt <= expire : this.alarmAt === want)) return;
    this.alarmAt = want;
    await this.ctx.storage.setAlarm(want);
  }

  // --- envio ---

  private async publish() {
    for (const w of this.ctx.getWebSockets()) if (this.seat(w).role !== 'new') { this.sendState(w); this.sendDrawing(w); }
    await this.save();
  }

  private sendState(ws: WebSocket) {
    this.send(ws, { t: 'state', room: this.room!.view(this.seat(ws).pid ?? null) });
  }

  private sendDrawing(ws: WebSocket) {
    const d = this.room!.drawing(this.seat(ws).pid ?? null);
    if (!d || this.sent.get(ws) === d.drawId) return;
    this.sent.set(ws, d.drawId);
    this.send(ws, { t: 'drawing', ...d });
  }

  private send(ws: WebSocket, m: ServerMsg) {
    try { ws.send(JSON.stringify(m)); } catch { /* conexão já fechada */ }
  }

  private seat(ws: WebSocket): Seat { return (ws.deserializeAttachment() as Seat | null) ?? { role: 'new' }; }
  private sockets(role: Seat['role']) { return this.ctx.getWebSockets().filter((w) => this.seat(w).role === role); }
  private socketsOf(pid: string) { return this.ctx.getWebSockets().filter((w) => this.seat(w).pid === pid); }

  private flooding(ws: WebSocket): boolean {
    const now = Date.now(), r = this.rate.get(ws);
    if (!r || now - r.at > 1000) { this.rate.set(ws, { at: now, n: 1 }); return false; }
    return ++r.n > MAX_PER_SEC;
  }
}
