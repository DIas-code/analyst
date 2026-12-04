// Сквозная проверка 5.1: ширина корзины с клавиатуры, формы, чтение чисел, выводы, тест.
import { chromium } from 'playwright-core';
const BASE = process.env.BASE || 'http://localhost:4321';
const b = await chromium.launch({ executablePath: 'C:/Program Files/Google/Chrome/Application/chrome.exe' });
const p = await b.newPage({ viewport: { width: 1280, height: 900 } });
const errs = []; p.on('pageerror', (e) => errs.push(e.message));
const log = []; const ok = (n, c, x = '') => log.push(`${c ? 'OK  ' : 'FAIL'} ${n}${x ? ' — ' + x.replace(/\s+/g, ' ').slice(0, 160) : ''}`);
const K = async (k, n = 1) => { for (let i = 0; i < n; i++) await p.keyboard.press(k); };
const txt = (q) => p.innerText(q).catch(() => '');
await p.goto(`${BASE}/learn/5-1/`, { waitUntil: 'load' });
await p.focus('#bw [aria-checked="true"]'); await K('ArrowRight'); await K('ArrowRight'); await K('ArrowLeft', 3);
ok('ширина корзины с клавиатуры', await p.$eval('#g1', (g) => g.classList.contains('ok')), await txt('#say1'));
const sels = await p.$$('#cls select');
for (const [i, v] of ['right', 'sym', 'two'].entries()) await sels[i].selectOption(v);
await p.click('#cls [data-a="check"]');
ok('формы', (await txt('#cls .out')).includes('Верно'), await txt('#cls .out'));
const label = await p.$eval('#h3 svg', (s) => s.getAttribute('aria-label'));
const n510 = Number(label.match(/5k–10k: (\d+)/)[1]);
const n50 = [...label.matchAll(/(\d+)k–\d+k: (\d+)/g)].filter((m) => Number(m[1]) >= 50).reduce((s, m) => s + Number(m[2]), 0);
for (const [h, v] of [['#q1', n510], ['#q2', n50]]) {
  await p.fill(`${h} input`, String(v)); await p.focus(`${h} input`); await K('Enter');
  ok(`чтение ${h} = ${v}`, (await txt(`${h} .out`)).includes('Верно'), await txt(`${h} .out`));
}
for (const it of await p.$$('#pick .ex-item')) { const q = await it.innerText(); if (/Большинство|хвост|ширину корзины/.test(q)) await (await it.$('input')).check(); }
await p.click('#pick [data-a="check"]');
ok('выводы', (await txt('#pick .out')).includes('Верно'), await txt('#pick .out'));
for (const a of [1, 1, 1, 1]) { await p.focus('#quiz .opt[tabindex="0"]'); await K('ArrowDown', a); await K('Tab'); await K('Enter'); await K('Enter'); }
ok('5.1 урок пройден', (await txt('#finishHead')) === 'Урок пройден', `целей ${await p.$$eval('.goal.ok', (x) => x.length)}`);
if (errs.length) ok('ошибки страницы', false, errs.join(' | '));
console.log(log.join('\n'));
await b.close();
