import type { DedoView } from '../../shared/types';
import { LIKELY } from '../content';
import { CHANGED, NOTHING, type Ctx, type Game } from '../game';

const VOTE = 30_000, END = 9_000;

interface S {
  round: number; phase: DedoView['phase']; question: string;
  votes: Record<string, string>; winners: string[]; gains: Record<string, number>; endsAt: number;
}

function newRound(ctx: Ctx, s: S) {
  const [question] = ctx.draw('dedo', LIKELY, (q) => q, 1);
  Object.assign(s, { round: s.round + 1, phase: 'vote', question, votes: {}, winners: [], gains: {}, endsAt: ctx.now + VOTE });
  ctx.wake(s.endsAt);
}

function close(ctx: Ctx, s: S) {
  const count: Record<string, number> = {};
  for (const to of Object.values(s.votes)) count[to] = (count[to] ?? 0) + 1;
  const top = Math.max(0, ...Object.values(count));
  s.winners = Object.keys(count).filter((id) => count[id] === top);
  // Ganha quem lê bem a turma: votar com a maioria vale mais que ser apontado.
  const give = (pid: string, n: number) => { s.gains[pid] = (s.gains[pid] ?? 0) + n; ctx.addScore(pid, n); };
  for (const [from, to] of Object.entries(s.votes)) if (top > 1 && s.winners.includes(to)) give(from, 20);
  if (top > 1) s.winners.forEach((id) => give(id, 10));
  s.phase = 'end';
  s.endsAt = ctx.now + END;
  ctx.wake(s.endsAt);
}

function hurry(ctx: Ctx, s: S) {
  const on = ctx.online();
  if (s.phase === 'vote' && on.length && on.every((p) => s.votes[p.id])) close(ctx, s);
}

export const dedo: Game<S> = {
  start(ctx) {
    const s = { round: 0 } as S;
    newRound(ctx, s);
    return s;
  },
  act(ctx, s, pid, act) {
    if (act.a === 'next' && s.phase === 'end' && ctx.isHost(pid)) { this.timeout(ctx, s); return CHANGED; }
    if (act.a === 'vote' && s.phase === 'vote' && ctx.players.some((p) => p.id === act.pid)) {
      s.votes[pid] = act.pid;
      hurry(ctx, s);
      return CHANGED;
    }
    return NOTHING;
  },
  timeout(ctx, s) {
    if (s.phase === 'vote') close(ctx, s);
    else if (s.round >= ctx.rounds) ctx.finish();
    else newRound(ctx, s);
  },
  left(ctx, s, pid, removed) {
    if (removed) {
      delete s.votes[pid];
      for (const [from, to] of Object.entries(s.votes)) if (to === pid && s.phase === 'vote') delete s.votes[from];
    }
    hurry(ctx, s);
  },
  view(ctx, s, viewer): DedoView {
    return {
      id: 'dedo', phase: s.phase, round: s.round, rounds: ctx.rounds, endsAt: s.endsAt, question: s.question,
      voted: Object.keys(s.votes), myVote: viewer ? s.votes[viewer] ?? null : null,
      result: s.phase === 'end' ? { votes: Object.entries(s.votes).map(([from, to]) => ({ from, to })), winners: s.winners, gains: s.gains } : null,
    };
  },
};
