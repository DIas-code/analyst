/**
 * Статистика для симуляторов раздела 5: генераторы с зерном, описательные меры, гистограмма на SVG.
 * Квантили — как PERCENTILE.INC / QUARTILE.INC в Google Sheets и percentile_cont в PostgreSQL
 * (линейная интерполяция между соседними значениями).
 */
import { esc, nf } from './dom';

/** Детерминированный генератор (mulberry32): одно зерно — одни и те же числа. */
export function rng(seed: number) {
  return () => { seed |= 0; seed = (seed + 0x6d2b79f5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}
/** Нормальное распределение (Бокс — Мюллер). */
export function normal(r: () => number, mean = 0, sd = 1) {
  const u = 1 - r(), v = r();
  return mean + sd * Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v);
}

export const sum = (a: number[]) => a.reduce((s, x) => s + x, 0);
export const mean = (a: number[]) => sum(a) / a.length;
export const sorted = (a: number[]) => a.slice().sort((x, y) => x - y);
export function quantile(a: number[], p: number) {
  const s = sorted(a), h = (s.length - 1) * p, lo = Math.floor(h), hi = Math.ceil(h);
  return s[lo] + (s[hi] - s[lo]) * (h - lo);
}
export const median = (a: number[]) => quantile(a, 0.5);
/** Стандартное отклонение выборки (STDEV.S, stddev_samp). */
export function sd(a: number[]) { const m = mean(a); return Math.sqrt(sum(a.map((x) => (x - m) ** 2)) / (a.length - 1)); }
/** Мода по значениям (для дискретных данных); при нескольких — наименьшая. */
export function mode(a: number[]) {
  const c = new Map<number, number>(); for (const x of a) c.set(x, (c.get(x) ?? 0) + 1);
  let best = a[0], n = 0; for (const [x, k] of c) if (k > n || (k === n && x < best)) { best = x; n = k; }
  return best;
}

export interface Bin { from: number; to: number; n: number }
/** Корзины [from, to): последняя включает правую границу. */
export function bins(a: number[], width: number, from = Math.floor(Math.min(...a) / width) * width): Bin[] {
  const max = Math.max(...a), out: Bin[] = [];
  for (let x = from; x <= max; x += width) out.push({ from: x, to: x + width, n: 0 });
  for (const v of a) { const i = Math.min(out.length - 1, Math.floor((v - from) / width)); if (i >= 0) out[i].n++; }
  return out;
}

export interface Mark { x: number; label: string; color?: string; dash?: boolean }
export interface HistOpts {
  values: number[];
  width: number;           // ширина корзины
  from?: number;
  title?: string;
  unit?: string;           // подпись оси X: «₸», «ч»
  marks?: Mark[];          // вертикальные линии: среднее, медиана, квартиль
  highlight?: (b: Bin) => boolean;
  xmax?: number;
  ymax?: number;           // общая шкала Y для сравнения нескольких гистограмм
  fmt?: (v: number) => string;
}
const shortN = (v: number) => (Math.abs(v) >= 1000 ? `${nf(Math.round(v / 100) / 10)}k` : nf(Math.round(v * 100) / 100));

/** Гистограмма: столбцы без промежутков, ось Y — число значений. */
export function histSVG(o: HistOpts): string {
  const B = bins(o.values, o.width, o.from);
  const W = 640, H = 320, top = o.title ? 44 : 18, left = 48, right = 16, bottom = 44;
  const pw = W - left - right, ph = H - top - bottom;
  const x0 = B[0].from, x1 = o.xmax ?? B[B.length - 1].to;
  const sx = (v: number) => left + ((v - x0) / (x1 - x0)) * pw;
  const maxN = Math.max(o.ymax ?? 0, ...B.map((b) => b.n), 1);
  const raw = maxN / 4, mag = 10 ** Math.floor(Math.log10(raw || 1));
  const stepN = Math.max(1, [1, 2, 2.5, 5, 10].map((m) => m * mag).find((x) => x >= raw)!);
  const ticks = Math.ceil(maxN / stepN), span = stepN * ticks;
  const sy = (n: number) => top + ph - (n / span) * ph;
  const fmt = o.fmt ?? shortN;
  const grid = Array.from({ length: ticks + 1 }, (_, i) => { const n = stepN * i, y = sy(n); return `<line x1="${left}" y1="${y}" x2="${left + pw}" y2="${y}" stroke="var(--line)"/><text x="${left - 8}" y="${y + 4}" font-size="11" text-anchor="end" fill="var(--mute)">${nf(Math.round(n * 10) / 10)}</text>`; }).join('');
  const bars = B.filter((b) => b.from < x1).map((b) => { const x = sx(b.from), w = Math.max(1, sx(Math.min(b.to, x1)) - x - 1), y = sy(b.n); const hl = o.highlight?.(b); return `<rect x="${x}" y="${y}" width="${w}" height="${top + ph - y}" fill="${hl ? 'var(--co)' : 'color-mix(in srgb,var(--coi) 55%,transparent)'}"><title>${fmt(b.from)} – ${fmt(b.to)}: ${b.n}</title></rect>`; }).join('');
  // подписи оси X — не больше ~8
  const every = Math.max(1, Math.ceil(B.length / 8));
  const xl = B.filter((b, i) => i % every === 0 && b.from <= x1).map((b) => `<text x="${sx(b.from)}" y="${top + ph + 18}" font-size="11" text-anchor="middle" fill="var(--mute)">${fmt(b.from)}</text>`).join('');
  const unit = o.unit ? `<text x="${left + pw}" y="${top + ph + 36}" font-size="11" text-anchor="end" fill="var(--mute)">${esc(o.unit)}</text>` : '';
  const marks = (o.marks ?? []).filter((m) => m.x >= x0 && m.x <= x1).map((m, i) => { const x = sx(m.x), c = m.color ?? 'var(--ink)'; return `<line x1="${x}" y1="${top - 4}" x2="${x}" y2="${top + ph}" stroke="${c}" stroke-width="2.5"${m.dash ? ' stroke-dasharray="6 4"' : ''}/><text x="${x + 6}" y="${top + 10 + i * 16}" font-size="12" font-weight="700" fill="${c}">${esc(m.label)}</text>`; }).join('');
  const title = o.title ? `<text x="${left}" y="24" font-size="16" font-weight="700" fill="var(--ink)">${esc(o.title)}</text>` : '';
  const desc = `${o.title ?? 'Гистограмма'}: ${B.map((b) => `${fmt(b.from)}–${fmt(b.to)}: ${b.n}`).join('; ')}`;
  return `<svg viewBox="0 0 ${W} ${H}" role="img" aria-label="${esc(desc)}" style="width:100%;height:auto;display:block;font-family:Onest,sans-serif">${title}${grid}${bars}${xl}${unit}${marks}</svg>`;
}

export interface BoxOpts { values: number[]; xmin?: number; xmax?: number; fmt?: (v: number) => string; title?: string; showOutliers?: boolean }
/** «Ящик с усами»: Q1–Q3, медиана, усы до последних значений в пределах 1,5 × IQR, точки за усами — выбросы. */
export function boxStats(a: number[]) {
  const q1 = quantile(a, 0.25), q2 = quantile(a, 0.5), q3 = quantile(a, 0.75), iqr = q3 - q1;
  const lo = q1 - 1.5 * iqr, hi = q3 + 1.5 * iqr;
  const inside = a.filter((x) => x >= lo && x <= hi);
  return { q1, q2, q3, iqr, lo, hi, wl: Math.min(...inside), wh: Math.max(...inside), out: a.filter((x) => x < lo || x > hi) };
}
export function boxSVG(o: BoxOpts): string {
  const s = boxStats(o.values), fmt = o.fmt ?? shortN;
  const W = 640, H = o.title ? 150 : 120, left = 24, right = 24, top = o.title ? 44 : 18, bh = 44;
  const x0 = o.xmin ?? Math.min(...o.values), x1 = o.xmax ?? Math.max(...o.values);
  const sx = (v: number) => left + ((Math.min(Math.max(v, x0), x1) - x0) / (x1 - x0)) * (W - left - right);
  const cy = top + bh / 2;
  const lab = (v: number, t: string, dy: number) => `<text x="${sx(v)}" y="${top + bh + dy}" font-size="11" text-anchor="middle" fill="var(--mute)">${t}</text>`;
  const pts = (o.showOutliers ?? true) ? s.out.map((v) => `<circle cx="${sx(v)}" cy="${cy}" r="3.5" fill="none" stroke="var(--bad)" stroke-width="1.5"><title>${fmt(v)}</title></circle>`).join('') : '';
  const title = o.title ? `<text x="${left}" y="24" font-size="16" font-weight="700" fill="var(--ink)">${esc(o.title)}</text>` : '';
  const desc = `${o.title ?? 'Ящик с усами'}: Q1 ${fmt(s.q1)}, медиана ${fmt(s.q2)}, Q3 ${fmt(s.q3)}, усы от ${fmt(s.wl)} до ${fmt(s.wh)}, выбросов ${s.out.length}`;
  return `<svg viewBox="0 0 ${W} ${H}" role="img" aria-label="${esc(desc)}" style="width:100%;height:auto;display:block;font-family:Onest,sans-serif">${title}
<line x1="${sx(s.wl)}" y1="${cy}" x2="${sx(s.q1)}" y2="${cy}" stroke="var(--ink)" stroke-width="1.5"/><line x1="${sx(s.q3)}" y1="${cy}" x2="${sx(s.wh)}" y2="${cy}" stroke="var(--ink)" stroke-width="1.5"/>
<line x1="${sx(s.wl)}" y1="${cy - 10}" x2="${sx(s.wl)}" y2="${cy + 10}" stroke="var(--ink)" stroke-width="1.5"/><line x1="${sx(s.wh)}" y1="${cy - 10}" x2="${sx(s.wh)}" y2="${cy + 10}" stroke="var(--ink)" stroke-width="1.5"/>
<rect x="${sx(s.q1)}" y="${top}" width="${sx(s.q3) - sx(s.q1)}" height="${bh}" rx="4" fill="color-mix(in srgb,var(--coi) 35%,transparent)" stroke="var(--co)" stroke-width="1.5"/>
<line x1="${sx(s.q2)}" y1="${top}" x2="${sx(s.q2)}" y2="${top + bh}" stroke="var(--co)" stroke-width="3"/>${pts}
${lab(s.q1, 'Q1 ' + fmt(s.q1), 18)}${lab(s.q2, 'медиана ' + fmt(s.q2), 34)}${lab(s.q3, 'Q3 ' + fmt(s.q3), 18)}</svg>`;
}

/** Коэффициент корреляции Пирсона (CORREL в таблицах, corr в PostgreSQL). */
export function pearson(x: number[], y: number[]) {
  const mx = mean(x), my = mean(y); let sxy = 0, sxx = 0, syy = 0;
  for (let i = 0; i < x.length; i++) { const a = x[i] - mx, b = y[i] - my; sxy += a * b; sxx += a * a; syy += b * b; }
  return sxy / Math.sqrt(sxx * syy);
}
/** Линия наименьших квадратов y = a + b·x (SLOPE и INTERCEPT в таблицах). */
export function linreg(x: number[], y: number[]) {
  const mx = mean(x), my = mean(y); let sxy = 0, sxx = 0;
  for (let i = 0; i < x.length; i++) { sxy += (x[i] - mx) * (y[i] - my); sxx += (x[i] - mx) ** 2; }
  const b = sxy / sxx; return { a: my - b * mx, b };
}
export interface ScatterOpts { x: number[]; y: number[]; xlabel: string; ylabel: string; color?: (i: number) => string; line?: { a: number; b: number }; fmtX?: (v: number) => string; fmtY?: (v: number) => string; xr?: [number, number]; yr?: [number, number] }
let clipN = 0;
export function scatterSVG(o: ScatterOpts): string {
  const cid = `clp${++clipN}`;
  const W = 640, H = 340, l = 62, r = 16, t = 14, b = 46, pw = W - l - r, ph = H - t - b;
  const pad = (lo: number, hi: number): [number, number] => { const d = (hi - lo) || 1; return [lo - d * 0.05, hi + d * 0.05]; };
  const [x0, x1] = o.xr ?? pad(Math.min(...o.x), Math.max(...o.x)), [y0, y1] = o.yr ?? pad(Math.min(...o.y), Math.max(...o.y));
  const sx = (v: number) => l + ((v - x0) / (x1 - x0)) * pw, sy = (v: number) => t + ph - ((v - y0) / (y1 - y0)) * ph;
  const fx = o.fmtX ?? shortN, fy = o.fmtY ?? shortN;
  const ticks = (lo: number, hi: number) => Array.from({ length: 5 }, (_, i) => lo + ((hi - lo) * i) / 4);
  const gx = ticks(x0, x1).map((v) => `<text x="${sx(v)}" y="${t + ph + 18}" font-size="11" text-anchor="middle" fill="var(--mute)">${fx(v)}</text>`).join('');
  const gy = ticks(y0, y1).map((v) => `<line x1="${l}" y1="${sy(v)}" x2="${l + pw}" y2="${sy(v)}" stroke="var(--line)"/><text x="${l - 8}" y="${sy(v) + 4}" font-size="11" text-anchor="end" fill="var(--mute)">${fy(v)}</text>`).join('');
  const dots = o.x.map((xv, i) => `<circle cx="${sx(xv)}" cy="${sy(o.y[i])}" r="4.5" fill="${o.color?.(i) ?? 'color-mix(in srgb,var(--coi) 70%,transparent)'}" stroke="var(--card)" stroke-width="1"/>`).join('');
  const line = o.line ? `<line x1="${sx(x0)}" y1="${sy(o.line.a + o.line.b * x0)}" x2="${sx(x1)}" y2="${sy(o.line.a + o.line.b * x1)}" stroke="var(--bad)" stroke-width="2.5"/>` : '';
  const labels = `<text x="${l + pw}" y="${H - 6}" font-size="12" text-anchor="end" fill="var(--mute)">${esc(o.xlabel)}</text><text x="${l}" y="${t - 2}" font-size="12" fill="var(--mute)">${esc(o.ylabel)}</text>`;
  return `<svg viewBox="0 0 ${W} ${H}" role="img" aria-label="Диаграмма рассеяния: ${esc(o.ylabel)} против ${esc(o.xlabel)}, ${o.x.length} точек" style="width:100%;height:auto;display:block;font-family:Onest,sans-serif"><defs><clipPath id="${cid}"><rect x="${l}" y="${t}" width="${pw}" height="${ph}"/></clipPath></defs>${gy}${gx}<g clip-path="url(#${cid})">${line}</g>${dots}${labels}</svg>`;
}
