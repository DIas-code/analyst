// Сквозная проверка 4.13: выбор утверждений, шесть задач, сравнение решений, тест.
import { chromium } from 'playwright-core';
const BASE = process.env.BASE || 'http://localhost:4321';
const b = await chromium.launch({ executablePath: 'C:/Program Files/Google/Chrome/Application/chrome.exe' });
const p = await b.newPage({ viewport: { width: 1280, height: 900 } });
const errs = []; p.on('pageerror', (e) => errs.push(e.message));
const log = []; const ok = (n, c, x = '') => log.push(`${c ? 'OK  ' : 'FAIL'} ${n}${x ? ' — ' + x.replace(/\s+/g, ' ').slice(0, 160) : ''}`);
const K = async (k, n = 1) => { for (let i = 0; i < n; i++) await p.keyboard.press(k); };
const txt = (q) => p.innerText(q).catch(() => '');
await p.goto(`${BASE}/learn/4-13/`, { waitUntil: 'load' });
const items = await p.$$('#pick .ex-item');
for (const it of items) { const q = await it.innerText(); if (/уточнить|Проговаривать|Проверить результат|честно сказать/i.test(q)) await (await it.$('input')).check(); }
await p.click('#pick [data-a="check"]');
ok('как решать', (await txt('#pick .out')).includes('Верно'), await txt('#pick .out'));
await p.click('#sw1 button'); await p.waitForTimeout(1200); ok('секундомер идёт', (await txt('#sw1 b')) !== '0:00', await txt('#sw1 b'));
await p.waitForSelector('#t1 textarea');
const T = [
  ['#t1', 0, 'SELECT order_id, amount FROM orders ORDER BY amount DESC LIMIT 1', 'самый большой'],
  ['#t1', 0, 'WITH r AS (SELECT order_id, amount, DENSE_RANK() OVER (ORDER BY amount DESC) AS d FROM orders) SELECT order_id, amount FROM r WHERE d = 2', 'Верно'],
  ['#t1', 1, 'SELECT customer_id FROM orders UNION SELECT customer_id FROM orders_late', 'пересечение'],
  ['#t1', 1, 'SELECT customer_id FROM orders WHERE customer_id IN (SELECT customer_id FROM orders_late)', 'Верно'],
  ['#t1', 2, 'WITH cc AS (SELECT category, city, SUM(amount) AS revenue FROM orders GROUP BY category, city), r AS (SELECT category, city, revenue, ROW_NUMBER() OVER (PARTITION BY category ORDER BY revenue DESC) AS rn FROM cc) SELECT category, city, revenue FROM r WHERE rn = 1', 'Астана'],
  ['#t1', 2, "WITH cc AS (SELECT category, city, SUM(amount) AS revenue FROM orders WHERE status <> 'Отменён' GROUP BY category, city), r AS (SELECT category, city, revenue, ROW_NUMBER() OVER (PARTITION BY category ORDER BY revenue DESC) AS rn FROM cc) SELECT category, city, revenue FROM r WHERE rn = 1", 'Верно'],
  ['#t2', 0, 'SELECT name, COUNT(*) AS cnt FROM customers GROUP BY name HAVING COUNT(*) > 1', 'Верно'],
  ['#t2', 1, 'WITH m AS (SELECT customer_id, order_date, amount FROM orders UNION ALL SELECT customer_id, order_date, amount FROM orders_late) SELECT customer_id, MIN(order_date) AS first_date, MIN(amount) AS first_amount FROM m GROUP BY customer_id', 'разных строк'],
  ['#t2', 1, 'WITH m AS (SELECT customer_id, order_date, amount FROM orders UNION ALL SELECT customer_id, order_date, amount FROM orders_late), r AS (SELECT customer_id, order_date, amount, ROW_NUMBER() OVER (PARTITION BY customer_id ORDER BY order_date) AS rn FROM m) SELECT customer_id, order_date AS first_date, amount AS first_amount FROM r WHERE rn = 1', 'Верно'],
  ['#t2', 2, "WITH m AS (SELECT order_date, amount FROM orders WHERE status <> 'Отменён' UNION ALL SELECT order_date, amount FROM orders_late WHERE status <> 'Отменён'), w AS (SELECT DATE_TRUNC('week', order_date) AS week, SUM(amount) AS revenue FROM m GROUP BY week), g AS (SELECT week, revenue - LAG(revenue) OVER (ORDER BY week) AS growth FROM w) SELECT week, growth FROM g ORDER BY growth DESC LIMIT 1", 'NULLS LAST'],
  ['#t2', 2, "WITH m AS (SELECT order_date, amount FROM orders WHERE status <> 'Отменён' UNION ALL SELECT order_date, amount FROM orders_late WHERE status <> 'Отменён'), w AS (SELECT DATE_TRUNC('week', order_date) AS week, SUM(amount) AS revenue FROM m GROUP BY week), g AS (SELECT week, revenue - LAG(revenue) OVER (ORDER BY week) AS growth FROM w) SELECT week, growth FROM g WHERE growth IS NOT NULL ORDER BY growth DESC LIMIT 1", 'Верно'],
];
for (const [h, ti, q, e] of T) {
  await p.click(`${h} [data-t="${ti}"]`); await p.fill(`${h} textarea`, q);
  await p.focus(`${h} textarea`); await K('Control+Enter'); await p.waitForTimeout(300);
  const out = await txt(`${h} .out`); ok(`${h} задача ${ti + 1}: ${e}`, out.includes(e), out);
}
const n = (await p.$$('#d4 .chips .chip')).length;
for (let i = 0; i < n; i++) { await p.focus(`#d4 .chips .chip >> nth=${i}`); await K('Enter'); await p.waitForTimeout(200); ok(`решение ${i + 1}`, !(await txt('#d4 .bad')), (await txt('#d4 .say')) + ' | ' + (await txt('#d4 table')).slice(0, 60)); }
for (const a of [1, 1, 1, 1]) { await p.focus('#quiz .opt[tabindex="0"]'); await K('ArrowDown', a); await K('Tab'); await K('Enter'); await K('Enter'); }
ok('4.13 урок пройден', (await txt('#finishHead')) === 'Урок пройден', `целей ${await p.$$eval('.goal.ok', (x) => x.length)}`);
if (errs.length) ok('ошибки страницы', false, errs.join(' | '));
console.log(log.join('\n'));
await b.close();
