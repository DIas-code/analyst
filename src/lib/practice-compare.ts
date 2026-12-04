/**
 * Сравнение результата ученика с эталоном для задач pandas.
 * Ученик присылает вывод show(result) — CSV таблицы или число — вставкой текста или файлом (CSV / JSON).
 * Один модуль используют и страница практики, и скрипт проверки банков (tools/practice-check.mjs).
 */

export interface Table { columns: string[]; rows: (string | number | null)[][] }
export type Parsed = { kind: 'number'; value: number } | { kind: 'text'; value: string } | { kind: 'table'; table: Table } | { kind: 'error'; message: string };

const num = (s: string): number | null => {
  const t = s.trim().replace(/ | | /g, '').replace(',', '.');
  return /^[-+]?(\d+\.?\d*|\.\d+)(e[-+]?\d+)?$/i.test(t) ? Number(t) : null;
};
const cell = (s: string): string | number | null => { const t = s.trim(); if (t === '' || /^(nan|none|null)$/i.test(t)) return null; const n = num(t); return n === null ? t : n; };

/** CSV с кавычками; разделитель определяется по заголовку: запятая, точка с запятой или табуляция. */
export function parseCsv(text: string): Table {
  const lines = text.replace(/\r/g, '').split('\n').filter((l) => l.trim() !== '');
  const head = lines[0] ?? '';
  const sep = head.includes('\t') ? '\t' : head.split(';').length > head.split(',').length ? ';' : ',';
  const split = (line: string) => { const out: string[] = []; let cur = '', q = false; for (let i = 0; i < line.length; i++) { const c = line[i]; if (q) { if (c === '"' && line[i + 1] === '"') { cur += '"'; i++; } else if (c === '"') q = false; else cur += c; } else if (c === '"') q = true; else if (c === sep) { out.push(cur); cur = ''; } else cur += c; } out.push(cur); return out; };
  const [h, ...body] = lines.map(split);
  return { columns: (h ?? []).map((x) => x.trim()), rows: body.map((r) => r.map(cell)) };
}

/** Разобрать присланный результат: число, CSV или JSON (records или {столбец: [...]}). */
export function parseSubmission(text: string): Parsed {
  const t = text.trim();
  if (!t) return { kind: 'error', message: 'Пусто. Вставьте вывод show(result) или выберите файл.' };
  const n = num(t);
  if (n !== null) return { kind: 'number', value: n };
  if (/^[[{]/.test(t)) {
    try {
      const j = JSON.parse(t);
      if (Array.isArray(j) && j.length && typeof j[0] === 'object') { const cols = Object.keys(j[0]); return { kind: 'table', table: { columns: cols, rows: j.map((r: any) => cols.map((c) => (r[c] === null || r[c] === undefined ? null : typeof r[c] === 'number' ? r[c] : cell(String(r[c]))))) } }; }
      if (j && typeof j === 'object' && !Array.isArray(j)) { const cols = Object.keys(j); const vals = cols.map((c) => (Array.isArray(j[c]) ? j[c] : Object.values(j[c]))); return { kind: 'table', table: { columns: cols, rows: vals[0].map((_: unknown, i: number) => vals.map((v) => (typeof v[i] === 'number' ? v[i] : v[i] === null ? null : cell(String(v[i]))))) } }; }
    } catch { return { kind: 'error', message: 'Похоже на JSON, но он не разбирается. Проверьте, что скопирован целиком.' }; }
  }
  if (!t.includes('\n')) return { kind: 'text', value: t };
  const tb = parseCsv(t);
  if (tb.columns.length < 1 || !tb.rows.length) return { kind: 'error', message: 'Не удалось прочитать таблицу: нужна строка заголовков и хотя бы одна строка данных.' };
  if (tb.columns.length === 1 && tb.rows.every((r) => r.length === 1) && /\s{2,}/.test(t)) return { kind: 'error', message: 'Похоже на print(result) без show(): столбцы разделены пробелами. Напечатайте show(result) — тогда получится CSV.' };
  return { kind: 'table', table: tb };
}

export interface Verdict { ok: boolean; why?: string; note?: string }
const near = (a: unknown, b: unknown, tol: number) => (typeof a === 'number' && typeof b === 'number' ? Math.abs(a - b) <= tol + 1e-9 * Math.max(Math.abs(a), Math.abs(b)) : String(a ?? '') === String(b ?? ''));
const key = (r: unknown[]) => JSON.stringify(r.map((v) => (typeof v === 'number' ? Math.round(v * 1000) / 1000 : v)));

/** Сравнить присланный результат с эталоном (эталон — тоже вывод show()). */
export function compare(got: Parsed, want: Parsed, opts: { ordered?: boolean; tol?: number } = {}): Verdict {
  const tol = opts.tol ?? 0.01;
  if (got.kind === 'error') return { ok: false, why: got.message };
  if (want.kind === 'number') {
    if (got.kind !== 'number') return { ok: false, why: got.kind === 'text' ? 'Ожидается число, а прислан текст.' : 'Ожидается одно число, а прислана таблица.' };
    return near(got.value, want.value, tol) ? { ok: true } : { ok: false, why: 'Число не совпадает с эталоном.' };
  }
  if (want.kind === 'text') {
    if (got.kind !== 'text' && got.kind !== 'number') return { ok: false, why: 'Ожидается одно значение (текст), а прислана таблица.' };
    const g = got.kind === 'text' ? got.value : String(got.value);
    return g.trim() === want.value.trim() ? { ok: true } : { ok: false, why: 'Значение не совпадает с эталоном.' };
  }
  if (want.kind !== 'table') return { ok: false, why: 'Эталон не загружен.' };
  if (got.kind !== 'table') return { ok: false, why: 'Ожидается таблица: вставьте вывод show(result) целиком, вместе со строкой заголовков.' };
  const a = got.table, b = want.table;
  if (a.columns.length !== b.columns.length) return { ok: false, why: `Столбцов ${a.columns.length}, а нужно ${b.columns.length}: ${b.columns.join(', ')}.` };
  if (a.rows.length !== b.rows.length) return { ok: false, why: `Строк ${a.rows.length}, а нужно ${b.rows.length}.` };
  // столбцы: по именам, если совпадают; иначе — по порядку (названия могут быть другими — это не ошибка)
  const lc = (s: string) => s.trim().toLowerCase();
  let order = b.columns.map((c) => a.columns.findIndex((x) => lc(x) === lc(c)));
  let note: string | undefined;
  if (order.some((i) => i < 0)) { order = b.columns.map((_, i) => i); note = `Названия столбцов отличаются от эталона (${b.columns.join(', ')}) — сравнение шло по порядку столбцов.`; }
  const rowsA = a.rows.map((r) => order.map((i) => r[i]));
  const sameRow = (x: unknown[], y: unknown[]) => x.every((v, i) => near(v, y[i], tol));
  if (opts.ordered) {
    const bad = rowsA.findIndex((r, i) => !sameRow(r, b.rows[i]));
    if (bad < 0) return { ok: true, note };
    const anyOrder = rowsA.every((r) => b.rows.some((w) => sameRow(r, w)));
    return { ok: false, why: anyOrder ? 'Значения верные, но порядок строк другой — в задаче нужна сортировка.' : `Строка ${bad + 1} отличается от эталона.`, note };
  }
  const sa = [...rowsA].sort((x, y) => key(x).localeCompare(key(y))), sb = [...b.rows].sort((x, y) => key(x).localeCompare(key(y)));
  const bad = sa.findIndex((r, i) => !sameRow(r, sb[i]));
  return bad < 0 ? { ok: true, note } : { ok: false, why: 'Значения отличаются от эталона. Проверьте фильтр, функцию агрегата и округление.', note };
}
