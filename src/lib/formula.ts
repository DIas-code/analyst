/**
 * Учебный вычислитель формул для мини-таблицы. Это НЕ Google Sheets: он поддерживает
 * только перечисленное в docs/practice-approach.md и честно возвращает #NAME? на всё остальное.
 */

export type Err = { err: '#DIV/0!' | '#VALUE!' | '#REF!' | '#NAME?' | '#ERROR!' | '#N/A'; why: string };
export type Val = number | string | boolean | null | Err;
export const isErr = (v: unknown): v is Err => !!v && typeof v === 'object' && 'err' in (v as any);
const E = (err: Err['err'], why: string): Err => ({ err, why });

/* ---------- адреса ---------- */
export const colName = (c: number) => { let s = ''; c++; while (c) { const m = (c - 1) % 26; s = String.fromCharCode(65 + m) + s; c = Math.floor((c - 1) / 26); } return s; };
export const colIndex = (s: string) => [...s].reduce((a, ch) => a * 26 + ch.charCodeAt(0) - 64, 0) - 1;
export const addr = (r: number, c: number) => colName(c) + (r + 1);
export function parseAddr(a: string): { r: number; c: number } | null {
  const m = a.toUpperCase().replace(/\$/g, '').match(/^([A-Z]{1,2})(\d+)$/);
  return m ? { r: +m[2] - 1, c: colIndex(m[1]) } : null;
}

/* ---------- лексер ---------- */
type Tok =
  | { t: 'num'; v: number } | { t: 'str'; v: string } | { t: 'ref'; v: string }
  | { t: 'fn'; v: string } | { t: 'op'; v: string } | { t: 'sep' } | { t: '(' } | { t: ')' } | { t: ':' } | { t: 'bool'; v: boolean };

function lex(src: string): Tok[] {
  const out: Tok[] = [];
  let i = 0, m: RegExpMatchArray | null;
  while (i < src.length) {
    const ch = src[i], rest = src.slice(i);
    if (/\s/.test(ch)) { i++; continue; }
    if (ch === '"') { const j = src.indexOf('"', i + 1); if (j < 0) throw E('#ERROR!', 'Кавычка не закрыта.'); out.push({ t: 'str', v: src.slice(i + 1, j) }); i = j + 1; continue; }
    if ((m = rest.match(/^\d+(\.\d+)?/))) { out.push({ t: 'num', v: +m[0] }); i += m[0].length; continue; }
    if ((m = rest.match(/^([A-Za-zА-Яа-яЁё][A-Za-zА-Яа-яЁё0-9.]*)\s*\(/))) { out.push({ t: 'fn', v: m[1].toUpperCase() }); i += m[0].length; out.push({ t: '(' }); continue; }
    if ((m = rest.match(/^\$?[A-Za-z]{1,2}\$?\d+/))) { out.push({ t: 'ref', v: m[0].toUpperCase() }); i += m[0].length; continue; }
    if ((m = rest.match(/^(TRUE|FALSE|ИСТИНА|ЛОЖЬ)(?![A-Za-zА-Яа-яЁё0-9_.(])/i))) { out.push({ t: 'bool', v: /^(TRUE|ИСТИНА)$/i.test(m[0]) }); i += m[0].length; continue; }
    if ((m = rest.match(/^(<=|>=|<>|[-+*/^&=<>%])/))) { out.push({ t: 'op', v: m[0] }); i += m[0].length; continue; }
    if (ch === ';' || ch === ',') { out.push({ t: 'sep' }); i++; continue; }
    if (ch === '(') { out.push({ t: '(' }); i++; continue; }
    if (ch === ')') { out.push({ t: ')' }); i++; continue; }
    if (ch === ':') { out.push({ t: ':' }); i++; continue; }
    if ((m = rest.match(/^[A-Za-zА-Яа-яЁё_]+/))) throw E('#NAME?', `Непонятное имя «${m[0]}». Если это текст, возьмите его в кавычки: "${m[0]}".`);
    throw E('#ERROR!', `Символ «${ch}» здесь не используется.`);
  }
  return out;
}

/* ---------- парсер ---------- */
export type Node =
  | { k: 'num'; v: number } | { k: 'str'; v: string } | { k: 'bool'; v: boolean }
  | { k: 'ref'; v: string } | { k: 'range'; a: string; b: string }
  | { k: 'un'; op: string; x: Node } | { k: 'bin'; op: string; a: Node; b: Node }
  | { k: 'pct'; x: Node } | { k: 'fn'; name: string; args: Node[] };

export function parse(formula: string): Node {
  const toks = lex(formula);
  let p = 0;
  const peek = () => toks[p], next = () => toks[p++];
  const isOp = (v: string) => { const t = peek(); return !!t && t.t === 'op' && t.v === v; };
  function cmp(): Node { let a = cat(); for (;;) { const t = peek(); if (t && t.t === 'op' && ['=', '<>', '<', '>', '<=', '>='].includes(t.v)) { next(); a = { k: 'bin', op: t.v, a, b: cat() }; } else return a; } }
  function cat(): Node { let a = add(); while (isOp('&')) { next(); a = { k: 'bin', op: '&', a, b: add() }; } return a; }
  function add(): Node { let a = mul(); for (;;) { if (isOp('+') || isOp('-')) { const op = (next() as any).v; a = { k: 'bin', op, a, b: mul() }; } else return a; } }
  function mul(): Node { let a = pow(); for (;;) { if (isOp('*') || isOp('/')) { const op = (next() as any).v; a = { k: 'bin', op, a, b: pow() }; } else return a; } }
  function pow(): Node { let a = unary(); while (isOp('^')) { next(); a = { k: 'bin', op: '^', a, b: unary() }; } return a; }
  function unary(): Node { if (isOp('-') || isOp('+')) { const op = (next() as any).v; return { k: 'un', op, x: unary() }; } return postfix(); }
  function postfix(): Node { let x = prim(); while (isOp('%')) { next(); x = { k: 'pct', x }; } return x; }
  function prim(): Node {
    const t = next();
    if (!t) throw E('#ERROR!', 'Формула обрывается: после знака ничего нет.');
    if (t.t === 'num') return { k: 'num', v: t.v };
    if (t.t === 'str') return { k: 'str', v: t.v };
    if (t.t === 'bool') return { k: 'bool', v: t.v };
    if (t.t === 'ref') {
      if (peek()?.t === ':') { next(); const b = next(); if (!b || b.t !== 'ref') throw E('#ERROR!', 'После двоеточия нужен адрес конца диапазона, например A1:A10.'); return { k: 'range', a: t.v, b: b.v }; }
      return { k: 'ref', v: t.v };
    }
    if (t.t === 'fn') {
      next(); // (
      const args: Node[] = [];
      if (peek()?.t !== ')') for (;;) { args.push(cmp()); if (peek()?.t === 'sep') { next(); continue; } break; }
      if (next()?.t !== ')') throw E('#ERROR!', `Не хватает закрывающей скобки у функции ${t.v}.`);
      return { k: 'fn', name: t.v, args };
    }
    if (t.t === '(') { const x = cmp(); if (next()?.t !== ')') throw E('#ERROR!', 'Не хватает закрывающей скобки.'); return x; }
    throw E('#ERROR!', 'Формула составлена неверно: проверьте знаки и скобки.');
  }
  const n = cmp();
  if (p < toks.length) throw E('#ERROR!', 'В формуле лишние символы после выражения. Возможно, пропущен знак действия.');
  return n;
}

/* ---------- вычисление ---------- */
export interface Ctx {
  /** Значение ячейки (уже вычисленное). */
  cell(r: number, c: number): Val;
  /** Скрыта ли строка фильтром (для SUBTOTAL). */
  hidden(r: number): boolean;
  rows: number; cols: number;
}

const num = (v: Val, what = 'значение'): number | Err => {
  if (isErr(v)) return v;
  if (v === null || v === '') return 0;
  if (typeof v === 'number') return v;
  if (typeof v === 'boolean') return v ? 1 : 0;
  const t = v.trim().replace(',', '.');
  if (/^-?\d+(\.\d+)?$/.test(t)) return +t;
  return E('#VALUE!', `«${v}» — текст, а не число: с ним нельзя считать. Так бывает, когда число сохранено как текст (урок 1.3).`);
};

function cellsOf(n: Node, x: Ctx): { vals: Val[]; rows: number[] } | Err {
  if (n.k === 'range') {
    const a = parseAddr(n.a), b = parseAddr(n.b);
    if (!a || !b) return E('#REF!', 'Неверный диапазон.');
    const vals: Val[] = [], rows: number[] = [];
    for (let r = Math.min(a.r, b.r); r <= Math.max(a.r, b.r); r++)
      for (let c = Math.min(a.c, b.c); c <= Math.max(a.c, b.c); c++) {
        if (r >= x.rows || c >= x.cols) return E('#REF!', `Диапазон ${n.a}:${n.b} выходит за пределы таблицы.`);
        vals.push(x.cell(r, c)); rows.push(r);
      }
    return { vals, rows };
  }
  if (n.k === 'ref') { const a = parseAddr(n.v)!; if (a.r >= x.rows || a.c >= x.cols) return E('#REF!', `Ячейки ${n.v} нет в таблице.`); return { vals: [x.cell(a.r, a.c)], rows: [a.r] }; }
  return { vals: [ev(n, x)], rows: [-1] };
}

const FN_ALIAS: Record<string, string> = {
  'СУММ': 'SUM', 'СРЗНАЧ': 'AVERAGE', 'СЧЁТ': 'COUNT', 'СЧЕТ': 'COUNT', 'СЧЁТЗ': 'COUNTA', 'СЧЕТЗ': 'COUNTA',
  'МИН': 'MIN', 'МАКС': 'MAX', 'ОКРУГЛ': 'ROUND', 'ПРОМЕЖУТОЧНЫЕ.ИТОГИ': 'SUBTOTAL',
  'ЕСЛИ': 'IF', 'ЕСЛИМН': 'IFS', 'И': 'AND', 'ИЛИ': 'OR', 'НЕ': 'NOT',
  'СЖПРОБЕЛЫ': 'TRIM', 'ПРОПИСН': 'UPPER', 'СТРОЧН': 'LOWER', 'ПРОПНАЧ': 'PROPER', 'ДЛСТР': 'LEN', 'ЛЕВСИМВ': 'LEFT', 'ПРАВСИМВ': 'RIGHT', 'ПСТР': 'MID',
  'НАЙТИ': 'FIND', 'ПОИСК': 'SEARCH', 'ПОДСТАВИТЬ': 'SUBSTITUTE', 'СЦЕПИТЬ': 'CONCATENATE', 'ЗНАЧЕН': 'VALUE', 'ТЕКСТ': 'TEXT',
  'СЧЁТЕСЛИ': 'COUNTIF', 'СЧЕТЕСЛИ': 'COUNTIF', 'СЧЁТЕСЛИМН': 'COUNTIFS', 'СЧЕТЕСЛИМН': 'COUNTIFS', 'СУММЕСЛИ': 'SUMIF', 'СУММЕСЛИМН': 'SUMIFS', 'СРЗНАЧЕСЛИ': 'AVERAGEIF', 'СРЗНАЧЕСЛИМН': 'AVERAGEIFS',
  'ВПР': 'VLOOKUP', 'ПРОСМОТРX': 'XLOOKUP', 'ИНДЕКС': 'INDEX', 'ПОИСКПОЗ': 'MATCH', 'ЕСЛИОШИБКА': 'IFERROR', 'ЕСНД': 'IFNA',
  'ДАТА': 'DATE', 'ГОД': 'YEAR', 'МЕСЯЦ': 'MONTH', 'ДЕНЬ': 'DAY', 'ДЕНЬНЕД': 'WEEKDAY', 'КОНМЕСЯЦА': 'EOMONTH', 'ДНИ': 'DAYS',
};
export const SUPPORTED = ['SUM', 'AVERAGE', 'COUNT', 'COUNTA', 'MIN', 'MAX', 'ROUND', 'SUBTOTAL', 'IF', 'IFS', 'AND', 'OR', 'NOT', 'TRIM', 'UPPER', 'LOWER', 'PROPER', 'LEN', 'LEFT', 'RIGHT', 'MID', 'FIND', 'SEARCH', 'SUBSTITUTE', 'CONCATENATE', 'VALUE', 'TEXT', 'DATE', 'YEAR', 'MONTH', 'DAY', 'WEEKDAY', 'EOMONTH', 'DAYS', 'COUNTIF', 'COUNTIFS', 'SUMIF', 'SUMIFS', 'AVERAGEIF', 'AVERAGEIFS', 'XLOOKUP', 'VLOOKUP', 'INDEX', 'MATCH', 'IFERROR', 'IFNA'];

function agg(kind: string, args: Node[], x: Ctx, skipHidden: boolean): Val {
  const nums: number[] = []; let nonEmpty = 0;
  for (const a of args) {
    const cs = cellsOf(a, x);
    if (isErr(cs)) return cs;
    const direct = a.k !== 'range' && a.k !== 'ref';
    for (let i = 0; i < cs.vals.length; i++) {
      const v = cs.vals[i];
      if (skipHidden && cs.rows[i] >= 0 && x.hidden(cs.rows[i])) continue;
      if (isErr(v)) return v;
      if (v !== null && v !== '') nonEmpty++;
      if (typeof v === 'number') nums.push(v);
      else if (direct && v !== null) { const n = num(v); if (isErr(n)) return n; nums.push(n); }
    }
  }
  switch (kind) {
    case 'SUM': return nums.reduce((s, v) => s + v, 0);
    case 'AVERAGE': return nums.length ? nums.reduce((s, v) => s + v, 0) / nums.length : E('#DIV/0!', 'В диапазоне нет ни одного числа — среднее посчитать не из чего.');
    case 'COUNT': return nums.length;
    case 'COUNTA': return nonEmpty;
    case 'MIN': return nums.length ? Math.min(...nums) : 0;
    case 'MAX': return nums.length ? Math.max(...nums) : 0;
  }
  return E('#NAME?', 'Неизвестная функция.');
}

/* ---------- текст и даты ---------- */
type Thunk = () => Val;
const str = (v: Val): string | Err => (isErr(v) ? v : v === null ? '' : typeof v === 'boolean' ? (v ? 'TRUE' : 'FALSE') : typeof v === 'number' ? String(v).replace('.', ',') : v);
const need = (args: Thunk[], lo: number, hi: number, fn: string, usage: string): Err | null =>
  args.length < lo || args.length > hi ? E('#ERROR!', `${fn}: неверное число аргументов. Пример: ${usage}`) : null;
const DAY0 = Date.UTC(1899, 11, 30);
const toD = (serial: number) => new Date(DAY0 + Math.floor(serial) * 86400000);
const toS = (d: Date) => Math.round((d.getTime() - DAY0) / 86400000);
const dateArg = (v: Val, fn: string): number | Err => {
  if (isErr(v)) return v;
  if (typeof v === 'number') return v;
  if (typeof v === 'string') {
    const m = v.trim().match(/^(\d{1,2})\.(\d{1,2})\.(\d{4})$/);
    if (m) return toS(new Date(Date.UTC(+m[3], +m[2] - 1, +m[1])));
  }
  return E('#VALUE!', `${fn}: «${v ?? ''}» — не дата. Возможно, дата сохранена как текст в непривычном формате.`);
};
const MONTHS = ['январь', 'февраль', 'март', 'апрель', 'май', 'июнь', 'июль', 'август', 'сентябрь', 'октябрь', 'ноябрь', 'декабрь'];
const WD = ['воскресенье', 'понедельник', 'вторник', 'среда', 'четверг', 'пятница', 'суббота'];
const WDS = ['вс', 'пн', 'вт', 'ср', 'чт', 'пт', 'сб'];

const TEXT_FN: Record<string, (a: Thunk[]) => Val> = {
  TRIM: (a) => need(a, 1, 1, 'TRIM', 'TRIM(A2)') ?? (() => { const t = str(a[0]()); return isErr(t) ? t : t.replace(/\s+/g, ' ').trim(); })(),
  UPPER: (a) => need(a, 1, 1, 'UPPER', 'UPPER(A2)') ?? (() => { const t = str(a[0]()); return isErr(t) ? t : t.toUpperCase(); })(),
  LOWER: (a) => need(a, 1, 1, 'LOWER', 'LOWER(A2)') ?? (() => { const t = str(a[0]()); return isErr(t) ? t : t.toLowerCase(); })(),
  PROPER: (a) => need(a, 1, 1, 'PROPER', 'PROPER(A2)') ?? (() => { const t = str(a[0]()); return isErr(t) ? t : t.toLowerCase().replace(/(^|[^a-zа-яё])([a-zа-яё])/giu, (_m, p1, p2) => p1 + p2.toUpperCase()); })(),
  LEN: (a) => need(a, 1, 1, 'LEN', 'LEN(A2)') ?? (() => { const t = str(a[0]()); return isErr(t) ? t : t.length; })(),
  LEFT: (a) => need(a, 1, 2, 'LEFT', 'LEFT(A2; 4)') ?? (() => { const t = str(a[0]()); if (isErr(t)) return t; const k = a[1] ? num(a[1]()) : 1; return isErr(k) ? k : k < 0 ? E('#VALUE!', 'LEFT: число знаков не может быть отрицательным.') : t.slice(0, k); })(),
  RIGHT: (a) => need(a, 1, 2, 'RIGHT', 'RIGHT(A2; 2)') ?? (() => { const t = str(a[0]()); if (isErr(t)) return t; const k = a[1] ? num(a[1]()) : 1; return isErr(k) ? k : k <= 0 ? '' : t.slice(-k); })(),
  MID: (a) => need(a, 3, 3, 'MID', 'MID(A2; 4; 3) — с 4-го знака взять 3') ?? (() => { const t = str(a[0]()); if (isErr(t)) return t; const st = num(a[1]()), k = num(a[2]()); if (isErr(st)) return st; if (isErr(k)) return k; return st < 1 ? E('#VALUE!', 'MID: позиция начинается с 1.') : t.substr(st - 1, Math.max(0, k)); })(),
  FIND: (a) => need(a, 2, 3, 'FIND', 'FIND("@"; A2)') ?? (() => { const what = str(a[0]()), t = str(a[1]()); if (isErr(what)) return what; if (isErr(t)) return t; const from = a[2] ? num(a[2]()) : 1; if (isErr(from)) return from; const i = t.indexOf(what, from - 1); return i < 0 ? E('#VALUE!', `FIND: «${what}» не найдено в «${t}».`) : i + 1; })(),
  SEARCH: (a) => need(a, 2, 3, 'SEARCH', 'SEARCH("ал"; A2)') ?? (() => { const what = str(a[0]()), t = str(a[1]()); if (isErr(what)) return what; if (isErr(t)) return t; const i = t.toLowerCase().indexOf(what.toLowerCase()); return i < 0 ? E('#VALUE!', `SEARCH: «${what}» не найдено.`) : i + 1; })(),
  SUBSTITUTE: (a) => need(a, 3, 3, 'SUBSTITUTE', 'SUBSTITUTE(A2; " "; "")') ?? (() => { const t = str(a[0]()), f = str(a[1]()), r = str(a[2]()); if (isErr(t)) return t; if (isErr(f)) return f; if (isErr(r)) return r; return f ? t.split(f).join(r) : t; })(),
  CONCATENATE: (a) => { let out = ''; for (const f of a) { const t = str(f()); if (isErr(t)) return t; out += t; } return out; },
  VALUE: (a) => need(a, 1, 1, 'VALUE', 'VALUE(A2)') ?? (() => { const v = a[0](); if (typeof v === 'number') return v; const t = str(v); if (isErr(t)) return t; const c = t.replace(/[\s\u00a0]/g, '').replace(',', '.'); return /^-?\d+(\.\d+)?$/.test(c) ? +c : E('#VALUE!', `VALUE: «${t}» не превращается в число.`); })(),
  TEXT: (a) => need(a, 2, 2, 'TEXT', 'TEXT(B2; "yyyy-mm")') ?? (() => {
    const v = a[0](), f = str(a[1]()); if (isErr(v)) return v; if (isErr(f)) return f;
    const n = num(v); if (isErr(n)) return n;
    const F = f.toLowerCase();
    if (/^0([.,]0+)?$/.test(F)) { const d = (F.split(/[.,]/)[1] ?? '').length; return n.toLocaleString('ru-RU', { minimumFractionDigits: d, maximumFractionDigits: d, useGrouping: false }); }
    if (/^#\s?##0([.,]0+)?$/.test(F)) { const d = (F.split(/[.,]/)[1] ?? '').length; return n.toLocaleString('ru-RU', { minimumFractionDigits: d, maximumFractionDigits: d }); }
    const d = toD(n), Y = d.getUTCFullYear(), M = d.getUTCMonth(), D = d.getUTCDate(), W = d.getUTCDay();
    const map: Record<string, string> = { yyyy: String(Y), yy: String(Y).slice(2), mmmm: MONTHS[M], mmm: MONTHS[M].slice(0, 3), mm: String(M + 1).padStart(2, '0'), m: String(M + 1), dddd: WD[W], ddd: WDS[W], dd: String(D).padStart(2, '0'), d: String(D) };
    if (!/^(yyyy|yy|mmmm|mmm|mm|m|dddd|ddd|dd|d|[-./ ])+$/.test(F)) return E('#VALUE!', `TEXT: формат «${f}» в учебной мини-таблице не поддерживается. Поддерживаются: "dd.mm.yyyy", "yyyy-mm", "mmmm", "dddd", "0,00", "# ##0".`);
    return F.replace(/yyyy|yy|mmmm|mmm|mm|m|dddd|ddd|dd|d/g, (t) => map[t]);
  })(),
};
const DATE_FN: Record<string, (a: Thunk[]) => Val> = {
  DATE: (a) => need(a, 3, 3, 'DATE', 'DATE(2026; 11; 30)') ?? (() => { const y = num(a[0]()), m = num(a[1]()), d = num(a[2]()); if (isErr(y)) return y; if (isErr(m)) return m; if (isErr(d)) return d; return toS(new Date(Date.UTC(y, m - 1, d))); })(),
  YEAR: (a) => need(a, 1, 1, 'YEAR', 'YEAR(B2)') ?? (() => { const s = dateArg(a[0](), 'YEAR'); return isErr(s) ? s : toD(s).getUTCFullYear(); })(),
  MONTH: (a) => need(a, 1, 1, 'MONTH', 'MONTH(B2)') ?? (() => { const s = dateArg(a[0](), 'MONTH'); return isErr(s) ? s : toD(s).getUTCMonth() + 1; })(),
  DAY: (a) => need(a, 1, 1, 'DAY', 'DAY(B2)') ?? (() => { const s = dateArg(a[0](), 'DAY'); return isErr(s) ? s : toD(s).getUTCDate(); })(),
  WEEKDAY: (a) => need(a, 1, 2, 'WEEKDAY', 'WEEKDAY(B2; 2) — понедельник = 1') ?? (() => {
    const s = dateArg(a[0](), 'WEEKDAY'); if (isErr(s)) return s;
    const t = a[1] ? num(a[1]()) : 1; if (isErr(t)) return t;
    const w = toD(s).getUTCDay(); // 0 = воскресенье
    if (t === 1) return w + 1; if (t === 2) return ((w + 6) % 7) + 1; if (t === 3) return (w + 6) % 7;
    return E('#VALUE!', 'WEEKDAY: второй аргумент — 1, 2 или 3. Для недели с понедельника используйте 2.');
  })(),
  EOMONTH: (a) => need(a, 2, 2, 'EOMONTH', 'EOMONTH(B2; 0) — последний день месяца') ?? (() => { const s = dateArg(a[0](), 'EOMONTH'); if (isErr(s)) return s; const k = num(a[1]()); if (isErr(k)) return k; const d = toD(s); return toS(new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth() + k + 1, 0))); })(),
  DAYS: (a) => need(a, 2, 2, 'DAYS', 'DAYS(конец; начало)') ?? (() => { const e = dateArg(a[0](), 'DAYS'), b = dateArg(a[1](), 'DAYS'); if (isErr(e)) return e; if (isErr(b)) return b; return e - b; })(),
};

/* ---------- условные итоги: COUNTIF(S), SUMIF(S), AVERAGEIF(S) ---------- */
const COND_FN = new Set(['COUNTIF', 'COUNTIFS', 'SUMIF', 'SUMIFS', 'AVERAGEIF', 'AVERAGEIFS']);
function rangeVals(n: Node, x: Ctx): Val[] | Err {
  if (n.k !== 'range' && n.k !== 'ref') return E('#VALUE!', 'Здесь нужен диапазон ячеек, например C2:C11.');
  const cs = cellsOf(n, x);
  return isErr(cs) ? cs : cs.vals;
}
/** Условие как в таблицах: 30000, "Астана", ">30000", "<>Отменён", "Ал*", ">"&H2. */
function criterion(cv: Val): ((v: Val) => boolean) | Err {
  if (isErr(cv)) return cv;
  if (typeof cv === 'number') return (v) => v === cv;
  if (typeof cv === 'boolean') return (v) => v === cv;
  const s0 = cv ?? '';
  const m = s0.match(/^(<=|>=|<>|=|<|>)?(.*)$/s)!;
  const op = m[1] ?? '=', rhs = m[2];
  const rn = rhs.trim().replace(',', '.');
  if (rhs !== '' && /^-?\d+(\.\d+)?$/.test(rn)) {
    const k = +rn;
    return (v) => typeof v === 'number' && (op === '=' ? v === k : op === '<>' ? v !== k : op === '>' ? v > k : op === '<' ? v < k : op === '>=' ? v >= k : v <= k);
  }
  if (op === '<' || op === '>' || op === '<=' || op === '>=') return (v) => typeof v === 'string' && (op === '<' ? v.toLowerCase() < rhs.toLowerCase() : op === '>' ? v.toLowerCase() > rhs.toLowerCase() : op === '<=' ? v.toLowerCase() <= rhs.toLowerCase() : v.toLowerCase() >= rhs.toLowerCase());
  const rx = new RegExp('^' + rhs.toLowerCase().replace(/[.+^${}()|[\]\\]/g, '\\$&').replace(/\*/g, '.*').replace(/\?/g, '.') + '$', 's');
  const eq = (v: Val) => (v === null || v === '' ? rhs === '' : rx.test(String(typeof v === 'number' ? String(v).replace('.', ',') : v).toLowerCase()));
  return op === '<>' ? (v) => !eq(v) : eq;
}
function condAgg(name: string, args: Node[], x: Ctx): Val {
  const usage: Record<string, string> = {
    COUNTIF: 'COUNTIF(C2:C11; "Алматы")', COUNTIFS: 'COUNTIFS(C2:C11; "Алматы"; F2:F11; "Доставлен")',
    SUMIF: 'SUMIF(C2:C11; "Алматы"; E2:E11) — сначала где искать, потом что суммировать', SUMIFS: 'SUMIFS(E2:E11; C2:C11; "Алматы") — сначала что суммировать, потом пары «где; условие»',
    AVERAGEIF: 'AVERAGEIF(C2:C11; "Алматы"; E2:E11)', AVERAGEIFS: 'AVERAGEIFS(E2:E11; C2:C11; "Алматы")',
  };
  let target: Node | null = null; const pairs: [Node, Node][] = [];
  if (name === 'COUNTIF') { if (args.length !== 2) return E('#ERROR!', `Пример: ${usage[name]}`); pairs.push([args[0], args[1]]); }
  else if (name === 'COUNTIFS') { if (args.length < 2 || args.length % 2) return E('#ERROR!', `COUNTIFS принимает пары «диапазон; условие». Пример: ${usage[name]}`); for (let i = 0; i < args.length; i += 2) pairs.push([args[i], args[i + 1]]); }
  else if (name === 'SUMIF' || name === 'AVERAGEIF') { if (args.length < 2 || args.length > 3) return E('#ERROR!', `Пример: ${usage[name]}`); pairs.push([args[0], args[1]]); target = args[2] ?? args[0]; }
  else { if (args.length < 3 || args.length % 2 === 0) return E('#ERROR!', `${name}: первым идёт диапазон для расчёта, затем пары «диапазон; условие». Пример: ${usage[name]}`); target = args[0]; for (let i = 1; i < args.length; i += 2) pairs.push([args[i], args[i + 1]]); }
  const ranges: Val[][] = [];
  for (const [rn] of pairs) { const v = rangeVals(rn, x); if (isErr(v)) return v; ranges.push(v); }
  const conds: ((v: Val) => boolean)[] = [];
  for (const [, cn] of pairs) {
    if (cn.k === 'range') return E('#VALUE!', `${name}: на месте условия стоит диапазон ${cn.a}:${cn.b}. Условие — одно значение или ячейка. Похоже, перепутан порядок аргументов. Пример: ${usage[name]}`);
    const c = criterion(ev(cn, x)); if (isErr(c)) return c; conds.push(c);
  }
  let tv: Val[] | null = null;
  if (target) { const v = rangeVals(target, x); if (isErr(v)) return v; tv = v; }
  const len = ranges[0].length;
  if (ranges.some((r) => r.length !== len) || (tv && tv.length !== len)) return E('#VALUE!', `${name}: диапазоны разного размера. Проверьте, что все они начинаются и заканчиваются на одних и тех же строках (часто это сбой из-за ссылок без $ при протягивании).`);
  let cnt = 0, sum = 0, nn = 0;
  for (let i = 0; i < len; i++) {
    if (!conds.every((c, j) => c(ranges[j][i]))) continue;
    cnt++;
    if (tv) { const v = tv[i]; if (isErr(v)) return v; if (typeof v === 'number') { sum += v; nn++; } }
  }
  if (name.startsWith('COUNT')) return cnt;
  if (name.startsWith('SUM')) return sum;
  return nn ? sum / nn : E('#DIV/0!', `${name}: ни одна строка не подошла под условия — среднее посчитать не из чего.`);
}

/* ---------- поиск: XLOOKUP, VLOOKUP, INDEX, MATCH, IFERROR ---------- */
const LOOKUP_FN = new Set(['XLOOKUP', 'VLOOKUP', 'INDEX', 'MATCH', 'IFERROR', 'IFNA']);
function grid2(n: Node, x: Ctx): Val[][] | Err {
  if (n.k !== 'range' && n.k !== 'ref') return E('#VALUE!', 'Здесь нужен диапазон, например $G$2:$J$17.');
  const a = parseAddr(n.k === 'range' ? n.a : n.v), b = parseAddr(n.k === 'range' ? n.b : n.v);
  if (!a || !b) return E('#REF!', 'Неверный диапазон.');
  const out: Val[][] = [];
  for (let r = Math.min(a.r, b.r); r <= Math.max(a.r, b.r); r++) {
    const row: Val[] = [];
    for (let c = Math.min(a.c, b.c); c <= Math.max(a.c, b.c); c++) { if (r >= x.rows || c >= x.cols) return E('#REF!', 'Диапазон выходит за пределы таблицы.'); row.push(x.cell(r, c)); }
    out.push(row);
  }
  return out;
}
const keyEq = (a: Val, b: Val) => typeof a === 'string' && typeof b === 'string' ? a.toLowerCase() === b.toLowerCase() : a === b;
const keyLt = (a: Val, b: Val) => (typeof a === typeof b ? (typeof a === 'string' ? (a as string).toLowerCase() < (b as string).toLowerCase() : (a as number) < (b as number)) : typeof a === 'number');
const flat = (g: Val[][]) => (g.length === 1 ? g[0] : g.map((r) => r[0]));
const notFound = (key: Val, where: string) => E('#N/A', `Значение «${key ?? ''}» не найдено ${where}. Проверьте, есть ли такой ключ в справочнике, нет ли лишних пробелов и того же ли он типа (текст «1001» и число 1001 — разные значения).`);
function lookup(name: string, args: Node[], x: Ctx): Val {
  if (name === 'IFERROR' || name === 'IFNA') {
    if (args.length !== 2) return E('#ERROR!', `${name}(значение; что вернуть при ошибке)`);
    const v = ev(args[0], x);
    if (isErr(v) && (name === 'IFERROR' || v.err === '#N/A')) return ev(args[1], x);
    return v;
  }
  const key = name !== 'INDEX' && args[0] ? ev(args[0], x) : null;
  if (isErr(key)) return key;
  if (name === 'XLOOKUP') {
    if (args.length < 3 || args.length > 4) return E('#ERROR!', 'XLOOKUP(ключ; где искать; что вернуть; [если не найдено])');
    const lk = grid2(args[1], x), rt = grid2(args[2], x);
    if (isErr(lk)) return lk; if (isErr(rt)) return rt;
    const L = flat(lk), Rv = flat(rt);
    if (L.length !== Rv.length) return E('#VALUE!', 'XLOOKUP: диапазон поиска и диапазон результата разной длины. Проверьте, что они начинаются и заканчиваются на одних строках.');
    const i = L.findIndex((v) => keyEq(v, key));
    if (i >= 0) return Rv[i];
    return args[3] ? ev(args[3], x) : notFound(key, 'в диапазоне поиска');
  }
  if (name === 'VLOOKUP') {
    if (args.length < 3 || args.length > 4) return E('#ERROR!', 'VLOOKUP(ключ; таблица; номер столбца; FALSE)');
    const t = grid2(args[1], x); if (isErr(t)) return t;
    const col = num(ev(args[2], x)); if (isErr(col)) return col;
    if (col < 1 || col > t[0].length) return E('#REF!', `VLOOKUP: в таблице ${t[0].length} столбц., а запрошен ${col}-й.`);
    const exact = args[3] ? !truthyLoose(ev(args[3], x)) : false;
    if (exact) { const i = t.findIndex((r) => keyEq(r[0], key)); return i >= 0 ? t[i][col - 1] : notFound(key, 'в первом столбце таблицы'); }
    // приблизительный поиск: двоичный, как в таблицах, — верен только на отсортированных данных
    let lo = 0, hi = t.length - 1, best = -1;
    while (lo <= hi) { const mid = (lo + hi) >> 1; const v = t[mid][0]; if (keyEq(v, key) || keyLt(v, key)) { best = mid; lo = mid + 1; } else hi = mid - 1; }
    return best >= 0 ? t[best][col - 1] : notFound(key, '(приблизительный поиск)');
  }
  if (name === 'MATCH') {
    if (args.length < 2 || args.length > 3) return E('#ERROR!', 'MATCH(ключ; диапазон; 0)');
    const g = grid2(args[1], x); if (isErr(g)) return g;
    const L = flat(g);
    const type = args[2] ? num(ev(args[2], x)) : 1; if (isErr(type)) return type;
    if (type === 0) { const i = L.findIndex((v) => keyEq(v, key)); return i >= 0 ? i + 1 : notFound(key, 'в диапазоне'); }
    let best = -1; L.forEach((v, i) => { if (keyEq(v, key) || keyLt(v, key)) best = i; });
    return best >= 0 ? best + 1 : notFound(key, '(приблизительный поиск)');
  }
  if (name === 'INDEX') {
    const g = grid2(args[0], x); if (isErr(g)) return g;
    const r = args[1] ? num(ev(args[1], x)) : 1; if (isErr(r)) return r;
    const c = args[2] ? num(ev(args[2], x)) : 1; if (isErr(c)) return c;
    const R0 = g.length === 1 && !args[2] ? 1 : r, C0 = g.length === 1 && !args[2] ? r : c;
    if (R0 < 1 || R0 > g.length || C0 < 1 || C0 > g[0].length) return E('#REF!', 'INDEX: номер строки или столбца за пределами диапазона.');
    return g[R0 - 1][C0 - 1];
  }
  return E('#NAME?', 'Неизвестная функция.');
}
const truthyLoose = (v: Val) => (typeof v === 'boolean' ? v : typeof v === 'number' ? v !== 0 : typeof v === 'string' ? /^(true|истина)$/i.test(v) : false);

/** Истинность значения для IF / AND / OR. */
function truthy(v: Val): boolean | Err {
  if (isErr(v)) return v;
  if (typeof v === 'boolean') return v;
  if (typeof v === 'number') return v !== 0;
  if (v === null || v === '') return false;
  if (/^(true|истина)$/i.test(v)) return true;
  if (/^(false|ложь)$/i.test(v)) return false;
  return E('#VALUE!', `Условие дало текст «${v}», а нужно ИСТИНА или ЛОЖЬ. Возможно, пропущен знак сравнения: =, >, <.`);
}

const SUBTOTAL_CODES: Record<number, string> = { 1: 'AVERAGE', 2: 'COUNT', 3: 'COUNTA', 4: 'MAX', 5: 'MIN', 9: 'SUM' };

function ev(n: Node, x: Ctx): Val {
  switch (n.k) {
    case 'num': return n.v;
    case 'str': return n.v;
    case 'bool': return n.v;
    case 'ref': { const a = parseAddr(n.v)!; if (a.r >= x.rows || a.c >= x.cols) return E('#REF!', `Ячейки ${n.v} нет в таблице.`); return x.cell(a.r, a.c); }
    case 'range': return E('#VALUE!', `Диапазон ${n.a}:${n.b} нельзя использовать в арифметике напрямую — оберните его в функцию, например SUM(${n.a}:${n.b}).`);
    case 'pct': { const v = num(ev(n.x, x)); return isErr(v) ? v : v / 100; }
    case 'un': { const v = num(ev(n.x, x)); return isErr(v) ? v : n.op === '-' ? -v : v; }
    case 'bin': {
      const A = ev(n.a, x), B = ev(n.b, x);
      if (isErr(A)) return A; if (isErr(B)) return B;
      if (n.op === '&') return `${A ?? ''}${B ?? ''}`;
      if (['=', '<>', '<', '>', '<=', '>='].includes(n.op)) {
        let a: any = A ?? (typeof B === 'string' ? '' : 0), b: any = B ?? (typeof A === 'string' ? '' : 0);
        if (typeof a === 'string' && typeof b === 'string') { a = a.toLowerCase(); b = b.toLowerCase(); }
        else if (typeof a !== typeof b) {
          // как в таблицах: при сравнении числа с текстом равенство ложно, а число всегда «меньше» текста
          if (n.op === '=') return false;
          if (n.op === '<>') return true;
          a = typeof a === 'string' ? 1 : 0; b = typeof b === 'string' ? 1 : 0;
        }
        return n.op === '=' ? a === b : n.op === '<>' ? a !== b : n.op === '<' ? a < b : n.op === '>' ? a > b : n.op === '<=' ? a <= b : a >= b;
      }
      const a = num(A), b = num(B);
      if (isErr(a)) return a; if (isErr(b)) return b;
      if (n.op === '+') return a + b;
      if (n.op === '-') return a - b;
      if (n.op === '*') return a * b;
      if (n.op === '/') return b === 0 ? E('#DIV/0!', 'Деление на ноль: делитель пустой или равен 0. Частая причина — ссылка «уехала» на пустую ячейку при протягивании.') : a / b;
      if (n.op === '^') return a ** b;
      return E('#ERROR!', 'Неизвестный знак.');
    }
    case 'fn': {
      const name = FN_ALIAS[n.name] ?? n.name;
      if (['SUM', 'AVERAGE', 'COUNT', 'COUNTA', 'MIN', 'MAX'].includes(name)) return agg(name, n.args, x, false);
      if (name === 'IF') {
        if (n.args.length < 2 || n.args.length > 3) return E('#ERROR!', 'IF принимает 2 или 3 части: IF(условие; если да; если нет).');
        const c = truthy(ev(n.args[0], x)); if (isErr(c)) return c;
        if (c) return ev(n.args[1], x);
        return n.args[2] ? ev(n.args[2], x) : false;
      }
      if (name === 'IFS') {
        if (n.args.length < 2 || n.args.length % 2) return E('#ERROR!', 'IFS принимает пары «условие; значение»: IFS(A1<10; "мало"; A1<100; "средне"; TRUE; "много").');
        for (let i = 0; i < n.args.length; i += 2) { const c = truthy(ev(n.args[i], x)); if (isErr(c)) return c; if (c) return ev(n.args[i + 1], x); }
        return E('#N/A', 'IFS: ни одно условие не выполнилось. Добавьте последней парой TRUE; "значение по умолчанию".');
      }
      if (name === 'AND' || name === 'OR') {
        if (!n.args.length) return E('#ERROR!', `${name} нужны условия в скобках.`);
        const vals: boolean[] = [];
        for (const a of n.args) { const c = truthy(ev(a, x)); if (isErr(c)) return c; vals.push(c); }
        return name === 'AND' ? vals.every(Boolean) : vals.some(Boolean);
      }
      if (name === 'NOT') { const c = truthy(ev(n.args[0], x)); return isErr(c) ? c : !c; }
      if (COND_FN.has(name)) return condAgg(name, n.args, x);
      if (LOOKUP_FN.has(name)) return lookup(name, n.args, x);
      if (TEXT_FN[name]) return TEXT_FN[name](n.args.map((a) => () => ev(a, x)));
      if (DATE_FN[name]) return DATE_FN[name](n.args.map((a) => () => ev(a, x)));
      if (name === 'ROUND') {
        if (n.args.length < 1 || n.args.length > 2) return E('#ERROR!', 'ROUND принимает число и количество знаков: ROUND(A1; 0).');
        const v = num(ev(n.args[0], x)); if (isErr(v)) return v;
        const d = n.args[1] ? num(ev(n.args[1], x)) : 0; if (isErr(d)) return d;
        const f = 10 ** d; return Math.round(v * f) / f;
      }
      if (name === 'SUBTOTAL') {
        const code = num(ev(n.args[0], x)); if (isErr(code)) return code;
        const k = SUBTOTAL_CODES[code % 100];
        if (!k) return E('#VALUE!', 'Код функции SUBTOTAL: 9 или 109 — сумма, 1 — среднее, 2 — количество чисел.');
        return agg(k, n.args.slice(1), x, true);
      }
      return E('#NAME?', `Функции ${n.name} в учебной мини-таблице нет. Поддерживаются: ${SUPPORTED.join(', ')}.`);
    }
  }
}

export function evaluate(formula: string, x: Ctx): Val {
  try { return ev(parse(formula), x); } catch (e) { if (isErr(e)) return e; throw e; }
}

/** Все ссылки формулы — для подсветки и проверок. */
export function refsOf(formula: string): { a: string; b?: string }[] {
  const out: { a: string; b?: string }[] = [];
  const walk = (n: Node) => {
    if (n.k === 'ref') out.push({ a: n.v });
    else if (n.k === 'range') out.push({ a: n.a, b: n.b });
    else if (n.k === 'un' || n.k === 'pct') walk(n.x);
    else if (n.k === 'bin') { walk(n.a); walk(n.b); }
    else if (n.k === 'fn') n.args.forEach(walk);
  };
  try { walk(parse(formula)); } catch { /* формула с ошибкой */ }
  return out;
}

/** Сдвиг относительных ссылок при копировании формулы (как при протягивании). */
export function shiftFormula(formula: string, dr: number, dc: number): string {
  return formula.replace(/("[^"]*")|(\$?)([A-Za-z]{1,2})(\$?)(\d+)(?![\w(])/g, (m, str, d1, col, d2, row) => {
    if (str) return str;
    const c = d1 ? colIndex(col.toUpperCase()) : colIndex(col.toUpperCase()) + dc;
    const r = d2 ? +row : +row + dr;
    if (c < 0 || r < 1) return '#REF!';
    return `${d1}${colName(c)}${d2}${r}`;
  });
}

/** F4: перебрать варианты закрепления у ссылки перед курсором. Возвращает новую строку и позицию курсора. */
export function cycleRef(text: string, caret: number): { text: string; caret: number } | null {
  const re = /\$?[A-Za-z]{1,2}\$?\d+/g;
  let m: RegExpExecArray | null, hit: RegExpExecArray | null = null;
  while ((m = re.exec(text))) { if (m.index <= caret && caret <= m.index + m[0].length) hit = m; }
  if (!hit) return null;
  const ref = hit[0], plain = ref.replace(/\$/g, '');
  const mm = plain.match(/^([A-Za-z]+)(\d+)$/)!;
  const states = [`${mm[1]}${mm[2]}`, `$${mm[1]}$${mm[2]}`, `${mm[1]}$${mm[2]}`, `$${mm[1]}${mm[2]}`];
  const i = states.findIndex((s) => s.toUpperCase() === ref.toUpperCase());
  const nx = states[(i + 1) % 4];
  const t = text.slice(0, hit.index) + nx + text.slice(hit.index + ref.length);
  return { text: t, caret: hit.index + nx.length };
}

/** Формат, который показал бы результат формулы (как в Google Sheets для простых случаев). */
export type ResFmt = 'auto' | 'cur' | 'date' | 'pct' | 'text';
export function inferFmt(formula: string, fmtOfRef: (a: string) => ResFmt): ResFmt {
  let node: Node; try { node = parse(formula); } catch { return 'auto'; }
  const f = (n: Node): ResFmt => {
    switch (n.k) {
      case 'ref': return fmtOfRef(n.v);
      case 'str': return 'text';
      case 'un': return f(n.x);
      case 'pct': return 'auto';
      case 'bin': {
        if (['=', '<>', '<', '>', '<=', '>='].includes(n.op)) return 'auto';
        if (n.op === '&') return 'text';
        const a = f(n.a), b = f(n.b);
        if (n.op === '-' && a === 'date' && b === 'date') return 'auto';
        if ((n.op === '+' || n.op === '-') && (a === 'date' || b === 'date')) return 'date';
        if (n.op === '/' && a === b) return 'auto';
        if (a === 'cur' || b === 'cur') return 'cur';
        return 'auto';
      }
      case 'fn': {
        const name = FN_ALIAS[n.name] ?? n.name;
        if (['DATE', 'EOMONTH'].includes(name)) return 'date';
        if (['SUMIFS', 'AVERAGEIFS'].includes(name) && n.args[0]?.k === 'range') return fmtOfRef((n.args[0] as any).a);
        if (['SUMIF', 'AVERAGEIF'].includes(name)) { const t = n.args[2] ?? n.args[0]; return t?.k === 'range' ? fmtOfRef((t as any).a) : 'auto'; }
        if (['SUM', 'AVERAGE', 'MIN', 'MAX', 'ROUND', 'SUBTOTAL'].includes(name)) { const a = n.args[name === 'SUBTOTAL' ? 1 : 0]; return a ? (a.k === 'range' ? fmtOfRef(a.a) : f(a)) : 'auto'; }
        if (name === 'IF') { const a = n.args[1] ? f(n.args[1]) : 'auto'; return a; }
        return 'auto';
      }
      default: return 'auto';
    }
  };
  const r = f(node);
  return r === 'text' ? 'auto' : r;
}
