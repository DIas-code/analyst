// Сквозная проверка 5.13: прогнозы, лучшая прямая, границы модели, расчёты, тест.
import { chromium } from 'playwright-core';
const BASE = process.env.BASE || 'http://localhost:4321';
const b = await chromium.launch({ executablePath: 'C:/Program Files/Google/Chrome/Application/chrome.exe' });
const p = await b.newPage({ viewport: { width: 1280, height: 900 } });
const errs = []; p.on('pageerror', (e) => errs.push(e.message));
const log = []; const ok = (n, c, x = '') => log.push(`${c ? 'OK  ' : 'FAIL'} ${n}${x ? ' — ' + x.replace(/\s+/g, ' ').slice(0, 220) : ''}`);
const K = async (k, n = 1) => { for (let i = 0; i < n; i++) await p.keyboard.press(k); };
const txt = (q) => p.innerText(q).catch(() => '');
await p.goto(`${BASE}/learn/5-13/`, { waitUntil: 'load' });
ok('коэффициенты в карточке', /5,05/.test(await txt('.l513-hc')) && /0,39/.test(await txt('.l513-hc')), await txt('.l513-hc'));
await p.focus('#dR'); await K('ArrowRight'); await K('ArrowRight');
ok('три прогноза', await p.$eval('#g1', (g) => g.classList.contains('ok')), await txt('#say1'));
const sse = [];
for (let i = 0; i < 3; i++) { await p.click(`#lc [data-i="${i}"]`); sse.push(Number((await txt('#say2')).match(/ошибок: ([\d\s,]+)\./)[1].replace(/\s/g, '').replace(',', '.'))); }
ok('регрессия даёт минимум ошибок', sse[2] < sse[0] && sse[2] < sse[1], sse.join(' / '));
for (const it of await p.$$('#pick .ex-item')) { const q = await it.innerText(); if (/Наклон −0,39 значит|R² ≈ 0,55|посмотреть на диаграмму/.test(q)) await (await it.$('input')).check(); }
await p.click('#pick [data-a="check"]');
ok('границы модели', (await txt('#pick .out')).includes('Верно'), await txt('#pick .out'));
for (const [h, w, e, r] of [['#q1', 1.95, 'Вычтите', 3.1], ['#q2', 0.39, 'три', 1.17], ['#q3', 74, 'квадрат', 55]]) {
  await p.fill(`${h} input`, String(w)); await p.focus(`${h} input`); await K('Enter'); ok(`${h} ошибка`, (await txt(`${h} .out`)).includes(e), await txt(`${h} .out`));
  await p.fill(`${h} input`, String(r)); await K('Enter'); ok(`${h} верно`, (await txt(`${h} .out`)).includes('Верно'), await txt(`${h} .out`));
}
for (const a of [1, 1, 1, 1]) { await p.focus('#quiz .opt[tabindex="0"]'); await K('ArrowDown', a); await K('Tab'); await K('Enter'); await K('Enter'); }
ok('5.13 урок пройден', (await txt('#finishHead')) === 'Урок пройден', `целей ${await p.$$eval('.goal.ok', (x) => x.length)}`);
if (errs.length) ok('ошибки страницы', false, errs.join(' | '));
console.log(log.join('\n'));
await b.close();
