// Сквозная проверка 4.11: демо со стилем и планом запроса, выбор утверждений, два задания, тест.
import { chromium } from 'playwright-core';
const BASE = process.env.BASE || 'http://localhost:4321';
const b = await chromium.launch({ executablePath: 'C:/Program Files/Google/Chrome/Application/chrome.exe' });
const p = await b.newPage({ viewport: { width: 1280, height: 900 } });
const errs = []; p.on('pageerror', (e) => errs.push(e.message));
const log = []; const ok = (n, c, x = '') => log.push(`${c ? 'OK  ' : 'FAIL'} ${n}${x ? ' — ' + x.replace(/\s+/g, ' ').slice(0, 160) : ''}`);
const K = async (k, n = 1) => { for (let i = 0; i < n; i++) await p.keyboard.press(k); };
const txt = (q) => p.innerText(q).catch(() => '');
await p.goto(`${BASE}/learn/4-11/`, { waitUntil: 'load' });
await p.waitForSelector('#d1 table', { timeout: 20000 });
for (const d of ['d1', 'd3']) {
  const n = (await p.$$(`#${d} .chips .chip`)).length;
  for (let i = 0; i < n; i++) {
    await p.focus(`#${d} .chips .chip >> nth=${i}`); await K('Enter'); await p.waitForTimeout(200);
    ok(`${d} вариант ${i + 1}`, !(await txt(`#${d} .bad`)), (await txt(`#${d} .say`)) + ' | ' + (await txt(`#${d} table`)).slice(0, 90));
  }
}
const items = await p.$$('#pick .ex-item');
for (const it of items) { const q = await it.innerText(); if (/ускоряет поиск|соединении|может использовать/.test(q)) await (await it.$('input')).check(); }
await p.click('#pick [data-a="check"]');
ok('выбор утверждений', (await txt('#pick .out')).includes('Верно'), await txt('#pick .out'));
const T = [
  [0, null, 'функция'],
  [0, "SELECT order_id, order_date, amount FROM orders WHERE order_date >= '2026-11-09' AND order_date < '2026-11-16'", 'Верно'],
  [1, "SELECT customer_id, name, registered FROM customers WHERE registered >= '2026-01-01' AND registered < '2027-01-01'", 'Верно'],
];
for (const [ti, q, e] of T) {
  await p.click(`#tasks [data-t="${ti}"]`);
  if (q) await p.fill('#tasks textarea', q);
  await p.focus('#tasks textarea'); await K('Control+Enter'); await p.waitForTimeout(300);
  const out = await txt('#tasks .out'); ok(`задание ${ti + 1}: ${e}`, out.includes(e), out);
}
for (const a of [1, 1, 1, 1]) { await p.focus('#quiz .opt[tabindex="0"]'); await K('ArrowDown', a); await K('Tab'); await K('Enter'); await K('Enter'); }
ok('4.11 урок пройден', (await txt('#finishHead')) === 'Урок пройден', `целей ${await p.$$eval('.goal.ok', (x) => x.length)}`);
if (errs.length) ok('ошибки страницы', false, errs.join(' | '));
console.log(log.join('\n'));
await b.close();
