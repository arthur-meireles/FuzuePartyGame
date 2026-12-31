import type { JSX } from 'preact';
import type { GameId } from '../../shared/types';
import { CREAM, INK } from './Mascot';

const s = { stroke: INK, 'stroke-width': 3, 'stroke-linejoin': 'round', 'stroke-linecap': 'round' } as const;
const none = { ...s, fill: 'none' } as const;

export type ToolIcon = 'pencil' | 'eraser' | 'bucket' | 'dropper' | 'line' | 'rect' | 'rectFill' | 'oval' | 'ovalFill' | 'undo' | 'redo' | 'clear';

/** Ferramentas desenhadas; `color` tinge as que usam a cor escolhida. */
export function Tool({ name, color }: { name: ToolIcon; color: string }) {
  const art: Record<ToolIcon, () => JSX.Element> = {
    pencil: () => <g transform="rotate(42 24 24)"><path d="M17 11h14v21l-7 13-7-13z" fill="#f7dfb4" {...s} /><path d="M17 11h14v21q-3.5-4-7 0-3.5-4-7 0z" fill="#f0b429" {...s} /><path d="M24 12v18" {...none} stroke="#c98d14" stroke-width="2" /><path d="M17 11V6q7-5 14 0v5z" fill="#ec8fa0" {...s} /><path d="M21.5 40h5L24 45z" fill={color} {...s} stroke-width="2" /></g>,
    eraser: () => <><path d="M6 42h36" {...none} /><g transform="rotate(-38 24 24)"><rect x="5" y="14" width="36" height="18" rx="5" fill="#ec8fa0" {...s} /><path d="M20 14h16q5 0 5 5v8q0 5-5 5H20z" fill="#3f7fbf" {...s} /><path d="M26 14v18M32 14v18" stroke={CREAM} stroke-width="2.5" /></g></>,
    bucket: () => <><g transform="rotate(24 21 25)"><path d="M8 15h26l-3 24q-10 5-20 0z" fill="#b4c3c9" {...s} /><path d="M12 21l2 15" {...none} stroke={CREAM} /><ellipse cx="21" cy="15" rx="13" ry="5" fill={color} {...s} /><path d="M8 15Q21-7 34 15" {...none} /></g><path d="M41 25q5 9 5 13a5 5 0 0 1-10 0q0-4 5-13z" fill={color} {...s} stroke-width="2.5" /></>,
    dropper: () => <g transform="rotate(42 24 24)"><path d="M20 20h8v17l-4 8-4-8z" fill={CREAM} {...s} /><path d="M20 30h8v7l-4 8-4-8z" fill={color} {...s} /><path d="M18 14V8q6-9 12 0v6z" fill="#d8352a" {...s} /><rect x="14" y="13" width="20" height="7" rx="3" fill="#8b62b3" {...s} /></g>,
    line: () => <><path d="M10 38L38 10" {...none} stroke-width="11" /><path d="M10 38L38 10" {...none} stroke={color} stroke-width="5.5" /></>,
    rect: () => <><rect x="8" y="11" width="32" height="26" rx="2" {...none} stroke-width="10" /><rect x="8" y="11" width="32" height="26" rx="2" {...none} stroke={color} stroke-width="4.5" /></>,
    rectFill: () => <rect x="6" y="9" width="36" height="30" rx="3" fill={color} {...s} />,
    oval: () => <><ellipse cx="24" cy="24" rx="17" ry="15" {...none} stroke-width="10" /><ellipse cx="24" cy="24" rx="17" ry="15" {...none} stroke={color} stroke-width="4.5" /></>,
    ovalFill: () => <ellipse cx="24" cy="24" rx="19" ry="17" fill={color} {...s} />,
    undo: () => <path d="M20 6v9c17 0 24 10 22 26-5-9-11-12-22-12v9L4 22z" fill="#8fcbe0" {...s} />,
    redo: () => <path d="M28 6v9C11 15 4 25 6 41c5-9 11-12 22-12v9l16-16z" fill="#8fcbe0" {...s} />,
    clear: () => <><path d="M11 16h26l-3 27H14z" fill="#e2402f" {...s} /><path d="M20 23l1 13M28 23l-1 13" {...none} stroke={CREAM} /><path d="M7 15q17-7 34-3M19 10q4-7 10-1" {...none} stroke-width="5" /></>,
  };
  return <svg viewBox="0 0 48 48" aria-hidden="true">{art[name]()}</svg>;
}

const GAME_ART: Record<GameId, () => JSX.Element> = {
  forca: () => <><path d="M24 38q-2 12 6 22M42 38q0 12-8 22" {...none} stroke-width="2.5" /><path d="M42 36l-4 5h8z" fill="#3f7fbf" {...s} /><ellipse cx="42" cy="21" rx="13" ry="16" fill="#3f7fbf" {...s} /><path d="M23 38l-4 5h8z" fill="#e2402f" {...s} /><ellipse cx="23" cy="22" rx="14" ry="17" fill="#e2402f" {...s} /><path d="M15 18q1-8 7-9" {...none} stroke={CREAM} /></>,
  stop: () => <><path d="M21 4h22l17 17v22L43 60H21L4 43V21z" fill="#e2402f" {...s} /><path d="M20 34V22a3.5 3.5 0 0 1 7 0v-5a3.5 3.5 0 0 1 7 0v3a3.5 3.5 0 0 1 7 0v5a3.5 3.5 0 0 1 7 0v13q0 14-14 14-9 0-13-8l-7-11q2-5 6-1z" fill={CREAM} {...s} /><path d="M27 22v9M34 20v11M41 24v8" {...none} stroke-width="2.5" /></>,
  rabisco: () => <><path d="M6 50q6-14 12-4t11-2 10 4 14-4" {...none} stroke="#e2402f" stroke-width="5" /><g transform="translate(14 -2) rotate(36 24 24)"><path d="M17 8h14v25l-7 13-7-13z" fill="#f7dfb4" {...s} /><path d="M17 8h14v25q-3.5-4-7 0-3.5-4-7 0z" fill="#f0b429" {...s} /><path d="M17 8V3q7-5 14 0v5z" fill="#ec8fa0" {...s} /><path d="M21.5 41h5L24 46z" fill={INK} {...s} /></g></>,
  impostor: () => <><path d="M4 20q28-14 56 0c2 18-6 28-16 28-6 0-8-8-12-8s-6 8-12 8C10 48 2 38 4 20z" fill="#4a3566" {...s} /><ellipse cx="20" cy="30" rx="8" ry="7" fill={CREAM} {...s} /><ellipse cx="44" cy="30" rx="8" ry="7" fill={CREAM} {...s} /><circle cx="23" cy="30" r="3.5" fill={INK} /><circle cx="47" cy="30" r="3.5" fill={INK} /></>,
  telefone: () => <><path d="M26 44q12 18 22-6" {...none} stroke-width="2.5" /><g transform="rotate(-18 18 28)"><path d="M6 14v28q12 7 24 0V14z" fill="#8fcbe0" {...s} /><path d="M6 24q12 7 24 0v9q-12 7-24 0z" fill="#e2402f" {...s} /><ellipse cx="18" cy="14" rx="12" ry="5" fill={CREAM} {...s} /></g><g transform="rotate(20 50 24)"><path d="M41 12v22q9 6 18 0V12z" fill="#f0b429" {...s} /><ellipse cx="50" cy="12" rx="9" ry="4" fill={CREAM} {...s} /></g></>,
  dedo: () => <><path d="M4 26q10-8 20-6l28-2a5.5 5.5 0 0 1 0 11H38q5 1 4 6 3 3 0 7 0 6-6 6H22Q10 50 4 46z" fill={CREAM} {...s} /><path d="M38 29H27M42 35H30M42 42H31" {...none} stroke-width="2.5" /><path d="M2 22h8v28H2z" fill="#e2402f" {...s} /></>,
};
export const GameArt = ({ id }: { id: GameId }) => <svg class="gameart" viewBox="0 0 64 64" aria-hidden="true">{GAME_ART[id]()}</svg>;
