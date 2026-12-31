import type { ComponentChildren } from 'preact';
import { useEffect, useRef, useState } from 'preact/hooks';
import type { PublicPlayer, RoomView } from '../../shared/types';
import { INK } from './Mascot';

export const byId = (r: RoomView, id: string | null | undefined): PublicPlayer | undefined => r.players.find((p) => p.id === id);
export const nameOf = (r: RoomView, id: string | null | undefined) => byId(r, id)?.name ?? 'Alguém';

export function useSeconds(endsAt: number, skew: number): number {
  const calc = () => Math.max(0, Math.ceil((endsAt - Date.now() - skew) / 1000));
  const [n, set] = useState(calc);
  useEffect(() => {
    set(calc());
    const t = setInterval(() => set(calc()), 200);
    return () => clearInterval(t);
  }, [endsAt, skew]);
  return n;
}

/** Fração do prazo que ainda resta. O total é o maior valor visto para este prazo. */
function useFraction(n: number, endsAt: number) {
  const seen = useRef({ endsAt, total: n });
  if (seen.current.endsAt !== endsAt) seen.current = { endsAt, total: n };
  seen.current.total = Math.max(seen.current.total, n, 1);
  return n / seen.current.total;
}
const heat = (f: number, n: number) => (n <= 10 ? '#d8352a' : f < 0.5 ? '#f0b429' : '#7aa63c');

/** Despertador vivo: o anel esvazia, os olhos seguem o tempo e ele entra em pânico no fim. */
export function Clock({ endsAt, skew, onTick }: { endsAt: number; skew: number; onTick?: (n: number, total: number) => void }) {
  const n = useSeconds(endsAt, skew), f = useFraction(n, endsAt), panic = n <= 10, ring = 2 * Math.PI * 47;
  useEffect(() => { onTick?.(n, f ? Math.round(n / f) : 0); }, [n, endsAt]);
  const look = (n % 4 < 2 ? -1 : 1) * 2.5;
  return <div class={`clock ${panic ? 'panic' : ''}`} role="timer" aria-label={`${n} segundos`}>
    <svg viewBox="0 0 160 168" aria-hidden="true">
      <g fill="none" stroke={INK} stroke-width="7" stroke-linecap="round"><path d="M56 128q-2 16-12 24M104 128q2 16 12 24" />
        <path d={panic ? 'M24 74Q4 62 10 42M136 74q20-12 14-32' : 'M24 84Q4 88 8 106M136 84q20 4 16 22'} /></g>
      <path d="M50 148q-24-4-26 10 0 5 6 5h22q7-7-2-15zM110 148q24-4 26 10 0 5-6 5h-22q-7-7 2-15z" fill="#8a5a3b" stroke={INK} stroke-width="5" stroke-linejoin="round" />
      {[[panic ? 11 : 8, panic ? 36 : 110], [panic ? 149 : 152, panic ? 36 : 110]].map(([x, y]) => <circle key={x} cx={x} cy={y} r="8" fill="#fff8e4" stroke={INK} stroke-width="4.5" />)}
      <path d="M80 26V12" stroke={INK} stroke-width="7" /><path d="M70 10h20" stroke={INK} stroke-width="11" stroke-linecap="round" />
      <path d="M26 44Q14 20 36 12q20-6 26 14zM134 44q12-24-10-32-20-6-26 14z" fill="#f0b429" stroke={INK} stroke-width="5" stroke-linejoin="round" />
      <path d="M30 28q2-8 10-9M108 20q8-2 13 3" stroke="#fff3d2" stroke-width="4" stroke-linecap="round" fill="none" />
      <circle cx="80" cy="82" r="60" fill="#c62f25" stroke={INK} stroke-width="6" />
      <path d="M32 62q8-22 28-30" stroke="#f08a7c" stroke-width="6" stroke-linecap="round" fill="none" />
      <circle cx="80" cy="82" r="47" fill="#fff8e4" stroke={INK} stroke-width="15" />
      <circle cx="80" cy="82" r="47" fill="none" stroke="#6d5a4c" stroke-width="8" />
      <circle cx="80" cy="82" r="47" fill="none" stroke={heat(f, n)} stroke-width="8" stroke-dasharray={`${ring * f} ${ring}`} transform="rotate(-90 80 82)" />
      {[66, 94].map((x) => <g key={x}><ellipse cx={x} cy="66" rx={panic ? 9 : 7} ry={panic ? 12 : 10} fill="#fff" stroke={INK} stroke-width="3" /><ellipse cx={x + look} cy="68" rx={panic ? 3 : 4} ry={panic ? 4 : 6} fill={INK} /></g>)}
    </svg>
    <b class={n > 99 ? 'long' : ''}>{n}</b>
  </div>;
}

/** Versão de bolso, para o cabeçalho do celular. */
export function MiniClock({ endsAt, skew }: { endsAt: number; skew: number }) {
  const n = useSeconds(endsAt, skew), f = useFraction(n, endsAt), ring = 2 * Math.PI * 17;
  return <span class={`miniclock ${n <= 10 ? 'panic' : ''}`} role="timer" aria-label={`${n} segundos`}>
    <svg viewBox="0 0 48 54" aria-hidden="true"><path d="M24 10V4M18 4h12M39 14l4-4" stroke={INK} stroke-width="5" stroke-linecap="round" />
      <circle cx="24" cy="31" r="17" fill="#fff8e4" stroke={INK} stroke-width="11" /><circle cx="24" cy="31" r="17" fill="none" stroke="#6d5a4c" stroke-width="5" />
      <circle cx="24" cy="31" r="17" fill="none" stroke={heat(f, n)} stroke-width="5" stroke-dasharray={`${ring * f} ${ring}`} transform="rotate(-90 24 31)" /></svg>
    <b>{n}</b></span>;
}

/** Letreiro com letras tortas e contorno grosso. */
export function Lettering({ text, class: cls = '', colors = ['#f0b429'] }: { text: string; class?: string; colors?: string[] }) {
  const chars = Array.from(text), mid = (chars.length - 1) / 2;
  return <span class={`lettering ${cls}`} role="img" aria-label={text}>
    {chars.map((c, i) => c === ' ' ? <i key={i} class="gap" /> : (
      <span key={i} aria-hidden="true" data-c={c} style={{
        color: colors[i % colors.length],
        transform: `translateY(${(Math.abs(i - mid) / Math.max(1, mid)) ** 2 * 0.16}em) rotate(${((i - mid) / Math.max(1, mid)) * 9}deg)`,
      }}>{c}</span>
    ))}
  </span>;
}

export function Ribbon({ children, class: cls = '' }: { children: ComponentChildren; class?: string }) {
  return <div class={`ribbon ${cls}`}><span>{children}</span></div>;
}

export const Star = ({ on = true }: { on?: boolean }) => (
  <svg class="star" viewBox="0 0 40 40" aria-hidden="true"><path d="M20 4l5 11 12 1-9 8 3 12-11-6-11 6 3-12-9-8 12-1z" fill={on ? '#f0b429' : '#d9c79c'} stroke={INK} stroke-width="3" stroke-linejoin="round" /></svg>
);

/** Abertura em íris, como nos curtas antigos. Troque a `key` para repetir. */
export const Iris = () => <div class="iris" aria-hidden="true"><i /></div>;

export function reducedMotion() {
  return typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;
}
