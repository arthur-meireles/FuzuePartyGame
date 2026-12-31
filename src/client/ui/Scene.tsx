import type { GameId } from '../../shared/types';
import { INK } from './Mascot';

const S = { stroke: INK, 'stroke-width': 6, 'stroke-linejoin': 'round', 'stroke-linecap': 'round' } as const;

const Rays = ({ x, y, c, o = 0.5 }: { x: number; y: number; c: string; o?: number }) => (
  <g class="rays" style={{ transformOrigin: `${x}px ${y}px` }} opacity={o}>
    {Array.from({ length: 16 }, (_, i) => <path key={i} d={`M${x} ${y}l-150 -1500h300z`} fill={c} transform={`rotate(${i * 22.5} ${x} ${y})`} />)}
  </g>
);

const Cloud = ({ x, y, s = 1, c = '#fff3d6' }: { x: number; y: number; s?: number; c?: string }) => (
  <path transform={`translate(${x} ${y}) scale(${s})`} d="M20 70c-26 0-26-34 0-36C22 6 62-4 78 18c18-14 48-4 48 18 28-2 32 34 4 34z" fill={c} opacity=".85" />
);

const Boards = ({ c, d }: { c: string; d: string }) => <>
  <path d="M-10 720h1620v200H-10z" fill={c} {...S} />
  <path d="M0 768h1600M0 826h1600M180 720l-60 180M480 720l-24 180M800 720v180M1120 720l24 180M1420 720l60 180" stroke={d} stroke-width="5" fill="none" />
</>;

function Palco() {
  return <>
    <rect width="1600" height="900" fill="#f2c057" /><Rays x={800} y={430} c="#f8dc92" o={0.8} />
    <Boards c="#b9713a" d="#8d5228" />
    {[0, 1].map((m) => <g key={m} transform={m ? 'translate(1600 0) scale(-1 1)' : ''}>
      <path d="M-20-20h270c-10 210-40 330-130 420 20 120 10 220-10 350H-20z" fill="#c42f27" {...S} />
      <path d="M60 0c0 220-20 330-50 420M130 0c0 200-20 320-70 410M195 0c-4 180-34 290-86 380M50 440c12 90 10 190 0 300" stroke="#8e1d1b" stroke-width="12" fill="none" />
      <path d="M-20 410c50 14 110 8 146-16" stroke="#f0b429" stroke-width="20" fill="none" /><path d="M104 418q18 40 0 74q-18-34 0-74z" fill="#f0b429" {...S} />
    </g>)}
    <path d="M-20-20h1640v64q-68 70-136 0q-68 70-137 0q-68 70-137 0q-68 70-137 0q-68 70-137 0q-68 70-137 0q-68 70-137 0q-68 70-137 0q-68 70-137 0q-68 70-137 0q-68 70-137 0q-68 70-137 0z" fill="#d8352a" {...S} />
    <path d="M-20 52q68 70 137 0t0 0" fill="none" />
  </>;
}

function Deserto() {
  return <>
    <rect width="1600" height="900" fill="#f0a35a" /><Rays x={1180} y={360} c="#f7c67e" o={0.7} />
    <circle cx="1180" cy="360" r="110" fill="#f7dd8d" {...S} />
    <Cloud x={180} y={150} s={1.6} /><Cloud x={760} y={90} s={1.2} />
    <path d="M-20 640l130-210h170l60 120 90-60h150l110 150h920v300H-20z" fill="#cf6f47" opacity=".9" />
    <path d="M-20 700q260-90 560-30t560-10t520 20v240H-20z" fill="#e8b56b" {...S} />
    <path d="M-20 800q400-60 800-10t840-20v160H-20z" fill="#d99c50" />
    {[[1450, 560, 1], [90, 590, 0.8]].map(([x, y, s], i) => <g key={i} transform={`translate(${x} ${y}) scale(${s})`}>
      <path d="M-22 160V20q0-34 22-34t22 34v50h18V40q0-16 14-16t14 16v44q0 24-24 24H22v52z" fill="#6f9c3a" {...S} />
    </g>)}
  </>;
}

function Cidade() {
  const B = ({ x, w, h, c }: { x: number; w: number; h: number; c: string }) => <g>
    <path d={`M${x} 740v-${h}q${w / 2} -26 ${w} 0v${h}z`} fill={c} {...S} />
    {Array.from({ length: Math.floor(h / 90) }, (_, r) => [0.18, 0.58].map((f) => <rect key={`${r}${f}`} x={x + w * f} y={740 - h + 34 + r * 88} width={w * 0.24} height="44" rx="8" fill="#fbe6a2" stroke={INK} stroke-width="4" />))}
  </g>;
  return <>
    <rect width="1600" height="900" fill="#7cc6d6" /><Rays x={800} y={760} c="#a6dbe3" o={0.7} />
    <Cloud x={240} y={90} s={1.4} /><Cloud x={1080} y={60} s={1.7} />
    <B x={-30} w={190} h={430} c="#e07a5f" /><B x={175} w={150} h={300} c="#f0b429" /><B x={340} w={180} h={390} c="#7aa63c" />
    <B x={1080} w={170} h={340} c="#ec8fa0" /><B x={1265} w={150} h={460} c="#8b62b3" /><B x={1430} w={200} h={330} c="#e98a45" />
    <path d="M-10 730h1620v200H-10z" fill="#6d6a75" {...S} /><path d="M40 820h160M340 820h160M640 820h160M940 820h160M1240 820h160M1540 820h160" stroke="#f7dd8d" stroke-width="14" />
  </>;
}

function Atelie() {
  return <>
    <rect width="1600" height="900" fill="#86bfa0" />
    {Array.from({ length: 14 }, (_, i) => <path key={i} d={`M${i * 124} 0v730`} stroke="#77b092" stroke-width="44" />)}
    <Boards c="#c98a4f" d="#a36a35" />
    {[['#d8352a', 40, 130], ['#f0b429', 120, 90], ['#3f7fbf', 60, 330], ['#ec8fa0', 1500, 120]].map(([c, x, y], i) => (
      <path key={i} transform={`translate(${x} ${y})`} d="M0 20q-6-30 20-26q20-20 36 2q30 0 20 26q14 26-16 28q-6 34-16 4q-18 14-24-8q-24-4-20-26z" fill={c as string} opacity=".8" />
    ))}
  </>;
}

function Beco() {
  return <>
    <rect width="1600" height="900" fill="#4a3a6b" /><Rays x={1240} y={200} c="#5d4a82" o={0.7} />
    <circle cx="1240" cy="200" r="92" fill="#f7e7b0" {...S} /><circle cx="1212" cy="180" r="16" fill="#e6cf8a" /><circle cx="1266" cy="226" r="22" fill="#e6cf8a" />
    <path d="M-20 740V330l130-70 120 70v90h170V260h190v160h120V350l110-60 110 60v390zM1080 740V420h150v-90h170v90h220v320z" fill="#33284d" {...S} />
    {[[70, 380], [470, 320], [560, 420], [1290, 390], [900, 420]].map(([x, y], i) => <rect key={i} x={x} y={y} width="42" height="56" rx="8" fill="#f0b429" stroke={INK} stroke-width="5" />)}
    <path d="M-10 720h1620v200H-10z" fill="#574a63" {...S} />
    <path d="M1500 760V330q0-50-50-50" stroke={INK} stroke-width="18" fill="none" /><path d="M1420 280h60l16 54h-92z" fill="#f0b429" {...S} /><path d="M1404 334h92l130 420h-350z" fill="#f7dd8d" opacity=".22" />
    <g class="fog"><Cloud x={100} y={640} s={2.4} c="#8b7bab" /><Cloud x={620} y={680} s={2.8} c="#8b7bab" /><Cloud x={1060} y={650} s={2.2} c="#8b7bab" /></g>
  </>;
}

function Colina() {
  return <>
    <rect width="1600" height="900" fill="#f7b7a3" /><Rays x={800} y={620} c="#fbd0bd" o={0.8} />
    <Cloud x={120} y={110} s={1.7} /><Cloud x={1180} y={80} s={1.5} /><Cloud x={690} y={200} s={1} />
    <path d="M-20 600q300-150 640-40t620-30t400 10v400H-20z" fill="#9ec77f" {...S} /><path d="M-20 720q420-90 820 0t840-20v240H-20z" fill="#7aa63c" {...S} />
    <path d="M60 190q340 130 720 0t780 0M60 240q340 130 720 0t780 0" stroke={INK} stroke-width="6" fill="none" />
    {[60, 780, 1540].map((x) => <path key={x} d={`M${x} 720V130M${x - 60} 190h120M${x - 60} 240h120`} stroke="#7a4a28" stroke-width="18" fill="none" stroke-linecap="round" />)}
  </>;
}

function Auditorio() {
  return <>
    <rect width="1600" height="900" fill="#c9476b" /><Rays x={800} y={420} c="#de6a88" o={0.8} />
    <Boards c="#6b4a8f" d="#523672" />
    <path d="M-20-20h1640v70q-820 90-1640 0z" fill="#3b2a5c" {...S} />
    {Array.from({ length: 15 }, (_, i) => <circle key={i} cx={50 + i * 107} cy={82 - Math.abs(i - 7) * 4} r="17" fill={i % 2 ? '#f7dd8d' : '#f0b429'} {...S} />)}
    {[[-20, 60], [1620, -60]].map(([x, d]) => <path key={x} d={`M${x} 200l${d} 40v480l${-d} 40z`} fill="#3b2a5c" {...S} />)}
  </>;
}

const SCENES: Record<GameId | 'palco', () => preact.JSX.Element> = { palco: Palco, forca: Deserto, stop: Cidade, rabisco: Atelie, impostor: Beco, telefone: Colina, dedo: Auditorio };

export function Scene({ name }: { name: GameId | 'palco' }) {
  const Art = SCENES[name];
  return <div class="scene" aria-hidden="true">
    <svg viewBox="0 0 1600 900" preserveAspectRatio="xMidYMax slice"><Art /></svg>
    <div class="vignette" />
  </div>;
}
/** Grão e tremida de película, por cima de tudo. */
export const Film = () => <div class="film" aria-hidden="true" />;
