import { useEffect, useRef, useState } from 'preact/hooks';
import { DRAW_COLORS, DRAW_H, DRAW_W, DRAW_WIDTHS, MAX_FILLS, PAPER, SHAPE, type DedoView, type DrawOp, type ForcaView, type ImpostorView, type RabiscoView, type RoomView, type StopView, type Stroke, type TelefoneView } from '../../shared/types';
import { applyOp, type Session } from '../net';
import { byId, MiniClock, nameOf } from '../ui/common';
import { Tool, type ToolIcon } from '../ui/icons';
import { LOOK, Mascot, type Mood, type Pose } from '../ui/Mascot';
import { norm } from '../../shared/text';
import { ctx2d, paintStroke, pickColor, repaint } from '../ui/paint';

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
  if (g.phase === 'end') return <Wait room={room} title={g.solved ? 'Palavra descoberta!' : 'Lá se foi, voando!'} text={g.cells.map((c) => c.ch).join('')} mood={g.solved ? 'feliz' : 'triste'} pose={g.solved ? 'festa' : 'caido'} />;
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
  if (mine) return <Pad s={s} drawId={g.drawId} title={g.word ?? ''} endsAt={g.endsAt} note={g.correct.length ? `${nameOf(room, g.correct[g.correct.length - 1].pid)} acertou!` : ''} />;
  if (hit) return <Wait room={room} title="Acertou!" text={`+${hit.gain} pontos. Não conte a ninguém!`} pose="festa" />;
  return <section class="pad">
    <h1 class="display">O que é isso?</h1>
    <div class="wordcard"><span class="themetag">{g.theme}</span><p class="mini-word">{g.mask.map((c) => (c === ' ' ? '\u00a0\u00a0' : c ?? '_')).join(' ')}</p></div>
    <Send label="Seu palpite" button="Chutar" max={30} clear onSend={(text) => s.act({ a: 'guess', text })} />
    {g.feed.length ? <ul class="chat" aria-label="Palpites">{g.feed.slice(-6).reverse().map((f) => { const p = byId(room, f.pid); return <li key={f.seq} class={`${f.ok ? 'ok' : ''} ${f.pid === room.me ? 'mine' : ''}`}>
      <i style={{ background: p && LOOK[p.avatar].color }}>{p && <Mascot bust kind={p.avatar} />}</i><span><b>{p?.name}</b>{f.ok ? 'acertou!' : f.text}</span></li>; })}</ul>
      : <div class="drawing-now"><Mascot kind={byId(room, g.drawer)?.avatar ?? 'nuvem'} mood="esperto" pose="cintura" /><p>{nameOf(room, g.drawer)} está desenhando. Olho na TV!</p></div>}
  </section>;
}

/**
 * Prancheta na horizontal. Com o celular em pé, a tela inteira é girada por CSS:
 * assim funciona mesmo com a rotação automática travada.
 */
function Pad({ s, drawId, title, endsAt, note, done }: { s: Session; drawId: number; title: string; endsAt: number; note?: string; done?: () => void }) {
  const cv = useRef<HTMLCanvasElement>(null);
  const strokes = useRef<Stroke[]>([]);
  const undone = useRef<Stroke[]>([]);
  const [tool, setTool] = useState<DrawTool>('pencil');
  const [color, setColor] = useState(0);
  const [width, setWidth] = useState(1);
  const [, bump] = useState(0);
  const pen = useRef<{ id: number; x: number; y: number; shape?: Stroke; base?: ImageData } | null>(null);
  const buf = useRef<number[]>([]);

  const op = (o: DrawOp) => { applyOp(strokes.current, o); s.act({ a: 'draw', op: o }); };
  const flush = () => {
    // Os pontos já foram pintados aqui; só falta avisar a sala.
    while (buf.current.length) s.act({ a: 'draw', op: { op: 'pts', p: buf.current.splice(0, 400) } });
  };
  useEffect(() => {
    const load = () => {
      if (s.drawing.drawId === drawId) strokes.current = s.drawing.strokes.map((x) => ({ ...x, p: x.p.slice() }));
      if (cv.current) repaint(cv.current, strokes.current);
      bump((n) => n + 1);
    };
    load();
    const off = s.onDraw((o) => { if (!o) load(); });
    const t = setInterval(flush, 60);
    return () => { off(); clearInterval(t); };
  }, []);

  const at = (e: PointerEvent): [number, number] => {
    const r = cv.current!.getBoundingClientRect();
    const f = (v: number, max: number) => Math.max(0, Math.min(max, Math.round(v * max)));
    return innerHeight > innerWidth
      ? [f((e.clientY - r.top) / r.height, DRAW_W), f((r.right - e.clientX) / r.width, DRAW_H)]
      : [f((e.clientX - r.left) / r.width, DRAW_W), f((e.clientY - r.top) / r.height, DRAW_H)];
  };
  const begin = (o: Extract<DrawOp, { op: 'start' }>) => {
    flush();
    undone.current = [];
    op(o);
    paintStroke(ctx2d(cv.current!), strokes.current[strokes.current.length - 1]);
    bump((n) => n + 1);
  };
  const down = (e: PointerEvent) => {
    if (pen.current) return;
    e.preventDefault();
    const [x, y] = at(e);
    if (tool === 'dropper') { setColor(pickColor(cv.current!, x, y)); setTool('pencil'); return; }
    if (tool === 'bucket') {
      if (strokes.current.filter((k) => k.k === SHAPE.fill).length >= MAX_FILLS) return s.say('Acabou a tinta do balde!');
      return begin({ op: 'start', c: color, w: width, k: SHAPE.fill, p: [x, y] });
    }
    cv.current!.setPointerCapture(e.pointerId);
    pen.current = { id: e.pointerId, x, y };
    if (tool === 'pencil' || tool === 'eraser') return begin({ op: 'start', c: tool === 'eraser' ? PAPER : color, w: width, p: [x, y] });
    pen.current.shape = { c: color, w: width, k: SHAPE[tool], p: [x, y, x, y] };
    pen.current.base = ctx2d(cv.current!).getImageData(0, 0, DRAW_W, DRAW_H);
  };
  const move = (e: PointerEvent) => {
    const p = pen.current;
    if (!p || p.id !== e.pointerId) return;
    if (p.shape) {
      const [x, y] = at(e), c = ctx2d(cv.current!);
      p.shape.p = [p.x, p.y, x, y];
      c.putImageData(p.base!, 0, 0);
      paintStroke(c, p.shape);
      return;
    }
    const cur = strokes.current[strokes.current.length - 1];
    if (!cur) return;
    const from = cur.p.length / 2;
    const evs = e.getCoalescedEvents?.() ?? [];
    for (const ev of evs.length ? evs : [e]) {
      const [x, y] = at(ev);
      if (Math.hypot(x - p.x, y - p.y) < 4) continue;
      p.x = x; p.y = y;
      cur.p.push(x, y);
      buf.current.push(x, y);
    }
    if (cur.p.length / 2 > from) paintStroke(ctx2d(cv.current!), cur, from);
  };
  const up = (e: PointerEvent) => {
    const p = pen.current;
    if (p?.id !== e.pointerId) return;
    pen.current = null;
    if (!p.shape) return flush();
    ctx2d(cv.current!).putImageData(p.base!, 0, 0);
    const [a, b, x, y] = p.shape.p;
    if (e.type === 'pointerup' && Math.hypot(x - a, y - b) > 5) begin({ op: 'start', c: p.shape.c, w: p.shape.w, k: p.shape.k, p: p.shape.p });
  };
  const edit = (o: DrawOp) => {
    if (pen.current || !strokes.current.length) return;
    flush();
    if (o.op === 'undo') undone.current.push(strokes.current[strokes.current.length - 1]); else undone.current = [];
    op(o);
    repaint(cv.current!, strokes.current);
    bump((n) => n + 1);
  };
  const redo = () => {
    const x = undone.current.pop();
    if (!x || pen.current) return;
    flush();
    op({ op: 'start', c: x.c, w: x.w, k: x.k, p: x.p.slice(0, 400) });
    for (let i = 400; i < x.p.length; i += 400) op({ op: 'pts', p: x.p.slice(i, i + 400) });
    paintStroke(ctx2d(cv.current!), strokes.current[strokes.current.length - 1]);
    bump((n) => n + 1);
  };
  const ink = DRAW_COLORS[color];
  const paint = (i: number) => { setColor(i); if (tool === 'eraser' || tool === 'dropper') setTool('pencil'); };

  return <section class="studio" aria-label="Prancheta">
    <div class="paints">
      <div class="palette" role="group" aria-label="Cores">{DRAW_COLORS.map((c, i) => <button key={c} aria-label={COLOR_NAMES[i]} aria-pressed={i === color} class={i === color ? 'on' : ''} onClick={() => paint(i)}><i style={{ background: c }} /></button>)}</div>
      <div class="sizes" role="group" aria-label="Espessura">{DRAW_WIDTHS.map((w, i) => <button key={w} aria-label={`Espessura ${i + 1}`} aria-pressed={i === width} class={i === width ? 'on' : ''} onClick={() => setWidth(i)}><i style={{ width: `${6 + i * 5}px`, height: `${6 + i * 5}px`, background: tool === 'eraser' ? '#ec8fa0' : ink }} /></button>)}</div>
    </div>
    <div class="middle">
      <header><div class="hitnote">{note && <span key={note}>{note}</span>}</div><h1 class={`display ${title.length > 24 ? 'long' : title.length > 14 ? 'mid' : ''}`}>{title}</h1>
        <div class="end"><MiniClock endsAt={endsAt} skew={s.skew} />{done && <button class="go" onClick={() => { flush(); done(); }}>Pronto!</button>}</div></header>
      <div class="sheetwrap"><canvas ref={cv} width={DRAW_W} height={DRAW_H} onPointerDown={down} onPointerMove={move} onPointerUp={up} onPointerCancel={up} /></div>
    </div>
    <div class="tools">
      {TOOLS.map(([id, label]) => <button key={id} aria-label={label} aria-pressed={id === tool} class={id === tool ? 'on' : ''} onClick={() => setTool(id)}><Tool name={id} color={ink} /></button>)}
      <button aria-label="Desfazer" disabled={!strokes.current.length} onClick={() => edit({ op: 'undo' })}><Tool name="undo" color={ink} /></button>
      <button aria-label="Refazer" disabled={!undone.current.length} onClick={redo}><Tool name="redo" color={ink} /></button>
      <button aria-label="Limpar tudo" disabled={!strokes.current.length} onClick={() => edit({ op: 'clear' })}><Tool name="clear" color={ink} /></button>
    </div>
  </section>;
}

type DrawTool = Exclude<ToolIcon, 'undo' | 'redo' | 'clear'>;
const TOOLS: [DrawTool, string][] = [
  ['pencil', 'Lápis'], ['eraser', 'Borracha'], ['bucket', 'Balde de tinta'], ['dropper', 'Conta-gotas'], ['line', 'Linha reta'],
  ['rect', 'Retângulo'], ['oval', 'Círculo'], ['rectFill', 'Retângulo cheio'], ['ovalFill', 'Círculo cheio'],
];
const COLOR_NAMES = ['Preto', 'Cinza', 'Branco', 'Vermelho', 'Vinho', 'Rosa', 'Laranja', 'Amarelo', 'Amarelo-claro', 'Verde', 'Verde-escuro', 'Turquesa', 'Azul-claro', 'Azul', 'Azul-escuro', 'Roxo', 'Marrom', 'Pele'];

export function TelefonePad({ s, room, g }: Props<TelefoneView>) {
  const cv = useRef<HTMLCanvasElement>(null);
  const guessing = g.phase === 'guess' && !g.ready.includes(room.me!);
  useEffect(() => {
    if (!guessing) return;
    const paint = () => cv.current && repaint(cv.current, s.drawing.drawId === g.task?.drawId ? s.drawing.strokes : []);
    paint();
    return s.onDraw((o) => { if (!o) paint(); });
  }, [guessing]);
  if (g.show) {
    const { pages, id, liked } = g.show, cur = pages[pages.length - 1];
    if (cur.pid === room.me) return <Wait room={room} title="Essa é sua!" text={cur.likes ? `${cur.likes} ${cur.likes > 1 ? 'aplausos' : 'aplauso'}` : 'Olha a cara da turma…'} mood="esperto" pose="festa" />;
    return <section class="pad center"><h1 class="display">Olho na TV!</h1><button class={`clap ${liked ? 'on' : ''}`} disabled={liked} onClick={() => s.act({ a: 'like', id })}><svg viewBox="0 0 40 36"><path d="M20 34C4 22 2 14 4 8c3-7 12-7 16 1 4-8 13-8 16-1 2 6 0 14-16 26z" /></svg>{liked ? 'Aplaudido!' : 'Gostei!'}</button><p class="note">Cada “gostei” dá pontos para quem fez.</p></section>;
  }
  if (g.ready.includes(room.me!)) return <Wait room={room} title="Enviado!" text={`Esperando a turma: ${g.ready.length} já foram.`} pose="festa" />;
  const send = (text: string) => s.act({ a: 'write', text });
  if (g.phase === 'draw') return <Pad s={s} drawId={g.task!.drawId} title={g.task!.prompt ?? ''} endsAt={g.endsAt} done={() => s.act({ a: 'ready' })} />;
  if (g.phase === 'guess') return <section class="pad"><h1 class="display">O que é isso?</h1><canvas class="peekdraw" ref={cv} width={DRAW_W} height={DRAW_H} /><Send label="Parece…" button="Enviar" max={40} onSend={send} /></section>;
  return <section class="pad"><h1 class="display">Invente uma frase!</h1><Send label="Escreva aqui" button="Enviar" max={40} onSend={send} /><p class="note">Exemplos: “jacaré de patins”, “pizza com medo”, “girafa no elevador”.</p><Mascot kind={byId(room, room.me)!.avatar} mood="esperto" pose="cintura" class="hero" /></section>;
}

export function DedoPad({ s, room, g }: Props<DedoView>) {
  if (g.result) {
    const n = g.result.gains[room.me!] ?? 0, me = g.result.winners.includes(room.me!);
    return <Wait room={room} title={me ? 'É você!' : `+${n} pontos`} text={me ? `A turma apontou para você. +${n} pontos` : n ? 'Você votou com a maioria.' : 'A maioria pensou diferente.'} mood={me ? 'uau' : n ? 'feliz' : 'triste'} pose={n ? 'festa' : 'caido'} />;
  }
  return <section class="pad"><p class="note">Quem é mais provável de…</p><h1 class="display ask">{g.question}?</h1>
    <div class="suspects-list compact">{room.players.map((p) => <button key={p.id} aria-pressed={g.myVote === p.id} class={g.myVote === p.id ? 'on' : ''} style={{ background: LOOK[p.avatar].color }} onClick={() => s.act({ a: 'vote', pid: p.id })}><Mascot bust kind={p.avatar} />{p.id === room.me ? 'Eu!' : p.name}</button>)}</div></section>;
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
