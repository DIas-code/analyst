/** Общая отрисовка учебных таблиц — в стиле таблицы из урока WHERE. */
import { esc, nf } from './dom';

export interface TCol { k: string; ru?: string; t?: 'num' | 'text' | 'date' | 'bool'; fmt?: (v: any, r: any) => string }
export interface TOpts {
  hl?: string | null;                 // подсвеченный столбец
  clickCols?: boolean;                // заголовки — кнопки (data-col)
  clickRows?: string;                 // имя поля-ключа: строки выбираются (data-row)
  sel?: (r: any) => boolean;          // выделенные строки
  dim?: (r: any) => boolean;          // приглушённые строки
  cell?: (k: string, r: any) => string | null; // доп. класс ячейки
  empty?: string;
  caption?: string;                   // подпись для экранного диктора
}

export const fmtVal = (c: TCol, v: any, r: any) =>
  c.fmt ? c.fmt(v, r)
  : typeof v === 'boolean' ? (v ? 'да' : 'нет')
  : c.t === 'date' && /^\d{4}-\d\d-\d\d$/.test(v) ? v.split('-').reverse().join('.')
  : c.t === 'num' && typeof v === 'number' && !/(^|_)id$/.test(c.k) ? nf(v)
  : esc(v);

export function table(cols: TCol[], rows: any[], o: TOpts = {}) {
  const head = cols.map((c) => {
    const cls = [c.t === 'num' ? 'r' : '', o.clickCols ? 'pk' : '', o.hl === c.k ? 'hl' : ''].filter(Boolean).join(' ');
    const btn = o.clickCols ? ` tabindex="0" role="button" aria-pressed="${o.hl === c.k}"` : '';
    return `<th scope="col" class="${cls}" data-col="${c.k}"${btn}><span class="cn">${c.k}</span>${c.ru ? `<span class="cr">${c.ru}</span>` : ''}</th>`;
  }).join('');
  const body = rows.map((r) => {
    const cls = [o.clickRows ? 'rowpick' : '', o.sel?.(r) ? 'sel' : '', o.dim?.(r) ? 'dim' : ''].filter(Boolean).join(' ');
    const attr = o.clickRows ? ` data-row="${esc(r[o.clickRows])}" tabindex="0" aria-selected="${!!o.sel?.(r)}"` : '';
    return `<tr class="${cls}"${attr}>${cols.map((c) => {
      const cc = [c.t === 'num' ? 'r' : '', o.hl === c.k ? 'hl' : '', o.cell?.(c.k, r) ?? ''].filter(Boolean).join(' ');
      return `<td class="${cc}">${fmtVal(c, r[c.k], r)}</td>`;
    }).join('')}</tr>`;
  }).join('');
  return `<table${o.clickRows ? ' role="grid"' : ''}>${o.caption ? `<caption class="sr">${esc(o.caption)}</caption>` : ''}<thead><tr>${head}</tr></thead><tbody>${body || `<tr><td colspan="${cols.length}" class="mutecell" style="text-align:center;padding:22px">${o.empty ?? 'Нет строк'}</td></tr>`}</tbody></table>`;
}

/** Клики и Enter/пробел по заголовкам и строкам. */
export function onTable(el: HTMLElement, h: { col?: (k: string) => void; row?: (id: string) => void }) {
  const act = (t: HTMLElement) => {
    const th = t.closest<HTMLElement>('th[data-col]');
    if (th && h.col) { h.col(th.dataset.col!); return true; }
    const tr = t.closest<HTMLElement>('tr[data-row]');
    if (tr && h.row) { h.row(tr.dataset.row!); return true; }
    return false;
  };
  el.addEventListener('click', (e) => act(e.target as HTMLElement));
  el.addEventListener('keydown', (e) => {
    if (e.key !== 'Enter' && e.key !== ' ') return;
    if (act(e.target as HTMLElement)) e.preventDefault();
  });
}

/** Вернуть фокус на тот же заголовок/строку после перерисовки. */
export function refocus(el: HTMLElement, sel: string) {
  el.querySelector<HTMLElement>(sel)?.focus();
}
