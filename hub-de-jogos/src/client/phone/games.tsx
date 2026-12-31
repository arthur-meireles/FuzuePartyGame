import { useEffect, useRef, useState } from 'preact/hooks';
import { DRAW_COLORS, DRAW_H, DRAW_W, DRAW_WIDTHS, type DrawOp, type ForcaView, type ImpostorView, type RabiscoView, type RoomView, type StopView, type Stroke } from '../../shared/types';
import { applyOp, type Session } from '../net';
import { byId, nameOf } from '../ui/common';
import { LOOK, Mascot, type Mood, type Pose } from '../ui/Mascot';
import { norm } from '../../shared/text';
import { paintStroke, repaint } from '../ui/paint';

type Props<G> = { s: Session; room: RoomView; g: G };

function Wait({ room, title, text, mood, pose }: { room: RoomView; title: string; text?: string; mood?: Mood; pose?: Pose }) {
  const me = byId(room, room.me)!;
  return <section class="pad center"><Mascot kind={me.avatar} mood={mood} pose={pose} class="hero" /><h1 class="display">{title}</h1>{text && <p>{text}</p>}</section>;
}

function Send({ label, button, max, onSend, clear }: { label: string; button: string; max: number; onSend: (t: string) => void; clear?: boolean }) {
  const [t, set] = useState('');
  return <form class="send" onSubmit={(e) => { e.preventDefault(); if (t.trim()) { onSend(t); if (clear) set(''); } }}>
    <input aria-label={label} placeholder={label} value={t} maxLength={max} autocomplete="off" autocorrect="off" spellcheck={false} enterkeyhint="send" onInput={(e) => set(e.currentTarget.value)} />
    <button class="btn red" disabled={!t.trim()}>{button}</button>
  </form>;
}

export function ForcaPad({ s, room, g }: Props<ForcaView>) {
  const [solving, setSolving] = useState(false);
  if (g.phase === 'end') return <Wait room={room} title={g.solved ? 'Palavra descoberta!' : 'Boneco enforcado!'} text={g.cells.map((c) => c.ch).join('')} mood={g.solved ? 'feliz' : 'triste'} pose={g.solved ? 'festa' : 'caido'} />;
  const mine = g.turn === room.me;
  return <section class="pad">
    <h1 class="display">{mine ? 'Sua vez!' : `Vez de ${nameOf(room, g.turn)}`}</h1>
    <p class="mini-word" aria-label="Palavra">{g.cells.map((c) => (c.ch === ' ' ? '\u00a0\u00a0' : c.ch ?? '_')).join(' ')}</p>
    <div class={`keyboard ${mine ? '' : 'idle'}`}>{[...'ABCDEFGHIJKLMNOPQRSTUVWXYZ'].map((k) => {
      const u = g.used.find((x) => x.l === k);
      return <button key={k} disabled={!mine || !!u} class={u ? (u.ok ? 'ok' : 'no') : ''} onClick={() => s.act({ a: 'letter', l: k })}>{k}</button>;
    })}</div>
    {!g.canSolve ? <p class="note">Você já usou seu chute nesta palavra.</p>
      : solving ? <Send label="Qual é a palavra?" button="Chutar" max={30} onSend={(text) => { s.act({ a: 'solve', text }); setSolving(false); }} />
      : <button class="btn yellow push" onClick={() => setSolving(true)}>Já sei a palavra!</button>}
  </section>;
}

export function StopPad({ s, room, g }: Props<StopView>) {
  const [ans, setAns] = useState<string[]>(g.mine ?? []);
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const latest = useRef(ans);
  latest.current = ans;
  const flush = () => { clearTimeout(timer.current); s.act({ a: 'draft', answers: latest.current }); };
  // Alguém gritou STOP: manda o que estiver na tela antes de recolherem as folhas.
  useEffect(() => { if (g.stoppedBy && g.phase === 'write') flush(); }, [g.stoppedBy]);
  useEffect(() => () => clearTimeout(timer.current), []);

  if (g.phase === 'draw') return <Wait room={room} title="Prepare os dedos!" text="A letra está sendo sorteada na TV." mood="uau" pose="festa" />;
  if (g.phase === 'write') {
    const good = (t: string) => norm(t).startsWith(g.letter.toLowerCase());
    const full = g.cats.every((_, i) => good(ans[i] ?? ''));
    return <section class="pad">
      <h1 class="display letter">Letra <b>{g.letter}</b></h1>
      <div class="sheet-form">{g.cats.map((c, i) => {
        const v = ans[i] ?? '';
        return <label key={c}><span>{c}</span><input value={v} maxLength={28} autocomplete="off" autocorrect="off" spellcheck={false} class={v && !good(v) ? 'bad' : ''} enterkeyhint="next"
          onKeyDown={(e) => {
            if (e.key !== 'Enter') return;
            e.preventDefault();
            (e.currentTarget.closest('label')?.nextElementSibling?.querySelector('input') as HTMLInputElement | null)?.focus();
          }}
          onInput={(e) => {
            const next = g.cats.map((_, j) => (j === i ? e.currentTarget.value : ans[j] ?? ''));
            setAns(next);
            clearTimeout(timer.current);
            timer.current = setTimeout(flush, 350);
          }} /></label>;
      })}</div>
      <button class="btn red stopbtn" disabled={!full || !!g.stoppedBy} onClick={() => { clearTimeout(timer.current); s.act({ a: 'stop', answers: ans }); }}>{g.stoppedBy ? 'Pararam!' : 'STOP!'}</button>
    </section>;
  }
  if (g.review) {
    const { cat, answers, ready } = g.review, done = ready.includes(room.me!);
    return <section class="pad">
      <h1 class="display">{g.cats[cat]}</h1>
      <p class="note">Toque no que não vale. Mais da metade contestando, zera.</p>
      <div class="judge">{answers.map((a) => <button key={a.pid} disabled={a.pid === room.me || a.auto} class={`${a.votedByMe ? 'on' : ''} ${a.points ? '' : 'zero'}`} aria-pressed={a.votedByMe} onClick={() => s.act({ a: 'challenge', pid: a.pid, cat })}>
        <Mascot bust kind={byId(room, a.pid)?.avatar ?? 'tomate'} /><span><small>{nameOf(room, a.pid)}</small><b>{a.text || '—'}</b></span>
        <em>{a.votedByMe ? 'Não vale!' : a.points ? `+${a.points}` : '0'}</em></button>)}</div>
      <button class="btn yellow push" disabled={done} onClick={() => s.act({ a: 'ready' })}>{done ? 'Esperando os outros…' : 'Tudo certo'}</button>
    </section>;
  }
  const n = g.gains[room.me!] ?? 0;
  return <Wait room={room} title={`+${n} pontos`} text={`na letra ${g.letter}`} mood={n ? 'feliz' : 'triste'} pose={n ? 'festa' : 'caido'} />;
}

export function RabiscoPad({ s, room, g }: Props<RabiscoView>) {
  const mine = g.drawer === room.me, hit = g.correct.find((c) => c.pid === room.me);
  if (g.phase === 'choose') return mine
    ? <section class="pad"><h1 class="display">O que vai ser?</h1><p class="note">Só você está vendo.</p><div class="options">{g.options?.map((o, i) => <button key={o} class="btn yellow" onClick={() => s.act({ a: 'choose', i })}>{o}</button>)}</div></section>
    : <Wait room={room} title="Olho na TV!" text={`${nameOf(room, g.drawer)} está escolhendo.`} mood="esperto" pose="cintura" />;
  if (g.phase === 'end') {
    const gain = mine ? g.drawerGain : hit?.gain ?? 0;
    return <Wait room={room} title={`Era ${g.word}!`} text={`+${gain} pontos`} mood={gain ? 'feliz' : 'triste'} pose={gain ? 'festa' : 'caido'} />;
  }
  if (mine) return <Pad s={s} g={g} />;
  if (hit) return <Wait room={room} title="Acertou!" text={`+${hit.gain} pontos. Não conte a ninguém!`} pose="festa" />;
  return <section class="pad">
    <h1 class="display">O que é isso?</h1>
    <p class="mini-word">{g.mask.map((c) => (c === ' ' ? '\u00a0\u00a0' : c ?? '_')).join(' ')}</p>
    <Send label="Seu palpite" button="Chutar" max={30} clear onSend={(text) => s.act({ a: 'guess', text })} />
    <Mascot kind={byId(room, room.me)!.avatar} mood="esperto" pose="cintura" class="hero" />
  </section>;
}

function Pad({ s, g }: { s: Session; g: RabiscoView }) {
  const cv = useRef<HTMLCanvasElement>(null);
  const strokes = useRef<Stroke[]>([]);
  const [color, setColor] = useState(0);
  const [width, setWidth] = useState(0);
  const pen = useRef<{ id: number; x: number; y: number } | null>(null);
  const buf = useRef<number[]>([]);

  const op = (o: DrawOp) => { applyOp(strokes.current, o); s.act({ a: 'draw', op: o }); };
  const flush = () => {
    if (!buf.current.length) return;
    // Os pontos já foram pintados aqui; só falta avisar a sala.
    s.act({ a: 'draw', op: { op: 'pts', p: buf.current.splice(0, 400) } });
  };
  useEffect(() => {
    const load = () => {
      if (s.drawing.drawId === g.drawId) strokes.current = s.drawing.strokes.map((x) => ({ ...x, p: x.p.slice() }));
      if (cv.current) repaint(cv.current, strokes.current);
    };
    load();
    const off = s.onDraw((o) => { if (!o) load(); });
    const t = setInterval(flush, 60);
    return () => { off(); clearInterval(t); };
  }, []);

  const at = (e: PointerEvent): [number, number] => {
    const r = cv.current!.getBoundingClientRect();
    const f = (v: number, max: number) => Math.max(0, Math.min(max, Math.round(v * max)));
    return [f((e.clientX - r.left) / r.width, DRAW_W), f((e.clientY - r.top) / r.height, DRAW_H)];
  };
  const down = (e: PointerEvent) => {
    if (pen.current) return;
    e.preventDefault();
    cv.current!.setPointerCapture(e.pointerId);
    const [x, y] = at(e);
    pen.current = { id: e.pointerId, x, y };
    flush();
    op({ op: 'start', c: color, w: width, p: [x, y] });
    paintStroke(cv.current!.getContext('2d')!, strokes.current[strokes.current.length - 1]);
  };
  const move = (e: PointerEvent) => {
    const p = pen.current, cur = strokes.current[strokes.current.length - 1];
    if (!p || p.id !== e.pointerId || !cur) return;
    const from = cur.p.length / 2;
    const evs = e.getCoalescedEvents?.() ?? [];
    for (const ev of evs.length ? evs : [e]) {
      const [x, y] = at(ev);
      if (Math.hypot(x - p.x, y - p.y) < 4) continue;
      p.x = x; p.y = y;
      cur.p.push(x, y);
      buf.current.push(x, y);
    }
    if (cur.p.length / 2 > from) paintStroke(cv.current!.getContext('2d')!, cur, from);
  };
  const up = (e: PointerEvent) => { if (pen.current?.id === e.pointerId) { flush(); pen.current = null; } };
  const edit = (o: DrawOp) => { flush(); pen.current = null; op(o); repaint(cv.current!, strokes.current); };

  return <section class="pad draw">
    <h1 class="display">{g.word}</h1>
    <canvas ref={cv} width={1000} height={750} onPointerDown={down} onPointerMove={move} onPointerUp={up} onPointerCancel={up} />
    <div class="palette" role="group" aria-label="Cores">{DRAW_COLORS.map((c, i) => <button key={c} aria-label={i === DRAW_COLORS.length - 1 ? 'Borracha' : `Cor ${i + 1}`} aria-pressed={i === color} class={`${i === color ? 'on' : ''} ${i === DRAW_COLORS.length - 1 ? 'eraser' : ''}`} style={{ background: c }} onClick={() => setColor(i)} />)}</div>
    <div class="tools">
      {DRAW_WIDTHS.map((w, i) => <button key={w} aria-label={`Espessura ${i + 1}`} aria-pressed={i === width} class={i === width ? 'on' : ''} onClick={() => setWidth(i)}><i style={{ width: `${8 + i * 8}px`, height: `${8 + i * 8}px` }} /></button>)}
      <button class="wide" onClick={() => edit({ op: 'undo' })}>Desfazer</button><button class="wide" onClick={() => edit({ op: 'clear' })}>Limpar</button>
    </div>
    <p class="note">{g.correct.length ? `${g.correct.length} já acertaram` : 'Sem letras nem números, hein!'}</p>
  </section>;
}

export function ImpostorPad({ s, room, g }: Props<ImpostorView>) {
  const [seen, setSeen] = useState(false);
  const [peek, setPeek] = useState(false);
  const imp = g.role === 'impostor', others = g.playing.filter((id) => id !== room.me && byId(room, id));
  const secret = <button type="button" class={`peek ${peek ? 'open' : ''}`} onContextMenu={(e) => e.preventDefault()}
    onPointerDown={() => { setPeek(true); setSeen(true); }} onPointerUp={() => setPeek(false)} onPointerLeave={() => setPeek(false)} onPointerCancel={() => setPeek(false)}
    onKeyDown={(e) => { if (e.key === ' ' || e.key === 'Enter') { setPeek(true); setSeen(true); } }} onKeyUp={() => setPeek(false)} onBlur={() => setPeek(false)}>
    {peek ? (imp ? <><small>Você é o</small><b>IMPOSTOR</b></> : <><small>A palavra é</small><b>{g.word}</b></>) : <><b>Segure para ver</b><small>Esconda dos vizinhos!</small></>}
  </button>;

  switch (g.phase) {
    case 'reveal': return <section class="pad"><h1 class="display">{g.category}</h1>{secret}
      <button class="btn yellow push" disabled={!seen || g.ready.includes(room.me!)} onClick={() => s.act({ a: 'ready' })}>{g.ready.includes(room.me!) ? 'Esperando os outros…' : 'Já vi, vamos!'}</button></section>;
    case 'clues': return <section class="pad"><h1 class="display">{g.turn === room.me ? 'Dê sua pista!' : `Pista de ${nameOf(room, g.turn)}`}</h1>
      {g.turn === room.me && <Send key={g.clues.length} label="Uma pista curta" button="Enviar" max={24} onSend={(text) => s.act({ a: 'clue', text })} />}
      <p class="note">{imp ? 'Finja que sabe. Repare nas pistas dos outros.' : 'Mostre que sabe, sem entregar a palavra.'}</p>{secret}</section>;
    case 'debate': return <section class="pad"><h1 class="display">Hora do debate!</h1><p class="note">Conversem em voz alta. Quem deu a pista mais estranha?</p>{secret}
      <button class="btn yellow push" disabled={g.ready.includes(room.me!)} onClick={() => s.act({ a: 'ready' })}>{g.ready.includes(room.me!) ? 'Esperando a maioria…' : 'Quero votar já'}</button></section>;
    case 'vote': return <section class="pad"><h1 class="display">Quem é o impostor?</h1>
      <div class="suspects-list">{others.map((id) => { const p = byId(room, id)!; return <button key={id} aria-pressed={g.myVote === id} class={g.myVote === id ? 'on' : ''} style={{ background: LOOK[p.avatar].color }} onClick={() => s.act({ a: 'vote', pid: id })}><Mascot bust kind={p.avatar} />{p.name}</button>; })}</div></section>;
    case 'guess': return imp
      ? <section class="pad"><h1 class="display">Te pegaram!</h1><p class="note">Acerte a palavra e ainda leva os pontos.</p><div class="options two">{g.options?.map((o, i) => <button key={o} class="btn yellow" onClick={() => s.act({ a: 'choose', i })}>{o}</button>)}</div></section>
      : <Wait room={room} title="Pegaram!" text={`${nameOf(room, g.result?.impostor)} tenta adivinhar a palavra.`} mood="uau" pose="festa" />;
    case 'end': {
      const n = g.result?.gains[room.me!] ?? 0;
      return <Wait room={room} title={`+${n} pontos`} text={`A palavra era ${g.result?.word}.`} mood={n ? 'feliz' : 'triste'} pose={n ? 'festa' : 'caido'} />;
    }
  }
}
