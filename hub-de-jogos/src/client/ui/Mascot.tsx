import type { ComponentChildren } from 'preact';
import type { AvatarId } from '../../shared/types';

export const INK = '#1d1512', CREAM = '#fff8e4';

export const LOOK: Record<AvatarId, { name: string; color: string; dark: string; shoe: string }> = {
  tomate: { name: 'Tomate', color: '#e2402f', dark: '#b32a20', shoe: '#7aa63c' },
  abacaxi: { name: 'Abacaxi', color: '#f5bd35', dark: '#cf8f1b', shoe: '#8a5a3b' },
  cacto: { name: 'Cacto', color: '#79ab44', dark: '#557d2c', shoe: '#c9682f' },
  nuvem: { name: 'Nuvem', color: '#8fcbe0', dark: '#5fa3bd', shoe: '#3f6fa8' },
  cogumelo: { name: 'Cogumelo', color: '#a57fd0', dark: '#7d57aa', shoe: '#8a5a3b' },
  radio: { name: 'Rádio', color: '#2fa597', dark: '#1f7a70', shoe: '#d8352a' },
  estrela: { name: 'Estrela', color: '#f08336', dark: '#c96020', shoe: '#7d5ba6' },
  flor: { name: 'Flor', color: '#f093a7', dark: '#cf6a83', shoe: '#7aa63c' },
};

export type Mood = 'feliz' | 'triste' | 'uau' | 'esperto';
export type Pose = 'parado' | 'aceno' | 'festa' | 'cintura' | 'caido';

const line = { fill: 'none', stroke: INK, 'stroke-width': 5, 'stroke-linecap': 'round', 'stroke-linejoin': 'round' } as const;
const body = { stroke: INK, 'stroke-width': 6, 'stroke-linejoin': 'round' } as const;

function Head({ kind }: { kind: AvatarId }) {
  const { color, dark } = LOOK[kind];
  const c = { fill: color, ...body };
  switch (kind) {
    case 'tomate': return <>
      <path d="M100 42C60 30 36 58 38 98c2 38 30 58 62 58s60-20 62-58c2-40-22-68-62-56z" {...c} />
      <path d="M150 88c4 30-12 52-36 60" {...line} stroke={dark} stroke-width={8} />
      <path d="M100 44c-14-2-28-14-34-6 4 10 14 14 20 14-4 6-2 12 2 14 8-2 10-8 12-14 4 6 8 12 16 12 4-6 2-10-2-14 10 2 18-4 20-12-10-8-20 6-34 6z" fill="#7aa63c" {...body} stroke-width={5} />
      <path d="M100 44c0-10 4-16 12-20" {...line} stroke-width={7} />
    </>;
    case 'abacaxi': return <>
      <path d="M100 46C92 30 70 26 62 10c14 0 20 6 24 12C86 10 92 2 100-4c8 6 14 14 14 26 4-6 10-12 24-12-8 16-30 20-38 36z" fill="#6f9c3a" {...body} stroke-width={5} />
      <rect x="46" y="40" width="108" height="118" rx="52" {...c} />
      <path d="M60 60l80 80M48 86l58 68M88 42l64 62M140 60l-80 80M152 86l-58 68M112 42L48 104" fill="none" stroke={dark} stroke-width={3.5} />
    </>;
    case 'cacto': return <>
      <rect x="48" y="34" width="104" height="124" rx="50" {...c} />
      <path d="M72 46v10M100 40v12M128 46v10M62 126v12M138 126v12M100 142v10" {...line} stroke={dark} />
      <path d="M100 38c-16 2-22-8-16-14 2-8 12-8 16-2 4-6 14-6 16 2 6 6 0 16-16 14z" fill="#ec8fa0" {...body} stroke-width={4.5} />
      <circle cx="100" cy="27" r="5" fill="#f5bd35" stroke={INK} stroke-width="3" />
    </>;
    case 'nuvem': return <>
      <path d="M58 152c-26 2-38-22-24-40-12-22 6-42 26-38 6-28 46-36 62-14 22-8 44 10 38 34 18 14 10 44-14 46-8 20-34 22-46 12-12 10-32 10-42 0z" {...c} />
      <path d="M50 88c4-6 10-8 16-6M120 72c6-4 12-4 18 0" {...line} stroke={CREAM} />
    </>;
    case 'cogumelo': return <>
      <path d="M66 88h68c4 26 8 44 4 58-4 14-72 14-76 0-4-14 0-32 4-58z" fill="#f6e3bd" {...body} />
      <path d="M100 18C52 18 24 52 26 80c1 14 38 16 74 16s73-2 74-16c2-28-26-62-74-62z" {...c} />
      <circle cx="66" cy="54" r="11" fill={CREAM} /><circle cx="112" cy="40" r="13" fill={CREAM} /><circle cx="146" cy="70" r="9" fill={CREAM} />
    </>;
    case 'radio': return <>
      <path d="M128 46l22-42" {...line} stroke-width={6} /><circle cx="151" cy="3" r="7" fill="#d8352a" {...body} stroke-width={4} />
      <rect x="36" y="44" width="128" height="112" rx="26" {...c} />
      <rect x="54" y="54" width="92" height="13" rx="6" fill={CREAM} stroke={INK} stroke-width="4" />
      <path d="M118 52v17" stroke="#d8352a" stroke-width="5" />
      <path d="M50 134h14M50 142h14M136 134h14M136 142h14" {...line} stroke={dark} />
    </>;
    case 'estrela': return <>
      <path d="M100 22l22 48 52 6-38 36 10 50-46-24-46 24 10-50-38-36 52-6z" fill={color} stroke={INK} stroke-width="24" stroke-linejoin="round" />
      <path d="M100 22l22 48 52 6-38 36 10 50-46-24-46 24 10-50-38-36 52-6z" fill={color} stroke={color} stroke-width="12" stroke-linejoin="round" />
      <path d="M90 34l8-14M46 80l-10-2" {...line} stroke={CREAM} />
    </>;
    case 'flor': return <>
      {[0, 45, 90, 135, 180, 225, 270, 315].map((a) => (
        <ellipse key={a} cx="100" cy="46" rx="24" ry="27" {...c} transform={`rotate(${a} 100 97)`} />
      ))}
      <circle cx="100" cy="97" r="45" fill="#f8cf62" {...body} />
    </>;
  }
}

const FACE_Y: Record<AvatarId, number> = { tomate: 98, abacaxi: 96, cacto: 94, nuvem: 108, cogumelo: 116, radio: 98, estrela: 98, flor: 90 };

function Eye({ x, mood, lid }: { x: number; mood: Mood; lid: string }) {
  return <g>
    <ellipse cx={x} cy="0" rx="13" ry="19" fill={CREAM} stroke={INK} stroke-width="4.5" />
    {/* Olho de torta: a fatia que falta na pupila é a marca do estilo. */}
    <ellipse cx={x + 1} cy="4" rx="7.5" ry="11.5" fill={INK} />
    <path d={`M${x + 1} 4L${x + 12} -5L${x + 10} 4z`} fill={CREAM} />
    {mood === 'esperto' && <path d={`M${x - 13} -3a13 19 0 0 1 26 0z`} fill={lid} stroke={INK} stroke-width="4.5" stroke-linejoin="round" />}
  </g>;
}

function Face({ kind, mood }: { kind: AvatarId; mood: Mood }) {
  const lid = kind === 'cogumelo' ? '#dfc08c' : kind === 'flor' ? '#e0ac35' : LOOK[kind].dark;
  return <g transform={`translate(100 ${FACE_Y[kind]}) scale(${kind === 'cogumelo' || kind === 'flor' ? 0.84 : 1})`}>
    <g class="blink"><Eye x={-15} mood={mood} lid={lid} /><Eye x={15} mood={mood} lid={lid} /></g>
    {mood === 'triste' && <path d="M-32 -24l16-8M32 -24l-16-8" {...line} />}
    <ellipse cx="0" cy="17" rx="7" ry="5" fill={INK} />
    <circle cx="-34" cy="22" r="7" fill="#e2402f" opacity=".35" /><circle cx="34" cy="22" r="7" fill="#e2402f" opacity=".35" />
    {mood === 'feliz' && <>
      <path d="M-25 23q25 12 50 0q-3 27-25 27t-25-27z" fill="#6b1512" stroke={INK} stroke-width="4.5" stroke-linejoin="round" />
      <path d="M-12 45q12-11 24 0q-12 9-24 0z" fill="#ec6a6a" />
    </>}
    {mood === 'esperto' && <path d="M-20 31q22 14 38-8M18 23l6-3" {...line} />}
    {mood === 'uau' && <ellipse cx="0" cy="36" rx="9" ry="12" fill="#6b1512" stroke={INK} stroke-width="4.5" />}
    {mood === 'triste' && <>
      <path d="M-18 44q18-18 36 0" {...line} />
      <path d="M31 14c6 9 7 15 0 15s-6-6 0-15z" fill="#8fcbe0" stroke={INK} stroke-width="3" />
    </>}
  </g>;
}

type P = [cx: number, cy: number, x: number, y: number];
/** Braço direito em dois quadros; o esquerdo é espelhado. */
const ARMS: Record<Pose, { r: [P, P]; l: [P, P] }> = {
  parado: { r: [[186, 122, 176, 158], [192, 130, 172, 164]], l: [[186, 122, 176, 158], [192, 130, 172, 164]] },
  aceno: { r: [[194, 116, 172, 50], [184, 108, 194, 58]], l: [[190, 122, 168, 152], [194, 126, 166, 154]] },
  festa: { r: [[196, 112, 178, 44], [186, 100, 192, 56]], l: [[186, 100, 192, 56], [196, 112, 178, 44]] },
  cintura: { r: [[206, 122, 154, 148], [202, 126, 154, 150]], l: [[206, 122, 154, 148], [202, 126, 154, 150]] },
  caido: { r: [[176, 150, 160, 196], [180, 152, 164, 194]], l: [[176, 150, 160, 196], [180, 152, 164, 194]] },
};

function Arm({ p: [a, b], still }: { p: [P, P]; still?: boolean }) {
  const d = ([cx, cy, x, y]: P) => `M132 118Q${cx} ${cy} ${x} ${y}`;
  const dur = '0.9s';
  return <>
    <path d={d(a)} {...line} stroke-width={9}>
      {!still && <animate attributeName="d" values={`${d(a)};${d(b)};${d(a)}`} dur={dur} repeatCount="indefinite" />}
    </path>
    <g transform={`translate(${a[2]} ${a[3]})`}>
      {!still && <animateTransform attributeName="transform" type="translate" values={`${a[2]} ${a[3]};${b[2]} ${b[3]};${a[2]} ${a[3]}`} dur={dur} repeatCount="indefinite" />}
      <Glove up={a[3] < 100} />
    </g>
  </>;
}

function Glove({ up }: { up: boolean }) {
  return <g transform={up ? '' : 'rotate(180)'} fill={CREAM} stroke={INK} stroke-width="4.5" stroke-linejoin="round">
    <path d="M-9 8C-20 6-22-4-16-6c4-1 5 2 6 4-3-12-2-20 4-20 5 0 5 6 5 10 1-8 4-12 8-10 5 2 3 9 2 13 3-5 8-6 9-1 2 8-4 20-14 20-6 0-10 0-13-2z" />
    <path d="M-7 13h16" stroke-width="8" stroke-linecap="round" /><path d="M-6 13h14" stroke={CREAM} stroke-width="2.5" stroke-linecap="round" />
  </g>;
}

export function Mascot({ kind, mood = 'feliz', pose = 'parado', still, bust, class: cls = '' }: {
  kind: AvatarId; mood?: Mood; pose?: Pose; still?: boolean; bust?: boolean; class?: string;
}) {
  const calm = still || document.documentElement.classList.contains('leve');
  const head: ComponentChildren = <><Head kind={kind} /><Face kind={kind} mood={mood} /></>;
  if (bust) return <svg class={`mascot ${cls}`} viewBox="18 -12 164 176" aria-hidden="true">{head}</svg>;
  const { shoe } = LOOK[kind];
  return <svg class={`mascot ${calm ? '' : 'alive'} ${cls}`} viewBox="-6 -14 212 252" aria-hidden="true">
    <ellipse cx="100" cy="230" rx="66" ry="7" fill={INK} opacity=".25" />
    {[1, -1].map((s) => (
      <g key={s} transform={s < 0 ? 'translate(200 0) scale(-1 1)' : ''}>
        <path d="M116 146q8 34 4 66" {...line} stroke-width={9} />
        <path d="M112 206c14-8 40-2 42 14 1 8-6 9-14 9h-22c-10 0-14-14-6-23z" fill={shoe} {...body} stroke-width={5} />
      </g>
    ))}
    <g class="bob">
      <Arm p={ARMS[pose].r} still={calm} />
      <g transform="translate(200 0) scale(-1 1)"><Arm p={ARMS[pose].l} still={calm} /></g>
      {head}
    </g>
  </svg>;
}
