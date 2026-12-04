// Сквозная проверка 5.8: колокол, ЦПТ, стандартная ошибка, расчёты, тест.
import { chromium } from 'playwright-core';
const BASE = process.env.BASE || 'http://localhost:4321';
const b = await chromium.launch({ executablePath: 'C:/Program Files/Google/Chrome/Application/chrome.exe' });
const p = await b.newPage({ viewport: { width: 1280, height: 900 } });
const errs = []; p.on('pageerror', (e) => errs.push(e.message));
const log = []; const ok = (n, c, x = '') => log.push(`${c ? 'OK  ' : 'FAIL'} ${n}${x ? ' — ' + x.replace(/\s+/g, ' ').slice(0, 220) : ''}`);
const K = async (k, n = 1) => { for (let i = 0; i < n; i++) await p.keyboard.press(k); };
const txt = (q) => p.innerText(q).catch(() => '');
await p.goto(`${BASE}/learn/5-8/`, { waitUntil: 'load' });
await p.click('#kc [data-i="0"]'); const s1 = await txt('#say1');
await p.focus('#kc [data-i="0"]'); await K('ArrowRight'); await K('ArrowRight');
ok('колокол 68/95/99,7', /68,3%/.test(s1) && /99,7%/.test(await txt('#say1')) && await p.$eval('#g1', (g) => g.classList.contains('ok')), s1 + ' || ' + (await txt('#say1')));
await p.click('#nc [data-i="0"]'); await p.focus('#nc [data-i="0"]'); await K('ArrowRight', 3);
ok('ЦПТ', await p.$eval('#g2', (g) => g.classList.contains('ok')), await txt('#say2'));
const tab = await txt('#seT');
ok('SE: формула и симуляция близки', (() => { const rows = tab.split('\n').slice(1).map((r) => r.split('\t').map((x) => Number(x.replace(/\s/g, '')))); return rows.every(([, f, s]) => Math.abs(f - s) / f < 0.08); })(), tab);
await p.click('#seen3');
for (const [h, w, e, r] of [['#q1', 126, 'корень', 1265], ['#q2', 3, '√3', 9], ['#q3', 68, '±1 SE', 95]]) {
  await p.fill(`${h} input`, String(w)); await p.focus(`${h} input`); await K('Enter'); ok(`${h} ошибка`, (await txt(`${h} .out`)).includes(e), await txt(`${h} .out`));
  await p.fill(`${h} input`, String(r)); await K('Enter'); ok(`${h} верно`, (await txt(`${h} .out`)).includes('Верно'), await txt(`${h} .out`));
}
for (const a of [1, 1, 1, 1]) { await p.focus('#quiz .opt[tabindex="0"]'); await K('ArrowDown', a); await K('Tab'); await K('Enter'); await K('Enter'); }
ok('5.8 урок пройден', (await txt('#finishHead')) === 'Урок пройден', `целей ${await p.$$eval('.goal.ok', (x) => x.length)}`);
if (errs.length) ok('ошибки страницы', false, errs.join(' | '));
console.log(log.join('\n'));
await b.close();
