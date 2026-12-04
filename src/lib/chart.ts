/** Простые учебные графики на SVG: столбцы, полосы, линия, круговая. Цвета — из токенов темы. */
import { esc, nf } from './dom';

export type ChartKind = 'column' | 'bar' | 'line' | 'pie';
export interface ChartOpts {
  kind: ChartKind;
  labels: string[];
  values: number[];
  title?: string;
  yFrom?: number;          // начало оси Y (по умолчанию 0)
  sort?: boolean;          // сортировать по убыванию (для столбцов/полос)
  showValues?: boolean;
  highlight?: number;      // индекс выделенного элемента
  unit?: string;
  ref?: { v: number; label: string };   // линия-ориентир: план, среднее
  note?: { i: number; text: string };   // подпись-аннотация у точки/столбца i
}

const PIE = ['#1240e0', '#3e8ef7', '#2fa86b', '#d98a00', '#e0457b', '#8b5cf6', '#7b8794', '#0ea5a4'];
const short = (v: number) => (Math.abs(v) >= 1000 ? `${nf(Math.round(v / 100) / 10)} тыс.` : nf(Math.round(v * 100) / 100));

export function chartSVG(o: ChartOpts): string {
  let L = o.labels.slice(), V = o.values.slice();
  if (o.sort && o.kind !== 'line' && o.kind !== 'pie') { const idx = V.map((_, i) => i).sort((a, b) => V[b] - V[a]); L = idx.map((i) => L[i]); V = idx.map((i) => V[i]); }
  const W = 640, H = 340;
  const title = o.title ? `<text x="16" y="26" font-size="17" font-weight="700" fill="var(--ink)">${esc(o.title)}</text>` : '';
  const desc = `${o.title ? o.title + '. ' : ''}${L.map((l, i) => `${l}: ${nf(V[i])}${o.unit ?? ''}`).join('; ')}`;
  const wrap = (body: string) => `<svg viewBox="0 0 ${W} ${H}" role="img" aria-label="${esc(desc)}" style="width:100%;height:auto;display:block;font-family:Onest,sans-serif">${title}${body}</svg>`;

  if (o.kind === 'pie') {
    const tot = V.reduce((a, b) => a + b, 0) || 1, cx = 190, cy = 190, r = 120;
    let a0 = -Math.PI / 2;
    const parts = V.map((v, i) => {
      const a1 = a0 + (v / tot) * Math.PI * 2, large = a1 - a0 > Math.PI ? 1 : 0;
      const p = `M${cx},${cy} L${cx + r * Math.cos(a0)},${cy + r * Math.sin(a0)} A${r},${r} 0 ${large} 1 ${cx + r * Math.cos(a1)},${cy + r * Math.sin(a1)} Z`;
      a0 = a1;
      return `<path d="${p}" fill="${PIE[i % PIE.length]}" stroke="var(--card)" stroke-width="2"/>`;
    }).join('');
    const legend = L.map((l, i) => `<g transform="translate(350 ${80 + i * 26})"><rect width="14" height="14" rx="3" fill="${PIE[i % PIE.length]}"/><text x="22" y="12" font-size="14" fill="var(--ink)">${esc(l)} — ${Math.round((V[i] / tot) * 100)}%</text></g>`).join('');
    return wrap(parts + legend);
  }

  const top = 50, left = o.kind === 'bar' ? 110 : 70, right = 20, bottom = 46;
  const pw = W - left - right, ph = H - top - bottom;
  const y0 = o.yFrom ?? 0;
  // «круглые» деления шкалы: шаг 1, 2, 2,5 или 5 × 10ⁿ
  const raw = (Math.max(...V, o.ref?.v ?? -Infinity) - y0) / 4 || 1, mag = 10 ** Math.floor(Math.log10(raw));
  const stepV = [1, 2, 2.5, 5, 10].map((m) => m * mag).find((x) => x >= raw)!;
  const ticks = Math.max(1, Math.ceil((Math.max(...V, o.ref?.v ?? -Infinity) - y0) / stepV));
  const span = stepV * ticks;
  if (o.kind === 'bar') {
    const bh = ph / L.length * 0.62, step = ph / L.length;
    const sx = (v: number) => left + Math.max(0, ((v - y0) / span) * pw);
    const grid = Array.from({ length: ticks + 1 }, (_, i) => { const v = y0 + (span * i) / ticks; const x = sx(v); return `<line x1="${x}" y1="${top}" x2="${x}" y2="${top + ph}" stroke="var(--line)"/><text x="${x}" y="${top + ph + 18}" font-size="11" text-anchor="middle" fill="var(--mute)">${short(v)}</text>`; }).join('');
    const bars = V.map((v, i) => { const y = top + i * step + (step - bh) / 2; const w = sx(v) - left; return `<rect x="${left}" y="${y}" width="${Math.max(0, w)}" height="${bh}" rx="3" fill="${o.highlight === i ? 'var(--co)' : 'color-mix(in srgb,var(--coi) 55%,transparent)'}"/><text x="${left - 8}" y="${y + bh / 2 + 5}" font-size="13" text-anchor="end" fill="var(--ink)">${esc(L[i])}</text>${o.showValues ? `<text x="${left + w + 6}" y="${y + bh / 2 + 5}" font-size="12" fill="var(--ink)">${nf(v)}</text>` : ''}`; }).join('');
    return wrap(grid + bars);
  }
  const sy = (v: number) => top + ph - Math.max(0, ((v - y0) / span) * ph);
  const refLine = o.ref ? `<line x1="${left}" y1="${sy(o.ref.v)}" x2="${left + pw}" y2="${sy(o.ref.v)}" stroke="var(--ok)" stroke-width="2" stroke-dasharray="6 4"/><text x="${left + pw}" y="${sy(o.ref.v) - 6}" font-size="12" font-weight="700" text-anchor="end" fill="var(--ok)">${esc(o.ref.label)}</text>` : '';
  const noteAt = (x: number, y: number) => (o.note ? `<line x1="${x}" y1="${y - 8}" x2="${x}" y2="${Math.max(top + 4, y - 34)}" stroke="var(--ink)"/><text x="${x}" y="${Math.max(top, y - 40)}" font-size="12" font-weight="600" text-anchor="${x > left + pw * 0.7 ? 'end' : 'middle'}" fill="var(--ink)">${esc(o.note.text)}</text>` : '');
  const grid = Array.from({ length: ticks + 1 }, (_, i) => { const v = y0 + (span * i) / ticks; const y = sy(v); return `<line x1="${left}" y1="${y}" x2="${left + pw}" y2="${y}" stroke="var(--line)"/><text x="${left - 8}" y="${y + 4}" font-size="11" text-anchor="end" fill="var(--mute)">${short(v)}</text>`; }).join('');
  const step = pw / L.length;
  const xl = L.map((l, i) => `<text x="${left + step * i + step / 2}" y="${top + ph + 18}" font-size="12" text-anchor="middle" fill="var(--mute)">${esc(l)}</text>`).join('');
  const zeroNote = y0 !== 0 ? `<text x="${W - right}" y="${top - 12}" font-size="12" text-anchor="end" fill="var(--bad)">ось Y начинается с ${short(y0)}</text>` : '';
  if (o.kind === 'line') {
    const pts = V.map((v, i) => `${left + step * i + step / 2},${sy(v)}`).join(' ');
    const dots = V.map((v, i) => `<circle cx="${left + step * i + step / 2}" cy="${sy(v)}" r="4" fill="var(--co)"/>${o.showValues ? `<text x="${left + step * i + step / 2}" y="${sy(v) - 10}" font-size="11" text-anchor="middle" fill="var(--ink)">${short(v)}</text>` : ''}`).join('');
    const ni = o.note?.i ?? -1;
    return wrap(grid + zeroNote + refLine + `<polyline points="${pts}" fill="none" stroke="var(--co)" stroke-width="2.5"/>` + dots + xl + (ni >= 0 ? noteAt(left + step * ni + step / 2, sy(V[ni])) : ''));
  }
  const bw = step * 0.6;
  const bars = V.map((v, i) => { const x = left + step * i + (step - bw) / 2, y = sy(v); return `<rect x="${x}" y="${y}" width="${bw}" height="${Math.max(0, top + ph - y)}" rx="3" fill="${o.highlight === i ? 'var(--co)' : 'color-mix(in srgb,var(--coi) 55%,transparent)'}"/>${o.showValues ? `<text x="${x + bw / 2}" y="${y - 6}" font-size="12" text-anchor="middle" fill="var(--ink)">${nf(v)}</text>` : ''}`; }).join('');
  const xl2 = L.map((l, i) => `<text x="${left + step * i + step / 2}" y="${top + ph + 18}" font-size="12" text-anchor="middle" fill="var(--mute)">${esc(l)}</text>`).join('');
  const nb = o.note?.i ?? -1;
  return wrap(grid + zeroNote + bars + refLine + xl2 + (nb >= 0 ? noteAt(left + step * nb + step / 2, sy(V[nb])) : ''));
}

const STACK = ['#2fa86b', '#d98a00', '#e0457b', '#1240e0', '#8b5cf6'];
/** Составные полосы: абсолютные значения или доли (100%). Одна полоса — одна категория. */
export function stackSVG(o: { labels: string[]; series: { name: string; values: number[] }[]; percent?: boolean; title?: string }): string {
  const W = 640, rowH = 44, top = o.title ? 70 : 44, left = 110, right = 20, H = top + o.labels.length * rowH + 30;
  const pw = W - left - right;
  const totals = o.labels.map((_, i) => o.series.reduce((s, x) => s + x.values[i], 0));
  const max = o.percent ? 1 : Math.max(...totals);
  const title = o.title ? `<text x="16" y="26" font-size="17" font-weight="700" fill="var(--ink)">${esc(o.title)}</text>` : '';
  const legend = o.series.map((s, k) => `<g transform="translate(${left + k * 130} ${top - 22})"><rect width="12" height="12" rx="3" fill="${STACK[k % STACK.length]}"/><text x="18" y="11" font-size="12" fill="var(--ink)">${esc(s.name)}</text></g>`).join('');
  const rows = o.labels.map((l, i) => {
    let x = left; const y = top + i * rowH;
    const segs = o.series.map((s, k) => { const v = o.percent ? s.values[i] / (totals[i] || 1) : s.values[i]; const w = (v / max) * pw; const r = `<rect x="${x}" y="${y}" width="${Math.max(0, w)}" height="${rowH * 0.62}" fill="${STACK[k % STACK.length]}"><title>${esc(l)}, ${esc(s.name)}: ${o.percent ? Math.round(v * 1000) / 10 + '%' : nf(s.values[i])}</title></rect>${o.percent && v >= 0.07 ? `<text x="${x + w / 2}" y="${y + rowH * 0.42}" font-size="11" text-anchor="middle" fill="#fff">${Math.round(v * 100)}%</text>` : ''}`; x += w; return r; }).join('');
    return `<text x="${left - 8}" y="${y + rowH * 0.42}" font-size="13" text-anchor="end" fill="var(--ink)">${esc(l)}</text>${segs}`;
  }).join('');
  const desc = `${o.title ?? 'Составные полосы'}: ${o.labels.map((l, i) => `${l} — ${o.series.map((s) => `${s.name} ${o.percent ? Math.round((s.values[i] / (totals[i] || 1)) * 100) + '%' : nf(s.values[i])}`).join(', ')}`).join('; ')}`;
  return `<svg viewBox="0 0 ${W} ${H}" role="img" aria-label="${esc(desc)}" style="width:100%;height:auto;display:block;font-family:Onest,sans-serif">${title}${legend}${rows}</svg>`;
}
