import '@fontsource/chango/latin-400.css';
import '@fontsource/grandstander/latin-600.css';
import '@fontsource/grandstander/latin-800.css';
import '@fontsource/oleo-script/latin-400.css';
import './styles/base.css';
import './styles/tv.css';
import './styles/phone.css';
import { render } from 'preact';
import { useState } from 'preact/hooks';
import { store } from './net';
import { Phone } from './phone/Phone';
import { Tv } from './tv/Tv';
import { reducedMotion } from './ui/common';
import { Home } from './phone/Home';

if (store.get('fuzue:leve') === '1' || reducedMotion()) document.documentElement.classList.add('leve');

/** TV ou tela grande sem toque: abre direto o palco, para ninguém digitar "/tv" no controle remoto. */
function looksLikeTv() {
  if (/\b(smart-?tv|tizen|web0s|webos|hbbtv|netcast|bravia|google ?tv|android ?tv|aft[a-z]+|crkey|viera|roku)\b/i.test(navigator.userAgent)) return true;
  return innerWidth >= 900 && innerWidth > innerHeight && !matchMedia('(pointer: coarse)').matches;
}

function App() {
  const [path, set] = useState(location.pathname);
  const go = (to: string) => { history.pushState(null, '', to); set(to); };
  onpopstate = () => set(location.pathname);
  const room = /^\/s\/([a-z]{4})\/?$/i.exec(path);
  if (/^\/tv\/?$/.test(path) || (path === '/' && looksLikeTv())) return <Tv join={() => go('/entrar')} />;
  if (room) return <Phone key={room[1]} code={room[1].toUpperCase()} home={() => go('/entrar')} />;
  return <Home go={go} />;
}
render(<App />, document.getElementById('app')!);
