import type { ComponentChildren } from 'preact';
import { useEffect, useState } from 'preact/hooks';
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

/** Despertador com perninhas; entra em pânico nos segundos finais. */
export function Clock({ endsAt, skew, onTick }: { endsAt: number; skew: number; onTick?: (n: number) => void }) {
  const n = useSeconds(endsAt, skew);
  useEffect(() => { onTick?.(n); }, [n]);
  return <div class={`clock ${n <= 10 ? 'panic' : ''}`} role="timer" aria-label={`${n} segundos`}>
    <svg viewBox="0 0 120 130" aria-hidden="true">
      <g fill="none" stroke={INK} stroke-width="6" stroke-linecap="round">
        <path d="M42 104q-4 10-12 16M78 104q4 10 12 16" /><path d="M20 122h12M88 122h12" stroke-width="9" />
        <path d="M60 18V8" /><path d="M50 6h20" stroke-width="8" />
      </g>
      <circle cx="28" cy="26" r="13" fill="#f0b429" stroke={INK} stroke-width="5" /><circle cx="92" cy="26" r="13" fill="#f0b429" stroke={INK} stroke-width="5" />
      <circle cx="60" cy="64" r="46" fill="#d8352a" stroke={INK} stroke-width="6" /><circle cx="60" cy="64" r="35" fill="#fff8e4" stroke={INK} stroke-width="4" />
    </svg>
    <b>{n}</b>
  </div>;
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
