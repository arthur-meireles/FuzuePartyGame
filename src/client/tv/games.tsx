import { useEffect, useRef, useState } from 'preact/hooks';
import type { DedoView, ForcaView, ImpostorView, RabiscoView, RoomView, StopView, TelefoneView } from '../../shared/types';
import { DRAW_H, DRAW_W, SHAPE } from '../../shared/types';
import type { Session } from '../net';
import { play } from '../sound';
import { byId, Clock, Lettering, nameOf, Ribbon } from '../ui/common';
import { CREAM, INK, LOOK, Mascot } from '../ui/Mascot';
import { ctx2d, paintStroke, repaint } from '../ui/paint';

const Face = ({ room, id, mood }: { room: RoomView; id: string; mood?: 'feliz' | 'triste' | 'uau' | 'esperto' }) => {
  const p = byId(room, id);
  return p ? <Mascot bust kind={p.avatar} mood={mood} /> : null;
};
const tint = (room: RoomView, id: string) => { const p = byId(room, id); return p ? LOOK[p.avatar].color : '#d9c79c'; };

// ---------- Forca ----------

const BALLOONS: [number, number, string][] = [
  [150, 92, '#f0b429'], [310, 96, '#3f7fbf'], [112, 160, '#8b62b3'], [348, 164, '#2a9d8f'], [190, 146, '#7aa63c'], [272, 150, '#ec8fa0'], [230, 68, '#e2402f'],
];

/**
 * A forca em versão balão: cada erro monta um pedaço da pessoa.
 * Quando ela fica completa, a corda solta e os balões a levam embora.
 */
function Balloons({ n, saved }: { n: number; saved: boolean }) {
  const l = { fill: 'none', stroke: INK, 'stroke-width': 9, 'stroke-linecap': 'round' } as const;
  const glove = { fill: CREAM, stroke: INK, 'stroke-width': 5 } as const;
  const gone = n >= 7;
  return <svg class="gallows" viewBox="0 0 460 560" aria-hidden="true">
    <path d="M150 540q80-34 160 0z" fill="#b9713a" stroke={INK} stroke-width="6" stroke-linejoin="round" />
    <path d="M222 486h16l-4 44h-8z" fill="#7a4a28" stroke={INK} stroke-width="5" stroke-linejoin="round" />
    {gone && <path d="M230 494q30 6 40 26t40 8" stroke="#e8cf95" stroke-width="6" fill="none" stroke-linecap="round" />}
    <g class={gone ? 'flyaway' : 'swing'}>
      {!gone && <path d="M230 236Q240 380 230 490" stroke={INK} stroke-width="8" fill="none" />}
      {!gone && <path d="M230 236Q240 380 230 490" stroke="#e8cf95" stroke-width="4" fill="none" />}
      {BALLOONS.map(([x, y, c]) => <g key={c}>
        <path d={`M${x} ${y + 52}Q${(x + 230) / 2 + 8} ${y + 108} 230 244`} stroke={INK} stroke-width="3" fill="none" />
        <path d={`M${x} ${y + 50}l-8 11h16z`} fill={c} stroke={INK} stroke-width="4" stroke-linejoin="round" />
        <ellipse cx={x} cy={y} rx="41" ry="51" fill={c} stroke={INK} stroke-width="6" />
        <path d={`M${x - 21} ${y - 13}q4-19 18-21`} stroke="#fff" stroke-width="6" stroke-linecap="round" fill="none" opacity=".85" />
      </g>)}
      {n >= 6 && <><path d="M244 416q20 26 8 60" {...l} /><path d="M246 470c14-8 36-2 36 12 0 8-6 9-14 9h-17c-12 0-11-15-5-21z" fill="#8a5a3b" stroke={INK} stroke-width="5" /></>}
      {n >= 5 && <><path d="M216 416q-20 26-8 60" {...l} /><path d="M214 470c-14-8-36-2-36 12 0 8 6 9 14 9h17c12 0 11-15 5-21z" fill="#8a5a3b" stroke={INK} stroke-width="5" /></>}
      {n >= 4 && <><path d={gone ? 'M254 364q50-10 52-64' : 'M254 364q42 4 40 48'} {...l} /><circle cx={gone ? 307 : 294} cy={gone ? 290 : 418} r="13" {...glove} /></>}
      {n >= 3 && <><path d={gone ? 'M206 364q-50-10-52-64' : 'M206 364q-42 4-40 48'} {...l} /><circle cx={gone ? 153 : 166} cy={gone ? 290 : 418} r="13" {...glove} /></>}
      {n >= 2 && <><path d="M230 334c-29 0-33 38-31 62 2 29 60 29 62 0 2-24-2-62-31-62z" fill="#d8352a" stroke={INK} stroke-width="6" /><circle cx="230" cy="366" r="5" fill={CREAM} /><circle cx="230" cy="389" r="5" fill={CREAM} /></>}
      {n >= 1 && <g transform="translate(230 292)">
        <circle r="46" fill={CREAM} stroke={INK} stroke-width="6" />
        {[-14, 14].map((x) => <g key={x}><ellipse cx={x} cy="-6" rx="9" ry="14" fill={INK} /><path d={`M${x} -4l12-9-2 9z`} fill={CREAM} /></g>)}
        <circle cy="10" r="5" fill="#d8352a" />
        {gone ? <ellipse cy="26" rx="9" ry="11" fill="#6b1512" stroke={INK} stroke-width="4" />
          : <path d={saved ? 'M-18 18q18 20 36 0' : n >= 4 ? 'M-14 26q4-8 9 0t9 0t9 0' : 'M-12 24h24'} fill="none" stroke={INK} stroke-width="5" stroke-linecap="round" />}
      </g>}
      {gone && <g transform="translate(230 292)"><path d="M-24-40h48l-4-32h-40z" fill="#3f6fa8" stroke={INK} stroke-width="5" stroke-linejoin="round" /><path d="M-38-39h76" stroke={INK} stroke-width="9" stroke-linecap="round" /></g>}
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
    <Balloons n={g.errors} saved={g.solved} />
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
          ? (g.solved ? <><b>{nameOf(room, l?.pid)}</b> matou a charada! +{l?.gain}</> : <>Lá se foi ele, voando!</>)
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
    let redo = 0;
    const off = s.onDraw((op) => {
      if (op) play(op.op === 'undo' || op.op === 'clear' ? 'zip' : op.op === 'start' && op.k === SHAPE.fill ? 'splash' : op.op === 'start' && op.k ? 'stamp' : 'scratch');
      const list = s.drawing.strokes, last = list[list.length - 1], c = cv.current && ctx2d(cv.current);
      if (!op || op.op === 'clear' || op.op === 'undo' || !last || !c) {
        // Vários "desfazer" seguidos viram um redesenho só.
        cancelAnimationFrame(redo);
        redo = requestAnimationFrame(paint);
        return;
      }
      paintStroke(c, last, op.op === 'pts' ? (last.p.length - op.p.length) / 2 : 0);
    });
    return () => { off(); cancelAnimationFrame(redo); };
  }, [s, g.drawId]);
  const mask: (string | null)[][] = [[]];
  for (const c of g.mask) if (c === ' ') mask.push([]); else mask[mask.length - 1].push(c);
  const who = byId(room, g.drawer);
  return <div class="rabisco">
    <div class="board">
      <div class="clip"><div class={`mask ${g.mask.length > 13 ? 'long' : ''}`}>{mask.map((w, i) => <span key={i}>{w.map((c, j) => <b key={j}>{c ?? ''}</b>)}</span>)}</div></div>
      <span class="pricetag">{g.theme}</span>
      <div class="easel"><canvas ref={cv} width={DRAW_W} height={DRAW_H} />
        {g.phase === 'choose' && <div class="over"><Face room={room} id={g.drawer} mood="esperto" /><p><b>{nameOf(room, g.drawer)}</b> está escolhendo o que desenhar…</p></div>}
      </div>
      <Crayons />
    </div>
    <div class="side">
      <div class="top"><div><Lettering text="RABISCO" class="title" colors={['#f0b429']} /><p>Volta {g.round} de {g.rounds}</p></div><Clock endsAt={g.endsAt} skew={s.skew} /></div>
      {g.phase === 'end'
        ? <div class="paper list"><h2>{g.correct.length ? 'Quem acertou' : 'Ninguém acertou!'}</h2>
          {g.correct.map((c) => <div key={c.pid}><Face room={room} id={c.pid} /><span>{nameOf(room, c.pid)}</span><b>+{c.gain}</b></div>)}
          {g.drawerGain > 0 && <div><Face room={room} id={g.drawer} mood="esperto" /><span>{nameOf(room, g.drawer)}</span><b>+{g.drawerGain}</b></div>}</div>
        : <><div class="artist">{who && <Mascot kind={who.avatar} mood="esperto" pose="cintura" />}<Ribbon class="cat">{nameOf(room, g.drawer)} desenha</Ribbon></div>
          <div class="feed">{g.feed.slice(-6).map((f) => <p key={f.seq} class={f.ok ? 'ok' : ''}><i style={{ background: tint(room, f.pid) }}><Face room={room} id={f.pid} /></i><span><b>{nameOf(room, f.pid)}</b> {f.ok ? 'acertou!' : f.text}</span></p>)}</div></>}
    </div>
  </div>;
}

/** Giz de cera na calha do cavalete. */
const Crayons = () => <svg class="crayons" viewBox="0 0 520 44" aria-hidden="true">{['#d8352a', '#f0b429', '#7aa63c', '#3f7fbf', '#8b62b3'].map((c, i) => (
  <g key={c} transform={`translate(${i * 104} ${i % 2 ? 6 : 2}) rotate(${i % 2 ? 2 : -2})`} stroke={INK} stroke-width="4" stroke-linejoin="round"><path d="M70 8l20 6v8l-20 6z" fill={c} /><rect x="4" y="4" width="68" height="28" rx="5" fill={c} /><path d="M18 4v28M58 4v28" /></g>))}</svg>;

// ---------- Sem Fio ----------

/** Mostra um desenho pronto se refazendo aos poucos. */
function Replay({ s, drawId }: { s: Session; drawId: number }) {
  const cv = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    let timer: ReturnType<typeof setInterval> | undefined;
    const run = () => {
      clearInterval(timer);
      const c = cv.current;
      if (!c) return;
      repaint(c, []);
      if (s.drawing.drawId !== drawId) return;
      const strokes = s.drawing.strokes, total = strokes.reduce((n, x) => n + x.p.length / 2, 0), chunk = Math.max(2, Math.ceil(total / 55));
      let i = 0, at = 0;
      timer = setInterval(() => {
        for (let left = chunk; left > 0 && i < strokes.length;) {
          const st = strokes[i], n = st.p.length / 2, to = st.k ? n : Math.min(n, at + left);
          paintStroke(ctx2d(c), { ...st, p: st.p.slice(0, to * 2) }, at);
          left -= to - at;
          if (to === n) { i++; at = 0; } else at = to;
        }
        if (i >= strokes.length) clearInterval(timer);
      }, 50);
    };
    run();
    const off = s.onDraw((op) => { if (!op) run(); });
    return () => { off(); clearInterval(timer); };
  }, [s, drawId]);
  return <div class="easel"><canvas ref={cv} width={DRAW_W} height={DRAW_H} /></div>;
}

export function TelefoneTv({ g, room, s }: { g: TelefoneView; room: RoomView; s: Session }) {
  if (g.show) {
    const { pages, drawId, owner, book, books } = g.show, cur = pages[pages.length - 1], i = pages.length - 1;
    const before = cur.text === null ? pages[i - 1] : null;
    return <div class="telefone show">
      <h2 class="head"><Ribbon class="cat">Caderno de {nameOf(room, owner)} · {book} de {books}</Ribbon></h2>
      {drawId === null
        ? <div class="paper first" key={g.show.id}><Face room={room} id={cur.pid} mood="esperto" /><p>{nameOf(room, cur.pid)} escreveu</p><strong>{cur.text}</strong></div>
        : <div class="pair"><Replay s={s} drawId={drawId} />
          <div class="paper who" key={g.show.id}><Face room={room} id={cur.pid} mood={before ? 'esperto' : 'uau'} />
            {before ? <p><b>{nameOf(room, cur.pid)}</b> tentou desenhar<strong>{before.text}</strong></p> : <p><b>{nameOf(room, cur.pid)}</b> achou que era<strong>{cur.text}</strong></p>}
          </div></div>}
      <div class="trail">{pages.map((p, k) => <span key={k} class={k === i ? 'on' : ''}><Face room={room} id={p.pid} />{p.likes > 0 && <em>{p.likes} ♥</em>}</span>)}</div>
    </div>;
  }
  const t = { write: ['Escrevam uma frase maluca!', 'Bicho, objeto, comida… misture tudo'], draw: ['Desenhem no celular!', 'Vire o aparelho de lado e capriche'], guess: ['O que será que é isso?', 'Escreva o que você está vendo'], show: ['', ''] }[g.phase];
  return <div class="telefone center"><Ribbon class="cat">Etapa {g.step} de {g.steps}</Ribbon><p class="say" key={t[0]}>{t[0]}</p>
    <div class="line">{room.players.map((p) => <Mascot key={p.id} kind={p.avatar} pose={g.ready.includes(p.id) ? 'festa' : 'cintura'} mood={g.ready.includes(p.id) ? 'feliz' : 'esperto'} />)}</div><p class="sub">{t[1]}</p></div>;
}

// ---------- Dedo Duro ----------

export function DedoTv({ g, room }: { g: DedoView; room: RoomView }) {
  const r = g.result;
  return <div class="dedo">
    <div class="paper ask" key={g.round}><p>Quem é mais provável de…</p><strong>{g.question}?</strong></div>
    <div class="suspects">{room.players.map((p) => {
      const fans = r ? r.votes.filter((v) => v.to === p.id) : [], win = !!r?.winners.includes(p.id);
      return <figure key={p.id} class={win ? 'turn win' : ''}>
        <div class="fans">{fans.map((v) => <Face key={v.from} room={room} id={v.from} />)}</div>
        <Mascot kind={p.avatar} pose={win ? 'festa' : r ? 'parado' : 'cintura'} mood={win ? 'uau' : 'feliz'} still={!win} />
      </figure>;
    })}</div>
    {r && <p class="say">{r.winners.length ? <>{r.winners.map((id) => nameOf(room, id)).join(' e ')}, a turma te conhece!</> : 'Ninguém votou!'}</p>}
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
