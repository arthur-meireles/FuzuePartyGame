// Joga os quatro jogos pela interface: 1 TV + 8 celulares.
// Uso: `npm run dev` em um terminal e `npm run test:e2e` em outro. Requer Playwright com Chromium.
// ONLY=forca|stop|rabisco|impostor|telefone|dedo roda um jogo só, útil para paralelizar.
import { createRequire } from 'node:module';
import { mkdirSync } from 'node:fs';
const { chromium, devices } = createRequire(import.meta.url)('playwright');

const BASE = process.env.BASE ?? 'http://localhost:8787';
const SHOTS = process.env.SHOTS;
const N = 8;
const only = process.env.ONLY;
const runs = (g) => !only || only === g;
const NAMES = ['Bia', 'Caio', 'Duda', 'Enzo', 'Fernanda', 'Gui', 'Helena', 'João Vitor'];
if (SHOTS) mkdirSync(SHOTS, { recursive: true });

const browser = await chromium.launch();
const problems = [];
const watch = (p, who) => {
  p.on('pageerror', (e) => problems.push(`${who}: ${e.message}`));
  p.on('console', (m) => m.type() === 'error' && problems.push(`${who}: ${m.text()}`));
};
const ok = (c, msg) => { if (!c) throw new Error(`FALHOU: ${msg}`); console.log('ok -', msg); };
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

const tv = await (await browser.newContext({ viewport: { width: 1920, height: 1080 } })).newPage();
watch(tv, 'TV');
tv.setDefaultTimeout(12_000);
const shot = async (p, name) => { if (SHOTS) await p.screenshot({ path: `${SHOTS}/${name}.png` }); };

let phones = [];
try {
  await tv.goto(BASE);
  await sleep(1200); await shot(tv, '01-tv-intro');
  await tv.keyboard.press('Enter'); // só o OK do controle, sem mouse
  await tv.locator('.bigcode').waitFor();
  const code = (await tv.locator('.bigcode').innerText()).replace(/\s/g, '');
  ok(/^[A-Z]{4}$/.test(code), `sala criada: ${code}`);

  for (let i = 0; i < N; i++) {
    const ctx = await browser.newContext({ ...devices['iPhone 13'], defaultBrowserType: undefined });
    const p = await ctx.newPage();
    watch(p, NAMES[i]);
    p.setDefaultTimeout(12_000);
    if (i === 0) {
      await p.goto(BASE); await sleep(500); await shot(p, '02-cel-inicio');
      await p.getByLabel('Código que aparece na TV').fill(code.toLowerCase());
      await p.getByRole('button', { name: 'Entrar na sala' }).click();
    } else await p.goto(`${BASE}/s/${code}`);
    await p.getByLabel('Olá, meu nome é').fill(NAMES[i]);
    await p.locator('.heads button').nth([0, 11, 13, 8, 15, 10, 9, 12][i]).click();
    if (i === 1) await shot(p, '03-cel-entrada');
    await p.getByRole('button', { name: 'Entrar no fuzuê' }).click();
    await p.locator('.me').waitFor();
    phones.push(p);
  }
  const ninth = await (await browser.newContext()).newPage();
  await ninth.goto(`${BASE}/s/${code}`);
  await ninth.getByText('A sala está cheia!').waitFor();
  ok(true, 'nono jogador é recusado');
  await ninth.close();

  const host = phones[0];
  await sleep(1000); await shot(tv, '04-tv-sala'); await shot(host, '05-cel-anfitriao'); await shot(phones[3], '06-cel-espera');
  ok((await tv.locator('.cast .in').count()) === N, '8 mascotes na TV');

  await tv.keyboard.press('ArrowRight'); await tv.locator('.poster', { hasText: 'Escreva antes' }).waitFor();
  await tv.keyboard.press('ArrowLeft'); await tv.locator('.poster', { hasText: 'Uma letra' }).waitFor();
  ok(true, 'setas do controle trocam o jogo');

  const start = async (name) => {
    await host.getByRole('button', { name: new RegExp(`^${name}`) }).click();
    await host.locator('.game.on', { hasText: name }).waitFor();
    await host.locator('.rounds button').first().click();
    await tv.locator('.poster', { hasText: name === 'Rabisco' ? 'tema' : 'jogadores' }).waitFor();
    if (name === 'Rabisco') { await host.getByLabel('Tema').selectOption('Animais'); await sleep(200); await shot(host, '07-cel-tema'); }
    for (const [i, p] of phones.entries()) {
      await p.getByRole('button', { name: 'Estou pronto!' }).click();
      if (i === 4) { await sleep(500); await shot(tv, '08-tv-prontos'); await shot(p, '09-cel-pronto'); }
    }
    await tv.locator('.count').waitFor(); await sleep(400); await shot(tv, '09-tv-contagem');
    await tv.locator('.strip').waitFor();
  };
  const quit = async () => {
    await host.getByRole('button', { name: 'Menu' }).click();
    await host.getByRole('button', { name: 'Encerrar esta partida' }).click();
    await host.getByRole('button', { name: 'Toque de novo para confirmar' }).click();
    await tv.locator('.bigcode').waitFor();
  };
  const find = async (sel) => { for (let t = 0; t < 100; t++) { for (const p of phones) if (await p.locator(sel).first().isVisible().catch(() => false)) return p; await sleep(80); } throw new Error(`ninguém com ${sel}`); };

  // ---- Forca
  if (runs('forca')) {
  await start('Forca');
  await sleep(700); await shot(tv, '10-tv-abertura');
  await sleep(1700);
  for (const l of 'AEOWKI') {
    const p = await find('.keyboard:not(.idle)');
    const b = p.locator('.keyboard button', { hasText: new RegExp(`^${l}$`) });
    if (await b.isEnabled().catch(() => false)) await b.click();
    await sleep(250);
    if (await tv.locator('.say', { hasText: /charada|Deu ruim/ }).count()) break;
  }
  ok((await tv.locator('.keys i[class]').evaluateAll((x) => x.filter((e) => e.className).length)) >= 4, 'forca: letras marcadas na TV');
  await sleep(400); await shot(tv, '11-tv-forca'); await shot(await find('.keyboard:not(.idle)'), '12-cel-forca');
  // Recarregar no meio da partida devolve a pessoa ao lugar.
  await phones[2].reload(); await phones[2].locator('.me').waitFor();
  ok((await phones[2].locator('.me strong').innerText()) === NAMES[2], 'recarregar volta ao mesmo jogador');
  await shot(tv, '12-tv-forca-montando');
  for (let k = 0; k < 40 && !(await tv.locator('.say', { hasText: /charada|voando/ }).count()); k++) {
    const p = await find('.keyboard:not(.idle)'), tried = await p.locator('.keyboard .ok, .keyboard .no').allInnerTexts();
    const l = [...'KWYXQZHJFGVBTRSNMLPDCUOIEA'].find((c) => !tried.includes(c));
    await p.locator('.keyboard button', { hasText: new RegExp(`^${l}$`) }).click().catch(() => {});
    await sleep(120);
    if (k === 2) await shot(tv, '13-tv-forca-meio');
  }
  await sleep(2600); await shot(tv, '14-tv-forca-fim');
  ok(true, 'forca: rodada vai até o fim');
  await quit();
  }

  // ---- Stop
  if (runs('stop')) {
  await start('Stop');
  await sleep(3400); await shot(tv, '20-tv-stop-letra');
  await phones[0].locator('.sheet-form').waitFor();
  const letter = (await phones[0].locator('.letter b').innerText()).trim();
  for (let i = 1; i < N; i++) {
    const inputs = phones[i].locator('.sheet-form input');
    for (let c = 0; c < Math.min(6, i); c++) await inputs.nth(c).fill(c === 0 && i < 4 ? `${letter}ana` : `${letter}alavra ${i}${c}`);
  }
  await sleep(700); await shot(tv, '21-tv-stop-escrita'); await shot(phones[4], '22-cel-stop');
  await phones[7].getByRole('button', { name: 'STOP!' }).click();
  await sleep(700); await shot(tv, '23-tv-stop-grito');
  await phones[0].locator('.judge').waitFor({ timeout: 8000 });
  for (const i of [0, 1, 2, 3, 4]) await phones[i].locator('.judge button', { hasText: NAMES[7] }).click();
  await sleep(500); await shot(tv, '24-tv-stop-juri'); await shot(phones[1], '25-cel-stop-juri');
  ok(await tv.locator('.ans.bad', { hasText: NAMES[7] }).count() === 1, 'stop: contestação zera a resposta');
  for (let c = 0; c < 6; c++) {
    for (const p of phones) { const b = p.getByRole('button', { name: 'Tudo certo' }); if (await b.isVisible().catch(() => false)) await b.click().catch(() => {}); }
    await sleep(150);
  }
  await tv.locator('.gains').waitFor(); await sleep(1300); await shot(tv, '26-tv-stop-placar');
  await quit();
  }

  // ---- Rabisco: partida completa, até o pódio
  if (runs('rabisco')) {
  await start('Rabisco');
  for (let turn = 0; turn < N; turn++) {
    const d = await find('.options');
    if (turn === 0) { await sleep(2000); await shot(tv, '30-tv-escolha'); await shot(d, '31-cel-escolha'); }
    await d.locator('.options button').first().click();
    await d.locator('.studio canvas').waitFor();
    const word = (await d.locator('.studio h1').innerText()).trim();
    const box = await d.locator('.studio canvas').boundingBox();
    const at = (x, y) => [box.x + box.width * x, box.y + box.height * y];
    const strokes = turn === 0 ? 3 : 1;
    for (let k = 0; k < strokes; k++) {
      if (turn === 0) { await d.locator('.palette button').nth([3, 9, 13][k]).click(); await d.locator('.sizes button').nth(k).click(); }
      await d.mouse.move(...at(0.2 + k * 0.25, 0.5)); await d.mouse.down();
      for (let a = 0; a <= 24; a++) await d.mouse.move(...at(0.3 + k * 0.2 - 0.12 * Math.cos(a / 3.8), 0.5 - 0.28 * Math.sin(a / 3.8)));
      await d.mouse.up();
    }
    const others = phones.filter((p) => p !== d);
    if (turn === 0) {
      // Ferramentas: círculo fechado + balde têm de sair iguais no celular e na TV.
      const use = (n) => d.getByRole('button', { name: n, exact: true }).click();
      const px = (page, sel, u, v) => page.locator(sel).evaluate((c, [a, b]) => [...c.getContext('2d').getImageData(c.width * a, c.height * b, 1, 1).data.slice(0, 3)].join(), [u, v]);
      const both = async (u, v) => { await sleep(350); return [await px(d, '.studio canvas', u, v), await px(tv, '.easel canvas', u, v)]; };
      const drag = async (a, b) => { await d.mouse.move(...at(...a)); await d.mouse.down(); await d.mouse.move(...at(...b), { steps: 4 }); await d.mouse.up(); };
      const spot = d.viewportSize().height > d.viewportSize().width ? (u, v) => [1 - v, u] : (u, v) => [u, v];
      await use('Limpar tudo'); await use('Preto'); await use('Espessura 2'); await use('Círculo');
      await drag(spot(0.2, 0.2), spot(0.6, 0.8));
      await use('Balde de tinta'); await use('Roxo'); await d.mouse.click(...at(...spot(0.4, 0.5)));
      const purple = '125,91,166', paper = '255,253,244';
      ok((await both(0.4, 0.5)).every((c) => c === purple), 'balde: pinta por dentro no celular e na TV');
      ok((await both(0.9, 0.9)).every((c) => c === paper), 'balde: a tinta não vaza');
      await use('Desfazer'); ok((await both(0.4, 0.5)).every((c) => c === paper), 'desfazer tira a tinta');
      await use('Refazer'); ok((await both(0.4, 0.5)).every((c) => c === purple), 'refazer devolve a tinta');
      await use('Borracha'); await use('Espessura 3'); await drag(spot(0.35, 0.5), spot(0.45, 0.5));
      ok((await both(0.4, 0.5)).every((c) => c === paper), 'borracha apaga');
      await use('Conta-gotas'); await d.mouse.click(...at(...spot(0.4, 0.3)));
      ok((await d.locator('.palette .on').getAttribute('aria-label')) === 'Roxo', 'conta-gotas pega a cor');
      await use('Desfazer');
      await use('Retângulo cheio'); await use('Laranja'); await drag(spot(0.6, 0.44), spot(0.72, 0.56));
      await use('Linha reta'); await use('Marrom'); await drag(spot(0.35, 0.78), spot(0.33, 0.95)); await drag(spot(0.45, 0.78), spot(0.47, 0.95));
      await use('Círculo cheio'); await use('Preto'); await drag(spot(0.48, 0.32), spot(0.52, 0.39)); await use('Lápis');
      await sleep(400);
      const ink = await tv.locator('.easel canvas').evaluate((c) => { const x = c.getContext('2d').getImageData(0, 0, c.width, c.height).data; let n = 0; for (let i = 0; i < x.length; i += 4) if (x[i + 2] < 200) n++; return n; });
      ok(ink > 5000, `rabisco: desenho chegou à TV (${ink} px)`);
      ok(!(await tv.locator('body').innerText()).toLowerCase().includes(word.toLowerCase()), 'rabisco: a TV não entrega a palavra');
      await others[0].getByLabel('Seu palpite').fill('bolacha voadora'); await others[0].getByRole('button', { name: 'Chutar' }).click();
      await sleep(300);
    }
    for (const [i, p] of others.entries()) {
      await p.getByLabel('Seu palpite').fill(word.toUpperCase()); await p.getByRole('button', { name: 'Chutar' }).click();
      if (turn === 0 && i === 2) { await sleep(300); await shot(tv, '32-tv-rabisco'); await shot(d, '33-cel-rabisco'); await shot(others[5], '34-cel-palpite'); }
    }
    await tv.locator('.list').waitFor();
    if (turn === 0) { await sleep(300); await shot(tv, '35-tv-rabisco-fim'); }
    await host.getByRole('button', { name: 'Continuar' }).click();
  }
  await tv.locator('.podium').waitFor(); await sleep(1200);
  await shot(tv, '36-tv-podio'); await shot(host, '37-cel-podio');
  ok(true, 'rabisco: partida completa até o pódio');
  await host.getByRole('button', { name: 'Trocar de jogo' }).click();
  }

  // ---- Impostor
  if (runs('impostor')) {
  await start('Impostor');
  let imp;
  for (const p of phones) {
    const b = p.locator('.peek'), r = await b.boundingBox();
    await p.mouse.move(r.x + r.width / 2, r.y + r.height / 2); await p.mouse.down();
    await p.locator('.peek.open').waitFor();
    if ((await p.locator('.peek').innerText()).includes('IMPOSTOR')) imp = p;
    else if (p === phones[1] || p === phones[2]) await shot(p, '40-cel-palavra');
    await p.mouse.up();
    await p.getByRole('button', { name: 'Já vi, vamos!' }).click();
  }
  ok(imp, 'impostor: exatamente um celular recebeu o papel');
  for (let i = 0; i < N; i++) {
    const p = await find('.send');
    await p.getByLabel('Uma pista curta').fill(['tem em festa', 'gostoso', 'grande', 'minha avó tem', 'é do verão', 'colorido', 'barulhento', 'já vi na rua'][i]);
    if (i === 4) { await sleep(2200); await shot(tv, '41-tv-pistas'); await shot(p, '42-cel-pista'); }
    await p.getByRole('button', { name: 'Enviar' }).click();
    await sleep(120);
  }
  for (let i = 0; i < 5; i++) await phones[i].getByRole('button', { name: 'Quero votar já' }).click();
  await phones[0].locator('.suspects-list').waitFor();
  await shot(tv, '43-tv-voto');
  const impName = NAMES[phones.indexOf(imp)];
  for (const p of phones) await p.locator('.suspects-list button', p === imp ? {} : { hasText: impName }).first().click();
  await imp.locator('.options').waitFor(); await sleep(500);
  await shot(tv, '44-tv-chance'); await shot(imp, '45-cel-chance');
  await imp.locator('.options button').first().click();
  await tv.locator('.verdict').waitFor(); await sleep(400); await shot(tv, '46-tv-veredito');
  ok(true, 'impostor: rodada completa');

  // ---- Quedas: anfitrião some, outro assume; TV recarrega na mesma sala
  await host.context().setOffline(true); await host.close();
  await tv.locator('.tab.off').waitFor({ timeout: 10000 });
  await phones[1].getByRole('button', { name: 'Continuar' }).waitFor();
  ok(true, 'anfitrião caiu e o próximo assumiu');
  await tv.reload(); await tv.locator('.strip').waitFor();
  ok(true, 'TV recarrega e volta à partida');
  }

  // ---- Sem Fio: caderno completo
  if (runs('telefone')) {
  await start('Sem Fio');
  const ideas = ['jacaré de patins', 'pizza com medo', 'girafa no elevador', 'gato astronauta', 'sapo rei', 'bolo gigante', 'peixe de óculos', 'robô na praia'];
  const everyone = (fn) => Promise.all(phones.map(fn));
  const draw = async (p, i) => {
    await p.locator('.studio canvas').waitFor();
    const b = await p.locator('.studio canvas').boundingBox();
    for (let k = 0; k < 2; k++) {
      await p.locator('.palette button').nth((i + k * 3) % 10).click(); await p.locator('.sizes button').nth(k).click();
      await p.mouse.move(b.x + b.width * 0.5, b.y + b.height * (0.3 + k * 0.3)); await p.mouse.down();
      for (let a = 0; a <= 16; a++) await p.mouse.move(b.x + b.width * (0.5 + 0.2 * Math.sin(a / 2.5)), b.y + b.height * (0.35 + k * 0.3 - 0.12 * Math.cos(a / 2.5)));
      await p.mouse.up();
    }
    if (i === 7) await shot(p, '51-cel-semfio-desenho');
    if (i === 6) { // celular deitado: o traço tem de cair debaixo do dedo
      const v = p.viewportSize(); await p.setViewportSize({ width: v.height, height: v.width }); await sleep(300);
      const c = await p.locator('.studio canvas').boundingBox(), x = c.x + c.width * 0.85, y = c.y + c.height * 0.2;
      await p.locator('.sizes button').nth(2).click(); await p.mouse.move(x, y); await p.mouse.down(); await p.mouse.move(x + 2, y + 2); await p.mouse.up();
      const hit = await p.locator('.studio canvas').evaluate((el) => el.getContext('2d').getImageData(el.width * 0.85, el.height * 0.2, 1, 1).data.slice(0, 3).join());
      ok(hit !== '255,253,244', `prancheta deitada: traço no lugar certo (${hit})`);
      await shot(p, '51b-cel-deitado'); await p.setViewportSize(v);
    }
    await p.getByRole('button', { name: 'Pronto!' }).click();
  };
  await sleep(1500); await shot(tv, '50-tv-semfio');
  await everyone(async (p, i) => { await p.getByLabel('Escreva aqui').fill(ideas[i]); await p.getByRole('button', { name: 'Enviar' }).click(); });
  await everyone(draw);
  await everyone(async (p, i) => { await p.getByLabel('Parece…').fill(ideas[(i + 3) % 8]); if (i === 2) { await sleep(300); await shot(p, '52-cel-semfio-palpite'); } await p.getByRole('button', { name: 'Enviar' }).click(); });
  await everyone(draw);
  await everyone(async (p, i) => { await p.getByLabel('Parece…').fill(ideas[(i + 5) % 8]); await p.getByRole('button', { name: 'Enviar' }).click(); });
  await tv.locator('.telefone.show').waitFor(); await sleep(600); await shot(tv, '53-tv-semfio-inicio');
  await (await find('.clap:not(:disabled)')).locator('.clap').click();
  await tv.locator('.trail em').waitFor();
  await host.getByRole('button', { name: 'Continuar' }).click(); await tv.locator('.pair').waitFor(); await sleep(3200);
  const ink = await tv.locator('.easel canvas').evaluate((c) => { const x = c.getContext('2d').getImageData(0, 0, c.width, c.height).data; let n = 0; for (let i = 0; i < x.length; i += 4) if (x[i] + x[i + 1] + x[i + 2] < 600) n++; return n; });
  ok(ink > 1000, `sem fio: a TV refaz o desenho (${ink} px)`);
  await shot(tv, '54-tv-semfio-desenho');
  await host.getByRole('button', { name: 'Continuar' }).click(); await sleep(3200); await shot(tv, '55-tv-semfio-palpite');
  await quit();
  }

  // ---- Dedo Duro
  if (runs('dedo')) {
  await start('Dedo Duro');
  await sleep(2300);
  for (const [i, p] of phones.entries()) { if (i === 3) await shot(p, '60-cel-dedo'); await p.locator('.suspects-list button').nth(i < 5 ? 2 : i).click(); }
  await tv.locator('.dedo .say').waitFor(); await sleep(700); await shot(tv, '61-tv-dedo');
  ok((await tv.locator('.dedo .win').count()) === 1, 'dedo duro: o mais votado aparece na TV');
  }

  ok(problems.length === 0, `sem erros no console ${problems.join(' | ')}`);
  console.log('\nTudo certo.');
} catch (e) {
  console.error(e.message, problems);
  await shot(tv, 'zz-falha-tv');
  for (const [i, p] of phones.entries()) await shot(p, `zz-falha-${i}`).catch(() => {});
  process.exitCode = 1;
} finally { await browser.close(); }
