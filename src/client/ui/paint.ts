import { DRAW_COLORS, DRAW_H, DRAW_W, DRAW_WIDTHS, type Stroke } from '../../shared/types';

/** Desenha um traço suavizado; `from` permite continuar sem redesenhar tudo. */
export function paintStroke(c: CanvasRenderingContext2D, s: Stroke, from = 0) {
  const p = s.p, n = p.length / 2;
  c.strokeStyle = c.fillStyle = DRAW_COLORS[s.c];
  c.lineWidth = DRAW_WIDTHS[s.w];
  c.lineCap = c.lineJoin = 'round';
  if (n === 1) {
    c.beginPath();
    c.arc(p[0], p[1], DRAW_WIDTHS[s.w] / 2, 0, Math.PI * 2);
    c.fill();
    return;
  }
  const mid = (i: number): [number, number] => [(p[i * 2] + p[i * 2 + 2]) / 2, (p[i * 2 + 1] + p[i * 2 + 3]) / 2];
  const a = Math.max(0, from - 2);
  c.beginPath();
  if (a === 0) c.moveTo(p[0], p[1]); else c.moveTo(...mid(a - 1));
  for (let i = Math.max(1, a); i < n - 1; i++) c.quadraticCurveTo(p[i * 2], p[i * 2 + 1], ...mid(i));
  c.lineTo(p[n * 2 - 2], p[n * 2 - 1]);
  c.stroke();
}

export function repaint(cv: HTMLCanvasElement, strokes: Stroke[]) {
  const c = cv.getContext('2d')!;
  c.setTransform(cv.width / DRAW_W, 0, 0, cv.height / DRAW_H, 0, 0);
  c.fillStyle = '#fffdf4';
  c.fillRect(0, 0, DRAW_W, DRAW_H);
  for (const s of strokes) paintStroke(c, s);
}
