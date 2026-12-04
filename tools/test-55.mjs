// Сквозная проверка 5.5: воронка, п.п. и проценты, средняя доля, расчёты, тест.
import { chromium } from 'playwright-core';
const BASE = process.env.BASE || 'http://localhost:4321';
const b = await chromium.launch({ executablePath: 'C:/Program Files/Google/Chrome/Application/chrome.exe' });
const p = await b.newPage({ viewport: { width: 1280, height: 900 } });
const errs = []; p.on('pageerror', (e) => errs.push(e.message));
const log = []; const ok = (n, c, x = '') => log.push(`${c ? 'OK  ' : 'FAIL'} ${n}${x ? ' — ' + x.replace(/\s+/g, ' ').slice(0, 170) : ''}`);
const K = async (k, n = 1) => { for (let i = 0; i < n; i++) await p.keyboard.press(k); };
const txt = (q) => p.innerText(q).catch(() => '');
await p.goto(`${BASE}/learn/5-5/`, { waitUntil: 'load' });
await p.click('#fc [data-i="0"]'); await p.focus('#fc [data-i="0"]'); await K('ArrowRight'); await K('ArrowRight');
ok('воронка', await p.$eval('#g1', (g) => g.classList.contains('ok')), await txt('#fsay'));
ok('стартовое значение +0,9 п.п. и +20%', /\+0,9 п\.п\./.test(await txt('#cvOut')) && /\+20%/.test(await txt('#cvOut')), await txt('#cvOut'));
await p.focus('#cv'); await K('ArrowLeft', 15); await K('ArrowRight', 3);
ok('ползунок', await p.$eval('#g2', (g) => g.classList.contains('ok')), await txt('#cvOut'));
await p.click('#avg [data-i="0"]'); await p.click('#avg [data-i="1"]');
ok('средняя доля', await p.$eval('#g3', (g) => g.classList.contains('ok')), await txt('#avgSay'));
for (const [h, w, e, r] of [['#q1', 0.08, 'дроби', 8], ['#q2', 6.3, 'минус', -6.3], ['#q3', -6.3, 'пункты', -44]]) {
  await p.fill(`${h} input`, String(w)); await p.focus(`${h} input`); await K('Enter'); ok(`${h} ошибка`, (await txt(`${h} .out`)).includes(e), await txt(`${h} .out`));
  await p.fill(`${h} input`, String(r)); await K('Enter'); ok(`${h} верно`, (await txt(`${h} .out`)).includes('Верно'), await txt(`${h} .out`));
}
for (const a of [1, 1, 1, 1]) { await p.focus('#quiz .opt[tabindex="0"]'); await K('ArrowDown', a); await K('Tab'); await K('Enter'); await K('Enter'); }
ok('5.5 урок пройден', (await txt('#finishHead')) === 'Урок пройден', `целей ${await p.$$eval('.goal.ok', (x) => x.length)}`);
if (errs.length) ok('ошибки страницы', false, errs.join(' | '));
console.log(log.join('\n'));
await b.close();
