/** Minúsculas, sem acento, só letras/números com espaços simples. */
export function norm(s: string): string {
  return s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();
}

/** Texto livre vindo do celular: sem controles, sem espaços repetidos, com limite. */
export function clean(s: unknown, max: number): string {
  if (typeof s !== 'string') return '';
  const t = s.slice(0, max * 4).replace(/[\p{C}]/gu, ' ').replace(/\s+/g, ' ').trim();
  return Array.from(t).slice(0, max).join('').trim();
}

/** Compara um chute ignorando acento, artigo inicial, hífen e espaço. */
export function sameWord(a: string, b: string): boolean {
  const f = (s: string) => norm(s).replace(/^(o|a|os|as|um|uma) (?=.)/, '').replace(/ /g, '');
  return f(a) !== '' && f(a) === f(b);
}

export function isClose(a: string, b: string): boolean {
  const x = norm(a).replace(/ /g, ''), y = norm(b).replace(/ /g, '');
  if (y.length < 4 || Math.abs(x.length - y.length) > 1) return false;
  let i = 0;
  while (i < x.length && i < y.length && x[i] === y[i]) i++;
  let j = 0;
  while (j < x.length - i && j < y.length - i && x[x.length - 1 - j] === y[y.length - 1 - j]) j++;
  return Math.max(x.length, y.length) - i - j <= 1;
}
