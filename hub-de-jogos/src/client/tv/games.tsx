import { useEffect, useRef, useState } from 'preact/hooks';
import type { ForcaView, ImpostorView, RabiscoView, RoomView, StopView } from '../../shared/types';
import type { Session } from '../net';
import { byId, Lettering, nameOf, Ribbon } from '../ui/common';
import { CREAM, INK, LOOK, Mascot } from '../ui/Mascot';
import { paintStroke, repaint } from '../ui/paint';

const Face = ({ room, id, mood }: { room: RoomView; id: string; mood?: 'feliz' | 'triste' | 'uau' | 'esperto' }) => {
  const p = byId(room, id);
  return p ? <Mascot bust kind={p.avatar} mood={mood} /> : null;
};
const tint = (room: RoomView, id: string) => { const p = byId(room, id); return p ? LOOK[p.avatar].color : '#d9c79c'; };

// ---------- Forca ----------

/** O boneco é montado em sete erros; o último troca a cara dele. */
function Gallows({ n, saved }: { n: number; saved: boolean }) {
  const l = { fill: 'none', stroke: INK, 'stroke-width': 10, 'stroke-linecap': 'round' } as const;
  const wood = { fill: '#a8622f', stroke: INK, 'stroke-width': 6, 'stroke-linejoin': 'round' } as const;
  const glove = { fill: CREAM, stroke: INK, 'stroke-width': 5 } as const;
  return <svg class="gallows" viewBox="0 0 360 440" aria-hidden="true">
    <path d="M20 400h320v26H20z" {...wood} /><path d="M62 400V30h26v370z" {...wood} /><path d="M50 24h210v26H50z" {...wood} /><path d="M88 110l62-60h24l-86 86z" {...wood} />
    <path d="M230 50q6 14 0 34" stroke="#e8cf95" stroke-width="9" fill="none" /><path d="M230 50q6 14 0 34" stroke={INK} stroke-width="2" stroke-dasharray="3 7" fill="none" />
    <g class={n >= 1 ? 'swing' : ''}>
      {n >= 6 && <><path d="M244 262q22 34 8 78" {...l} /><path d="M246 334c14-8 38-2 38 12 0 8-6 9-14 9h-18c-12 0-12-15-6-21z" fill="#8a5a3b" stroke={INK} stroke-width="5" /></>}
      {n >= 5 && <><path d="M216 262q-22 34-8 78" {...l} /><path d="M214 334c-14-8-38-2-38 12 0 8 6 9 14 9h18c12 0 12-15 6-21z" fill="#8a5a3b" stroke={INK} stroke-width="5" /></>}
      {n >= 4 && <><path d="M254 206q44 2 42 52" {...l} /><circle cx="296" cy="264" r="13" {...glove} /></>}
      {n >= 3 && <><path d="M206 206q-44 2-42 52" {...l} /><circle cx="164" cy="264" r="13" {...glove} /></>}
      {n >= 2 && <><path d="M230 176c-30 0-34 40-32 66 2 30 62 30 64 0 2-26-2-66-32-66z" fill="#d8352a" stroke={INK} stroke-width="6" /><circle cx="230" cy="208" r="5" fill={CREAM} /><circle cx="230" cy="232" r="5" fill={CREAM} /></>}
      {n >= 1 && <g transform="translate(230 134)">
        <path d="M-24-44h48l-4-30h-40z" fill="#3f6fa8" stroke={INK} stroke-width="5" /><path d="M-38-42h76" stroke={INK} stroke-width="9" stroke-linecap="round" />
        <circle r="46" fill={CREAM} stroke={INK} stroke-width="6" />
        {n >= 7
          ? <path d="M-24-16l16 18M-8-16l-16 18M8-16l16 18M24-16l-16 18" stroke={INK} stroke-width="6" stroke-linecap="round" />
          : [-14, 14].map((x) => <g key={x}><ellipse cx={x} cy="-6" rx="9" ry="14" fill={INK} /><path d={`M${x} -4l12-9-2 9z`} fill={CREAM} /></g>)}
        <circle cy="10" r="5" fill="#d8352a" />
        <path d={saved ? 'M-18 18q18 20 36 0' : n >= 7 ? 'M-16 28q16-12 32 0' : n >= 4 ? 'M-14 26q4-8 9 0t9 0t9 0' : 'M-12 24h24'} fill="none" stroke={INK} stroke-width="5" stroke-linecap="round" />
      </g>}
    </g>
  </svg>;
}

export function ForcaTv({ g, room }: { g: ForcaView; room: RoomView }) {
  // Agrupa por palavra para nunca quebrar no meio.
  const words: ForcaView['cells'][] = [[]];
  for (const c of g.cells) if (c.ch === ' ') words.push([]); else words[words.length - 1].push(c);
  const longest = Math.max(...words.map((w) => w.length));
  const lines = words.length > 2 || g.cells.length > 14 ? 2 : 1;
  const size = Math.min(lines > 1 ? 9 : 11, 88 / ((lines > 1 ? Math.max(longest, g.cells.length * 0.62) : g.cells.length) * 1.16));
  const l = g.last;
  return <div class="forca">
    <Gallows n={g.errors} saved={g.solved} />
    <div class="side">
      <Ribbon class="cat">{g.category}</Ribbon>
      <div class="word" style={{ fontSize: `${size}rem` }}>
        {words.map((w, i) => <span key={i}>{w.map((c, j) => <b key={j} class={`${c.ch ? 'on' : ''} ${c.missed ? 'missed' : ''}`}><u>{c.ch ?? ''}</u></b>)}</span>)}
      </div>
      <div class="keys">{[...'ABCDEFGHIJKLMNOPQRSTUVWXYZ'].map((k) => {
        const u = g.used.find((x) => x.l === k);
        return <i key={k} class={u ? (u.ok ? 'ok' : 'no') : ''}>{k}</i>;
      })}</div>
      <p class="say" key={`${l?.seq}${g.phase}`}>
        {g.phase === 'end'
          ? (g.solved ? <><b>{nameOf(room, l?.pid)}</b> matou a charada! +{l?.gain}</> : <>Deu ruim! O boneco não resistiu.</>)
          : l
            ? l.kind === 'timeout' ? <><b>{nameOf(room, l.pid)}</b> dormiu no ponto!</>
              : l.kind === 'solve' ? <><b>{nameOf(room, l.pid)}</b> chutou “{l.text}” e errou</>
              : l.ok ? <><b>{nameOf(room, l.pid)}</b> achou o {l.text}! +{l.gain}</> : <>Não tem {l.text}, <b>{nameOf(room, l.pid)}</b>!</>
            : <>Vez de <b>{nameOf(room, g.turn)}</b></>}
      </p>
    </div>
  </div>;
}

// ---------- Stop ----------

function Reel({ letter }: { letter: string }) {
  const [c, set] = useState('A');
  useEffect(() => {
    const t0 = Date.now();
    const t = setInterval(() => {
      const done = Date.now() - t0 > 3000;
      set(done ? letter : 'ABCDEFGIJLMNOPRSTUV'[Math.floor(Math.random() * 19)]);
      if (done) clearInterval(t);
    }, 90);
    return () => clearInterval(t);
  }, [letter]);
  return <div class="reel"><b>{c}</b></div>;
}

export function StopTv({ g, room }: { g: StopView; room: RoomView }) {
  if (g.phase === 'draw') return <div class="stop center"><p class="say">A letra é…</p><Reel letter={g.letter} /></div>;
  if (g.phase === 'write') return <div class="stop write">
    <div class="reel"><b>{g.letter}</b></div>
    <div class="paper cats">
      <h2>{g.stoppedBy ? `${nameOf(room, g.stoppedBy)} gritou STOP!` : 'Preencham no celular'}</h2>
      <ul>{g.cats.map((c) => <li key={c}>{c}</li>)}</ul>
    </div>
    <div class="paper prog">
      {room.players.filter((p) => p.id in g.filled).map((p) => <div key={p.id}><Face room={room} id={p.id} /><span><i style={{ width: `${(g.filled[p.id] / g.cats.length) * 100}%`, background: LOOK[p.avatar].color }} /></span><b>{g.filled[p.id]}/{g.cats.length}</b></div>)}
    </div>
    {g.stoppedBy && <div class="splash stay"><Lettering text="STOP!" class="logo" colors={['#e2402f']} /></div>}
  </div>;
  if (g.review) return <div class="stop review">
    <h2 class="head"><Ribbon class="cat">{g.cats[g.review.cat]} com {g.letter}</Ribbon></h2>
    <div class="answers">{g.review.answers.map((a) => <div key={a.pid} class={`paper ans ${a.points ? '' : 'bad'}`} style={{ borderTopColor: tint(room, a.pid) }}>
      <Face room={room} id={a.pid} mood={a.points ? 'feliz' : 'triste'} />
      <div><span>{nameOf(room, a.pid)}</span><strong>{a.text || '—'}</strong></div>
      <b>{a.points ? `+${a.points}` : '0'}</b>
      {a.votes > 0 && <em>{a.votes} {a.votes > 1 ? 'contestaram' : 'contestou'}</em>}
    </div>)}</div>
    <p class="say">Não vale? Conteste no celular!</p>
  </div>;
  return <div class="stop center"><p class="say">Placar da letra {g.letter}</p><Gains room={room} gains={g.gains} /></div>;
}

function Gains({ room, gains }: { room: RoomView; gains: Record<string, number> }) {
  const rows = room.players.map((p) => ({ p, n: gains[p.id] ?? 0 })).sort((a, b) => b.n - a.n);
  return <div class="gains">{rows.map(({ p, n }, i) => <div key={p.id} class="ticket" style={{ animationDelay: `${i * 0.12}s` }}>
    <Mascot bust kind={p.avatar} mood={n ? 'feliz' : 'triste'} /><span>{p.name}</span><b>+{n}</b></div>)}</div>;
}

// ---------- Rabisco ----------

export function RabiscoTv({ g, room, s }: { g: RabiscoView; room: RoomView; s: Session }) {
  const cv = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const paint = () => cv.current && repaint(cv.current, s.drawing.drawId === g.drawId ? s.drawing.strokes : []);
    paint();
    return s.onDraw((op) => {
      const list = s.drawing.strokes, last = list[list.length - 1], c = cv.current?.getContext('2d');
      if (!op || op.op === 'clear' || op.op === 'undo' || !last || !c) return paint();
      paintStroke(c, last, op.op === 'pts' ? (last.p.length - op.p.length) / 2 : 0);
    });
  }, [s, g.drawId]);
  const mask: (string | null)[][] = [[]];
  for (const c of g.mask) if (c === ' ') mask.push([]); else mask[mask.length - 1].push(c);
  return <div class="rabisco">
    <div class="easel"><canvas ref={cv} width={1200} height={900} />
      {g.phase === 'choose' && <div class="over"><Face room={room} id={g.drawer} mood="esperto" /><p><b>{nameOf(room, g.drawer)}</b> está escolhendo o que desenhar…</p></div>}
    </div>
    <div class="side">
      <Ribbon class="cat">{nameOf(room, g.drawer)} no lápis</Ribbon>
      <div class={`mask ${g.mask.length > 13 ? 'long' : ''}`}>{mask.map((w, i) => <span key={i}>{w.map((c, j) => <b key={j}>{c ?? ''}</b>)}</span>)}</div>
      {g.phase === 'end'
        ? <div class="paper list"><h2>{g.correct.length ? 'Quem acertou' : 'Ninguém acertou!'}</h2>
          {g.correct.map((c) => <div key={c.pid}><Face room={room} id={c.pid} /><span>{nameOf(room, c.pid)}</span><b>+{c.gain}</b></div>)}
          {g.drawerGain > 0 && <div><Face room={room} id={g.drawer} mood="esperto" /><span>{nameOf(room, g.drawer)} (desenho)</span><b>+{g.drawerGain}</b></div>}</div>
        : <div class="feed">{g.feed.slice(-6).map((f) => <p key={f.seq} class={f.ok ? 'ok' : ''} style={{ borderLeftColor: tint(room, f.pid) }}><b>{nameOf(room, f.pid)}</b> {f.ok ? 'acertou!' : f.text}</p>)}</div>}
    </div>
  </div>;
}

// ---------- Impostor ----------

export function ImpostorTv({ g, room }: { g: ImpostorView; room: RoomView }) {
  const r = g.result;
  if (g.phase === 'guess' && r) return <div class="impostor center">
    <div class="spot"><Face room={room} id={r.impostor} mood="uau" /></div>
    <p class="say">Era <b>{nameOf(room, r.impostor)}</b>! Mas ainda tem uma chance:<br />qual é a palavra secreta?</p>
  </div>;
  if (g.phase === 'end' && r) return <div class="impostor ending">
    <div class="spot"><Face room={room} id={r.impostor} mood={r.caught && !r.stole ? 'triste' : 'esperto'} /></div>
    <div class="paper verdict">
      <h2>{!r.caught ? 'O impostor escapou!' : r.stole ? 'Pego, mas roubou a palavra!' : 'O impostor foi pego!'}</h2>
      <p>Era <b>{nameOf(room, r.impostor)}</b> · A palavra: <b class="secret">{r.word}</b></p>
      {r.caught && r.guess && !r.stole && <p>Chutou “{r.guess}”</p>}
      <div class="mini">{room.players.filter((p) => r.gains[p.id]).map((p) => <span key={p.id}><Mascot bust kind={p.avatar} />{p.name} <b>+{r.gains[p.id]}</b></span>)}</div>
    </div>
  </div>;
  const title = { reveal: 'Olhem seus celulares… e disfarcem!', clues: `Pista de ${nameOf(room, g.turn)}`, debate: 'Debate! Quem está fingindo?', vote: 'Votem no celular!', guess: '', end: '' }[g.phase];
  return <div class="impostor">
    <h2 class="head"><Ribbon class="cat">Categoria: {g.category}</Ribbon></h2>
    <p class="say" key={title}>{title}</p>
    <div class="suspects">{g.playing.map((id) => {
      const p = byId(room, id);
      if (!p) return null;
      const clues = g.clues.filter((c) => c.pid === id);
      return <figure key={id} class={g.turn === id ? 'turn' : ''}>
        <div class="bubbles">{clues.map((c, i) => <q key={i}>{c.text}</q>)}{g.turn === id && <q class="wait">…</q>}</div>
        <Mascot kind={p.avatar} mood={g.phase === 'vote' ? 'uau' : g.turn === id ? 'esperto' : 'feliz'} pose={g.turn === id ? 'aceno' : 'cintura'} still={g.turn !== id} />
      </figure>;
    })}</div>
  </div>;
}
