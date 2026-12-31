import qrcode from 'qrcode-generator';
import { useEffect, useMemo, useRef, useState } from 'preact/hooks';
import { GAMES, GAME_IDS, MAX_PLAYERS, type GameView, type RoomView } from '../../shared/types';
import { useSession, useWakeLock, type Session } from '../net';
import { LOGO_COLORS } from '../phone/Home';
import { hello, hurry, music, play, setSoundMode, soundMode, unlock, type SoundMode } from '../sound';
import { byId, Clock, Iris, Lettering, Ribbon, Star, useSeconds } from '../ui/common';
import { GameArt } from '../ui/icons';
import { LOOK, Mascot } from '../ui/Mascot';
import { Film, Scene } from '../ui/Scene';
import { store } from '../net';
import { DedoTv, ForcaTv, ImpostorTv, RabiscoTv, StopTv, TelefoneTv } from './games';

const KEY = 'fuzue:tv';
const saved = () => { try { return sessionStorage.getItem(KEY); } catch { return null; } };
const save = (c: string | null) => { try { c ? sessionStorage.setItem(KEY, c) : sessionStorage.removeItem(KEY); } catch { /* sem armazenamento */ } };

/** Palco fixo de 160x90 rem: tudo escala junto, de 720p a 4K. */
function useStage() {
  useEffect(() => {
    const el = document.documentElement;
    const fit = () => { el.style.fontSize = `${Math.min(innerWidth / 160, innerHeight / 90)}px`; };
    el.classList.add('is-tv');
    fit();
    addEventListener('resize', fit);
    return () => { removeEventListener('resize', fit); el.classList.remove('is-tv'); el.style.fontSize = ''; };
  }, []);
}

export function Tv({ join }: { join: () => void }) {
  useStage();
  useWakeLock();
  const [code, setCode] = useState(saved);
  const [err, setErr] = useState('');
  const [busy, setBusy] = useState(false);
  const open = async () => {
    unlock();
    setBusy(true); setErr('');
    try {
      const r = await fetch('/api/rooms', { method: 'POST' });
      const d = (await r.json()) as { code?: string; error?: string };
      if (d.code) { save(d.code); setCode(d.code); } else setErr(d.error ?? 'Algo deu errado.');
    } catch { setErr('Sem conexão com o servidor.'); }
    setBusy(false);
  };
  if (code) return <TvRoom key={code} code={code} reset={() => { save(null); setCode(null); }} />;
  return <div class="tv">
    <Scene name="palco" />
    <div class="stage intro">
      <p class="script">Senhoras e senhores, com vocês…</p>
      <Lettering text="FUZUÊ" class="logo" colors={LOGO_COLORS} />
      <button class="btn red big" autofocus onClick={open} disabled={busy}>{busy ? 'Abrindo as cortinas…' : 'Abrir a sala'}</button>
      <p class="err" role="alert">{err || 'Aperte OK no controle para começar'}</p>
      <button class="aslink" onClick={join}>Quero jogar neste aparelho</button>
      <div class="intro-cast">
        <Mascot kind="cacto" pose="aceno" /><Mascot kind="flor" pose="festa" /><Mascot kind="radio" pose="cintura" mood="esperto" />
        <Mascot kind="tomate" pose="festa" /><Mascot kind="cogumelo" pose="aceno" mood="uau" /><Mascot kind="abacaxi" pose="cintura" />
      </div>
    </div>
    <Film /><Iris />
  </div>;
}

function Toggles() {
  const [m, setM] = useState(soundMode());
  const label = { tudo: 'Som: ligado', efeitos: 'Som: sem música', mudo: 'Som: desligado' }[m];
  const next = ({ tudo: 'efeitos', efeitos: 'mudo', mudo: 'tudo' } as const)[m] as SoundMode;
  const [lite, setLite] = useState(document.documentElement.classList.contains('leve'));
  return <div class="toggles">
    <button onClick={() => { unlock(); setSoundMode(next); setM(next); play('pop'); }}>{label}</button>
    <button onClick={() => { document.documentElement.classList.toggle('leve', !lite); store.set('fuzue:leve', lite ? '0' : '1'); setLite(!lite); }}>{lite ? 'Efeitos: leves' : 'Efeitos: completos'}</button>
  </div>;
}

function TvRoom({ code, reset }: { code: string; reset: () => void }) {
  const s = useSession('tv', code);
  const room = s?.room ?? null;
  useSounds(room);
  useEffect(() => {
    // Recarregou a página: o som volta no primeiro toque no controle.
    const f = () => { unlock(); if (roomRef.current) music(tuneFor(roomRef.current)); };
    addEventListener('pointerdown', f, { once: true }); addEventListener('keydown', f, { once: true });
    return () => { removeEventListener('pointerdown', f); removeEventListener('keydown', f); };
  }, []);
  const roomRef = useRef(room);
  roomRef.current = room;

  if (s?.status === 'gone') return <div class="tv"><Scene name="palco" /><div class="stage intro">
    <Lettering text="FIM" class="logo" colors={LOGO_COLORS} /><p class="script">{s.goneReason}</p>
    <button class="btn red big" autofocus onClick={reset}>Abrir outra sala</button></div><Film /></div>;
  if (!s || !room) return <div class="tv"><Scene name="palco" /><div class="stage intro"><p class="script">Afinando a banda…</p></div><Film /></div>;

  const scene = room.phase === 'playing' ? room.gameId : 'palco';
  return <div class={`tv scene-${scene}`}>
    <Scene name={scene} />
    <div class="stage">
      {room.phase === 'lobby' && <Lobby room={room} s={s} />}
      {room.phase === 'podium' && <Podium room={room} s={s} />}
      {room.phase === 'playing' && room.game && <Playing room={room} g={room.game} s={s} />}
    </div>
    {s.status === 'lost' && <div class="lost">Reconectando…</div>}
    <Film />
    <Iris key={`${room.phase}${scene}`} />
  </div>;
}

function Qr({ url }: { url: string }) {
  const d = useMemo(() => {
    const q = qrcode(0, 'M');
    q.addData(url);
    q.make();
    const n = q.getModuleCount();
    let path = '';
    for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) if (q.isDark(y, x)) path += `M${x} ${y}h1v1h-1z`;
    return { n, path };
  }, [url]);
  return <svg class="qr" viewBox={`-3 -3 ${d.n + 6} ${d.n + 6}`} role="img" aria-label="QR Code para entrar" shape-rendering="crispEdges">
    <rect x="-3" y="-3" width={d.n + 6} height={d.n + 6} fill="#fffdf4" /><path d={d.path} fill="#1d1512" />
  </svg>;
}

/** Contagem depois que todo mundo deu o pronto. */
function Countdown({ at, skew }: { at: number; skew: number }) {
  const n = useSeconds(at, skew);
  useEffect(() => { play(n ? 'count' : 'go'); }, [n]);
  return <div class="count"><p class="script">Todo mundo pronto!</p><b key={n}>{n || 'Já!'}</b></div>;
}

function readyHint(room: RoomView, min: number) {
  const on = room.players.filter((p) => p.online), ok = on.filter((p) => p.ready).length;
  if (!on.length) return 'Aponte a câmera do celular para o QR Code e entre!';
  if (on.length < min) return `Faltam ${min - on.length} para jogar ${GAMES[room.gameId].name}`;
  return `Toquem em “Estou pronto!” no celular: ${ok} de ${on.length}`;
}

function Lobby({ room, s }: { room: RoomView; s: Session }) {
  const turn = (d: number) => {
    const gameId = GAME_IDS[(GAME_IDS.indexOf(room.gameId) + d + GAME_IDS.length) % GAME_IDS.length];
    s.send({ t: 'pick', gameId, rounds: GAMES[gameId].rounds.default });
  };
  const turnRef = useRef(turn);
  turnRef.current = turn;
  useEffect(() => {
    // Setas do controle remoto trocam o jogo em cartaz.
    const key = (e: KeyboardEvent) => {
      const d = e.key === 'ArrowLeft' ? -1 : e.key === 'ArrowRight' ? 1 : 0;
      if (d) { e.preventDefault(); turnRef.current(d); }
    };
    addEventListener('keydown', key);
    return () => removeEventListener('keydown', key);
  }, []);
  const g = GAMES[room.gameId], url = `${location.origin}/s/${room.code}`;
  return <div class="lobby">
    <Lettering text="FUZUÊ" class="logo small" colors={LOGO_COLORS} />
    <section class="paper join">
      <Qr url={url} />
      <div>
        <h2>Aponte a câmera</h2>
        <p>ou entre em <b>{location.host}</b> com o código</p>
        <div class="bigcode">{Array.from(room.code).map((c, i) => <b key={i}>{c}</b>)}</div>
      </div>
    </section>
    <button class="arrow prev" aria-label="Jogo anterior" onClick={() => turn(-1)}>‹</button>
    <button class="arrow nextg" aria-label="Próximo jogo" onClick={() => turn(1)}>›</button>
    <section class="paper poster" key={room.gameId}>
      <GameArt id={room.gameId} />
      <p class="script">Em cartaz · {GAME_IDS.indexOf(room.gameId) + 1} de {GAME_IDS.length}</p>
      <Lettering text={g.name.toUpperCase()} class="title" colors={['#e2402f']} />
      <p class="tag">{g.tagline}</p>
      <ol>{g.how.map((h) => <li key={h}>{h}</li>)}</ol>
      <p class="foot">{room.rounds} {room.rounds === 1 ? g.rounds.label.replace(/s$/, '') : g.rounds.label} · {room.gameId === 'rabisco' ? `tema: ${room.theme}` : `a partir de ${g.min} jogadores`}</p>
    </section>
    <div class="cast">
      {Array.from({ length: MAX_PLAYERS }, (_, i) => {
        const p = room.players[i];
        return p ? <figure key={p.id} class={`in ${p.online ? '' : 'off'}`}>
          <Mascot kind={p.avatar} pose={(['aceno', 'festa', 'cintura', 'parado'] as const)[i % 4]} />
          <figcaption style={{ background: LOOK[p.avatar].color }}>{p.name}{p.stars > 0 && <em><Star />{p.stars}</em>}</figcaption>
          {p.ready ? <span class="hostmark ok">pronto!</span> : p.id === room.hostId && <span class="hostmark">anfitrião</span>}
        </figure> : <figure key={i} class="empty"><span>?</span></figure>;
      })}
    </div>
    <p class="hint">{readyHint(room, g.min)}</p>
    {room.startsAt && <Countdown at={room.startsAt} skew={s.skew} />}
    <Toggles />
  </div>;
}

function Podium({ room, s }: { room: RoomView; s: Session }) {
  const rows = (room.podium ?? []).map((r) => ({ ...r, p: byId(room, r.pid)! })).filter((r) => r.p);
  const top = rows.slice(0, 3), rest = rows.slice(3), order = [top[1], top[0], top[2]].filter(Boolean);
  return <div class="podium">
    <Lettering text="E O VENCEDOR É…" class="title" colors={['#fff8e4', '#f0b429']} />
    <div class="blocks">
      {order.map((r) => <div key={r.pid} class={`block p${r.place}`}>
        <Mascot kind={r.p.avatar} pose={r.place === 1 ? 'festa' : 'aceno'} mood={r.place === 1 ? 'feliz' : 'esperto'} />
        <div class="box" style={{ background: LOOK[r.p.avatar].color }}><b>{r.place}º</b><strong>{r.p.name}</strong><span>{r.score} pts</span>
          <i>{Array.from({ length: r.stars }, (_, i) => <Star key={i} />)}</i></div>
      </div>)}
    </div>
    <div class="rest">{rest.map((r) => <div key={r.pid} class="ticket"><Mascot bust kind={r.p.avatar} mood="triste" /><span>{r.place}º {r.p.name}</span><b>{r.score}</b></div>)}</div>
    <p class="hint">Mais uma? Todo mundo pronto e recomeça!</p>
    <button class="btn yellow again" autofocus onClick={() => s.send({ t: 'lobby' })}>Trocar de jogo</button>
    {room.startsAt && <Countdown at={room.startsAt} skew={s.skew} />}
  </div>;
}

const UNIT: Record<GameView['id'], string> = { forca: 'Palavra', stop: 'Letra', rabisco: 'Volta', impostor: 'Rodada', telefone: 'Rodada', dedo: 'Pergunta' };

/** Marca, no rodapé, de quem é a vez e quem já fez sua parte. */
function marks(g: GameView): { turn: string | null; done: string[] } {
  switch (g.id) {
    case 'forca': return { turn: g.turn, done: [] };
    case 'stop': return { turn: g.phase === 'write' ? g.stoppedBy : null, done: g.review ? g.review.ready : [] };
    case 'rabisco': return { turn: g.drawer, done: g.correct.map((c) => c.pid) };
    case 'telefone': return { turn: g.show ? g.show.pages[g.show.pages.length - 1].pid : null, done: g.ready };
    case 'dedo': return { turn: null, done: g.phase === 'vote' ? g.voted : [] };
    case 'impostor': return { turn: g.turn, done: g.phase === 'vote' ? g.voted : g.ready };
  }
}

function Playing({ room, g, s }: { room: RoomView; g: GameView; s: Session }) {
  const { turn, done } = marks(g);
  return <div class={`play play-${g.id}`}>
    <header class="hud">
      <div class="sign"><Lettering text={GAMES[g.id].name.toUpperCase()} class="title" colors={['#f0b429']} /></div>
      <Ribbon>{UNIT[g.id]} {g.round} de {g.rounds}</Ribbon>
      <Clock endsAt={g.endsAt} skew={s.skew} onTick={(n, total) => {
        const tense = total >= 20 && g.phase !== 'end' && g.phase !== 'show';
        hurry(tense && n <= 10 && n > 0);
        if (tense && n > 0 && n <= 5) play(n % 2 ? 'tick' : 'tock');
      }} />
    </header>
    <div class="arena">
      {g.id === 'forca' && <ForcaTv g={g} room={room} />}
      {g.id === 'stop' && <StopTv g={g} room={room} />}
      {g.id === 'rabisco' && <RabiscoTv g={g} room={room} s={s} />}
      {g.id === 'telefone' && <TelefoneTv g={g} room={room} s={s} />}
      {g.id === 'dedo' && <DedoTv g={g} room={room} />}
      {g.id === 'impostor' && <ImpostorTv g={g} room={room} />}
    </div>
    <footer class="strip">
      {room.players.map((p) => <div key={p.id} class={`tab ${p.id === turn ? 'turn' : ''} ${p.online ? '' : 'off'}`}>
        <i class="medal" style={{ background: LOOK[p.avatar].color }}><Mascot bust kind={p.avatar} mood={!p.online ? 'triste' : p.id === turn ? 'uau' : 'feliz'} /></i>
        <div><strong>{p.name}</strong><b key={p.score}>{p.score}</b></div>
        {done.includes(p.id) && <span class="check" aria-label="pronto">✓</span>}
      </div>)}
    </footer>
    <Splash key={`${g.id}${g.round}`} text={`${UNIT[g.id].toUpperCase()} ${g.round}!`} />
  </div>;
}

function Splash({ text }: { text: string }) {
  const [on, set] = useState(true);
  useEffect(() => { const t = setTimeout(() => set(false), 1900); return () => clearTimeout(t); }, []);
  return on ? <div class="splash"><Lettering text={text} class="logo" colors={['#fff8e4', '#f0b429']} /></div> : null;
}

const tuneFor = (r: RoomView) => (r.phase === 'playing' ? r.gameId : r.phase === 'podium' ? 'podio' : 'sala');

function useSounds(room: RoomView | null) {
  const prev = useRef<RoomView | null>(null);
  useEffect(() => {
    const a = prev.current, b = room;
    prev.current = b;
    if (!b) return;
    if (!a || a.phase !== b.phase) {
      music(tuneFor(b));
      if (a) play(b.phase === 'podium' ? 'cheer' : 'whoosh');
      return;
    }
    const fresh = b.players.filter((p) => !a.players.some((q) => q.id === p.id));
    if (fresh.length) return hello(fresh[0].avatar);
    const ready = (r: RoomView) => r.players.filter((p) => p.ready).length;
    if (ready(b) > ready(a)) return play('ready');
    if (b.phase === 'lobby' && a.gameId !== b.gameId) return play('flip');
    const g = a.game, h = b.game;
    if (!g || !h) return;
    if (g.id === 'forca' && h.id === 'forca') {
      if (h.last && h.last.seq !== g.last?.seq) play(h.phase === 'end' ? (h.solved ? 'cheer' : 'flyaway') : h.last.ok ? 'good' : 'piece');
      else if (h.phase !== g.phase) play(h.phase === 'end' ? (h.solved ? 'cheer' : 'flyaway') : 'whoosh');
    } else if (g.id === 'stop' && h.id === 'stop') {
      if (h.phase === 'draw' && g.phase !== 'draw') play('reel');
      else if (h.stoppedBy && !g.stoppedBy) play('bell');
      else if (h.phase !== g.phase) play(h.phase === 'write' ? 'go' : h.phase === 'end' ? 'fanfare' : 'page');
      else if (h.review?.cat !== g.review?.cat) play('page');
    } else if (g.id === 'rabisco' && h.id === 'rabisco') {
      if (h.phase !== g.phase) play(h.phase === 'end' ? (h.correct.length ? 'fanfare' : 'bad') : h.phase === 'draw' ? 'go' : 'whoosh');
      else if (h.correct.length > g.correct.length) play('good');
      else if (h.feed.length && h.feed[h.feed.length - 1].seq !== g.feed[g.feed.length - 1]?.seq) play('pop');
    } else if (g.id === 'telefone' && h.id === 'telefone') {
      const likes = (v: typeof h) => v.show?.pages.reduce((n, p) => n + p.likes, 0) ?? 0;
      if (h.show && h.show.id !== g.show?.id) play(h.show.pages.length === 1 ? 'drum' : 'page');
      else if (h.phase !== g.phase) play('whoosh');
      else if (likes(h) > likes(g)) play('heart');
      else if (h.ready.length > g.ready.length) play('ready');
    } else if (g.id === 'dedo' && h.id === 'dedo') {
      if (h.phase !== g.phase) play(h.phase === 'end' ? 'drum' : 'whoosh');
      else if (h.voted.length > g.voted.length) play('stamp');
    } else if (g.id === 'impostor' && h.id === 'impostor') {
      if (h.phase !== g.phase) play(h.phase === 'guess' || h.phase === 'vote' ? 'sting' : h.phase === 'end' ? 'fanfare' : 'whoosh');
      else if (h.voted.length > g.voted.length) play('stamp');
      else if (h.clues.length > g.clues.length) play('pop');
    }
  }, [room]);
  useEffect(() => () => music(null), []);
}
