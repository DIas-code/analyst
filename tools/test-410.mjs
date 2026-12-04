// Сквозная проверка 4.10: классификация, контрольные запросы, четыре чужих запроса, тест.
import { chromium } from 'playwright-core';
const BASE = process.env.BASE || 'http://localhost:4321';
const b = await chromium.launch({ executablePath: 'C:/Program Files/Google/Chrome/Application/chrome.exe' });
const p = await b.newPage({ viewport: { width: 1280, height: 900 } });
const errs = []; p.on('pageerror', (e) => errs.push(e.message));
const log = []; const ok = (n, c, x = '') => log.push(`${c ? 'OK  ' : 'FAIL'} ${n}${x ? ' — ' + x.replace(/\s+/g, ' ').slice(0, 150) : ''}`);
const K = async (k, n = 1) => { for (let i = 0; i < n; i++) await p.keyboard.press(k); };
const txt = (q) => p.innerText(q).catch(() => '');
await p.goto(`${BASE}/learn/4-10/`, { waitUntil: 'load' });
const A = ['rows', 'rows', 'sum', 'edge', 'edge', 'sense'];
const sels = await p.$$('#cls select');
await sels[0].selectOption('sense'); for (let i = 1; i < A.length; i++) await sels[i].selectOption(A[i]);
await p.click('#cls [data-a="check"]'); ok('классификация: ошибка', (await txt('#cls .out')).includes('из 6'), await txt('#cls .out'));
await sels[0].selectOption('rows'); await p.click('#cls [data-a="check"]'); ok('классификация: верно', (await txt('#cls .out')).includes('Верно'), await txt('#cls .out'));
await p.waitForSelector('#d2 table', { timeout: 20000 });
const chips = await p.$$('#d2 .chips .chip'); for (let i = 0; i < chips.length; i++) { await p.focus(`#d2 .chips .chip >> nth=${i}`); await K('Enter'); await p.waitForTimeout(150); }
ok('демо', await p.$eval('#g2', (g) => g.classList.contains('ok')), await txt('#d2 .say'));
const T = [
  ['#t1', 0, null, '44 200'], ['#t1', 0, "SELECT city, SUM(amount) AS revenue FROM orders WHERE status <> 'Отменён' GROUP BY city", 'Верно'],
  ['#t1', 1, null, 'COUNT(DISTINCT'], ['#t1', 1, 'WITH month AS (SELECT customer_id FROM orders UNION ALL SELECT customer_id FROM orders_late) SELECT c.city, COUNT(DISTINCT c.customer_id) AS customers FROM customers AS c JOIN month AS m ON m.customer_id = c.customer_id GROUP BY c.city', 'Верно'],
  ['#t2', 0, null, '9 800'], ['#t2', 0, "SELECT SUM(amount) AS revenue FROM orders WHERE status <> 'Отменён' AND order_date >= '2026-11-09' AND order_date < '2026-11-16'", 'Верно'],
  ['#t2', 1, null, 'COALESCE'], ['#t2', 1, 'SELECT ROUND(AVG(rating), 2) AS avg_rating FROM orders_dec', 'Верно'],
];
for (const [h, ti, q, e] of T) {
  await p.click(`${h} [data-t="${ti}"]`);
  if (q) await p.fill(`${h} textarea`, q);
  await p.focus(`${h} textarea`); await K('Control+Enter'); await p.waitForTimeout(300);
  const out = await txt(`${h} .out`); ok(`${h} задание ${ti + 1}: ${e}`, out.includes(e), out);
}
for (const a of [1, 1, 1, 1]) { await p.focus('#quiz .opt[tabindex="0"]'); if (a === 0) await K('Space'); else await K('ArrowDown', a); await K('Tab'); await K('Enter'); await K('Enter'); }
ok('4.10 урок пройден', (await txt('#finishHead')) === 'Урок пройден', `целей ${await p.$$eval('.goal.ok', (x) => x.length)}`);
if (errs.length) ok('ошибки страницы', false, errs.join(' | '));
console.log(log.join('\n'));
await b.close();
