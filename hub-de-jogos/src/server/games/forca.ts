import { clean, norm, sameWord } from '../../shared/text';
import type { ForcaView } from '../../shared/types';
import { WORDS } from '../content';
import { CHANGED, NOTHING, shuffle, type Ctx, type Game } from '../game';

const TURN = 25_000, END = 9_000, MAX_ERRORS = 7;

interface S {
  round: number; phase: 'turn' | 'end';
  word: string; category: string;
  used: { l: string; ok: boolean }[];
  errors: number; order: string[]; turn: string | null;
  solvers: string[]; solved: boolean; endsAt: number; seq: number;
  last: ForcaView['last'];
}

const POOL = Object.entries(WORDS).flatMap(([category, list]) => list.map((word) => ({ category, word })));
/** Uma letra normalizada por caractere original ('' para espaço e hífen). */
const letters = (word: string) => Array.from(word).map((c) => norm(c).toUpperCase());
const hidden = (s: S) => letters(s.word).filter((c) => c && !s.used.some((u) => u.l === c));

function newRound(ctx: Ctx, s: S) {
  const [w] = ctx.draw('palavras', POOL, (p) => p.word, 1);
  const kept = s.order.filter((id) => ctx.players.some((p) => p.id === id));
  const fresh = ctx.players.map((p) => p.id).filter((id) => !kept.includes(id));
  Object.assign(s, {
    round: s.round + 1, phase: 'turn', word: w.word, category: w.category,
    used: [], errors: 0, solvers: [], solved: false, last: null,
    order: [...kept, ...shuffle(ctx.rng, fresh)],
  });
  passTurn(ctx, s);
}

function passTurn(ctx: Ctx, s: S) {
  const on = new Set(ctx.online().map((p) => p.id));
  const from = s.turn ? s.order.indexOf(s.turn) : -1;
  const ring = s.order.map((_, i) => s.order[(from + 1 + i) % s.order.length]);
  s.turn = ring.find((id) => on.has(id)) ?? ring[0] ?? null;
  s.endsAt = ctx.now + TURN;
  ctx.wake(s.endsAt);
}

function endRound(ctx: Ctx, s: S, solved: boolean) {
  s.phase = 'end';
  s.solved = solved;
  s.endsAt = ctx.now + END;
  ctx.wake(s.endsAt);
}

function miss(ctx: Ctx, s: S) {
  s.errors++;
  if (s.errors >= MAX_ERRORS) endRound(ctx, s, false);
  else passTurn(ctx, s);
}

export const forca: Game<S> = {
  start(ctx) {
    const s = { round: 0, order: [], turn: null, seq: 0 } as unknown as S;
    newRound(ctx, s);
    return s;
  },

  act(ctx, s, pid, act) {
    if (act.a === 'next' && s.phase === 'end' && ctx.isHost(pid)) {
      this.timeout(ctx, s);
      return CHANGED;
    }
    if (s.phase !== 'turn') return NOTHING;

    if (act.a === 'letter') {
      const l = norm(clean(act.l, 1)).toUpperCase();
      if (pid !== s.turn || !/^[A-Z]$/.test(l) || s.used.some((u) => u.l === l)) return NOTHING;
      const hits = letters(s.word).filter((c) => c === l).length;
      s.used.push({ l, ok: hits > 0 });
      const done = hits > 0 && hidden(s).length === 0;
      const gain = hits ? Math.min(hits, 3) * 10 + (done ? 20 : 0) : 0;
      ctx.addScore(pid, gain);
      s.last = { seq: ++s.seq, pid, kind: 'letter', text: l, ok: hits > 0, gain };
      if (done) endRound(ctx, s, true);
      else if (hits) passTurn(ctx, s);
      else miss(ctx, s);
      return CHANGED;
    }

    if (act.a === 'solve') {
      const text = clean(act.text, 30);
      if (!text || s.solvers.includes(pid) || !s.order.includes(pid)) return NOTHING;
      s.solvers.push(pid);
      const ok = sameWord(text, s.word);
      const gain = ok ? 40 + new Set(hidden(s)).size * 10 : 0;
      ctx.addScore(pid, gain);
      s.last = { seq: ++s.seq, pid, kind: 'solve', text, ok, gain };
      if (ok) endRound(ctx, s, true);
      return CHANGED;
    }
    return NOTHING;
  },

  timeout(ctx, s) {
    if (s.phase === 'end') {
      if (s.round >= ctx.rounds) ctx.finish();
      else newRound(ctx, s);
      return;
    }
    // Demorar conta como erro: é o que garante o fim da rodada.
    s.last = { seq: ++s.seq, pid: s.turn ?? '', kind: 'timeout', text: '', ok: false, gain: 0 };
    miss(ctx, s);
  },

  left(ctx, s, pid) {
    if (s.phase === 'turn' && s.turn === pid && ctx.online().length) passTurn(ctx, s);
  },

  view(ctx, s, viewer): ForcaView {
    const known = new Set(s.used.map((u) => u.l));
    const norms = letters(s.word);
    return {
      id: 'forca', phase: s.phase, round: s.round, rounds: ctx.rounds, category: s.category,
      cells: Array.from(s.word).map((ch, i) => {
        const open = !norms[i] || known.has(norms[i]);
        if (open) return { ch: ch.toUpperCase() };
        return s.phase === 'end' ? { ch: ch.toUpperCase(), missed: !s.solved } : { ch: null };
      }),
      used: s.used, errors: s.errors, maxErrors: MAX_ERRORS, turn: s.phase === 'turn' ? s.turn : null,
      endsAt: s.endsAt, solved: s.solved, last: s.last,
      canSolve: !!viewer && s.phase === 'turn' && s.order.includes(viewer) && !s.solvers.includes(viewer),
    };
  },
};
