import type { GameAction, GameView } from '../shared/types';

export interface Player {
  id: string; token: string; name: string; avatar: import('../shared/types').AvatarId;
  score: number; stars: number; online: boolean; ready: boolean;
}

export interface ActResult {
  /** Mudou algo visível para os outros: reenviar o estado. */
  changed?: boolean;
  /** Mudou só dado privado (rascunho, traço): basta salvar. */
  quiet?: boolean;
  toast?: { text: string; good?: boolean };
  draw?: { drawId: number; op: import('../shared/types').DrawOp };
}
export const NOTHING: ActResult = {};
export const CHANGED: ActResult = { changed: true };

/** O que a sala oferece aos jogos. */
export interface Ctx {
  now: number;
  rng: () => number;
  rounds: number;
  theme: string;
  players: Player[];
  online(): Player[];
  isHost(pid: string): boolean;
  addScore(pid: string, n: number): void;
  /** Próximo instante em que `timeout` deve ser chamado. */
  wake(at: number): void;
  /** Sorteia sem repetir na mesma sala enquanto houver opção. */
  draw<T>(bag: string, items: T[], key: (t: T) => string, n: number): T[];
  finish(): void;
}

/**
 * Um jogo é um conjunto de funções sobre um estado JSON puro.
 * Regra de ouro: toda fase tem prazo, então a partida termina mesmo com todos ausentes.
 */
export interface Game<S> {
  start(ctx: Ctx): S;
  act(ctx: Ctx, s: S, pid: string, act: GameAction): ActResult;
  timeout(ctx: Ctx, s: S): void;
  /** Alguém saiu, caiu ou foi removido. */
  left(ctx: Ctx, s: S, pid: string, removed: boolean): void;
  /** Desenho que este aparelho precisa ter; reenviado quando `drawId` muda. */
  sketch?(s: S, viewer: string | null): { drawId: number; strokes: import('../shared/types').Stroke[] } | null;
  /** `viewer` null é a TV: nunca incluir segredo. */
  view(ctx: Ctx, s: S, viewer: string | null): GameView;
}

export function shuffle<T>(rng: () => number, a: T[]): T[] {
  const r = a.slice();
  for (let i = r.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [r[i], r[j]] = [r[j], r[i]];
  }
  return r;
}

/** Índices vêm do celular: aceita só inteiros dentro da lista. */
export const isIndex = (i: unknown, list: readonly unknown[]): i is number => Number.isInteger(i) && (i as number) >= 0 && (i as number) < list.length;
