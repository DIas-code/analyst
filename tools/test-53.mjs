// Сквозная проверка 5.3: города, ползунок SD, процентиль и ящик, расчёты, тест.
import { chromium } from 'playwright-core';
const BASE = process.env.BASE || 'http://localhost:4321';
const b = await chromium.launch({ executablePath: 'C:/Program Files/Google/Chrome/Application/chrome.exe' });
const p = await b.newPage({ viewport: { width: 1280, height: 900 } });
const errs = []; p.on('pageerror', (e) => errs.push(e.message));
const log = []; const ok = (n, c, x = '') => log.push(`${c ? 'OK  ' : 'FAIL'} ${n}${x ? ' — ' + x.replace(/\s+/g, ' ').slice(0, 170) : ''}`);
const K = async (k, n = 1) => { for (let i = 0; i < n; i++) await p.keyboard.press(k); };
const txt = (q) => p.innerText(q).catch(() => '');
await p.goto(`${BASE}/learn/5-3/`, { waitUntil: 'load' });
ok('города', (await txt('#cities')).includes('SD'), (await txt('#cities')).slice(0, 160));
await p.click('#seen1');
await p.focus('#sdR'); await K('ArrowRight'); await K('ArrowRight');
ok('SD: правило 68%', await p.$eval('#g2', (g) => g.classList.contains('ok')), await txt('#sdOut'));
await p.focus('#pR'); await K('ArrowLeft', 5); await K('ArrowRight', 10);
ok('процентиль', await p.$eval('#g3', (g) => g.classList.contains('ok')), await txt('#pSay'));
const box = await p.$eval('#b3 svg', (s) => s.getAttribute('aria-label'));
const q1 = Number(box.match(/Q1 ([\d,]+)k/)[1].replace(',', '.')) * 1000, q3 = Number(box.match(/Q3 ([\d,]+)k/)[1].replace(',', '.')) * 1000;
for (const [h, v] of [['#q1', 125800], ['#q2', Math.round(q3 - q1)], ['#q3', 50]]) {
  await p.fill(`${h} input`, String(v)); await p.focus(`${h} input`); await K('Enter');
  ok(`${h} = ${v}`, (await txt(`${h} .out`)).includes('Верно'), await txt(`${h} .out`));
}
for (const a of [1, 1, 1, 1]) { await p.focus('#quiz .opt[tabindex="0"]'); await K('ArrowDown', a); await K('Tab'); await K('Enter'); await K('Enter'); }
ok('5.3 урок пройден', (await txt('#finishHead')) === 'Урок пройден', `целей ${await p.$$eval('.goal.ok', (x) => x.length)}`);
if (errs.length) ok('ошибки страницы', false, errs.join(' | '));
console.log(log.join('\n'));
await b.close();
