// Сквозная проверка 4.14: определения, скрипт, черновик, шесть чисел, критерии, тест.
import { chromium } from 'playwright-core';
const BASE = process.env.BASE || 'http://localhost:4321';
const b = await chromium.launch({ executablePath: 'C:/Program Files/Google/Chrome/Application/chrome.exe' });
const p = await b.newPage({ viewport: { width: 1280, height: 900 } });
const errs = []; p.on('pageerror', (e) => errs.push(e.message));
const log = []; const ok = (n, c, x = '') => log.push(`${c ? 'OK  ' : 'FAIL'} ${n}${x ? ' — ' + x.replace(/\s+/g, ' ').slice(0, 160) : ''}`);
const K = async (k, n = 1) => { for (let i = 0; i < n; i++) await p.keyboard.press(k); };
const txt = (q) => p.innerText(q).catch(() => '');
await p.goto(`${BASE}/learn/4-14/`, { waitUntil: 'load' });
const sels = await p.$$('#cls select');
const A = ['rev', 'avg', 'cancel', 'cat', 'repeat'];
for (let i = 0; i < A.length; i++) await sels[i].selectOption(A[i]);
await p.click('#cls [data-a="check"]');
ok('определения', (await txt('#cls .out')).includes('Верно'), await txt('#cls .out'));
const sql = await p.textContent('#pg');
ok('скрипт: 5 таблиц', (sql.match(/CREATE TABLE/g) || []).length === 5);
ok('скрипт: 14 заказов', (sql.match(/^\s+\(10\d\d, 'C0/gm) || []).length === 14, String((sql.match(/^\s+\(10\d\d, 'C0/gm) || []).length));
ok('скрипт: 18 позиций', (sql.match(/^\s+\(\d+, 10\d\d, 'P/gm) || []).length === 18);
ok('скрипт: нет NaN/undefined', !/undefined|NaN/.test(sql));
await p.click('#sandBox summary'); await p.click('#sandRun'); await p.waitForSelector('#sandOut table', { timeout: 20000 });
ok('черновик выполняет запрос', (await txt('#sandOut')).includes('4'), await txt('#sandOut'));
await p.click('#ready');
const N = [['#n1', 423000, 'с отменёнными', 278700], ['#n2', 23225, null, 23225], ['#n3', 20, 'первая половина', 14.3], ['#n4', 266400, 'смартфон', 134400], ['#n5', 0, 'одна таблица', 42.4], ['#n6', 24, 'отменённых', 16]];
for (const [h, w, e, r] of N) {
  if (e) { await p.fill(`${h} input`, String(w)); await p.focus(`${h} input`); await K('Enter'); ok(`${h} неверно`, (await txt(`${h} .out`)).includes(e), await txt(`${h} .out`)); }
  await p.fill(`${h} input`, String(r)); await p.focus(`${h} input`); await K('Enter'); ok(`${h} верно`, (await txt(`${h} .out`)).includes('Число совпало'), await txt(`${h} .out`));
}
for (const c of await p.$$('#rub input')) await c.check();
await p.click('#showEx');
ok('разбор открыт', !(await p.$eval('#example', (e) => e.hidden)));
for (const a of [1, 1, 1, 1]) { await p.focus('#quiz .opt[tabindex="0"]'); await K('ArrowDown', a); await K('Tab'); await K('Enter'); await K('Enter'); }
ok('4.14 урок пройден', (await txt('#finishHead')) === 'Урок пройден', `целей ${await p.$$eval('.goal.ok', (x) => x.length)}`);
if (errs.length) ok('ошибки страницы', false, errs.join(' | '));
console.log(log.join('\n'));
await b.close();
