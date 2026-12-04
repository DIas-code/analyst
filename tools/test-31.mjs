// Урок 3.1: таблицы базы, песочница, выбор столбцов, задания с ошибками.
import { chromium } from 'playwright-core';
const BASE = process.env.BASE || 'http://localhost:4321';
const b = await chromium.launch({ executablePath: 'C:/Program Files/Google/Chrome/Application/chrome.exe' });
const p = await b.newPage({ viewport: { width: 1280, height: 900 } });
const errs = []; p.on('pageerror', (e) => errs.push(e.message));
const K = async (k, n = 1) => { for (let i = 0; i < n; i++) await p.keyboard.press(k); };
const txt = (s) => p.innerText(s).catch(() => '');
const log = []; const ok = (n, c, x = '') => log.push(`${c ? 'OK  ' : 'FAIL'} ${n}${x ? ' — ' + x.replace(/\s+/g, ' ').slice(0, 150) : ''}`);
const run = async (q) => { await p.fill('#tasks textarea', q); await p.focus('#tasks textarea'); await p.keyboard.press('Control+Enter'); await p.waitForTimeout(250); return txt('#tasks .out'); };

await p.goto(BASE + '/learn/3-1/');
await p.waitForFunction(() => document.getElementById('db1')?.textContent?.includes('готова'), null, { timeout: 20000 });
for (const t of ['orders', 'customers', 'products']) { await p.focus(`#tbl1 [data-t="${t}"]`); await K('Enter'); await p.waitForTimeout(150); }
ok('3.1 ш1 три таблицы', await p.$eval('#g1', (g) => g.classList.contains('ok')), await txt('#r1 .tcap'));
await p.focus('#sb'); await K('Control+Enter'); await p.fill('#sb', 'SELECT * FROM products'); await p.focus('#sb'); await K('Control+Enter'); await p.waitForTimeout(200);
ok('3.1 ш2 песочница', await p.$eval('#g2', (g) => g.classList.contains('ok')));
await p.fill('#sb', 'SELECT * FROM product'); await p.focus('#sb'); await K('Control+Enter'); await p.waitForTimeout(200);
ok('3.1 ш2 ошибка таблицы переведена', (await txt('#sbOut')).includes('Таблицы «product» нет'), await txt('#sbOut'));
for (const c of ['customer', 'amount']) { await p.focus(`#cols3 [data-c="${c}"]`); await K('Enter'); await p.waitForTimeout(100); }
await p.focus('#cols3 [data-c="city"]'); await K('Enter'); await p.waitForTimeout(150);
ok('3.1 ш3 три набора', await p.$eval('#g3', (g) => g.classList.contains('ok')), await txt('#q3'));
ok('3.1 ш4: пропущенная запятая', (await run('SELECT product price FROM products')).includes('запятая'), await txt('#tasks .out'));
ok('3.1 ш4: двойные кавычки как в PostgreSQL', (await run('SELECT "product", price FROM products')).includes('PostgreSQL'));
ok('3.1 ш4а верно', (await run('SELECT product, price\nFROM products;')).includes('Верно'));
await p.click('#tasks [data-t="1"]');
ok('3.1 ш4б: customer вместо name', (await run('SELECT customer, city FROM customers')).length > 0, await txt('#tasks .out'));
ok('3.1 ш4б верно', (await run('SELECT name, city FROM customers')).includes('Верно'));
await p.click('#tasks [data-t="2"]');
ok('3.1 ш4в: порядок столбцов', (await run('SELECT order_id, amount, order_date FROM orders')).includes('порядке'));
ok('3.1 ш4в верно', (await run('SELECT order_id, order_date, amount FROM orders')).includes('Верно'));
for (const a of [1, 1, 1, 1]) { await p.focus('#quiz .opt[tabindex="0"]'); await K('ArrowDown', a); await K('Tab'); await K('Enter'); await K('Enter'); }
ok('3.1 урок пройден', (await txt('#finishHead')) === 'Урок пройден', `целей ${await p.$$eval('.goal.ok', (x) => x.length)}`);
ok('3.1 ведёт к 3.2', (await txt('#finishActs')).includes('3.2'), await txt('#finishActs'));
console.log(log.join('\n')); console.log(errs.length ? 'ОШИБКИ: ' + errs.join(' | ') : 'ошибок на странице нет');
await b.close();
