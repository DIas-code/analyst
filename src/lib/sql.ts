/**
 * Настоящая база данных в браузере: SQLite (sql.js), загружается в фоне.
 * Почему SQLite, а не PostgreSQL, — см. docs/practice-approach.md (замер загрузки).
 */
import { orders, ordersLate, customers, products, orderItems, costs } from '../data/shop';
import { USERS, EVENTS, SPEND } from '../data/events';

export interface SqlResult { columns: string[]; rows: (string | number | null)[][] }
export interface SqlError { message: string; original: string }

const dbs = new Map<string, Promise<any>>();
export type DbVariant = 'shop' | 'where';

/** Таблица orders в уроках раздела 3 — 10 заказов из урока WHERE (customer — копия имени для удобства). */
const DDL = `
create table customers(customer_id text primary key, name text, city text, phone text, registered text, subscribed integer);
create table products(product_id text primary key, product text, category text, price integer);
create table orders(order_id integer primary key, customer_id text, customer text, city text, category text, amount integer, status text, order_date text);
create table orders_late(order_id integer primary key, customer_id text, customer text, city text, category text, amount integer, status text, order_date text);
create table order_items(item_id integer primary key, order_id integer, product_id text, qty integer, price integer);
create table costs(product_id text primary key, unit_cost integer);
create index idx_orders_date on orders(order_date);
create table users(user_id text primary key, signup_date text, channel text, city text);
create table events(user_id text, event_date text, event text, amount integer);
create table marketing(channel text, month text, spend integer);
create index idx_orders_customer on orders(customer_id);
create table orders_dec(order_id integer primary key, city text, amount integer, promo_code text, delivery_days integer, rating integer);
insert into orders_dec values
 (3001,'Алматы',25400,'WINTER10',2,5),(3002,'Астана',8900,NULL,3,NULL),(3003,'Шымкент',41200,NULL,NULL,NULL),(3004,'Алматы',15600,'WINTER10',1,4),
 (3005,'Караганда',7300,NULL,4,3),(3006,'Астана',62000,'VIP5',2,NULL),(3007,'Алматы',11900,NULL,NULL,NULL),(3008,'Шымкент',19800,NULL,3,5);
`;

export function loadDb(variant: DbVariant = 'shop'): Promise<any> {
  if (dbs.has(variant)) return dbs.get(variant)!;
  const pr = (async () => {
    const [{ default: initSqlJs }, { default: wasmUrl }] = await Promise.all([import('sql.js'), import('sql.js/dist/sql-wasm.wasm?url')]);
    const SQL = await initSqlJs({ locateFile: () => wasmUrl });
    const db = new SQL.Database();
    addPgDateFunctions(db);
    if (variant === 'where') {
      // ровно таблица из эталонного урока WHERE: 7 столбцов
      db.run('create table orders(order_id integer primary key, customer text, city text, category text, amount integer, status text, order_date text);');
    } else db.run(DDL);
    const ins = (t: string, rows: any[], cols: string[]) => {
      const st = db.prepare(`insert into ${t}(${cols.join(',')}) values (${cols.map(() => '?').join(',')})`);
      for (const r of rows) st.run(cols.map((c) => (typeof r[c] === 'boolean' ? Number(r[c]) : r[c])));
      st.free();
    };
    if (variant === 'where') { ins('orders', orders, ['order_id', 'customer', 'city', 'category', 'amount', 'status', 'order_date']); return db; }
    ins('customers', customers, ['customer_id', 'name', 'city', 'phone', 'registered', 'subscribed']);
    ins('products', products, ['product_id', 'product', 'category', 'price']);
    ins('orders', orders, ['order_id', 'customer_id', 'customer', 'city', 'category', 'amount', 'status', 'order_date']);
    ins('order_items', orderItems, ['item_id', 'order_id', 'product_id', 'qty', 'price']);
    ins('costs', costs, ['product_id', 'unit_cost']);
    ins('users', USERS, ['user_id', 'signup_date', 'channel', 'city']);
    ins('events', EVENTS, ['user_id', 'event_date', 'event', 'amount']);
    ins('marketing', SPEND, ['channel', 'month', 'spend']);
    ins('orders_late', ordersLate, ['order_id', 'customer_id', 'customer', 'city', 'category', 'amount', 'status', 'order_date']);
    return db;
  })();
  dbs.set(variant, pr);
  return pr;
}

/**
 * Функции дат как в PostgreSQL: DATE_TRUNC и DATE_PART. В SQLite их нет — добавляем,
 * чтобы ученик писал запросы на диалекте PostgreSQL. Работают с датами вида 'ГГГГ-ММ-ДД'.
 */
function addPgDateFunctions(db: any) {
  const parse = (d: unknown) => { const m = String(d ?? '').match(/^(\d{4})-(\d{2})-(\d{2})/); return m ? new Date(Date.UTC(+m[1], +m[2] - 1, +m[3])) : null; };
  const iso = (t: Date) => t.toISOString().slice(0, 10);
  db.create_function('date_trunc', (unit: string, d: unknown) => {
    const t = parse(d); if (!t) return null;
    const u = String(unit).toLowerCase();
    if (u === 'year') return `${t.getUTCFullYear()}-01-01`;
    if (u === 'month') return iso(new Date(Date.UTC(t.getUTCFullYear(), t.getUTCMonth(), 1)));
    if (u === 'week') { const dow = (t.getUTCDay() + 6) % 7; return iso(new Date(t.getTime() - dow * 86400000)); }
    if (u === 'day') return iso(t);
    return null;
  });
  db.create_function('date_part', (unit: string, d: unknown) => {
    const t = parse(d); if (!t) return null;
    const u = String(unit).toLowerCase();
    if (u === 'year') return t.getUTCFullYear();
    if (u === 'month') return t.getUTCMonth() + 1;
    if (u === 'day') return t.getUTCDate();
    if (u === 'dow') return t.getUTCDay();                 // 0 — воскресенье, как в PostgreSQL
    if (u === 'isodow') return ((t.getUTCDay() + 6) % 7) + 1; // 1 — понедельник
    if (u === 'quarter') return Math.floor(t.getUTCMonth() / 3) + 1;
    return null;
  });
}

/** EXTRACT(MONTH FROM d) → date_part('month', d): синтаксис PostgreSQL, которого нет в SQLite. */
const pgRewrite = (q: string) => q.replace(/\bextract\s*\(\s*(\w+)\s+from\s+/gi, (_m, u) => `date_part('${String(u).toLowerCase()}', `);

/** Убрать комментарии (строчные «--» и блочные «/* … *\/»), не трогая текст в одинарных кавычках. */
export function stripComments(q: string): string {
  return q.replace(/('(?:[^']|'')*')|--[^\n]*|\/\*[\s\S]*?\*\//g, (m, str) => (str ? str : ' '));
}

/** Выполнить один запрос только для чтения. */
export async function runSql(q: string, variant: DbVariant = 'shop'): Promise<SqlResult | SqlError> {
  const db = await loadDb(variant);
  const src = pgRewrite(stripComments(q).trim().replace(/;\s*$/, ''));
  if (/;/.test(src)) return { message: 'В поле — больше одного запроса. Точка с запятой ставится только в самом конце.', original: '' };
  if (!/^\s*(select|with|explain\s+query\s+plan\s+(select|with))\b/i.test(src)) return { message: 'В уроках выполняются только запросы на чтение — они начинаются с SELECT.', original: '' };
  if (/\b(insert|update|delete|drop|create|alter|attach|detach|pragma|vacuum|replace\s+into)\b/i.test(src.replace(/'[^']*'/g, "''"))) return { message: 'В уроках выполняются только запросы на чтение: изменять таблицы здесь нельзя.', original: '' };
  try {
    const r = db.exec(src);
    if (!r.length) {
      // запрос без строк: получим заголовки через prepare
      const st = db.prepare(src); const cols = st.getColumnNames(); st.free();
      return { columns: cols, rows: [] };
    }
    return { columns: r[0].columns, rows: r[0].values };
  } catch (e: any) {
    return { message: translate(String(e.message ?? e)), original: String(e.message ?? e) };
  }
}

/** Перевод сообщений SQLite на понятный язык. Оригинал показывается рядом. */
export function translate(m: string): string {
  let x: RegExpMatchArray | null;
  if ((x = m.match(/no such table: (\S+)/))) return `Таблицы «${x[1]}» нет. Проверьте написание имени таблицы после FROM.`;
  if ((x = m.match(/no such column: (\S+)/))) return `Столбца «${x[1]}» нет в таблице. Проверьте написание: имена столбцов — на английском, как в шапке таблицы. Если это текстовое значение, возьмите его в одинарные кавычки.`;
  if ((x = m.match(/near "([^"]*)": syntax error/))) return `Синтаксическая ошибка рядом с «${x[1]}». Проверьте порядок частей запроса (SELECT … FROM … WHERE …), запятые между столбцами и кавычки.`;
  if (/incomplete input/.test(m)) return 'Запрос оборвался: чего-то не хватает в конце — например, закрывающей кавычки или скобки.';
  if (/unrecognized token: "'/.test(m)) return 'Кавычка не закрыта: текст берут в одинарные кавычки с двух сторон.';
  if ((x = m.match(/ambiguous column name: (\S+)/))) return `Столбец «${x[1]}» есть в нескольких соединённых таблицах, и база не знает, какой взять. Укажите таблицу или её псевдоним: например, <code>o.${x[1]}</code> или <code>c.${x[1]}</code>.`;
  if ((x = m.match(/no such function: (\S+)/))) return `Функции «${x[1]}» здесь нет. Запросы в уроках пишутся на диалекте PostgreSQL: проверьте название функции — возможно, это функция другой базы (MySQL, ClickHouse) или опечатка.`;
  if (/misuse of window function/.test(m)) return 'Оконная функция стоит там, где её нельзя использовать — например, в WHERE. Окна вычисляются на этапе SELECT, а WHERE выполняется раньше. Положите расчёт в CTE и фильтруйте во внешнем запросе.';
  if (/misuse of aggregate/.test(m)) return 'Агрегатная функция использована там, где она не разрешена — например, в WHERE. Условия на итоги пишут в HAVING.';
  return 'База не смогла выполнить запрос. Прочитайте исходное сообщение ниже.';
}

/** Проверки «как в PostgreSQL»: то, что SQLite прощает, а PostgreSQL — нет. */
export function pgLint(q: string): string | null {
  const noStr = stripComments(q).replace(/'[^']*'/g, "''").trim().replace(/;\s*$/, '').replace(/^explain\s+query\s+plan\s+/i, '');
  const dq = noStr.match(/"([^"]*)"/);
  if (dq) return `Двойные кавычки: «"${dq[1]}"». В PostgreSQL в двойных кавычках пишут имена столбцов, а текст — в одинарных: '${dq[1]}'. SQLite такое прощает, PostgreSQL выдаст ошибку.`;
  // проверяем каждый уровень: внешний запрос с подзапросами-заглушками и каждый подзапрос отдельно
  for (const part of levels(noStr)) { const m = aliasLint(part) ?? groupLint(part); if (m) return m; }
  return null;
}

/** Разбирает запрос на уровни: подзапросы в скобках заменяются заглушкой «0» и проверяются отдельно. */
function levels(q: string): string[] {
  const subs: string[] = [];
  let cur = q, prev = '';
  while (cur !== prev) {
    prev = cur;
    cur = cur.replace(/\(([^()]*)\)/g, (_m, inner: string) => {
      if (/^\s*(select|with)\b/i.test(inner)) { subs.push(inner.replace(/‹/g, '(').replace(/›/g, ')')); return '0'; }
      return `‹${inner}›`;
    });
  }
  // WITH имя AS (…): подзапросы уже вынуты, проверяем последний SELECT
  const outer = cur.replace(/‹/g, '(').replace(/›/g, ')').replace(/^\s*with\b[\s\S]*?\)?\s*(?=select\b)/i, (m) => (/\bas\s+0\s*,?\s*$/i.test(m) || /\bas\s+0/i.test(m) ? '' : m));
  return [outer, ...subs.flatMap((x) => levels(x))];
}

/** Имена всех настоящих столбцов учебной базы. */
const REAL_COLS = new Set([...DDL.matchAll(/\(([^;]*)\);/g)].flatMap((m) => m[1].split(',').map((c) => c.trim().split(/\s+/)[0].toLowerCase())));

/** Псевдоним из SELECT в WHERE или HAVING: SQLite его понимает, PostgreSQL — нет (column does not exist). */
function aliasLint(q: string): string | null {
  q = q.replace(/\bfilter\s*\(\s*where\b[^()]*\)/gi, 'filter(0)'); // COUNT(*) FILTER (WHERE …) — не WHERE запроса
  const sel = q.match(/^\s*select\s+([\s\S]*?)\s+from\s/i);
  if (!sel) return null;
  const aliases = [...sel[1].matchAll(/\bas\s+(\w+)/gi)].map((m) => m[1]).filter((a) => !REAL_COLS.has(a.toLowerCase()));
  for (const [kw, re] of [['WHERE', /\bwhere\s+([\s\S]*?)(\bgroup\s+by\b|\bhaving\b|\border\s+by\b|\blimit\b|$)/i], ['HAVING', /\bhaving\s+([\s\S]*?)(\border\s+by\b|\blimit\b|$)/i]] as const) {
    const part = q.match(re)?.[1];
    if (!part) continue;
    const hit = aliases.find((a) => new RegExp(`\\b${a}\\b`, 'i').test(part));
    if (hit) return `Псевдоним «${hit}» стоит в ${kw}. ${kw} выполняется раньше SELECT (урок 3.11), поэтому в PostgreSQL псевдонима там ещё нет — будет ошибка «column "${hit}" does not exist». SQLite такое прощает. Повторите в ${kw} само выражение, например <code>${kw === 'HAVING' ? 'HAVING AVG(amount) &gt; 20000' : 'WHERE amount / 1000 &gt; 20'}</code>.`;
  }
  return null;
}

/** Столбец в SELECT вне агрегата и вне GROUP BY: SQLite молча вернёт случайное значение, PostgreSQL — ошибку 42803. */
function groupLint(q: string): string | null {
  const AGG = /\b(count|sum|avg|min|max)\s*\(/i;
  const m = q.match(/^\s*select\s+(distinct\s+)?([\s\S]*?)\s+from\s+([\s\S]*)$/i);
  if (!m) return null;
  const items: string[] = []; let depth = 0, cur = '';
  for (const ch of m[2]) { if (ch === '(') depth++; if (ch === ')') depth--; if (ch === ',' && depth === 0) { items.push(cur); cur = ''; } else cur += ch; }
  items.push(cur);
  const WIN = /\bover\s*[(‹]/i;
  const hasAgg = items.some((it) => AGG.test(it) && !WIN.test(it));
  const g = m[3].match(/\bgroup\s+by\s+([\s\S]*?)(\bhaving\b|\border\s+by\b|\blimit\b|$)/i);
  if (!hasAgg && !g) return null;
  const groupCols = g ? g[1].split(',').map((x) => x.trim().toLowerCase()) : [];
  // PostgreSQL разрешает остальные столбцы таблицы, если в GROUP BY стоит её первичный ключ — тут не предупреждаем.
  if (groupCols.some((c) => /(^|\.)(order_id|customer_id|product_id|item_id)$/.test(c))) return null;
  for (const it of items) {
    const expr = it.replace(/\s+as\s+\w+\s*$/i, '').trim();
    if (AGG.test(expr) || WIN.test(expr) || /^[\d.]+$/.test(expr) || /^'.*'$/.test(expr) || expr === '*') continue;
    const id = expr.toLowerCase();
    if (/^[a-z_][\w.]*$/i.test(expr) && !groupCols.includes(id) && !groupCols.includes(id.split('.').pop()!)) {
      return `Столбец «${expr}» стоит в SELECT, но его нет ни в GROUP BY, ни внутри агрегатной функции. После группировки одна строка — это целая группа, и база не знает, какое из значений «${expr}» показать. PostgreSQL выдаст ошибку «column must appear in the GROUP BY clause» (код 42803); SQLite молча вернёт одно случайное значение. Добавьте столбец в GROUP BY или уберите его из SELECT.`;
    }
  }
  return null;
}

/** Сравнение результата с эталоном: столбцы и строки (порядок строк учитывается, если ordered). */
export function sameResult(a: SqlResult, b: SqlResult, ordered = false): { ok: boolean; why?: string } {
  const norm = (c: string) => c.toLowerCase();
  if (a.columns.length !== b.columns.length || !a.columns.every((c, i) => norm(c) === norm(b.columns[i]))) {
    const sameSet = a.columns.length === b.columns.length && a.columns.every((c) => b.columns.map(norm).includes(norm(c)));
    return { ok: false, why: sameSet ? 'columns-order' : 'columns' };
  }
  // числа сравниваются с точностью до 6 знаков: 44010 и 44010.000000000004 — одно и то же
  const key = (r: any[]) => JSON.stringify(r.map((v) => (typeof v === 'number' ? Math.round(v * 1e6) / 1e6 : v)));
  const A = a.rows.map(key), B = b.rows.map(key);
  if (A.length !== B.length) return { ok: false, why: 'rows-count' };
  if (ordered) return A.every((r, i) => r === B[i]) ? { ok: true } : { ok: false, why: 'rows-order' };
  const sa = [...A].sort(), sb = [...B].sort();
  return sa.every((r, i) => r === sb[i]) ? { ok: true } : { ok: false, why: 'rows' };
}
