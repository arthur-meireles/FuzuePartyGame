import { useEffect, useState } from 'preact/hooks';
import { CLOSE, type AvatarId, type ClientMsg, type DrawOp, type GameAction, type RoomView, type ServerMsg, type Stroke } from '../shared/types';

export type Status = 'connecting' | 'join' | 'ok' | 'lost' | 'gone';

const store = {
  get(k: string) { try { return localStorage.getItem(k); } catch { return null; } },
  set(k: string, v: string) { try { localStorage.setItem(k, v); } catch { /* modo privado */ } },
  del(k: string) { try { localStorage.removeItem(k); } catch { /* modo privado */ } },
};
export { store };

const tokenKey = (code: string) => `fuzue:sala:${code}`;

/** Conexão com a sala: reconecta sozinha e mantém o último estado recebido. */
export class Session {
  status: Status = 'connecting';
  room: RoomView | null = null;
  taken: AvatarId[] = [];
  full = false;
  goneReason = '';
  toast: { id: number; text: string; good?: boolean } | null = null;
  drawing: { drawId: number; strokes: Stroke[] } = { drawId: -1, strokes: [] };
  /** Diferença entre o relógio do servidor e o deste aparelho. */
  skew = 0;

  private ws: WebSocket | null = null;
  private tries = 0;
  private closed = false;
  private retry: ReturnType<typeof setTimeout> | undefined;
  private beat: ReturnType<typeof setInterval> | undefined;
  private heard = 0;
  private toastSeq = 0;
  private drawSubs = new Set<(op: DrawOp | null) => void>();

  constructor(private role: 'tv' | 'player', readonly code: string, private notify: () => void) {
    this.open();
    this.beat = setInterval(() => this.ping(), 15_000);
    document.addEventListener('visibilitychange', this.wake);
    window.addEventListener('online', this.wake);
  }

  destroy() {
    this.closed = true;
    clearTimeout(this.retry);
    clearInterval(this.beat);
    document.removeEventListener('visibilitychange', this.wake);
    window.removeEventListener('online', this.wake);
    this.ws?.close();
  }

  send(m: ClientMsg) {
    if (this.ws?.readyState === WebSocket.OPEN) this.ws.send(JSON.stringify(m));
  }
  act(act: GameAction) { this.send({ t: 'act', act }); }

  say(text: string, good?: boolean) {
    const id = ++this.toastSeq;
    this.toast = { id, text, good };
    this.notify();
    setTimeout(() => {
      if (this.toast?.id === id) { this.toast = null; this.notify(); }
    }, 2600);
  }

  onDraw(fn: (op: DrawOp | null) => void) {
    this.drawSubs.add(fn);
    return () => { this.drawSubs.delete(fn); };
  }

  /** Celular desbloqueado ou rede de volta: não espera o próximo ciclo. */
  private wake = () => {
    if (document.visibilityState !== 'visible' || this.status === 'gone') return;
    if (!this.ws || this.ws.readyState > WebSocket.OPEN) { this.tries = 0; this.open(); } else this.ping();
  };

  private ping() {
    const ws = this.ws;
    if (ws?.readyState !== WebSocket.OPEN) return;
    const at = Date.now();
    ws.send('ping');
    setTimeout(() => { if (ws === this.ws && this.heard < at && !this.closed) { this.drop(ws); } }, 6_000);
  }

  private drop(ws: WebSocket) {
    ws.onclose = null;
    ws.close();
    this.later();
  }

  private later() {
    if (this.closed || this.status === 'gone') return;
    this.status = this.room || this.status === 'lost' ? 'lost' : 'connecting';
    this.notify();
    clearTimeout(this.retry);
    this.retry = setTimeout(() => this.open(), Math.min(8_000, 400 * 2 ** this.tries++));
  }

  private open() {
    clearTimeout(this.retry);
    if (this.closed) return;
    const ws = new WebSocket(`${location.protocol === 'https:' ? 'wss' : 'ws'}://${location.host}/api/rooms/${this.code}/ws`);
    this.ws = ws;
    ws.onopen = () => {
      ws.send(JSON.stringify(this.role === 'tv' ? { t: 'hello', role: 'tv' } : { t: 'hello', role: 'player', token: store.get(tokenKey(this.code)) ?? undefined }));
    };
    ws.onmessage = (e) => {
      if (ws !== this.ws) return;
      this.heard = Date.now();
      if (e.data !== 'pong') this.receive(JSON.parse(e.data));
    };
    ws.onclose = (e) => {
      if (ws !== this.ws) return;
      if (e.code === CLOSE.noRoom) this.end('Essa sala não existe ou já foi encerrada.');
      else if (e.code === CLOSE.kicked) { store.del(tokenKey(this.code)); this.end(e.reason === 'saiu' ? 'Você saiu da sala. Até a próxima!' : 'Você foi removido da sala.'); }
      else if (e.code === CLOSE.replaced) this.end('O jogo foi aberto em outra aba ou aparelho.');
      else this.later();
    };
  }

  private end(reason: string) {
    if (this.status !== 'gone') this.goneReason = reason;
    this.status = 'gone';
    this.notify();
  }

  private receive(m: ServerMsg) {
    this.tries = 0;
    switch (m.t) {
      case 'state':
        this.room = m.room;
        this.skew = m.room.now - Date.now();
        this.status = 'ok';
        break;
      case 'need-join':
        this.taken = m.taken; this.full = m.full; this.room = null; this.status = 'join';
        break;
      case 'welcome':
        store.set(tokenKey(this.code), m.token);
        return;
      case 'toast': return this.say(m.text, m.good);
      case 'gone': return this.end(m.reason);
      case 'drawing':
        this.drawing = { drawId: m.drawId, strokes: m.strokes };
        this.drawSubs.forEach((f) => f(null));
        return;
      case 'draw':
        if (m.drawId !== this.drawing.drawId) this.drawing = { drawId: m.drawId, strokes: [] };
        applyOp(this.drawing.strokes, m.op);
        this.drawSubs.forEach((f) => f(m.op));
        return;
    }
    this.notify();
  }
}

export function applyOp(strokes: Stroke[], op: DrawOp) {
  if (op.op === 'clear') strokes.length = 0;
  else if (op.op === 'undo') strokes.pop();
  else if (op.op === 'start') strokes.push({ c: op.c, w: op.w, p: op.p.slice(), k: op.k });
  else strokes[strokes.length - 1]?.p.push(...op.p);
}

export function useSession(role: 'tv' | 'player', code: string): Session | null {
  const [, bump] = useState(0);
  const [s, set] = useState<Session | null>(null);
  useEffect(() => {
    const x = new Session(role, code, () => bump((n) => n + 1));
    set(x);
    return () => x.destroy();
  }, [role, code]);
  return s;
}

/** Mantém a tela acesa durante a partida, onde o navegador permite. */
export function useWakeLock() {
  useEffect(() => {
    let lock: WakeLockSentinel | null = null, dead = false;
    const get = async () => {
      if (document.visibilityState !== 'visible') return;
      try { const l = await navigator.wakeLock?.request('screen'); if (dead) void l?.release(); else lock = l; } catch { /* bateria fraca ou sem suporte */ }
    };
    void get();
    document.addEventListener('visibilitychange', get);
    return () => { dead = true; document.removeEventListener('visibilitychange', get); void lock?.release(); };
  }, []);
}
