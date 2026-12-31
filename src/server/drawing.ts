import { DRAW_COLORS, DRAW_H, DRAW_W, DRAW_WIDTHS, type DrawOp, type Stroke } from '../shared/types';
import { isIndex } from './game';

export interface Sketch { strokes: Stroke[]; points: number }
export const blankSketch = (): Sketch => ({ strokes: [], points: 0 });

const MAX_STROKES = 600;

function points(p: unknown): number[] | null {
  if (!Array.isArray(p) || p.length < 2 || p.length % 2 || p.length > 400) return null;
  if (!p.every((n) => typeof n === 'number' && Number.isFinite(n))) return null;
  return p.map((n, i) => Math.max(0, Math.min(i % 2 ? DRAW_H : DRAW_W, Math.round(n))));
}

/** Aplica o traço e devolve a versão validada, pronta para repassar. */
export function applyDraw(s: Sketch, op: DrawOp, maxPoints: number): DrawOp | null {
  if (!op || typeof op !== 'object') return null;
  if (op.op === 'clear') { s.strokes = []; s.points = 0; return { op: 'clear' }; }
  if (op.op === 'undo') {
    const gone = s.strokes.pop();
    if (!gone) return null;
    s.points -= gone.p.length / 2;
    return { op: 'undo' };
  }
  const p = points(op.p);
  if (!p || s.points + p.length / 2 > maxPoints) return null;
  if (op.op === 'start') {
    if (s.strokes.length >= MAX_STROKES || !isIndex(op.c, DRAW_COLORS) || !isIndex(op.w, DRAW_WIDTHS)) return null;
    s.strokes.push({ c: op.c, w: op.w, p });
    s.points += p.length / 2;
    return { op: 'start', c: op.c, w: op.w, p: p.slice() };
  }
  const cur = s.strokes[s.strokes.length - 1];
  if (op.op !== 'pts' || !cur) return null;
  cur.p.push(...p);
  s.points += p.length / 2;
  return { op: 'pts', p };
}
