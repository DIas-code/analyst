// Сквозная проверка 5.4: множитель k, кандидаты, разбор случаев, цена ошибки, тест.
import { chromium } from 'playwright-core';
const BASE = process.env.BASE || 'http://localhost:4321';
const b = await chromium.launch({ executablePath: 'C:/Program Files/Google/Chrome/Application/chrome.exe' });
const p = await b.newPage({ viewport: { width: 1280, height: 900 } });
const errs = []; p.on('pageerror', (e) => errs.push(e.message));
const log = []; const ok = (n, c, x = '') => log.push(`${c ? 'OK  ' : 'FAIL'} ${n}${x ? ' — ' + x.replace(/\s+/g, ' ').slice(0, 170) : ''}`);
const K = async (k, n = 1) => { for (let i = 0; i < n; i++) await p.keyboard.press(k); };
const txt = (q) => p.innerText(q).catch(() => '');
await p.goto(`${BASE}/learn/5-4/`, { waitUntil: 'load' });
const k15 = await txt('#kOut');
await p.focus('#kc [tabindex="0"]'); await K('ArrowRight');
ok('k = 3', await p.$eval('#g1', (g) => g.classList.contains('ok')), k15 + ' → ' + (await txt('#kOut')));
for (const it of await p.$$('#pick .ex-item')) { const q = await it.innerText(); if (/повод проверить|по категориям|Медиана и квартили/.test(q)) await (await it.$('input')).check(); }
await p.click('#pick [data-a="check"]');
ok('кандидаты', (await txt('#pick .out')).includes('Верно'), await txt('#pick .out'));
const sels = await p.$$('#cls select');
for (const [i, v] of ['err', 'not', 'real', 'not', 'real'].entries()) await sels[i].selectOption(v);
await p.click('#cls [data-a="check"]');
ok('случаи', (await txt('#cls .out')).includes('Верно'), await txt('#cls .out'));
for (const [h, w, e, r] of [['#q1', 37620, 'без ошибочной', 206018], ['#q2', 21600, 'шестое', 24700]]) {
  await p.fill(`${h} input`, String(w)); await p.focus(`${h} input`); await K('Enter'); ok(`${h} ошибка`, (await txt(`${h} .out`)).includes(e), await txt(`${h} .out`));
  await p.fill(`${h} input`, String(r)); await K('Enter'); ok(`${h} верно`, (await txt(`${h} .out`)).includes('Верно'), await txt(`${h} .out`));
}
for (const a of [1, 1, 1, 2]) { await p.focus('#quiz .opt[tabindex="0"]'); await K('ArrowDown', a); await K('Tab'); await K('Enter'); await K('Enter'); }
ok('5.4 урок пройден', (await txt('#finishHead')) === 'Урок пройден', `целей ${await p.$$eval('.goal.ok', (x) => x.length)}`);
if (errs.length) ok('ошибки страницы', false, errs.join(' | '));
console.log(log.join('\n'));
await b.close();
