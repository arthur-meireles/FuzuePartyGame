import { clean } from '../../shared/text';
import type { TelefoneView } from '../../shared/types';
import { DRAWABLE } from '../content';
import { applyDraw, blankSketch, type Sketch } from '../drawing';
import { CHANGED, NOTHING, shuffle, type Ctx, type Game } from '../game';

const WRITE = 50_000, DRAWING = 80_000, GUESS = 45_000, SHOW = 7_500, MAX_POINTS = 5_000, LIKE = 10;

interface Entry { pid: string; text: string; sketch: Sketch | null; likes: string[] }
interface S {
  round: number; phase: TelefoneView['phase'];
  /** Ordem da roda: na etapa k, o caderno i está com playing[(i + k) % n]. */
  playing: string[]; books: Entry[][];
  step: number; steps: number;
  ready: string[]; book: number; page: number; endsAt: number;
}

const bookOf = (s: S, pid: string) => {
  const n = s.playing.length, i = s.playing.indexOf(pid);
  return i < 0 ? -1 : (((i - s.step) % n) + n) % n;
};
const mine = (s: S, pid: string): Entry | undefined => s.books[bookOf(s, pid)]?.[s.step];
const idOf = (s: S, book: number, page: number) => s.round * 10_000 + book * 100 + page;

function go(ctx: Ctx, s: S, phase: S['phase'], ms: number) {
  s.phase = phase;
  s.ready = [];
  s.endsAt = ctx.now + ms;
  ctx.wake(s.endsAt);
}

function newRound(ctx: Ctx, s: S) {
  s.round++;
  const online = ctx.online().map((p) => p.id);
  s.playing = shuffle(ctx.rng, online.length >= 3 ? online : ctx.players.map((p) => p.id));
  // Ímpar para terminar sempre em palavras: escreve, desenha, adivinha…
  s.steps = s.playing.length >= 5 ? 5 : 3;
  s.step = -1; s.book = 0; s.page = 0;
  s.books = s.playing.map(() => []);
  nextStep(ctx, s);
}

function nextStep(ctx: Ctx, s: S) {
  if (s.step >= 0 && s.step % 2 === 0) {
    const spare = ctx.draw('desenhos', DRAWABLE, (x) => x, s.books.length);
    // Página em branco quebraria o caderno: ganha uma palavra sorteada.
    s.books.forEach((b, i) => { b[s.step].text ||= spare[i]; });
  }
  s.step++;
  if (s.step >= s.steps) { s.book = 0; s.page = 0; return go(ctx, s, 'show', SHOW); }
  const drawing = s.step % 2 === 1, n = s.playing.length;
  s.books.forEach((b, i) => b.push({ pid: s.playing[(i + s.step) % n], text: '', sketch: drawing ? blankSketch() : null, likes: [] }));
  if (s.step === 0) go(ctx, s, 'write', WRITE);
  else if (drawing) go(ctx, s, 'draw', DRAWING);
  else go(ctx, s, 'guess', GUESS);
}

function nextPage(ctx: Ctx, s: S) {
  s.page++;
  if (s.page >= s.steps) { s.page = 0; s.book++; }
  if (s.book < s.books.length) go(ctx, s, 'show', SHOW);
  else if (s.round >= ctx.rounds || ctx.players.length < 3) ctx.finish();
  else newRound(ctx, s);
}

function hurry(ctx: Ctx, s: S) {
  if (s.phase === 'show') return;
  const need = ctx.online().filter((p) => s.playing.includes(p.id));
  if (need.length && need.every((p) => s.ready.includes(p.id))) nextStep(ctx, s);
}

export const telefone: Game<S> = {
  start(ctx) {
    const s = { round: 0 } as S;
    newRound(ctx, s);
    return s;
  },

  act(ctx, s, pid, act) {
    if (s.phase === 'show') {
      if (act.a === 'next' && ctx.isHost(pid)) { nextPage(ctx, s); return CHANGED; }
      const e = s.books[s.book][s.page];
      if (act.a !== 'like' || act.id !== idOf(s, s.book, s.page) || e.pid === pid || e.likes.includes(pid)) return NOTHING;
      e.likes.push(pid);
      ctx.addScore(e.pid, LIKE);
      return CHANGED;
    }
    const e = mine(s, pid);
    if (!e) return NOTHING;
    if (act.a === 'draw' && s.phase === 'draw' && e.sketch && !s.ready.includes(pid)) {
      return applyDraw(e.sketch, act.op, MAX_POINTS) ? { quiet: true } : NOTHING;
    }
    if ((act.a === 'ready' && s.phase === 'draw') || (act.a === 'write' && s.phase !== 'draw')) {
      if (s.ready.includes(pid)) return NOTHING;
      if (act.a === 'write') {
        e.text = clean(act.text, 40);
        if (!e.text) return NOTHING;
      }
      s.ready.push(pid);
      hurry(ctx, s);
      return CHANGED;
    }
    return NOTHING;
  },

  timeout(ctx, s) { if (s.phase === 'show') nextPage(ctx, s); else nextStep(ctx, s); },
  left(ctx, s) { hurry(ctx, s); },

  sketch(s, viewer) {
    if (s.phase === 'show') {
      if (viewer !== null) return null;
      const page = s.page % 2 ? s.page : s.page - 1;
      return page < 0 ? null : { drawId: idOf(s, s.book, page), strokes: s.books[s.book][page].sketch!.strokes };
    }
    const b = viewer === null ? -1 : bookOf(s, viewer);
    if (b < 0 || s.phase === 'write') return null;
    // Quem desenha recebe o próprio traço; quem adivinha, o desenho anterior.
    const page = s.phase === 'draw' ? s.step : s.step - 1;
    return { drawId: idOf(s, b, page), strokes: s.books[b][page].sketch!.strokes };
  },

  view(ctx, s, viewer): TelefoneView {
    const b = viewer === null ? -1 : bookOf(s, viewer);
    const cur = s.phase === 'show' ? s.books[s.book][s.page] : null;
    return {
      id: 'telefone', phase: s.phase, round: s.round, rounds: ctx.rounds, endsAt: s.endsAt,
      step: s.step + 1, steps: s.steps, ready: s.ready, plays: b >= 0,
      task: b < 0 || s.phase === 'show' ? null : {
        prompt: s.phase === 'draw' ? s.books[b][s.step - 1].text : null,
        drawId: s.phase === 'write' ? 0 : idOf(s, b, s.phase === 'draw' ? s.step : s.step - 1),
      },
      show: !cur ? null : {
        id: idOf(s, s.book, s.page), book: s.book + 1, books: s.books.length, owner: s.books[s.book][0].pid,
        pages: s.books[s.book].slice(0, s.page + 1).map((e, i) => ({ pid: e.pid, text: i % 2 ? null : e.text, likes: e.likes.length })),
        drawId: s.page ? idOf(s, s.book, s.page % 2 ? s.page : s.page - 1) : null,
        liked: !!viewer && cur.likes.includes(viewer),
      },
    };
  },
};
