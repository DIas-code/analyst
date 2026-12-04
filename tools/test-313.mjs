// Сквозная проверка практикума 3.13: порядок шагов, три задачи, ответ AI, числа PostgreSQL, тест.
import { chromium } from 'playwright-core';
const BASE = process.env.BASE || 'http://localhost:4321';
const b = await chromium.launch({ executablePath: 'C:/Program Files/Google/Chrome/Application/chrome.exe' });
const p = await b.newPage({ viewport: { width: 1280, height: 900 } });
const errs = []; p.on('pageerror', (e) => errs.push(e.message));
const log = []; const ok = (n, c, x = '') => log.push(`${c ? 'OK  ' : 'FAIL'} ${n}${x ? ' — ' + x.replace(/\s+/g, ' ').slice(0, 150) : ''}`);
const K = async (k, n = 1) => { for (let i = 0; i < n; i++) await p.keyboard.press(k); };
const txt = (q) => p.innerText(q).catch(() => '');
await p.goto(`${BASE}/learn/3-13/`, { waitUntil: 'load' });
// 1. порядок: правильный порядок — по первому слову
const KEYS = ['Уточнить', 'Найти', 'Написать', 'Добавить', 'Сверить', 'Ответить'];
for (let t = 0; t < KEYS.length; t++) {
  const items = await p.$$eval('#ord .ex-item .q', (x) => x.map((e) => e.textContent));
  let pos = items.findIndex((s) => s.startsWith(KEYS[t]));
  while (pos > t) { await p.click(`#ord [data-mv="up"][data-p="${pos}"]`); pos--; }
}
await p.click('#ord [data-a="check"]');
ok('3.13 порядок шагов', (await txt('#ord .out')).includes('Верно'), await txt('#ord .out'));
await p.waitForSelector('#tasks textarea');
const run = async (host, q, expect) => { await p.fill(`${host} textarea`, q); await p.focus(`${host} textarea`); await K('Control+Enter'); await p.waitForTimeout(300); const out = await txt(`${host} .out`); ok(`${host} ${expect}`, out.includes(expect), out); };
const T = [
  [["SELECT CASE WHEN amount < 10000 THEN 'малый' WHEN amount < 30000 THEN 'средний' ELSE 'крупный' END AS size, COUNT(*) AS orders_count, SUM(amount) AS revenue FROM orders GROUP BY size", 'отменённый'], ["SELECT CASE WHEN amount < 10000 THEN 'малый' WHEN amount < 30000 THEN 'средний' ELSE 'крупный' END AS size, COUNT(*) AS orders_count, SUM(amount) AS revenue FROM orders WHERE status <> 'Отменён' GROUP BY size", 'Верно']],
  [["SELECT city, COUNT(*) AS orders_count, ROUND(100 * SUM(CASE WHEN status = 'Отменён' THEN 1 ELSE 0 END) / COUNT(*), 1) AS cancel_pct FROM orders GROUP BY city", 'целочисленное'], ["SELECT city, COUNT(*) AS orders_count, ROUND(100.0 * SUM(CASE WHEN status = 'Отменён' THEN 1 ELSE 0 END) / COUNT(*), 1) AS cancel_pct FROM orders GROUP BY city", 'Верно']],
  [["SELECT category, ROUND(AVG(amount)) AS avg_check FROM orders WHERE status = 'Доставлен' GROUP BY category HAVING avg_check > 20000 ORDER BY avg_check DESC", 'Псевдоним'], ["SELECT category, ROUND(AVG(amount)) AS avg_check FROM orders GROUP BY category HAVING AVG(amount) > 20000 ORDER BY avg_check DESC", '85 800'], ["SELECT category, ROUND(AVG(amount)) AS avg_check FROM orders WHERE status = 'Доставлен' GROUP BY category HAVING AVG(amount) > 20000 ORDER BY avg_check DESC", 'Верно']],
];
for (const [ti, steps] of T.entries()) { await p.click(`#tasks [data-t="${ti}"]`); for (const [q, e] of steps) await run('#tasks', q, e); }
ok('3.13 стартовый запрос AI в редакторе', (await p.inputValue('#ai textarea')).includes("OR status = 'В пути' AND"));
await p.focus('#ai textarea'); await K('Control+Enter'); await p.waitForTimeout(300);
ok('3.13 AI: разбор ошибки', (await txt('#ai .out')).includes('222 100'), await txt('#ai .out'));
await run('#ai', "SELECT city, SUM(amount) AS revenue FROM orders WHERE (status = 'Доставлен' OR status = 'В пути') AND amount > 10000 GROUP BY city", 'Верно');
for (const [h, w, r] of [['#pg1', '1', '11'], ['#pg2', '4', '5']]) {
  await p.fill(`${h} input`, w); await p.focus(`${h} input`); await K('Enter'); ok(`${h} неверно`, (await txt(`${h} .out`)).includes('Не сходится'), await txt(`${h} .out`));
  await p.fill(`${h} input`, r); await K('Enter'); ok(`${h} верно`, (await txt(`${h} .out`)).includes('Число совпало'), await txt(`${h} .out`));
}
for (const a of [1, 1, 1, 1]) { await p.focus('#quiz .opt[tabindex="0"]'); if (a === 0) await K('Space'); else await K('ArrowDown', a); await K('Tab'); await K('Enter'); await K('Enter'); }
ok('3.13 урок пройден', (await txt('#finishHead')) === 'Урок пройден', `целей ${await p.$$eval('.goal.ok', (x) => x.length)}`);
const sql = await p.textContent('#pg');
ok('3.13 скрипт PostgreSQL: 10 строк', (sql.match(/^\s+\(10\d\d,/gm) || []).length === 10 && sql.includes("DATE '2026-11-15'"));
if (errs.length) ok('ошибки страницы', false, errs.join(' | '));
console.log(log.join('\n'));
await b.close();
