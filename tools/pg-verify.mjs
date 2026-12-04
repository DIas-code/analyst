// Проверка в настоящем PostgreSQL (PGlite): скрипты уроков 3.13 и 4.14 загружаются,
// запросы из разбора дают те же числа, что сверяет сайт.
import { PGlite } from '@electric-sql/pglite';
import { readFileSync } from 'node:fs';
const page = (id) => readFileSync(`dist/learn/${id}/index.html`, 'utf8');
const unesc = (s) => s.replace(/&#39;/g, "'").replace(/&quot;/g, '"').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&amp;/g, '&');
const pre = (html, id) => unesc(html.match(new RegExp(`<pre class="sql" id="${id}">([\\s\\S]*?)</pre>`))[1]);
const log = []; const ok = (n, c, x = '') => log.push(`${c ? 'OK  ' : 'FAIL'} ${n}${x ? ' — ' + x : ''}`);
const one = async (db, q) => Object.values((await db.query(q)).rows[0])[0];

// 3.13
{
  const db = new PGlite(); await db.exec(pre(page('3-13'), 'pg'));
  ok('3.13 строк в orders', Number(await one(db, 'SELECT COUNT(*) FROM orders')) === 10);
  ok('3.13 запрос 1 (разность дат) = 11', Number(await one(db, "SELECT MAX(DATE '2026-11-16' - order_date) FROM orders WHERE status = 'В пути'")) === 11);
  ok('3.13 запрос 2 (INTERVAL) = 5', Number(await one(db, "SELECT COUNT(*) FROM orders WHERE order_date >= DATE '2026-11-16' - INTERVAL '7 days' AND order_date < DATE '2026-11-16'")) === 5);
  let err = ''; try { await db.query('SELECT * FROM orders WHERE status = "В пути"'); } catch (e) { err = e.message; }
  ok('3.13 двойные кавычки — ошибка PostgreSQL', /does not exist/.test(err), err);
  err = ''; try { await db.query('SELECT city, customer, SUM(amount) FROM orders GROUP BY city'); } catch (e) { err = e.message; }
  ok('3.10 столбец вне GROUP BY — ошибка PostgreSQL', /GROUP BY/.test(err), err);
  err = ''; try { await db.query('SELECT category, AVG(amount) AS avg_check FROM orders GROUP BY category HAVING avg_check > 20000'); } catch (e) { err = e.message; }
  ok('3.13 псевдоним в HAVING — ошибка PostgreSQL', /does not exist/.test(err), err);
  const nulls = (await db.query("WITH w AS (SELECT DATE_TRUNC('week', order_date) AS week, SUM(amount) AS revenue FROM orders GROUP BY 1), g AS (SELECT week, revenue - LAG(revenue) OVER (ORDER BY week) AS growth FROM w) SELECT growth FROM g ORDER BY growth DESC LIMIT 1")).rows[0].growth;
  ok('4.13 в PostgreSQL NULL при DESC идёт первым', nulls === null, String(nulls));
  ok('4.12 7 / 2 = 3 в PostgreSQL', Number(await one(db, 'SELECT 7 / 2')) === 3);
}
// 4.14
{
  const html = page('4-14'); const db = new PGlite(); await db.exec(pre(html, 'pg'));
  const cnt = async (t) => Number(await one(db, `SELECT COUNT(*) FROM ${t}`));
  ok('4.14 таблицы загружены', (await cnt('orders')) === 10 && (await cnt('orders_late')) === 4 && (await cnt('order_items')) === 18 && (await cnt('customers')) === 11 && (await cnt('products')) === 16);
  const ex = unesc(html.match(/<pre class="sql">([\s\S]*?)<\/pre>/)[1]);
  const parts = ex.split(/;\s*\n/).map((s) => s.trim()).filter((s) => /select/i.test(s));
  const r1 = (await db.query(parts[0])).rows[0];
  ok('4.14 выручка и средний чек', Number(r1.revenue) === 278700 && Number(r1.avg_check) === 23225, JSON.stringify(r1));
  ok('4.14 доля отмен', Number(await one(db, parts[1])) === 14.3);
  ok('4.14 доля повторных', Number(await one(db, parts[2])) === 42.4);
  ok('4.14 штуки без отмен', Number(await one(db, "SELECT SUM(i.qty) FROM order_items i JOIN orders o ON o.order_id = i.order_id WHERE o.status <> 'Отменён'")) === 16);
  ok('4.14 лучшая категория', Number(await one(db, "WITH m AS (SELECT * FROM orders UNION ALL SELECT * FROM orders_late) SELECT MAX(s) FROM (SELECT category, SUM(amount) s FROM m WHERE status <> 'Отменён' GROUP BY category) t")) === 134400);
}
console.log(log.join('\n'));
