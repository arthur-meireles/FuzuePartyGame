import { clean } from '../shared/text';
import {
  AVATARS, GAMES, THEMES, GAME_IDS, MAX_PLAYERS, NAME_MAX,
  type AvatarId, type ClientMsg, type GameId, type RoomView, type Stroke,
} from '../shared/types';
import { CHANGED, NOTHING, shuffle, type ActResult, type Ctx, type Game, type Player } from './game';
import { dedo } from './games/dedo';
import { forca } from './games/forca';
import { impostor } from './games/impostor';
import { rabisco } from './games/rabisco';
import { stop } from './games/stop';
import { telefone } from './games/telefone';

const REGISTRY: Record<GameId, Game<any>> = { forca, stop, rabisco, impostor, telefone, dedo };
const PODIUM_STARS = [3, 2, 1];
/** Folga entre o último "pronto" e o início, para dar tempo de cancelar. */
const COUNTDOWN = 4_000;

export interface RoomState {
  v: 1;
  code: string;
  phase: RoomView['phase'];
  players: Player[];
  gameId: GameId;
  rounds: number;
  theme?: string;
  game: unknown;
  wakeAt: number | null;
  used: Record<string, string[]>;
  podium: RoomView['podium'];
  lastActive: number;
  /** Desde quando não há ninguém conectado (nem TV nem celular). */
  emptyAt?: number | null;
}

/** Regras da sala, sem nada de rede: por isso dá para testar com relógio falso. */
export class Room {
  constructor(
    public s: RoomState,
    private clock: () => number = Date.now,
    private rng: () => number = Math.random,
    private uid: () => string = () => crypto.randomUUID(),
  ) {}

  static fresh(code: string, now: number): RoomState {
    return {
      v: 1, code, phase: 'lobby', players: [], gameId: 'forca', rounds: GAMES.forca.rounds.default,
      game: null, wakeAt: null, used: {}, podium: null, lastActive: now,
    };
  }

  /** Primeiro presente na ordem de chegada; se ele voltar, retoma o posto. */
  get hostId(): string | null {
    return (this.s.players.find((p) => p.online) ?? this.s.players[0])?.id ?? null;
  }

  private ctx(): Ctx {
    const s = this.s, room = this;
    return {
      now: this.clock(), rng: this.rng, rounds: s.rounds, theme: s.theme ?? THEMES[0], players: s.players,
      online: () => s.players.filter((p) => p.online),
      isHost: (pid) => pid === this.hostId,
      addScore(pid, n) {
        const p = s.players.find((x) => x.id === pid);
        if (p) p.score += n;
      },
      wake: (at) => { s.wakeAt = at; },
      draw(bag, items, key, n) {
        let used = s.used[bag] ?? [];
        let free = items.filter((i) => !used.includes(key(i)));
        if (free.length < n) { used = []; free = items; }
        const got = shuffle(room.rng, free).slice(0, n);
        s.used[bag] = [...used, ...got.map(key)];
        return got;
      },
      finish: () => this.finish(),
    };
  }

  private finish() {
    const s = this.s;
    const sorted = s.players.slice().sort((a, b) => b.score - a.score);
    s.podium = sorted.map((p) => {
      const place = 1 + sorted.filter((o) => o.score > p.score).length;
      const stars = p.score > 0 ? PODIUM_STARS[place - 1] ?? 0 : 0;
      p.stars += stars;
      return { pid: p.id, score: p.score, place, stars };
    });
    s.phase = 'podium';
    for (const p of s.players) p.ready = false;
    s.game = null;
    s.wakeAt = null;
  }

  private toLobby() {
    Object.assign(this.s, { phase: 'lobby', game: null, wakeAt: null, podium: null });
    for (const p of this.s.players) { p.score = 0; p.ready = false; }
  }

  private begin() {
    this.toLobby();
    this.s.phase = 'playing';
    this.s.game = REGISTRY[this.s.gameId].start(this.ctx());
  }

  /** Fora de partida: todos prontos liga a contagem; qualquer mudança que quebre isso a cancela. */
  private checkReady() {
    const s = this.s;
    if (s.phase === 'playing') return;
    const on = s.players.filter((p) => p.online);
    const go = on.length >= GAMES[s.gameId].min && on.every((p) => p.ready);
    if (!go) s.wakeAt = null;
    else s.wakeAt ??= this.clock() + COUNTDOWN;
  }

  byToken(token: unknown): Player | undefined {
    return typeof token === 'string' && token ? this.s.players.find((p) => p.token === token) : undefined;
  }

  taken(): AvatarId[] { return this.s.players.map((p) => p.avatar); }

  join(rawName: unknown, avatar: unknown): Player | string {
    const s = this.s, name = clean(rawName, NAME_MAX);
    if (s.players.length >= MAX_PLAYERS) return 'A sala já está cheia (8 jogadores).';
    if (!name) return 'Escreva um apelido.';
    if (s.players.some((p) => p.name.toLowerCase() === name.toLowerCase())) return 'Esse apelido já está na sala.';
    if (!AVATARS.includes(avatar as AvatarId)) return 'Escolha um personagem.';
    if (this.taken().includes(avatar as AvatarId)) return 'Pegaram esse personagem. Escolha outro!';
    const p: Player = {
      id: this.uid().slice(0, 8), token: this.uid(), name, avatar: avatar as AvatarId, score: 0, stars: 0, online: true, ready: false,
    };
    s.players.push(p);
    this.checkReady();
    s.lastActive = this.clock();
    return p;
  }

  setOnline(pid: string, online: boolean): boolean {
    const p = this.s.players.find((x) => x.id === pid);
    if (!p || p.online === online) return false;
    p.online = online;
    if (!online) this.gameLeft(pid, false);
    this.checkReady();
    return true;
  }

  remove(pid: string): boolean {
    const i = this.s.players.findIndex((p) => p.id === pid);
    if (i < 0) return false;
    this.s.players.splice(i, 1);
    if (this.s.podium) this.s.podium = this.s.podium.filter((r) => r.pid !== pid);
    if (this.s.phase === 'playing' && this.s.players.length < 2) this.toLobby();
    else this.gameLeft(pid, true);
    this.checkReady();
    return true;
  }

  private gameLeft(pid: string, removed: boolean) {
    if (this.s.phase === 'playing') REGISTRY[this.s.gameId].left(this.ctx(), this.s.game, pid, removed);
  }

  /** Mensagens de quem já está na sala (entrada e saída ficam com a camada de rede). */
  handle(pid: string, m: ClientMsg): ActResult {
    const s = this.s;
    if (!s.players.some((p) => p.id === pid)) return NOTHING;
    s.lastActive = this.clock();

    if (m.t === 'act') {
      if (s.phase !== 'playing' || !m.act || typeof m.act !== 'object') return NOTHING;
      return REGISTRY[s.gameId].act(this.ctx(), s.game, pid, m.act);
    }
    if (m.t === 'ready') {
      const p = s.players.find((x) => x.id === pid)!, on = m.on === true;
      if (s.phase === 'playing' || !!p.ready === on) return NOTHING;
      p.ready = on;
      this.checkReady();
      return CHANGED;
    }
    return pid === this.hostId ? this.command(m) : NOTHING;
  }

  /** Comandos do anfitrião. A TV também pode trocar de jogo, pelo controle remoto. */
  command(m: ClientMsg): ActResult {
    const s = this.s;
    s.lastActive = this.clock();

    switch (m.t) {
      case 'pick': {
        if (s.phase === 'playing' || !GAME_IDS.includes(m.gameId)) return NOTHING;
        const meta = GAMES[m.gameId];
        if (s.phase === 'podium') this.toLobby();
        if (s.gameId !== m.gameId) for (const p of s.players) p.ready = false;
        s.gameId = m.gameId;
        s.rounds = meta.rounds.options.includes(m.rounds) ? m.rounds : meta.rounds.default;
        if (THEMES.includes(m.theme!)) s.theme = m.theme;
        this.checkReady();
        return CHANGED;
      }
      case 'start': {
        if (s.phase === 'playing') return NOTHING;
        const min = GAMES[s.gameId].min, here = s.players.filter((p) => p.online).length;
        if (here < min) return { toast: { text: `${GAMES[s.gameId].name} precisa de pelo menos ${min} jogadores.` } };
        this.begin();
        return CHANGED;
      }
      case 'quit':
        if (s.phase !== 'playing') return NOTHING;
        this.toLobby();
        return CHANGED;
      case 'lobby':
        if (s.phase !== 'podium') return NOTHING;
        this.toLobby();
        return CHANGED;
      default:
        return NOTHING;
    }
  }

  /** Chamado pelo alarme. Devolve true se algum prazo venceu. */
  tick(): boolean {
    const s = this.s;
    if (s.wakeAt === null || this.clock() < s.wakeAt) return false;
    s.wakeAt = null;
    if (s.phase !== 'playing') { this.begin(); return true; }
    REGISTRY[s.gameId].timeout(this.ctx(), s.game);
    return true;
  }

  drawing(viewer: string | null): { drawId: number; strokes: Stroke[] } | null {
    return this.s.phase === 'playing' ? REGISTRY[this.s.gameId].sketch?.(this.s.game, viewer) ?? null : null;
  }

  view(viewer: string | null): RoomView {
    const s = this.s;
    return {
      code: s.code, phase: s.phase, hostId: this.hostId, gameId: s.gameId, rounds: s.rounds, theme: s.theme ?? THEMES[0], me: viewer, now: this.clock(),
      startsAt: s.phase === 'playing' ? null : s.wakeAt,
      players: s.players.map(({ token: _, ...p }) => ({ ...p, ready: !!p.ready })),
      game: s.phase === 'playing' ? REGISTRY[s.gameId].view(this.ctx(), s.game, viewer) : null,
      podium: s.podium,
    };
  }
}
