import { DRAW_COLORS, DRAW_H, DRAW_W, DRAW_WIDTHS, PAPER, SHAPE, type Stroke } from '../../shared/types';

/**
 * Todas as telas usam a mesma resolução (DRAW_W x DRAW_H). O balde depende dos pixels:
 * com resoluções diferentes, a tinta poderia vazar na TV e não no celular.
 */
export const ctx2d = (cv: HTMLCanvasElement) => cv.getContext('2d', { willReadFrequently: true })!;

const rgb = (hex: string) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));
const NEAR = 90;

function bucket(c: CanvasRenderingContext2D, x0: number, y0: number, color: string) {
  const W = DRAW_W, H = DRAW_H, img = c.getImageData(0, 0, W, H), d = img.data, [r, g, b] = rgb(color);
  const x = Math.min(W - 1, x0), y = Math.min(H - 1, y0), o = (y * W + x) * 4, or = d[o], og = d[o + 1], ob = d[o + 2];
  if (or === r && og === g && ob === b) return;
  const same = (i: number) => Math.abs(d[i * 4] - or) + Math.abs(d[i * 4 + 1] - og) + Math.abs(d[i * 4 + 2] - ob) < NEAR;
  const mask = new Uint8Array(W * H), stack = [y * W + x];
  while (stack.length) {
    let i = stack.pop()!;
    if (mask[i]) continue;
    const row = Math.floor(i / W) * W;
    while (i > row && !mask[i - 1] && same(i - 1)) i--;
    let up = false, dn = false;
    for (; i < row + W && !mask[i] && same(i); i++) {
      mask[i] = 1;
      const u = i >= W && !mask[i - W] && same(i - W), n = i < W * (H - 1) && !mask[i + W] && same(i + W);
      if (u && !up) stack.push(i - W);
      if (n && !dn) stack.push(i + W);
      up = u; dn = n;
    }
  }
  const put = (i: number) => { d[i * 4] = r; d[i * 4 + 1] = g; d[i * 4 + 2] = b; };
  for (let i = 0; i < mask.length; i++) {
    if (!mask[i]) continue;
    put(i);
    // Avança um pixel sobre a borda suavizada, para não sobrar um fio claro junto ao traço.
    const px = i % W;
    if (px > 0 && !mask[i - 1]) put(i - 1);
    if (px < W - 1 && !mask[i + 1]) put(i + 1);
    if (i >= W && !mask[i - W]) put(i - W);
    if (i < W * (H - 1) && !mask[i + W]) put(i + W);
  }
  c.putImageData(img, 0, 0);
}

/** Desenha um traço ou forma; `from` permite continuar um traço livre sem redesenhar tudo. */
export function paintStroke(c: CanvasRenderingContext2D, s: Stroke, from = 0) {
  const p = s.p, n = p.length / 2;
  c.strokeStyle = c.fillStyle = DRAW_COLORS[s.c];
  c.lineWidth = DRAW_WIDTHS[s.w];
  c.lineCap = c.lineJoin = 'round';
  if (s.k === SHAPE.fill) return bucket(c, p[0], p[1], DRAW_COLORS[s.c]);
  if (s.k) {
    const [x0, y0, x1, y1] = p;
    c.beginPath();
    if (s.k === SHAPE.line) { c.moveTo(x0, y0); c.lineTo(x1, y1); }
    else if (s.k === SHAPE.rect || s.k === SHAPE.rectFill) c.rect(Math.min(x0, x1), Math.min(y0, y1), Math.abs(x1 - x0), Math.abs(y1 - y0));
    else c.ellipse((x0 + x1) / 2, (y0 + y1) / 2, Math.abs(x1 - x0) / 2, Math.abs(y1 - y0) / 2, 0, 0, Math.PI * 2);
    if (s.k === SHAPE.rectFill || s.k === SHAPE.ovalFill) c.fill(); else c.stroke();
    return;
  }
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
  const c = ctx2d(cv);
  c.fillStyle = DRAW_COLORS[PAPER];
  c.fillRect(0, 0, DRAW_W, DRAW_H);
  for (const s of strokes) paintStroke(c, s);
}

/** Cor da paleta mais próxima do ponto tocado (conta-gotas). */
export function pickColor(cv: HTMLCanvasElement, x: number, y: number): number {
  const d = ctx2d(cv).getImageData(Math.min(DRAW_W - 1, x), Math.min(DRAW_H - 1, y), 1, 1).data;
  const far = DRAW_COLORS.map((h) => rgb(h).reduce((n, v, i) => n + Math.abs(v - d[i]), 0));
  return far.indexOf(Math.min(...far));
}
