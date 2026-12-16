// Учебная база сайта в Node: та же SQLite (sql.js) с эмуляцией дат PostgreSQL, что в браузере,
// и настоящий PostgreSQL (PGlite) на тех же данных. Используют tools/pg-all.mjs и tools/practice-check.mjs.
// Импорт требует: node --experimental-strip-types --import ./tools/ts-hook.mjs
import initSqlJs from 'sql.js';
import { PGlite } from '@electric-sql/pglite';
import { orders, ordersLate, customers, products, orderItems, costs } from '../src/data/shop.ts';
import { USERS, EVENTS, SPEND } from '../src/data/events.ts';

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

const SQL = await initSqlJs();
const lite = new SQL.Database();
for (const [n, r, c] of T) lite.run(`create table ${n}(${Object.entries(c).map(([k, t]) => `${k} ${t === 'date' ? 'text' : t}`).join(', ')});\n${inserts(n, r, c)}`);
lite.run(DEC);
const parse = (d) => { const m = String(d ?? '').match(/^(\d{4})-(\d{2})-(\d{2})/); return m ? new Date(Date.UTC(+m[1], +m[2] - 1, +m[3])) : null; };
export const iso = (t) => t.toISOString().slice(0, 10);
lite.create_function('date_trunc', (u, d) => { const t = parse(d); if (!t) return null; u = String(u).toLowerCase(); if (u === 'year') return `${t.getUTCFullYear()}-01-01`; if (u === 'month') return iso(new Date(Date.UTC(t.getUTCFullYear(), t.getUTCMonth(), 1))); if (u === 'week') return iso(new Date(t.getTime() - ((t.getUTCDay() + 6) % 7) * 864e5)); if (u === 'day') return iso(t); return null; });
lite.create_function('date_part', (u, d) => { const t = parse(d); if (!t) return null; u = String(u).toLowerCase(); return { year: t.getUTCFullYear(), month: t.getUTCMonth() + 1, day: t.getUTCDate(), dow: t.getUTCDay(), isodow: ((t.getUTCDay() + 6) % 7) + 1, quarter: Math.floor(t.getUTCMonth() / 3) + 1 }[u] ?? null; });
const pgRewrite = (q) => q.replace(/\bextract\s*\(\s*(\w+)\s+from\s+/gi, (_m, u) => `date_part('${u.toLowerCase()}', `);

/** Запрос в SQLite сайта: { columns, rows } */
export const runLite = (q) => { const r = lite.exec(pgRewrite(q.trim().replace(/;\s*$/, ''))); return r.length ? { columns: r[0].columns, rows: r[0].values } : { columns: [], rows: [] }; };

const pg = new PGlite();
for (const [n, r, c] of T) await pg.exec(`create table ${n}(${Object.entries(c).map(([k, t]) => `${k} ${t}`).join(', ')});\n${inserts(n, r, c)}`);
await pg.exec(DEC);
/** Запрос в настоящем PostgreSQL: { columns, rows } */
export const runPg = async (q) => { const r = await pg.query(q, [], { rowMode: 'array' }); return { columns: r.fields.map((f) => f.name), rows: r.rows }; };

const norm = (v) => (v === null || v === undefined ? null : v instanceof Date ? iso(v) : typeof v === 'bigint' ? Number(v) : typeof v === 'number' ? Math.round(v * 1e4) / 1e4 : /^-?\d+(\.\d+)?$/.test(String(v)) ? Math.round(Number(v) * 1e4) / 1e4 : String(v).replace(/T00:00:00.*$/, ''));
export const rowKeys = (r) => r.rows.map((x) => JSON.stringify(x.map(norm)));
/** Совпадают ли результаты (как на сайте: без порядка строк, если не ordered). */
export const same = (a, b, ordered = false) => { const ka = rowKeys(a), kb = rowKeys(b); return ordered ? ka.join() === kb.join() : [...ka].sort().join() === [...kb].sort().join(); };
