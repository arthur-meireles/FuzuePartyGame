import { useState } from 'preact/hooks';
import { Mascot } from '../ui/Mascot';
import { Lettering } from '../ui/common';

export const LOGO_COLORS = ['#f0b429', '#ee7b30', '#e2402f', '#ec8fa0', '#8fcbe0'];

export function Home({ go }: { go: (to: string) => void }) {
  const [code, setCode] = useState('');
  const [err, setErr] = useState('');
  const enter = async (e: Event) => {
    e.preventDefault();
    if (code.length !== 4) return setErr('O código tem 4 letras.');
    try {
      const r = await fetch(`/api/rooms/${code}`);
      const d = (await r.json()) as { exists?: boolean; error?: string };
      if (d.exists) go(`/s/${code}`);
      else setErr(d.error ?? 'Não achei essa sala. Confira na TV.');
    } catch { setErr('Sem conexão. Tente de novo.'); }
  };
  return <main class="phone home">
    <Lettering text="FUZUÊ" class="logo" colors={LOGO_COLORS} />
    <p class="script">jogos de sala na sua TV</p>
    <div class="trio"><Mascot kind="cacto" pose="aceno" /><Mascot kind="tomate" pose="festa" /><Mascot kind="nuvem" pose="cintura" mood="esperto" /></div>
    <form class="card" onSubmit={enter}>
      <label for="code">Código que aparece na TV</label>
      <input id="code" class="code" value={code} maxLength={4} autocomplete="off" autocapitalize="characters" spellcheck={false} placeholder="BCDF"
        onInput={(e) => { setErr(''); setCode(e.currentTarget.value.toUpperCase().replace(/[^A-Z]/g, '')); }} />
      {err && <p class="err" role="alert">{err}</p>}
      <button class="btn red">Entrar na sala</button>
    </form>
    <button class="btn plain" onClick={() => go('/tv')}>Esta tela é a TV</button>
  </main>;
}
