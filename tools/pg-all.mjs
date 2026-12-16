// Проверка переносимости SQL-эталонов: каждый верный запрос из tools/test-sql-lessons.mjs
// выполняется в учебной базе сайта (SQLite, sql.js — как в браузере) и в настоящем PostgreSQL (PGlite)
// на тех же данных. Результаты сравниваются; отчёт пишется в docs/pg-check.md.
// Запуск: node --experimental-strip-types --import ./tools/ts-hook.mjs tools/pg-all.mjs
import { readFileSync, writeFileSync } from 'node:fs';
import initSqlJs from 'sql.js';
import { PGlite } from '@electric-sql/pglite';
import { orders, ordersLate, customers, products, orderItems, costs } from '../src/data/shop.ts';
import { USERS, EVENTS, SPEND } from '../src/data/events.ts';

// --- эталонные запросы из автотеста ---
const src = readFileSync('tools/test-sql-lessons.mjs', 'utf8');
// SPEC в автотесте задан объектом и дополнен через Object.assign — выполняем весь блок целиком
const SPEC = new Function(`${src.slice(src.indexOf('const SPEC = {'), src.indexOf('\nconst which'))}\nreturn SPEC;`)();
const cases = [];
for (const [id, s] of Object.entries(SPEC)) s.tasks.forEach((steps, ti) => { const ok = steps.filter(([, e]) => /Верно/.test(e)).pop(); if (ok) cases.push({ id, task: ti + 1, q: ok[0] }); });
// верные запросы из отдельных тестов уроков (tools/test-31.mjs … test-413.mjs): строки, помеченные «Верно»
for (const f of ['test-31', 'test-32', 'test-33', 'test-410', 'test-411', 'test-412', 'test-413']) {
  const id = f.replace(/^test-(\d)(\d+)$/, '$1.$2'); let n = 0;
  for (const line of readFileSync(`tools/${f}.mjs`, 'utf8').split('\n')) {
    if (!/Верно/.test(line)) continue;
    for (const m of line.matchAll(/"((?:SELECT|WITH)\b[^"]*)"|`((?:SELECT|WITH)\b[^`]*)`|'((?:SELECT|WITH)\b[^']*)'/g)) cases.push({ id, task: ++n, q: (m[1] ?? m[2] ?? m[3]).replaceAll("\\'", "'").replaceAll('\\n', '\n') });
  }
}

// --- данные: одинаковые для обеих баз ---
const T = [
  ['customers', customers, { customer_id: 'text', name: 'text', city: 'text', phone: 'text', registered: 'date', subscribed: 'integer' }],
  ['products', products, { product_id: 'text', product: 'text', category: 'text', price: 'integer' }],
  ['orders', orders, { order_id: 'integer', customer_id: 'text', customer: 'text', city: 'text', category: 'text', amount: 'integer', status: 'text', order_date: 'date' }],
  ['orders_late', ordersLate, { order_id: 'integer', customer_id: 'text', customer: 'text', city: 'text', category: 'text', amount: 'integer', status: 'text', order_date: 'date' }],
  ['order_items', orderItems, { item_id: 'integer', order_id: 'integer', product_id: 'text', qty: 'integer', price: 'integer' }],
  ['costs', costs, { product_id: 'text', unit_cost: 'integer' }],
  ['users', USERS, { user_id: 'text', signup_date: 'date', channel: 'text', city: 'text' }],
  ['events', EVENTS, { user_id: 'text', event_date: 'date', event: 'text', amount: 'integer' }],
  ['marketing', SPEND, { channel: 'text', month: 'text', spend: 'integer' }],
];
const DEC = `create table orders_dec(order_id integer primary key, city text, amount integer, promo_code text, delivery_days integer, rating integer);
insert into orders_dec values (3001,'Алматы',25400,'WINTER10',2,5),(3002,'Астана',8900,NULL,3,NULL),(3003,'Шымкент',41200,NULL,NULL,NULL),(3004,'Алматы',15600,'WINTER10',1,4),
 (3005,'Караганда',7300,NULL,4,3),(3006,'Астана',62000,'VIP5',2,NULL),(3007,'Алматы',11900,NULL,NULL,NULL),(3008,'Шымкент',19800,NULL,3,5);`;
const lit = (v) => (v === null || v === undefined ? 'NULL' : typeof v === 'number' ? String(v) : typeof v === 'boolean' ? String(Number(v)) : `'${String(v).replace(/'/g, "''")}'`);
const inserts = (name, rows, cols) => { const k = Object.keys(cols); const out = []; for (let i = 0; i < rows.length; i += 500) out.push(`insert into ${name}(${k.join(',')}) values ${rows.slice(i, i + 500).map((r) => `(${k.map((c) => lit(r[c])).join(',')})`).join(',')};`); return out.join('\n'); };

// SQLite — как на сайте (даты текстом, функции дат PostgreSQL эмулируются)
const SQL = await initSqlJs();
const lite = new SQL.Database();
for (const [n, r, c] of T) lite.run(`create table ${n}(${Object.entries(c).map(([k, t]) => `${k} ${t === 'date' ? 'text' : t}`).join(', ')});\n${inserts(n, r, c)}`);
lite.run(DEC);
const parse = (d) => { const m = String(d ?? '').match(/^(\d{4})-(\d{2})-(\d{2})/); return m ? new Date(Date.UTC(+m[1], +m[2] - 1, +m[3])) : null; };
const iso = (t) => t.toISOString().slice(0, 10);
lite.create_function('date_trunc', (u, d) => { const t = parse(d); if (!t) return null; u = String(u).toLowerCase(); if (u === 'year') return `${t.getUTCFullYear()}-01-01`; if (u === 'month') return iso(new Date(Date.UTC(t.getUTCFullYear(), t.getUTCMonth(), 1))); if (u === 'week') return iso(new Date(t.getTime() - ((t.getUTCDay() + 6) % 7) * 864e5)); if (u === 'day') return iso(t); return null; });
lite.create_function('date_part', (u, d) => { const t = parse(d); if (!t) return null; u = String(u).toLowerCase(); return { year: t.getUTCFullYear(), month: t.getUTCMonth() + 1, day: t.getUTCDate(), dow: t.getUTCDay(), isodow: ((t.getUTCDay() + 6) % 7) + 1, quarter: Math.floor(t.getUTCMonth() / 3) + 1 }[u] ?? null; });
const pgRewrite = (q) => q.replace(/\bextract\s*\(\s*(\w+)\s+from\s+/gi, (_m, u) => `date_part('${u.toLowerCase()}', `);
const runLite = (q) => { const r = lite.exec(pgRewrite(q)); return r.length ? r[0].values : []; };

// PostgreSQL — настоящие типы (date)
const pg = new PGlite();
for (const [n, r, c] of T) await pg.exec(`create table ${n}(${Object.entries(c).map(([k, t]) => `${k} ${t}`).join(', ')});\n${inserts(n, r, c)}`);
await pg.exec(DEC);
const runPg = async (q) => (await pg.query(q, [], { rowMode: 'array' })).rows;

// --- сравнение ---
const norm = (v) => (v === null || v === undefined ? null : v instanceof Date ? iso(v) : typeof v === 'bigint' ? Number(v) : typeof v === 'number' ? Math.round(v * 1e4) / 1e4 : /^-?\d+(\.\d+)?$/.test(String(v)) ? Math.round(Number(v) * 1e4) / 1e4 : String(v).replace(/T00:00:00.*$/, ''));
const key = (rows) => rows.map((r) => JSON.stringify(r.map(norm)));
const res = [];
for (const c of cases) {
  let a, b, err = '';
  try { a = runLite(c.q); } catch (e) { a = null; err = 'SQLite: ' + e.message; }
  try { b = await runPg(c.q); } catch (e) { b = null; err = (err ? err + '; ' : '') + 'PostgreSQL: ' + e.message.split('\n')[0]; }
  let status;
  // Функции SQLite → эквиваленты PostgreSQL: проверяем, что перевод даёт тот же результат
  if (b === null && a !== null) {
    const alt = c.q.replace(/julianday\(([^()]+)\)\s*-\s*julianday\(([^()]+)\)/gi, '(($1) - ($2))').replace(/substr\(([\w.]+),\s*1,\s*7\)/gi, "to_char($1, 'YYYY-MM')");
    if (alt !== c.q) {
      try { const b2 = await runPg(alt); const ka = key(a), kb = key(b2); if ([...ka].sort().join() === [...kb].sort().join()) { res.push({ ...c, status: 'pg-alt', err: 'Совпало после перевода: julianday(a) − julianday(b) → a − b; substr(дата, 1, 7) → to_char(дата, \'YYYY-MM\')' }); continue; } err += ' · перевод не совпал'; } catch (e) { err += ' · перевод: ' + e.message.split('\n')[0]; }
    }
  }
  if (a === null || b === null) status = b === null ? 'pg-error' : 'lite-error';
  else { const ka = key(a), kb = key(b); status = ka.join() === kb.join() ? 'same' : [...ka].sort().join() === [...kb].sort().join() ? 'same-unordered' : 'differs'; if (status === 'differs') err = `SQLite ${ka.slice(0, 3).join(' ')} | PG ${kb.slice(0, 3).join(' ')}`; }
  res.push({ ...c, status, err });
}
const count = (s) => res.filter((r) => r.status === s).length;
const lines = [
  '# Проверка SQL-эталонов в PostgreSQL',
  '',
  `*Сгенерировано скриптом \`tools/pg-all.mjs\` ${new Date().toISOString().slice(0, 10)}.*`,
  '',
  'Каждый верный запрос из автотеста `tools/test-sql-lessons.mjs` выполнен в учебной базе сайта (SQLite, как в браузере) и в настоящем PostgreSQL (PGlite) на тех же данных. В PostgreSQL даты хранятся как `date`.',
  '',
  `Запросов: **${res.length}** · совпали: **${count('same') + count('same-unordered')}** (из них без учёта порядка строк: ${count('same-unordered')}) · различаются: **${count('differs')}** · используют функции SQLite, но совпали после перевода на PostgreSQL: **${count('pg-alt')}** · не выполняются в PostgreSQL: **${count('pg-error')}** · ошибка в SQLite: ${count('lite-error')}.`,
  '',
  '«Без учёта порядка» — в запросе нет ORDER BY, порядок строк не гарантирован ни в одной базе; сайт сравнивает такие результаты без порядка.',
  '',
  '| Урок | Задание | Результат | Подробности |', '|---|---|---|---|',
  ...res.map((r) => `| ${r.id} | ${r.task} | ${{ same: 'совпало', 'same-unordered': 'совпало (без порядка)', differs: '**различается**', 'pg-error': '**ошибка в PostgreSQL**', 'pg-alt': 'функции SQLite; перевод совпал', 'lite-error': 'ошибка в SQLite' }[r.status]} | ${r.err.replace(/\|/g, '/').slice(0, 200)} |`),
];
writeFileSync('docs/pg-check.md', lines.join('\n') + '\n');
console.log(lines[6]);
for (const r of res.filter((x) => !x.status.startsWith('same') && x.status !== 'pg-alt')) console.log(r.id, r.task, r.status, r.err.slice(0, 160));
