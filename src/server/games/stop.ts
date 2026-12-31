import { clean, norm } from '../../shared/text';
import type { StopView } from '../../shared/types';
import { STOP_FIXED, STOP_LETTERS, STOP_POOL } from '../content';
import { CHANGED, NOTHING, shuffle, type Ctx, type Game } from '../game';

const DRAW = 4_500, WRITE = 100_000, GRACE = 3_000, REVIEW = 25_000, END = 10_000, CATS = 6;

interface S {
  round: number; phase: StopView['phase'];
  letter: string; cats: string[];
  playing: string[];
  answers: Record<string, string[]>;
  stoppedBy: string | null;
  cat: number; ready: string[];
  /** chave "categoria:autor" -> quem contestou */
  votes: Record<string, string[]>;
  gains: Record<string, number>;
  endsAt: number;
}

const blank = () => Array<string>(CATS).fill('');
const fits = (s: S, text: string) => norm(text).startsWith(s.letter.toLowerCase());
const filled = (s: S, pid: string) => (s.answers[pid] ?? []).filter((t) => fits(s, t)).length;

function go(ctx: Ctx, s: S, phase: S['phase'], ms: number) {
  s.phase = phase;
  s.endsAt = ctx.now + ms;
  ctx.wake(s.endsAt);
}

function newRound(ctx: Ctx, s: S) {
  s.round++;
  [s.letter] = ctx.draw('letras', [...STOP_LETTERS], (l) => l, 1);
  s.playing = ctx.players.map((p) => p.id);
  s.answers = Object.fromEntries(s.playing.map((id) => [id, blank()]));
  s.stoppedBy = null; s.votes = {}; s.ready = []; s.gains = {}; s.cat = 0;
  go(ctx, s, 'draw', DRAW);
}

function saveDraft(s: S, pid: string, answers: unknown) {
  if (!Array.isArray(answers) || !s.answers[pid]) return;
  s.answers[pid] = blank().map((_, i) => clean(answers[i], 28));
}

/** Pontos de cada resposta da categoria: 15 se só ela valeu, 10 única, 5 repetida. */
function judge(ctx: Ctx, s: S, cat: number) {
  const online = ctx.online().map((p) => p.id);
  const rows = s.playing.filter((pid) => s.answers[pid]).map((pid) => {
    const text = s.answers[pid][cat];
    const votes = s.votes[`${cat}:${pid}`] ?? [];
    const judges = new Set([...online.filter((id) => id !== pid && s.playing.includes(id)), ...votes]).size;
    const auto = !fits(s, text);
    return { pid, text, auto, votes, valid: !auto && !(judges > 0 && votes.length > judges / 2), points: 0 };
  });
  const valid = rows.filter((r) => r.valid);
  for (const r of valid) {
    const same = valid.filter((o) => norm(o.text) === norm(r.text)).length;
    r.points = valid.length === 1 ? 15 : same > 1 ? 5 : 10;
  }
  return rows;
}

function closeCategory(ctx: Ctx, s: S) {
  for (const r of judge(ctx, s, s.cat)) {
    s.gains[r.pid] = (s.gains[r.pid] ?? 0) + r.points;
    ctx.addScore(r.pid, r.points);
  }
  s.ready = [];
  s.cat++;
  openCategory(ctx, s);
}

function openCategory(ctx: Ctx, s: S) {
  // Categoria em que ninguém respondeu nada não precisa de julgamento.
  while (s.cat < CATS && !s.playing.some((pid) => s.answers[pid]?.[s.cat])) s.cat++;
  if (s.cat >= CATS) go(ctx, s, 'end', END);
  else go(ctx, s, 'review', REVIEW);
}

function maybeClose(ctx: Ctx, s: S) {
  const need = ctx.online().filter((p) => s.playing.includes(p.id));
  if (s.phase === 'review' && need.length && need.every((p) => s.ready.includes(p.id))) closeCategory(ctx, s);
}

export const stop: Game<S> = {
  start(ctx) {
    const s = { round: 0, cats: [...STOP_FIXED, ...shuffle(ctx.rng, STOP_POOL)].slice(0, CATS) } as S;
    newRound(ctx, s);
    return s;
  },

  act(ctx, s, pid, act) {
    if (act.a === 'next' && s.phase === 'end' && ctx.isHost(pid)) {
      this.timeout(ctx, s);
      return CHANGED;
    }
    if (!s.playing.includes(pid)) return NOTHING;

    if (s.phase === 'write' && (act.a === 'draft' || act.a === 'stop')) {
      const before = filled(s, pid);
      saveDraft(s, pid, act.answers);
      if (act.a === 'stop' && !s.stoppedBy) {
        if (filled(s, pid) < CATS) return { changed: true, toast: { text: `Falta preencher tudo com ${s.letter}!` } };
        s.stoppedBy = pid;
        // Três segundos para os últimos rascunhos chegarem (e para o drama).
        s.endsAt = Math.min(s.endsAt, ctx.now + GRACE);
        ctx.wake(s.endsAt);
        return CHANGED;
      }
      return filled(s, pid) !== before ? CHANGED : { quiet: true };
    }

    if (s.phase === 'review') {
      // `cat` evita que um toque atrasado conteste a categoria seguinte.
      if (act.a === 'challenge' && act.cat === s.cat && act.pid !== pid && s.playing.includes(act.pid)) {
        const key = `${s.cat}:${act.pid}`, v = s.votes[key] ?? [];
        s.votes[key] = v.includes(pid) ? v.filter((x) => x !== pid) : [...v, pid];
        return CHANGED;
      }
      if (act.a === 'ready' && !s.ready.includes(pid)) {
        s.ready.push(pid);
        maybeClose(ctx, s);
        return CHANGED;
      }
    }
    return NOTHING;
  },

  timeout(ctx, s) {
    if (s.phase === 'draw') go(ctx, s, 'write', WRITE);
    else if (s.phase === 'write') { s.cat = 0; openCategory(ctx, s); }
    else if (s.phase === 'review') closeCategory(ctx, s);
    else if (s.round >= ctx.rounds) ctx.finish();
    else newRound(ctx, s);
  },

  left(ctx, s, pid, removed) {
    if (removed) {
      s.playing = s.playing.filter((x) => x !== pid);
      delete s.answers[pid];
    }
    maybeClose(ctx, s);
  },

  view(ctx, s, viewer): StopView {
    return {
      id: 'stop', phase: s.phase, round: s.round, rounds: ctx.rounds, letter: s.letter, cats: s.cats,
      endsAt: s.endsAt, stoppedBy: s.stoppedBy, gains: s.gains,
      filled: Object.fromEntries(s.playing.map((id) => [id, filled(s, id)])),
      mine: viewer ? s.answers[viewer] ?? null : null,
      review: s.phase !== 'review' ? null : {
        cat: s.cat, ready: s.ready,
        answers: judge(ctx, s, s.cat).map((r) => ({
          pid: r.pid, text: r.text, auto: r.auto, points: r.points,
          votes: r.votes.length, votedByMe: !!viewer && r.votes.includes(viewer),
        })),
      },
    };
  },
};
