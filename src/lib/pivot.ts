/**
 * Учебный конструктор сводной таблицы: строки, столбцы, значения, функция, фильтр, % от итога.
 * Повторяет логику сводных таблиц Google Sheets и Excel в упрощённом виде.
 */
import { esc, nf } from './dom';

export type Agg = 'SUM' | 'COUNT' | 'COUNTUNIQUE' | 'AVERAGE';
export interface PivotState { rows: string; cols: string; val: string; agg: Agg; filter: Record<string, Set<string>>; pct: boolean }
export interface PivotCfg {
  data: Record<string, string | number>[];
  fields: { k: string; l: string; num?: boolean }[];
  filterFields: string[];
  init: Partial<PivotState>;
  onChange?: (s: PivotState, res: PivotResult) => void;
  id: string;
}
export interface PivotResult { rowKeys: string[]; colKeys: string[]; cell: (r: string, c: string) => number | null; rowTotal: (r: string) => number | null; grand: number | null }

const AGG_L: Record<Agg, string> = { SUM: 'SUM — сумма', COUNT: 'COUNTA — количество строк', COUNTUNIQUE: 'COUNTUNIQUE — количество уникальных', AVERAGE: 'AVERAGE — среднее' };

export function computePivot(data: PivotCfg['data'], s: PivotState): PivotResult {
  const rows = data.filter((d) => Object.entries(s.filter).every(([k, set]) => set.has(String(d[k]))));
  const rk = [...new Set(rows.map((d) => String(d[s.rows])))].sort((a, b) => a.localeCompare(b, 'ru'));
  const ck = s.cols ? [...new Set(rows.map((d) => String(d[s.cols])))].sort((a, b) => a.localeCompare(b, 'ru')) : [''];
  const agg = (set: typeof rows): number | null => {
    if (!set.length) return null;
    const v = set.map((d) => d[s.val]);
    if (s.agg === 'COUNT') return v.length;
    if (s.agg === 'COUNTUNIQUE') return new Set(v.map(String)).size;
    const n = v.filter((x): x is number => typeof x === 'number');
    const sum = n.reduce((a, b) => a + b, 0);
    return s.agg === 'SUM' ? sum : n.length ? sum / n.length : null;
  };
  const pick = (r?: string, c?: string) => rows.filter((d) => (r === undefined || String(d[s.rows]) === r) && (c === undefined || !s.cols || String(d[s.cols]) === c));
  return { rowKeys: rk, colKeys: ck, cell: (r, c) => agg(pick(r, c)), rowTotal: (r) => agg(pick(r)), grand: agg(rows) };
}

export function createPivot(host: HTMLElement, cfg: PivotCfg) {
  const s: PivotState = { rows: cfg.fields[0].k, cols: '', val: cfg.fields[0].k, agg: 'SUM', pct: false, filter: {}, ...cfg.init } as PivotState;
  for (const f of cfg.filterFields) if (!s.filter[f]) s.filter[f] = new Set(cfg.data.map((d) => String(d[f])));
  const id = cfg.id;
  const opt = (sel: string, withNone = false) => (withNone ? `<option value="">— нет —</option>` : '') + cfg.fields.map((f) => `<option value="${f.k}"${f.k === sel ? ' selected' : ''}>${esc(f.l)}</option>`).join('');
  host.classList.add('pv');
  host.innerHTML = `
    <div class="pv-ed panel">
      <p class="ph">Редактор сводной таблицы</p>
      <div class="pv-f"><label for="${id}-r">Строки</label><select id="${id}-r">${opt(s.rows)}</select></div>
      <div class="pv-f"><label for="${id}-c">Столбцы</label><select id="${id}-c">${opt(s.cols, true)}</select></div>
      <div class="pv-f"><label for="${id}-v">Значения</label><select id="${id}-v">${opt(s.val)}</select></div>
      <div class="pv-f"><label for="${id}-a">Функция</label><select id="${id}-a">${(Object.keys(AGG_L) as Agg[]).map((a) => `<option value="${a}"${a === s.agg ? ' selected' : ''}>${AGG_L[a]}</option>`).join('')}</select></div>
      ${cfg.filterFields.map((f) => `<fieldset class="pv-fs"><legend>Фильтр: ${esc(cfg.fields.find((x) => x.k === f)?.l ?? f)}</legend>${[...new Set(cfg.data.map((d) => String(d[f])))].sort((a, b) => a.localeCompare(b, 'ru')).map((v) => `<label class="sw"><input type="checkbox" data-f="${f}" value="${esc(v)}"${s.filter[f].has(v) ? ' checked' : ''}> ${esc(v)}</label>`).join('')}</fieldset>`).join('')}
      <label class="sw"><input type="checkbox" id="${id}-p"${s.pct ? ' checked' : ''}> Показать как % от общего итога</label>
    </div>
    <div class="pv-out"><div class="tw" style="margin-top:0"><div class="tcap"><span class="mono">Сводная таблица</span><span class="c" id="${id}-cap"></span></div><div class="scroll" id="${id}-t"></div></div><p class="say" id="${id}-say"></p></div>`;
  const $ = (x: string) => host.querySelector<HTMLElement>('#' + id + x)!;
  function draw() {
    const res = computePivot(cfg.data, s);
    const fmt = (v: number | null) => {
      if (v === null) return '<span class="mutecell">—</span>';
      if (s.pct && res.grand) return `${(Math.round((v / res.grand) * 1000) / 10).toLocaleString('ru-RU')}%`;
      return nf(Math.round(v * 100) / 100);
    };
    const fl = (k: string) => cfg.fields.find((f) => f.k === k)?.l ?? k;
    const head = `<tr><th>${esc(fl(s.rows))}${s.cols ? ` / ${esc(fl(s.cols))}` : ''}</th>${s.cols ? res.colKeys.map((c) => `<th class="r">${esc(c)}</th>`).join('') : `<th class="r">${s.agg}(${esc(fl(s.val))})</th>`}${s.cols ? '<th class="r">Итог</th>' : ''}</tr>`;
    const body = res.rowKeys.map((r) => `<tr><td>${esc(r)}</td>${s.cols ? res.colKeys.map((c) => `<td class="r">${fmt(res.cell(r, c))}</td>`).join('') + `<td class="r pv-tot">${fmt(res.rowTotal(r))}</td>` : `<td class="r">${fmt(res.rowTotal(r))}</td>`}</tr>`).join('');
    const foot = `<tr class="pv-grand"><td>Общий итог</td>${s.cols ? res.colKeys.map((c) => `<td class="r">${fmt(computePivot(cfg.data, { ...s, rows: s.cols, cols: '' }).rowTotal(c))}</td>`).join('') : ''}<td class="r">${fmt(res.grand)}</td></tr>`;
    $('-t').innerHTML = `<table><thead>${head}</thead><tbody>${body || `<tr><td colspan="9" class="mutecell">Фильтр не оставил ни одной строки</td></tr>`}${foot}</tbody></table>`;
    const n = cfg.data.filter((d) => Object.entries(s.filter).every(([k, set]) => set.has(String(d[k])))).length;
    $('-cap').textContent = `исходных строк в расчёте: ${n} из ${cfg.data.length}`;
    cfg.onChange?.(s, res);
  }
  host.addEventListener('change', (e) => {
    const t = e.target as HTMLInputElement | HTMLSelectElement;
    if (t.id === id + '-r') s.rows = t.value;
    else if (t.id === id + '-c') s.cols = t.value;
    else if (t.id === id + '-v') s.val = t.value;
    else if (t.id === id + '-a') s.agg = t.value as Agg;
    else if (t.id === id + '-p') s.pct = (t as HTMLInputElement).checked;
    else if ((t as HTMLElement).dataset.f) { const f = (t as HTMLElement).dataset.f!; (t as HTMLInputElement).checked ? s.filter[f].add(t.value) : s.filter[f].delete(t.value); }
    draw();
  });
  draw();
  return { state: s, say: (h: string) => { $('-say').innerHTML = h; }, redraw: draw };
}
