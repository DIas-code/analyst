// Сквозная проверка 5.9: интервалы, 100 интервалов, доля, расчёты, тест.
import { chromium } from 'playwright-core';
const BASE = process.env.BASE || 'http://localhost:4321';
const b = await chromium.launch({ executablePath: 'C:/Program Files/Google/Chrome/Application/chrome.exe' });
const p = await b.newPage({ viewport: { width: 1280, height: 900 } });
const errs = []; p.on('pageerror', (e) => errs.push(e.message));
const log = []; const ok = (n, c, x = '') => log.push(`${c ? 'OK  ' : 'FAIL'} ${n}${x ? ' — ' + x.replace(/\s+/g, ' ').slice(0, 220) : ''}`);
const K = async (k, n = 1) => { for (let i = 0; i < n; i++) await p.keyboard.press(k); };
const txt = (q) => p.innerText(q).catch(() => '');
await p.goto(`${BASE}/learn/5-9/`, { waitUntil: 'load' });
for (let i = 0; i < 3; i++) await p.click('#one');
ok('три выборки', await p.$eval('#g1', (g) => g.classList.contains('ok')), await txt('#oneOut'));
await p.click('#hundred'); const a1 = await txt('#say2'); await p.click('#hundred');
const hits = Number((await txt('#say2')).match(/(\d+) из 100/)[1]);
ok('100 интервалов: около 95 накрывают', hits >= 88 && hits <= 100 && await p.$eval('#g2', (g) => g.classList.contains('ok')), a1 + ' || ' + (await txt('#say2')));
await p.focus('#nR'); await K('ArrowRight'); await K('ArrowRight');
ok('интервал доли', await p.$eval('#g3', (g) => g.classList.contains('ok')), await txt('#pOut'));
for (const [h, w, e, r] of [['#q1', 1000, 'SE', 1960], ['#q2', 1.5, 'SE', 2.9]]) {
  await p.fill(`${h} input`, String(w)); await p.focus(`${h} input`); await K('Enter'); ok(`${h} ошибка`, (await txt(`${h} .out`)).includes(e), await txt(`${h} .out`));
  await p.fill(`${h} input`, String(r)); await K('Enter'); ok(`${h} верно`, (await txt(`${h} .out`)).includes('Верно'), await txt(`${h} .out`));
}
for (const a of [1, 1, 1, 1]) { await p.focus('#quiz .opt[tabindex="0"]'); await K('ArrowDown', a); await K('Tab'); await K('Enter'); await K('Enter'); }
ok('5.9 урок пройден', (await txt('#finishHead')) === 'Урок пройден', `целей ${await p.$$eval('.goal.ok', (x) => x.length)}`);
if (errs.length) ok('ошибки страницы', false, errs.join(' | '));
console.log(log.join('\n'));
await b.close();
