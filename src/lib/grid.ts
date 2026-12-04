/**
 * Учебная мини-таблица: строка адреса и формул, выделение, редактирование, формулы,
 * протягивание, форматы, сортировка, фильтр, отмена. Полностью управляется с клавиатуры.
 * Поддерживает только то, что нужно урокам (см. docs/practice-approach.md).
 */
import { evaluate, isErr, refsOf, parseAddr, addr, colName, shiftFormula, cycleRef, inferFmt, SUPPORTED, type Val, type Err } from './formula';
import { esc } from './dom';

export type Fmt = 'auto' | 'num' | 'cur' | 'pct' | 'date' | 'text';
export interface GridCfg {
  rows: number; cols: number;
  data: (string | number)[][];
  fmt?: Record<string, Fmt>;          // по адресу: { E2: 'cur' }
  header?: boolean;                    // первая строка — заголовки
  locked?: (r: number, c: number) => boolean;
  label: string;
  colWidths?: number[];
  onChange?: () => void;
  onSelect?: () => void;
}

const DAY0 = Date.UTC(1899, 11, 30);
export const toSerial = (d: number, m: number, y: number) => Math.round((Date.UTC(y, m - 1, d) - DAY0) / 86400000);
export const fromSerial = (s: number) => { const t = new Date(DAY0 + s * 86400000); return `${String(t.getUTCDate()).padStart(2, '0')}.${String(t.getUTCMonth() + 1).padStart(2, '0')}.${t.getUTCFullYear()}`; };

/** Как ввод превращается в значение — по правилам Google Sheets с региональными настройками Казахстана. */
export function parseInput(raw: string, fmt: Fmt): { v: Val; auto?: Fmt } {
  if (raw === '') return { v: null };
  if (raw.startsWith("'")) return { v: raw.slice(1) };
  if (fmt === 'text') return { v: raw };
  const t = raw.trim();
  if (/^-?\d+([.,]\d+)?$/.test(t)) return { v: +t.replace(',', '.') };
  if (/^-?\d+([.,]\d+)?%$/.test(t)) return { v: +t.slice(0, -1).replace(',', '.') / 100, auto: 'pct' };
  const d = t.match(/^(\d{1,2})\.(\d{1,2})\.(\d{4})$/);
  if (d && +d[2] >= 1 && +d[2] <= 12 && +d[1] >= 1 && +d[1] <= new Date(Date.UTC(+d[3], +d[2], 0)).getUTCDate()) return { v: toSerial(+d[1], +d[2], +d[3]), auto: 'date' };
  if (/^(TRUE|FALSE|ИСТИНА|ЛОЖЬ)$/i.test(t)) return { v: /^(TRUE|ИСТИНА)$/i.test(t) };
  return { v: raw };
}

const numRu = (n: number, frac?: number) => n.toLocaleString('ru-RU', frac === undefined ? { maximumFractionDigits: 10, useGrouping: false } : { minimumFractionDigits: frac, maximumFractionDigits: frac });

export function show(v: Val, fmt: Fmt): string {
  if (v === null) return '';
  if (isErr(v)) return v.err;
  if (typeof v === 'boolean') return v ? 'TRUE' : 'FALSE';
  if (typeof v === 'string') return v;
  switch (fmt) {
    case 'num': return numRu(v, 2);
    case 'cur': return `${v.toLocaleString('ru-RU', { maximumFractionDigits: 2 })} ₸`;
    case 'pct': return `${(v * 100).toLocaleString('ru-RU', { maximumFractionDigits: 2 })}%`;
    case 'date': return Number.isInteger(v) ? fromSerial(v) : numRu(v);
    case 'text': return String(v);
    default: return numRu(v);
  }
}

export interface Grid {
  el: HTMLElement;
  rows: number; cols: number;
  raw(r: number, c: number): string;
  value(r: number, c: number): Val;
  text(r: number, c: number): string;
  fmtOf(r: number, c: number): Fmt;
  setRaw(r: number, c: number, s: string, record?: boolean): void;
  setFmt(r: number, c: number, f: Fmt): void;
  sel: { r: number; c: number; r2: number; c2: number };
  select(r: number, c: number, r2?: number, c2?: number, focus?: boolean): void;
  fillDown(): string | null;
  sortRows(r1: number, r2: number, keys: { c: number; desc: boolean }[], onlyCol?: number): void;
  setHidden(rows: Set<number>): void;
  hidden: Set<number>;
  undo(): boolean;
  showFormulas: boolean;
  render(): void;
  snapshot(): void;
}

export function createGrid(host: HTMLElement, cfg: GridCfg): Grid {
  const R = cfg.rows, C = cfg.cols;
  let raw: string[][] = Array.from({ length: R }, (_, r) => Array.from({ length: C }, (_, c) => String(cfg.data[r]?.[c] ?? '')));
  let fmt: Fmt[][] = Array.from({ length: R }, () => Array.from({ length: C }, () => 'auto' as Fmt));
  for (const [a, f] of Object.entries(cfg.fmt ?? {})) {
    const m = a.match(/^([A-Z]+)(\d+):([A-Z]+)(\d+)$/);
    if (m) { const p = parseAddr(m[1] + m[2])!, q = parseAddr(m[3] + m[4])!; for (let r = p.r; r <= q.r; r++) for (let c = p.c; c <= q.c; c++) fmt[r][c] = f; }
    else { const p = parseAddr(a)!; fmt[p.r][p.c] = f; }
  }
  let hidden = new Set<number>();
  const hist: { raw: string[][]; fmt: Fmt[][]; hidden: Set<number> }[] = [];
  const uid = 'g' + Math.random().toString(36).slice(2, 7);

  /* ---------- вычисление ---------- */
  let cache = new Map<string, Val>();
  const visiting = new Set<string>();
  function value(r: number, c: number): Val {
    const k = r + ':' + c;
    if (cache.has(k)) return cache.get(k)!;
    const s = raw[r][c];
    let v: Val;
    if (s.startsWith('=')) {
      if (visiting.has(k)) return { err: '#REF!', why: 'Циклическая ссылка: формула прямо или через другие ячейки ссылается сама на себя.' } as Err;
      visiting.add(k);
      v = evaluate(s.slice(1), { cell: value, hidden: (rr) => hidden.has(rr), rows: R, cols: C });
      visiting.delete(k);
    } else v = parseInput(s, fmt[r][c]).v;
    cache.set(k, v);
    return v;
  }
  const effFmt = (r: number, c: number): Fmt => {
    const f = fmt[r][c];
    if (f !== 'auto') return f;
    const s = raw[r][c];
    if (!s.startsWith('=')) return parseInput(s, f).auto ?? 'auto';
    // формат результата выводится из формулы: ₸ × количество = ₸, ₸ / ₸ = доля, дата − дата = дни
    const res = inferFmt(s.slice(1), (a) => { const p = parseAddr(a); if (!p || p.r >= R || p.c >= C || (p.r === r && p.c === c)) return 'auto'; const f2 = fmt[p.r][p.c] !== 'auto' ? fmt[p.r][p.c] : parseInput(raw[p.r][p.c], 'auto').auto ?? 'auto'; return f2 === 'cur' || f2 === 'date' || f2 === 'pct' ? f2 : 'auto'; });
    return res === 'cur' || res === 'date' ? res : 'auto';
  };

  /* ---------- разметка ---------- */
  host.classList.add('gridui');
  host.innerHTML = `
    <div class="gbar">
      <label class="sr" for="${uid}-name">Адрес ячейки</label>
      <input id="${uid}-name" class="gname" autocomplete="off" spellcheck="false" title="Адрес: введите, например, C4 и нажмите Enter">
      <span class="gfx" aria-hidden="true">fx</span>
      <label class="sr" for="${uid}-f">Содержимое ячейки</label>
      <input id="${uid}-f" class="gformula" autocomplete="off" spellcheck="false">
    </div>
    <div class="gwrap"><table role="grid" aria-label="${esc(cfg.label)}" aria-rowcount="${R + 1}" aria-colcount="${C + 1}"></table></div>
    <p class="gstatus" aria-live="polite"></p>
    <p class="gkeys">Стрелки — перемещение · Shift + стрелки — выделить · Enter или F2 — изменить · Delete — очистить · F4 при вводе — закрепить ссылку $ · Ctrl + Z — отменить · Shift + Tab из первого столбца — к строке формул и полю адреса</p>`;
  const table = host.querySelector('table')!;
  const nameI = host.querySelector<HTMLInputElement>('.gname')!;
  const fI = host.querySelector<HTMLInputElement>('.gformula')!;
  const status = host.querySelector<HTMLElement>('.gstatus')!;
  let editing = false, editOrig = '';

  const g: Grid = {
    el: host, rows: R, cols: C,
    raw: (r, c) => raw[r][c],
    value: (r, c) => value(r, c),
    text: (r, c) => show(value(r, c), effFmt(r, c)),
    fmtOf: (r, c) => effFmt(r, c),
    setRaw(r, c, s, record = true) { if (record) snapshot(); raw[r][c] = s; changed(); },
    setFmt(r, c, f) { snapshot(); fmt[r][c] = f; changed(); },
    sel: { r: cfg.header ? 1 : 0, c: 0, r2: cfg.header ? 1 : 0, c2: 0 },
    select(r, c, r2 = r, c2 = c, focus = true) {
      g.sel = { r: clampR(r), c: clampC(c), r2: clampR(r2), c2: clampC(c2) };
      render(); if (focus) focusCell(); cfg.onSelect?.();
    },
    fillDown,
    sortRows(r1, r2, keys, onlyCol) {
      snapshot();
      const idx = Array.from({ length: r2 - r1 + 1 }, (_, i) => r1 + i);
      const cmp = (a: number, b: number) => {
        for (const k of keys) {
          const va = value(a, k.c), vb = value(b, k.c);
          const x = typeof va === 'number' && typeof vb === 'number' ? va - vb : String(va ?? '').localeCompare(String(vb ?? ''), 'ru');
          if (x) return k.desc ? -x : x;
        }
        return 0;
      };
      const order = idx.slice().sort(cmp);
      if (onlyCol !== undefined) {
        const col = order.map((i) => raw[i][onlyCol]), cf = order.map((i) => fmt[i][onlyCol]);
        idx.forEach((i, j) => { raw[i][onlyCol] = col[j]; fmt[i][onlyCol] = cf[j]; });
      } else {
        const rr = order.map((i) => raw[i].slice()), ff = order.map((i) => fmt[i].slice());
        idx.forEach((i, j) => { raw[i] = rr[j]; fmt[i] = ff[j]; });
      }
      changed();
    },
    setHidden(rows) { snapshot(); hidden = new Set(rows); g.hidden = hidden; if (hidden.has(g.sel.r)) { const v = visibleRows(); g.sel = { ...g.sel, r: v[0] ?? 0, r2: v[0] ?? 0 }; } changed(); },
    hidden,
    undo() { const h = hist.pop(); if (!h) return false; raw = h.raw; fmt = h.fmt; hidden = h.hidden; g.hidden = hidden; changed(); say('Действие отменено.'); return true; },
    showFormulas: false,
    render,
    snapshot,
  };
  function snapshot() { hist.push({ raw: raw.map((x) => x.slice()), fmt: fmt.map((x) => x.slice()), hidden: new Set(hidden) }); if (hist.length > 50) hist.shift(); }
  const clampR = (r: number) => Math.max(0, Math.min(R - 1, r));
  const clampC = (c: number) => Math.max(0, Math.min(C - 1, c));
  const visibleRows = () => Array.from({ length: R }, (_, i) => i).filter((i) => !hidden.has(i));
  const isLocked = (r: number, c: number) => !!cfg.locked?.(r, c);
  function changed() { cache = new Map(); render(); cfg.onChange?.(); }
  function say(s: string) { status.innerHTML = s; }

  function render() {
    cache = cache.size ? cache : new Map();
    const { r, c, r2, c2 } = g.sel;
    const rlo = Math.min(r, r2), rhi = Math.max(r, r2), clo = Math.min(c, c2), chi = Math.max(c, c2);
    // подсветка ссылок формулы
    const src = editing ? fI.value : raw[r][c];
    const refMap = new Map<string, number>();
    if (src.startsWith('=')) refsOf(src.slice(1)).forEach((ref, i) => {
      const a = parseAddr(ref.a), b = parseAddr(ref.b ?? ref.a);
      if (!a || !b) return;
      for (let rr = Math.min(a.r, b.r); rr <= Math.max(a.r, b.r); rr++) for (let cc = Math.min(a.c, b.c); cc <= Math.max(a.c, b.c); cc++) if (!refMap.has(rr + ':' + cc)) refMap.set(rr + ':' + cc, i % 4);
    });
    const head = `<thead><tr><th class="gcorner" aria-hidden="true"></th>${Array.from({ length: C }, (_, j) => `<th scope="col" class="${j >= clo && j <= chi ? 'on' : ''}"${cfg.colWidths?.[j] ? ` style="min-width:${cfg.colWidths[j]}px"` : ''}>${colName(j)}</th>`).join('')}</tr></thead>`;
    const body = visibleRows().map((i) => `<tr aria-rowindex="${i + 2}"><th scope="row" class="${i >= rlo && i <= rhi ? 'on' : ''}">${i + 1}</th>${Array.from({ length: C }, (_, j) => {
      const v = value(i, j), f = effFmt(i, j);
      const s = raw[i][j];
      const txt = g.showFormulas && s.startsWith('=') ? s : show(v, f);
      const numeric = (typeof v === 'number' && f !== 'text') || isErr(v);
      const inSel = i >= rlo && i <= rhi && j >= clo && j <= chi;
      const act = i === r && j === c;
      const cls = ['gcl', numeric ? 'n' : 't', isErr(v) ? 'e' : '', cfg.header && i === 0 ? 'h' : '', inSel ? 'sel' : '', act ? 'act' : '', refMap.has(i + ':' + j) ? 'ref ref' + refMap.get(i + ':' + j) : '', isLocked(i, j) ? 'lk' : '', g.showFormulas && s.startsWith('=') ? 'fm' : ''].filter(Boolean).join(' ');
      return `<td role="gridcell" class="${cls}" data-r="${i}" data-c="${j}" tabindex="${act ? 0 : -1}" aria-selected="${inSel}" aria-colindex="${j + 2}" aria-label="${addr(i, j)}: ${esc(txt || 'пусто')}${s.startsWith('=') ? ', формула ' + esc(s) : ''}">${esc(txt)}</td>`;
    }).join('')}</tr>`).join('');
    const hadFocus = table.contains(document.activeElement);
    table.innerHTML = head + `<tbody>${body}</tbody>`;
    if (hadFocus) focusCell();
    if (!editing) { fI.value = raw[r][c]; nameI.value = r === r2 && c === c2 ? addr(r, c) : `${addr(rlo, clo)}:${addr(rhi, chi)}`; }
    fI.readOnly = isLocked(r, c);
    paintStatus();
  }

  function paintStatus() {
    const { r, c, r2, c2 } = g.sel;
    const v = value(r, c);
    if (r === r2 && c === c2) {
      if (isErr(v)) { say(`<b>${addr(r, c)}: ${v.err}</b> — ${esc(v.why)}`); return; }
      const s = raw[r][c];
      say(s.startsWith('=') ? `<b>${addr(r, c)}</b> = ${esc(show(v, effFmt(r, c)))} · формула <code>${esc(s)}</code>` : s ? `<b>${addr(r, c)}</b> · ${typeof v === 'number' ? (effFmt(r, c) === 'date' ? 'дата' : 'число') : typeof v === 'boolean' ? 'логическое значение' : 'текст'}` : `<b>${addr(r, c)}</b> · пусто`);
      return;
    }
    const rlo = Math.min(r, r2), rhi = Math.max(r, r2), clo = Math.min(c, c2), chi = Math.max(c, c2);
    const nums: number[] = []; let cnt = 0;
    for (let i = rlo; i <= rhi; i++) { if (hidden.has(i)) continue; for (let j = clo; j <= chi; j++) { const x = value(i, j); if (x !== null && x !== '') cnt++; if (typeof x === 'number') nums.push(x); } }
    const sum = nums.reduce((a, b) => a + b, 0);
    const grp = (n: number) => (Math.round(n * 100) / 100).toLocaleString('ru-RU', { maximumFractionDigits: 2 });
    say(`Выделено <b>${addr(rlo, clo)}:${addr(rhi, chi)}</b> · заполнено: ${cnt}${nums.length ? ` · сумма: <b>${grp(sum)}</b> · среднее: ${grp(sum / nums.length)}` : ' · чисел нет'}${hidden.size ? ' · скрытые строки не учтены' : ''}`);
  }

  function focusCell() { table.querySelector<HTMLElement>(`td[data-r="${g.sel.r}"][data-c="${g.sel.c}"]`)?.focus({ preventScroll: false }); }

  function move(dr: number, dc: number, extend: boolean) {
    const vis = visibleRows();
    const cur = extend ? g.sel.r2 : g.sel.r;
    let ri = vis.indexOf(cur);
    if (ri < 0) ri = 0;
    const nr = vis[Math.max(0, Math.min(vis.length - 1, ri + dr))];
    const nc = clampC((extend ? g.sel.c2 : g.sel.c) + dc);
    if (extend) g.select(g.sel.r, g.sel.c, nr, nc); else g.select(nr, nc);
  }

  function startEdit(initial?: string) {
    const { r, c } = g.sel;
    if (isLocked(r, c)) { say(`<b>${addr(r, c)}</b> — исходные данные задания, их менять не нужно.`); return; }
    editing = true; editOrig = raw[r][c];
    fI.value = initial ?? raw[r][c];
    fI.focus();
    fI.setSelectionRange(fI.value.length, fI.value.length);
    host.classList.add('editing');
  }
  function commit(dr: number, dc: number) {
    if (!editing) return;
    editing = false; host.classList.remove('editing');
    const { r, c } = g.sel;
    if (fI.value !== editOrig) { snapshot(); raw[r][c] = fI.value; cache = new Map(); cfg.onChange?.(); }
    g.sel = { r, c, r2: r, c2: c };
    move(dr, dc, false);
  }
  function cancel() { editing = false; host.classList.remove('editing'); fI.value = editOrig; render(); focusCell(); }

  function fillDown(): string | null {
    const { r, c, r2, c2 } = g.sel;
    const rlo = Math.min(r, r2), rhi = Math.max(r, r2), clo = Math.min(c, c2), chi = Math.max(c, c2);
    if (rhi === rlo) return 'Выделите ячейку с формулой и ячейки под ней — например, Shift + стрелка вниз.';
    snapshot();
    for (let j = clo; j <= chi; j++) {
      if (isLocked(rlo, j)) continue;
      const s = raw[rlo][j];
      for (let i = rlo + 1; i <= rhi; i++) {
        if (isLocked(i, j)) continue;
        raw[i][j] = s.startsWith('=') ? '=' + shiftFormula(s.slice(1), i - rlo, 0) : s;
        fmt[i][j] = fmt[rlo][j];
      }
    }
    changed();
    return null;
  }

  /* ---------- события ---------- */
  table.addEventListener('mousedown', (e) => {
    const td = (e.target as HTMLElement).closest<HTMLElement>('td[data-r]'); if (!td) return;
    e.preventDefault();
    if (editing) commit(0, 0);
    const r = +td.dataset.r!, c = +td.dataset.c!;
    if (e.shiftKey) g.select(g.sel.r, g.sel.c, r, c); else g.select(r, c);
  });
  table.addEventListener('dblclick', (e) => { if ((e.target as HTMLElement).closest('td[data-r]')) startEdit(); });
  table.addEventListener('keydown', (e) => {
    const k = e.key;
    const arrows: Record<string, [number, number]> = { ArrowUp: [-1, 0], ArrowDown: [1, 0], ArrowLeft: [0, -1], ArrowRight: [0, 1] };
    if (arrows[k]) { e.preventDefault(); move(arrows[k][0], arrows[k][1], e.shiftKey); return; }
    if (k === 'Tab' && !e.shiftKey && g.sel.c < C - 1) { e.preventDefault(); move(0, 1, false); return; }
    if (k === 'Tab' && e.shiftKey && g.sel.c > 0) { e.preventDefault(); move(0, -1, false); return; }
    if (k === 'Enter' || k === 'F2') { e.preventDefault(); startEdit(); return; }
    if ((e.ctrlKey || e.metaKey) && (k === 'z' || k === 'я')) { e.preventDefault(); if (!g.undo()) say('Отменять нечего.'); return; }
    if ((e.ctrlKey || e.metaKey) && (k === 'd' || k === 'в')) { e.preventDefault(); const m = fillDown(); if (m) say(m); return; }
    if (k === 'Delete' || k === 'Backspace') {
      e.preventDefault();
      const { r, c, r2, c2 } = g.sel; let any = false;
      snapshot();
      for (let i = Math.min(r, r2); i <= Math.max(r, r2); i++) for (let j = Math.min(c, c2); j <= Math.max(c, c2); j++) if (!isLocked(i, j)) { raw[i][j] = ''; any = true; }
      if (!any) { hist.pop(); say('Исходные данные задания менять не нужно.'); return; }
      changed(); return;
    }
    if (k.length === 1 && !e.ctrlKey && !e.metaKey && !e.altKey) { e.preventDefault(); startEdit(k); }
  });
  fI.addEventListener('focus', () => { if (!editing && !fI.readOnly) { editing = true; editOrig = raw[g.sel.r][g.sel.c]; host.classList.add('editing'); } });
  fI.addEventListener('input', () => render());
  fI.addEventListener('keydown', (e) => {
    if (!editing) return; // не редактируем — Tab и остальные клавиши работают как обычно
    if (e.key === 'Enter') { e.preventDefault(); commit(1, 0); }
    else if (e.key === 'Tab') { e.preventDefault(); commit(0, e.shiftKey ? -1 : 1); }
    else if (e.key === 'Escape') { e.preventDefault(); cancel(); }
    else if (e.key === 'F4') {
      e.preventDefault();
      const x = cycleRef(fI.value, fI.selectionStart ?? fI.value.length);
      if (x) { fI.value = x.text; fI.setSelectionRange(x.caret, x.caret); render(); }
    }
  });
  fI.addEventListener('blur', () => { setTimeout(() => { if (editing && document.activeElement !== fI) commit(0, 0); }, 0); });
  nameI.addEventListener('keydown', (e) => {
    if (e.key !== 'Enter') return;
    e.preventDefault();
    const v = nameI.value.trim().toUpperCase();
    const m = v.match(/^([A-Z]+\d+)(?::([A-Z]+\d+))?$/);
    const a = m && parseAddr(m[1]), b = m && m[2] ? parseAddr(m[2]) : a;
    if (!a || !b || a.r >= R || a.c >= C || b.r >= R || b.c >= C) { say(`Адрес «${esc(nameI.value)}» не найден. В этой таблице столбцы A–${colName(C - 1)} и строки 1–${R}.`); return; }
    g.select(a.r, a.c, b.r, b.c);
  });

  render();
  return g;
}

/** Описание возможностей — показывается рядом с каждой мини-таблицей. */
export const GRID_NOTE = `Учебная мини-таблица: числа, текст, даты, проценты, формулы со ссылками и функциями ${SUPPORTED.join(', ')} (и их русскими именами из Excel). Остального Google Sheets здесь нет.`;
