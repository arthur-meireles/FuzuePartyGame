import { clean, norm, sameWord } from '../../shared/text';
import type { ImpostorView } from '../../shared/types';
import { WORDS } from '../content';
import { CHANGED, NOTHING, isIndex, shuffle, type Ctx, type Game } from '../game';

const REVEAL = 20_000, CLUE = 35_000, DEBATE = 75_000, VOTE = 30_000, GUESS = 25_000, END = 14_000;

interface S {
  round: number; phase: ImpostorView['phase'];
  word: string; category: string; impostor: string;
  playing: string[]; order: string[];
  bag: string[];
  ready: string[]; clues: { pid: string; text: string }[];
  votes: Record<string, string>;
  options: string[]; guess: string | null; caught: boolean;
  gains: Record<string, number>; endsAt: number;
}

const POOL = Object.entries(WORDS).flatMap(([category, list]) => list.map((word) => ({ category, word })));

function go(ctx: Ctx, s: S, phase: S['phase'], ms: number) {
  s.phase = phase;
  s.ready = [];
  s.endsAt = ctx.now + ms;
  ctx.wake(s.endsAt);
}

function newRound(ctx: Ctx, s: S) {
  s.round++;
  const [w] = ctx.draw('palavras', POOL, (p) => p.word, 1);
  const online = ctx.online().map((p) => p.id);
  s.playing = online.length >= 3 ? online : ctx.players.map((p) => p.id);
  // Saco embaralhado: todos passam por impostor antes de alguém repetir.
  s.bag = s.bag.filter((id) => s.playing.includes(id));
  if (!s.bag.length) s.bag = shuffle(ctx.rng, s.playing);
  s.impostor = s.bag.pop()!;
  const lap = shuffle(ctx.rng, s.playing);
  // O impostor nunca abre a rodada: sem nenhuma pista ele não teria chance.
  if (lap[0] === s.impostor) lap.push(lap.shift()!);
  Object.assign(s, {
    word: w.word, category: w.category, clues: [], votes: {}, options: [], guess: null, caught: false, gains: {},
    order: lap.length <= 4 ? [...lap, ...lap] : lap,
  });
  go(ctx, s, 'reveal', REVEAL);
}

/** Abre a vez do próximo da ordem, pulando quem caiu. */
function nextClue(ctx: Ctx, s: S) {
  const on = new Set(ctx.online().map((p) => p.id));
  while (s.order.length && on.size && !on.has(s.order[0])) s.order.shift();
  if (s.order.length) go(ctx, s, 'clues', CLUE);
  else go(ctx, s, 'debate', DEBATE);
}

function tally(ctx: Ctx, s: S) {
  const count: Record<string, number> = {};
  for (const to of Object.values(s.votes)) count[to] = (count[to] ?? 0) + 1;
  const top = Math.max(0, ...Object.values(count));
  const leaders = Object.keys(count).filter((id) => count[id] === top);
  s.caught = leaders.length === 1 && leaders[0] === s.impostor;
  if (!s.caught) return finishRound(ctx, s);
  const others = WORDS[s.category].filter((w) => w !== s.word);
  s.options = shuffle(ctx.rng, [s.word, ...shuffle(ctx.rng, others).slice(0, 7)]);
  go(ctx, s, 'guess', GUESS);
}

function finishRound(ctx: Ctx, s: S) {
  const give = (pid: string, n: number) => {
    s.gains[pid] = (s.gains[pid] ?? 0) + n;
    ctx.addScore(pid, n);
  };
  const stole = s.caught && s.guess === s.word;
  for (const pid of s.playing) {
    if (pid === s.impostor) continue;
    if (s.votes[pid] === s.impostor) give(pid, 50);
    if (s.caught && !stole) give(pid, 30);
  }
  if (!s.caught) give(s.impostor, 100);
  else if (stole) give(s.impostor, 60);
  go(ctx, s, 'end', END);
}

const active = (ctx: Ctx, s: S) => ctx.online().filter((p) => s.playing.includes(p.id));

/** Adianta a fase quando ninguém presente está devendo ação. */
function hurry(ctx: Ctx, s: S) {
  const on = active(ctx, s);
  if (!on.length) return;
  if (s.phase === 'reveal' && on.every((p) => s.ready.includes(p.id))) nextClue(ctx, s);
  else if (s.phase === 'debate' && s.ready.length > on.length / 2) go(ctx, s, 'vote', VOTE);
  else if (s.phase === 'vote' && on.every((p) => s.votes[p.id])) tally(ctx, s);
}

export const impostor: Game<S> = {
  start(ctx) {
    const s = { round: 0, bag: [] } as unknown as S;
    newRound(ctx, s);
    return s;
  },

  act(ctx, s, pid, act) {
    if (act.a === 'next' && s.phase === 'end' && ctx.isHost(pid)) {
      this.timeout(ctx, s);
      return CHANGED;
    }
    if (!s.playing.includes(pid)) return NOTHING;

    if (act.a === 'ready' && (s.phase === 'reveal' || s.phase === 'debate') && !s.ready.includes(pid)) {
      s.ready.push(pid);
      hurry(ctx, s);
      return CHANGED;
    }
    if (act.a === 'clue' && s.phase === 'clues' && s.order[0] === pid) {
      const text = clean(act.text, 24);
      if (!text) return NOTHING;
      // Barrar o impostor aqui revelaria a palavra a ele; por isso só vale para os demais.
      const leaks = ` ${norm(text)} `.includes(` ${norm(s.word)} `) || sameWord(text, s.word);
      if (pid !== s.impostor && leaks) return { toast: { text: 'Assim você entrega a palavra!' } };
      s.clues.push({ pid, text });
      s.order.shift();
      nextClue(ctx, s);
      return CHANGED;
    }
    if (act.a === 'vote' && s.phase === 'vote' && act.pid !== pid && s.playing.includes(act.pid)) {
      s.votes[pid] = act.pid;
      hurry(ctx, s);
      return CHANGED;
    }
    if (act.a === 'choose' && s.phase === 'guess' && pid === s.impostor && isIndex(act.i, s.options)) {
      s.guess = s.options[act.i];
      finishRound(ctx, s);
      return CHANGED;
    }
    return NOTHING;
  },

  timeout(ctx, s) {
    switch (s.phase) {
      case 'reveal': return nextClue(ctx, s);
      case 'clues':
        s.clues.push({ pid: s.order.shift()!, text: '…' });
        return nextClue(ctx, s);
      case 'debate': return go(ctx, s, 'vote', VOTE);
      case 'vote': return tally(ctx, s);
      case 'guess': return finishRound(ctx, s);
      case 'end':
        if (s.round >= ctx.rounds || ctx.players.length < 3) ctx.finish();
        else newRound(ctx, s);
    }
  },

  left(ctx, s, pid, removed) {
    if (removed) {
      s.playing = s.playing.filter((x) => x !== pid);
      if (s.phase === 'end') return;
      // Sem impostor ou sem gente suficiente, a rodada perde o sentido.
      if (pid === s.impostor || s.playing.length < 3) {
        if (ctx.players.length < 3) return ctx.finish();
        s.round--;
        return newRound(ctx, s);
      }
      const turn = s.order[0] === pid;
      s.order = s.order.filter((x) => x !== pid);
      delete s.votes[pid];
      for (const [from, to] of Object.entries(s.votes)) if (to === pid) delete s.votes[from];
      if (s.phase === 'clues' && turn) return nextClue(ctx, s);
    } else if (s.phase === 'clues' && s.order[0] === pid && ctx.online().length) {
      return nextClue(ctx, s);
    }
    hurry(ctx, s);
  },

  view(ctx, s, viewer): ImpostorView {
    const plays = viewer !== null && s.playing.includes(viewer);
    const role = !plays ? null : viewer === s.impostor ? 'impostor' : 'crew';
    return {
      id: 'impostor', phase: s.phase, round: s.round, rounds: ctx.rounds, category: s.category, endsAt: s.endsAt,
      playing: s.playing, role, word: role === 'crew' ? s.word : null, ready: s.ready,
      turn: s.phase === 'clues' ? s.order[0] : null,
      clues: s.clues, voted: Object.keys(s.votes), myVote: viewer ? s.votes[viewer] ?? null : null,
      options: s.phase === 'guess' && role === 'impostor' ? s.options : null,
      result: s.phase === 'guess' || s.phase === 'end' ? {
        impostor: s.impostor, caught: s.caught,
        // Durante o chute final a palavra ainda é segredo.
        word: s.phase === 'end' ? s.word : '',
        guess: s.guess, stole: s.caught && s.guess === s.word, gains: s.gains,
        votes: Object.entries(s.votes).map(([from, to]) => ({ from, to })),
      } : null,
    };
  },
};
