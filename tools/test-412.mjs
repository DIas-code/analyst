// Сквозная проверка 4.12: таблица, выбор утверждений, определение диалекта, два перевода, тест.
import { chromium } from 'playwright-core';
const BASE = process.env.BASE || 'http://localhost:4321';
const b = await chromium.launch({ executablePath: 'C:/Program Files/Google/Chrome/Application/chrome.exe' });
const p = await b.newPage({ viewport: { width: 1280, height: 900 } });
const errs = []; p.on('pageerror', (e) => errs.push(e.message));
const log = []; const ok = (n, c, x = '') => log.push(`${c ? 'OK  ' : 'FAIL'} ${n}${x ? ' — ' + x.replace(/\s+/g, ' ').slice(0, 160) : ''}`);
const K = async (k, n = 1) => { for (let i = 0; i < n; i++) await p.keyboard.press(k); };
const txt = (q) => p.innerText(q).catch(() => '');
await p.goto(`${BASE}/learn/4-12/`, { waitUntil: 'load' });
await p.click('#seen1');
const items = await p.$$('#pick .ex-item');
for (const it of items) { const q = await it.innerText(); if (/вернёт 3 в PostgreSQL|найдёт «Алматы»|не самая опасная/.test(q)) await (await it.$('input')).check(); }
await p.click('#pick [data-a="check"]');
ok('тихие различия', (await txt('#pick .out')).includes('Верно'), await txt('#pick .out'));
const A = ['ch', 'pg', 'my', 'ch', 'pg', 'my'];
const sels = await p.$$('#cls select');
for (let i = 0; i < A.length; i++) await sels[i].selectOption(A[i]);
await p.click('#cls [data-a="check"]');
ok('диалекты', (await txt('#cls .out')).includes('Верно'), await txt('#cls .out'));
await p.waitForSelector('#tasks textarea');
const T = [
  [0, "SELECT toMonday(order_date) AS week, countIf(status = 'Отменён') AS cancelled, sum(amount) AS total FROM orders GROUP BY week ORDER BY week", 'Функции «toMonday»'],
  [0, "SELECT DATE_TRUNC('week', order_date) AS week, SUM(CASE WHEN status = 'Отменён' THEN 1 ELSE 0 END) AS cancelled, SUM(amount) AS total FROM orders GROUP BY week ORDER BY week", 'Верно'],
  [1, "SELECT city, CASE WHEN SUM(amount) > 50000 THEN 'крупный' ELSE 'малый' END AS size, SUM(amount) / 1000.0 AS thousands FROM orders GROUP BY city", 'дробными'],
  [1, "SELECT city, CASE WHEN SUM(amount) > 50000 THEN 'крупный' ELSE 'малый' END AS size, SUM(amount) / 1000 AS thousands FROM orders GROUP BY city", 'Верно'],
];
for (const [ti, q, e] of T) {
  await p.click(`#tasks [data-t="${ti}"]`); await p.fill('#tasks textarea', q);
  await p.focus('#tasks textarea'); await K('Control+Enter'); await p.waitForTimeout(300);
  const out = await txt('#tasks .out'); ok(`перевод ${ti + 1}: ${e}`, out.includes(e), out);
}
for (const a of [1, 1, 1, 1]) { await p.focus('#quiz .opt[tabindex="0"]'); await K('ArrowDown', a); await K('Tab'); await K('Enter'); await K('Enter'); }
ok('4.12 урок пройден', (await txt('#finishHead')) === 'Урок пройден', `целей ${await p.$$eval('.goal.ok', (x) => x.length)}`);
if (errs.length) ok('ошибки страницы', false, errs.join(' | '));
console.log(log.join('\n'));
await b.close();
