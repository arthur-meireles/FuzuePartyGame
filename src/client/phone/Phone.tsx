import { useEffect, useRef, useState } from 'preact/hooks';
import { AVATARS, GAMES, GAME_IDS, NAME_MAX, THEMES, type AvatarId, type GameView, type RoomView } from '../../shared/types';
import { store, useSession, useWakeLock, type Session } from '../net';
import { byId, Star, useSeconds } from '../ui/common';
import { LOOK, Mascot } from '../ui/Mascot';
import { DedoPad, ForcaPad, ImpostorPad, RabiscoPad, StopPad, TelefonePad } from './games';

const buzz = (ms: number | number[]) => { try { navigator.vibrate?.(ms); } catch { /* iPhone não vibra */ } };

export function Phone({ code, home }: { code: string; home: () => void }) {
  const s = useSession('player', code);
  useWakeLock();
  if (!s || s.status === 'connecting') return <main class="phone center"><Mascot kind="radio" pose="aceno" /><p class="script">Entrando na sala {code}…</p></main>;
  if (s.status === 'gone') return <main class="phone center"><Mascot kind="nuvem" mood="triste" pose="caido" /><p class="script">{s.goneReason}</p><button class="btn red" onClick={home}>Voltar ao início</button></main>;
  const me = s.room ? byId(s.room, s.room.me) : undefined;
  return <>
    {s.status === 'join' || !s.room || !me ? <Join s={s} /> : <Seat s={s} room={s.room} />}
    {s.toast && <div key={s.toast.id} class={`toast ${s.toast.good ? 'good' : ''}`} role="status">{s.toast.text}</div>}
    {s.status === 'lost' && <div class="lost">Reconectando…</div>}
  </>;
}

function Join({ s }: { s: Session }) {
  const [name, setName] = useState(store.get('fuzue:nome') ?? '');
  const [want, setWant] = useState<AvatarId | null>((store.get('fuzue:avatar') as AvatarId) ?? null);
  const free = AVATARS.filter((a) => !s.taken.includes(a));
  const avatar = want && free.includes(want) ? want : free[0];
  if (s.full) return <main class="phone center"><Mascot kind="cacto" mood="triste" pose="caido" /><p class="script">A sala está cheia!</p><p>Já tem 8 pessoas jogando. Assim que vagar um lugar, ele aparece aqui.</p></main>;
  return <main class="phone">
    <form class="signup" onSubmit={(e) => {
      e.preventDefault();
      store.set('fuzue:nome', name.trim());
      store.set('fuzue:avatar', avatar);
      s.send({ t: 'join', name, avatar });
    }}>
      <h1 class="display">Quem é você?</h1>
      <Mascot key={avatar} kind={avatar} pose="aceno" class="hero" />
      <label class="sr" for="name">Seu apelido</label>
      <input id="name" value={name} maxLength={NAME_MAX} placeholder="Seu apelido" autocomplete="off" onInput={(e) => setName(e.currentTarget.value)} />
      <div class="avatars" role="radiogroup" aria-label="Personagem">
        {AVATARS.map((a) => <button type="button" key={a} role="radio" aria-checked={a === avatar} aria-label={LOOK[a].name} disabled={!free.includes(a)} class={a === avatar ? 'on' : ''}
          style={{ background: a === avatar ? LOOK[a].color : undefined }} onClick={() => setWant(a)}><Mascot bust kind={a} /></button>)}
      </div>
      <button class="btn red" disabled={!name.trim()}>Entrar no fuzuê</button>
    </form>
  </main>;
}

function Seat({ s, room }: { s: Session; room: RoomView }) {
  const me = byId(room, room.me)!, host = room.hostId === me.id;
  const [menu, setMenu] = useState(false);
  return <main class="phone seat">
    <header class="me" style={{ background: LOOK[me.avatar].color }}>
      <Mascot bust kind={me.avatar} />
      <strong>{me.name}</strong>
      {room.game && <Left g={room.game} s={s} />}
      <b>{room.phase === 'lobby' ? <><Star />{me.stars}</> : `${me.score} pts`}</b>
      <button class="dots" aria-label="Menu" onClick={() => setMenu(true)}>≡</button>
    </header>
    {room.phase === 'lobby' && <LobbyPad s={s} room={room} host={host} />}
    {room.phase === 'podium' && <PodiumPad s={s} room={room} host={host} />}
    {room.phase === 'playing' && room.game && <GamePad s={s} room={room} g={room.game} host={host} />}
    {menu && <Menu s={s} room={room} host={host} close={() => setMenu(false)} />}
  </main>;
}

function Left({ g, s }: { g: GameView; s: Session }) {
  const n = useSeconds(g.endsAt, s.skew);
  return <span class={`left ${n <= 10 ? 'panic' : ''}`}>{n}s</span>;
}

function LobbyPad({ s, room, host }: { s: Session; room: RoomView; host: boolean }) {
  const me = byId(room, room.me)!, g = GAMES[room.gameId];
  if (!host) return <section class="pad center">
    <Mascot kind={me.avatar} pose="festa" class="hero" />
    <h1 class="display">Você está dentro!</h1>
    <p>Em cartaz: <b>{g.name}</b><br />{g.tagline}</p>
    <ReadyButton s={s} room={room} />
  </section>;
  return <section class="pad">
    <h1 class="display">Escolha o jogo</h1>
    <div class="games">{GAME_IDS.map((id) => <button key={id} class={`game g-${id} ${id === room.gameId ? 'on' : ''}`} aria-pressed={id === room.gameId}
      onClick={() => s.send({ t: 'pick', gameId: id, rounds: GAMES[id].rounds.default })}><b>{GAMES[id].name}</b><span>{GAMES[id].tagline}</span></button>)}</div>
    <div class="rounds" role="group" aria-label={`Quantidade de ${g.rounds.label}`}><span>{g.rounds.label}</span>
      {g.rounds.options.map((n) => <button key={n} class={n === room.rounds ? 'on' : ''} aria-pressed={n === room.rounds} onClick={() => s.send({ t: 'pick', gameId: room.gameId, rounds: n })}>{n}</button>)}</div>
    {room.gameId === 'rabisco' && <label class="theme">Tema<select value={room.theme} onChange={(e) => s.send({ t: 'pick', gameId: 'rabisco', rounds: room.rounds, theme: e.currentTarget.value })}>
      {THEMES.map((t) => <option key={t}>{t}</option>)}</select></label>}
    <ReadyButton s={s} room={room} />
  </section>;
}

/** Quando todos tocam aqui, a partida começa sozinha. */
function ReadyButton({ s, room }: { s: Session; room: RoomView }) {
  const on = room.players.filter((p) => p.online), min = GAMES[room.gameId].min, me = byId(room, room.me)!;
  const waiting = on.filter((p) => !p.ready);
  const note = room.startsAt ? 'Vai começar!'
    : on.length < min ? `${GAMES[room.gameId].name} precisa de ${min} pessoas. Falta${min - on.length > 1 ? 'm' : ''} ${min - on.length}.`
    : me.ready ? `Esperando ${waiting.length > 2 ? `${waiting.length} pessoas` : waiting.map((p) => p.name).join(' e ')}` : 'Quando todos estiverem prontos, começa sozinho.';
  return <div class="readybox push">
    <p class="note">{note}</p>
    <button class={`btn ${me.ready ? 'green' : 'red'}`} aria-pressed={me.ready} onClick={() => s.send({ t: 'ready', on: !me.ready })}>{me.ready ? 'Pronto! ✓' : 'Estou pronto!'}</button>
  </div>;
}

function PodiumPad({ s, room, host }: { s: Session; room: RoomView; host: boolean }) {
  const me = byId(room, room.me)!, r = room.podium?.find((x) => x.pid === me.id), won = r?.place === 1 && r.score > 0;
  return <section class="pad center">
    <Mascot kind={me.avatar} pose={won ? 'festa' : 'caido'} mood={won ? 'feliz' : 'triste'} class="hero" />
    <h1 class="display">{won ? 'Você venceu!' : r ? `${r.place}º lugar` : 'Fim de jogo'}</h1>
    {r && <p>{r.score} pontos{r.stars > 0 && <> · <Star /> +{r.stars}</>}</p>}
    <p><b>Mais uma de {GAMES[room.gameId].name}?</b></p>
    <ReadyButton s={s} room={room} />
    {host && <button class="btn yellow" onClick={() => s.send({ t: 'lobby' })}>Trocar de jogo</button>}
  </section>;
}

function GamePad({ s, room, g, host }: { s: Session; room: RoomView; g: GameView; host: boolean }) {
  const mine = (g.id === 'forca' && g.turn === room.me) || (g.id === 'impostor' && g.turn === room.me) || (g.id === 'rabisco' && g.phase === 'choose' && g.drawer === room.me);
  const was = useRef(false);
  useEffect(() => { if (mine && !was.current) buzz([80, 60, 80]); was.current = mine; }, [mine]);
  const inside = g.id === 'forca' || g.id === 'rabisco' || (g.id === 'dedo' || (g.id === 'stop' ? g.mine !== null : g.id === 'telefone' ? g.plays : g.role !== null));
  return <>
    {!inside ? <section class="pad center"><Mascot kind={byId(room, room.me)!.avatar} pose="aceno" class="hero" /><h1 class="display">Quase lá!</h1><p>Você entra na próxima rodada.</p></section>
      : g.id === 'forca' ? <ForcaPad key={g.round} s={s} room={room} g={g} />
      : g.id === 'stop' ? <StopPad key={g.round} s={s} room={room} g={g} />
      : g.id === 'rabisco' ? <RabiscoPad key={g.drawId} s={s} room={room} g={g} />
      : g.id === 'telefone' ? <TelefonePad key={`${g.round}${g.step}${g.phase}`} s={s} room={room} g={g} />
      : g.id === 'dedo' ? <DedoPad key={g.round} s={s} room={room} g={g} />
      : <ImpostorPad key={g.round} s={s} room={room} g={g} />}
    {(g.phase === 'end' || g.phase === 'show') && host && <button class="btn yellow next" onClick={() => s.act({ a: 'next' })}>Continuar</button>}
  </>;
}

function Menu({ s, room, host, close }: { s: Session; room: RoomView; host: boolean; close: () => void }) {
  const [sure, setSure] = useState('');
  const ask = (id: string, label: string, run: () => void) => (
    <button class={`btn ${sure === id ? 'red' : 'plain'}`} onClick={() => { if (sure === id) { run(); close(); } else setSure(id); }}>{sure === id ? 'Toque de novo para confirmar' : label}</button>
  );
  return <div class="sheet" onClick={(e) => { if (e.target === e.currentTarget) close(); }}>
    <div class="card" role="dialog" aria-label="Menu">
      <h2 class="display">Sala {room.code}</h2>
      {host && room.phase !== 'playing' && room.players.filter((p) => p.online).length >= GAMES[room.gameId].min && ask('start', 'Começar sem esperar todos', () => s.send({ t: 'start' }))}
      {host && room.phase === 'playing' && ask('quit', 'Encerrar esta partida', () => s.send({ t: 'quit' }))}
      {host && room.players.filter((p) => p.id !== room.me).map((p) => ask(p.id, `Remover ${p.name}${p.online ? '' : ' (ausente)'}`, () => s.send({ t: 'kick', pid: p.id })))}
      {ask('leave', 'Sair da sala', () => s.send({ t: 'leave' }))}
      <button class="btn yellow" onClick={close}>Voltar</button>
    </div>
  </div>;
}
