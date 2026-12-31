import { clean, isClose, norm, sameWord } from '../../shared/text';
import { DRAW_COLORS, DRAW_H, DRAW_W, DRAW_WIDTHS, type DrawOp, type RabiscoView, type Stroke } from '../../shared/types';
import { DRAWABLE } from '../content';
import { CHANGED, NOTHING, isIndex, shuffle, type Ctx, type Game } from '../game';

const CHOOSE = 15_000, DRAWING = 80_000, END = 8_000;
const MAX_STROKES = 600, MAX_POINTS = 24_000;

interface S {
  round: number; phase: RabiscoView['phase'];
  queue: string[]; drawer: string; drawId: number;
  options: string[]; word: string;
  hints: number[]; hintsAt: number[];
  strokes: Stroke[]; points: number;
  correct: { pid: string; gain: number }[];
  feed: RabiscoView['feed']; seq: number;
  drawerGain: number; endsAt: number;
}

function nextTurn(ctx: Ctx, s: S) {
  const here = (id: string) => ctx.players.some((p) => p.id === id);
  s.queue = s.queue.filter(here);
  // Ninguém da fila está presente: encerra a volta em vez de esperar por ausentes.
  if (!s.queue.some((id) => ctx.players.find((p) => p.id === id)?.online)) s.queue = [];
  if (!s.queue.length) {
    if (s.round >= ctx.rounds || !ctx.players.length) return ctx.finish();
    s.round++;
    s.queue = shuffle(ctx.rng, ctx.players.map((p) => p.id));
  }
  // Quem está fora do ar vai para o fim da fila da volta.
  const i = Math.max(0, s.queue.findIndex((id) => ctx.players.find((p) => p.id === id)?.online));
  [s.drawer] = s.queue.splice(i, 1);
  Object.assign(s, {
    phase: 'choose', drawId: s.drawId + 1, word: '', hints: [], hintsAt: [], strokes: [], points: 0,
    correct: [], feed: [], drawerGain: 0, endsAt: ctx.now + CHOOSE,
    options: ctx.draw('desenhos', DRAWABLE, (x) => x, 3),
  });
  ctx.wake(s.endsAt);
}

function begin(ctx: Ctx, s: S, i: number) {
  s.word = s.options[i];
  s.phase = 'draw';
  s.endsAt = ctx.now + DRAWING;
  const size = norm(s.word).replace(/ /g, '').length;
  s.hintsAt = size <= 3 ? [ctx.now + DRAWING * 0.7] : [ctx.now + DRAWING * 0.5, ctx.now + DRAWING * 0.75];
  ctx.wake(s.hintsAt[0]);
}

function endTurn(ctx: Ctx, s: S) {
  const guessers = Math.max(1, new Set([...ctx.online().map((p) => p.id), ...s.correct.map((c) => c.pid)].filter((id) => id !== s.drawer)).size);
  s.drawerGain = Math.round((100 * s.correct.length) / guessers);
  ctx.addScore(s.drawer, s.drawerGain);
  s.phase = 'end';
  s.endsAt = ctx.now + END;
  ctx.wake(s.endsAt);
}

function allGuessed(ctx: Ctx, s: S) {
  const g = ctx.online().filter((p) => p.id !== s.drawer);
  return g.length > 0 && g.every((p) => s.correct.some((c) => c.pid === p.id));
}

const coord = (n: unknown, max: number) => (typeof n === 'number' && Number.isFinite(n) ? Math.max(0, Math.min(max, Math.round(n))) : null);

function points(p: unknown): number[] | null {
  if (!Array.isArray(p) || p.length < 2 || p.length % 2 || p.length > 400) return null;
  const out = p.map((n, i) => coord(n, i % 2 ? DRAW_H : DRAW_W));
  return out.includes(null) ? null : (out as number[]);
}

/** Aplica o traço e devolve a versão validada que será repassada à TV. */
function applyDraw(s: S, op: DrawOp): DrawOp | null {
  if (!op || typeof op !== 'object') return null;
  if (op.op === 'clear') { s.strokes = []; s.points = 0; return { op: 'clear' }; }
  if (op.op === 'undo') {
    const gone = s.strokes.pop();
    if (!gone) return null;
    s.points -= gone.p.length / 2;
    return { op: 'undo' };
  }
  const p = points(op.p);
  if (!p || s.points + p.length / 2 > MAX_POINTS) return null;
  if (op.op === 'start') {
    if (s.strokes.length >= MAX_STROKES || !isIndex(op.c, DRAW_COLORS) || !isIndex(op.w, DRAW_WIDTHS)) return null;
    s.strokes.push({ c: op.c, w: op.w, p });
    s.points += p.length / 2;
    return { op: 'start', c: op.c, w: op.w, p };
  }
  const cur = s.strokes[s.strokes.length - 1];
  if (op.op !== 'pts' || !cur) return null;
  cur.p.push(...p);
  s.points += p.length / 2;
  return { op: 'pts', p };
}

export const rabisco: Game<S> & { strokes(s: S): { drawId: number; strokes: Stroke[] } } = {
  strokes: (s) => ({ drawId: s.drawId, strokes: s.strokes }),

  start(ctx) {
    const s = { round: 0, queue: [], drawId: 0, seq: 0 } as unknown as S;
    nextTurn(ctx, s);
    return s;
  },

  act(ctx, s, pid, act) {
    if (act.a === 'next' && s.phase === 'end' && ctx.isHost(pid)) {
      nextTurn(ctx, s);
      return CHANGED;
    }
    if (act.a === 'choose' && s.phase === 'choose' && pid === s.drawer && isIndex(act.i, s.options)) {
      begin(ctx, s, act.i);
      return CHANGED;
    }
    if (s.phase !== 'draw') return NOTHING;

    if (act.a === 'draw' && pid === s.drawer) {
      const op = applyDraw(s, act.op);
      return op ? { quiet: true, draw: { drawId: s.drawId, op } } : NOTHING;
    }

    if (act.a === 'guess' && pid !== s.drawer && !s.correct.some((c) => c.pid === pid)) {
      const text = clean(act.text, 30);
      if (!text) return NOTHING;
      if (sameWord(text, s.word)) {
        const gain = 50 + Math.round((50 * Math.max(0, s.endsAt - ctx.now)) / DRAWING);
        s.correct.push({ pid, gain });
        ctx.addScore(pid, gain);
        s.feed.push({ seq: ++s.seq, pid, text: '', ok: true });
        if (allGuessed(ctx, s)) endTurn(ctx, s);
        return { changed: true, toast: { text: `Acertou! +${gain}`, good: true } };
      }
      // "Quase" fica só entre o servidor e quem chutou: na TV entregaria a resposta.
      if (isClose(text, s.word)) return { toast: { text: `Quase! "${text}" passou perto` } };
      s.feed.push({ seq: ++s.seq, pid, text, ok: false });
      s.feed = s.feed.slice(-12);
      return CHANGED;
    }
    return NOTHING;
  },

  timeout(ctx, s) {
    if (s.phase === 'choose' && !ctx.online().some((p) => p.id === s.drawer)) return nextTurn(ctx, s);
    if (s.phase === 'choose') return begin(ctx, s, Math.floor(ctx.rng() * s.options.length));
    if (s.phase === 'end') return nextTurn(ctx, s);
    if (ctx.now >= s.endsAt) return endTurn(ctx, s);
    s.hintsAt.shift();
    const open = Array.from(s.word).map((c, i) => (norm(c) && !s.hints.includes(i) ? i : -1)).filter((i) => i >= 0);
    if (open.length > 1) s.hints.push(open[Math.floor(ctx.rng() * open.length)]);
    ctx.wake(s.hintsAt[0] ?? s.endsAt);
  },

  left(ctx, s, pid, removed) {
    if (removed && pid === s.drawer && s.phase !== 'end') return nextTurn(ctx, s);
    if (s.phase === 'draw' && allGuessed(ctx, s)) endTurn(ctx, s);
  },

  view(ctx, s, viewer): RabiscoView {
    const knows = s.phase === 'end' || (viewer !== null && (viewer === s.drawer || s.correct.some((c) => c.pid === viewer)));
    return {
      id: 'rabisco', phase: s.phase, round: s.round, rounds: ctx.rounds, drawer: s.drawer, drawId: s.drawId,
      options: s.phase === 'choose' && viewer === s.drawer ? s.options : null,
      word: knows && s.word ? s.word : null,
      mask: Array.from(s.word).map((c, i) => (!norm(c) || s.hints.includes(i) || s.phase === 'end' ? c.toUpperCase() : null)),
      endsAt: s.endsAt, correct: s.correct, feed: s.feed, drawerGain: s.drawerGain,
    };
  },
};
