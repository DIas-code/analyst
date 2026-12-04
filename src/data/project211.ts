/**
 * Данные мини-проекта 2.11: заказы учебного магазина за ноябрь 2026 (вымышленные).
 * Генерируются детерминированно, поэтому файл для скачивания и ответы проверки всегда совпадают.
 * Имён клиентов нет — только номера (урок 1.8: минимизация персональных данных).
 */

function rng(seed: number) { return () => { seed |= 0; seed = (seed + 0x6d2b79f5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }

export interface Order { order_id: number; order_date: string; customer_id: string; city: string; category: string; amount: number; status: string }

const CITIES: [string, number][] = [['Алматы', 0.36], ['Астана', 0.32], ['Шымкент', 0.18], ['Караганда', 0.14]];
const CATS: [string, number, number, number][] = [['Электроника', 0.25, 25000, 180000], ['Одежда', 0.28, 6000, 45000], ['Дом', 0.27, 4000, 40000], ['Книги', 0.2, 2500, 15000]];
const pickW = <T,>(r: () => number, xs: [T, number, ...any[]][]) => { let x = r(), acc = 0; for (const it of xs) { acc += it[1]; if (x <= acc) return it; } return xs[xs.length - 1]; };

/** Чистые данные — эталон, из которого собирается «грязная» выгрузка. */
export const CLEAN: Order[] = (() => {
  const r = rng(2026_11);
  const out: Order[] = [];
  for (let i = 0; i < 120; i++) {
    const day = 1 + Math.floor(r() * 30);
    const city = pickW(r, CITIES)[0] as string;
    const cat = pickW(r, CATS) as [string, number, number, number];
    const amount = Math.round((cat[2] + r() * r() * (cat[3] - cat[2])) / 100) * 100;
    const s = r();
    const status = s < 0.09 ? 'Отменён' : day >= 25 && s < 0.45 ? 'В пути' : 'Доставлен';
    out.push({ order_id: 2001 + i, order_date: `2026-11-${String(day).padStart(2, '0')}`, customer_id: `C${String(100 + Math.floor(r() * 75)).padStart(3, '0')}`, city, category: cat[0], amount, status });
  }
  return out.sort((a, b) => a.order_date.localeCompare(b.order_date) || a.order_id - b.order_id);
})();

/** Решения по спорным строкам, которые заказчик сообщает в описании данных. */
export const CONFLICT_ID = CLEAN[56].order_id;        // у этого заказа в выгрузке две строки с разными суммами
export const UNKNOWN_IDS = [CLEAN[17].order_id, CLEAN[88].order_id]; // статус не выгрузился

/** Грязная выгрузка: строки в виде текста, как в CSV. */
export const DIRTY: string[][] = (() => {
  const r = rng(77);
  const rows: string[][] = CLEAN.map((o) => [String(o.order_id), o.order_date.split('-').reverse().join('.'), o.customer_id, o.city, o.category, String(o.amount), o.status]);
  const byId = (id: number) => rows.find((x) => x[0] === String(id))!;
  // разные написания городов
  const variants: Record<string, string[]> = { 'Алматы': [' Алматы', 'алматы', 'Алматы '], 'Астана': ['Нур-Султан', 'АСТАНА', 'Астана '], 'Шымкент': ['шымкент'], 'Караганда': ['Караганда '] };
  let k = 0;
  for (const row of rows) { const v = variants[row[3]]; if (v && r() < 0.12) { row[3] = v[k++ % v.length]; } }
  // суммы текстом со знаком тенге
  [5, 41, 97].forEach((i) => { rows[i][5] = `${rows[i][5]} ₸`; });
  // неизвестный статус
  UNKNOWN_IDS.forEach((id) => { byId(id)[6] = ''; });
  // конфликт: вторая строка с суммой ×10
  const c = byId(CONFLICT_ID);
  const conflict = [...c]; conflict[5] = String(Number(c[5].replace(/\D/g, '')) * 10);
  // полные повторы
  const dups = [12, 30, 63, 104].map((i) => [...rows[i]]);
  const all = [...rows, conflict, ...dups];
  // перемешать порядок, как в реальной выгрузке
  for (let i = all.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [all[i], all[j]] = [all[j], all[i]]; }
  return all;
})();

export const CSV = ['order_id;order_date;customer_id;city;category;amount;status', ...DIRTY.map((r) => r.join(';'))].join('\r\n') + '\r\n';

/* ---------- эталонные ответы по правилам из задания ---------- */
const inRevenue = (o: Order) => (o.status === 'Доставлен' || o.status === 'В пути') && !UNKNOWN_IDS.includes(o.order_id);
const status = (o: Order) => (UNKNOWN_IDS.includes(o.order_id) ? '' : o.status);
export const ANSWERS = (() => {
  const orders = CLEAN.length;
  const rev = CLEAN.filter(inRevenue);
  const revenue = rev.reduce((a, o) => a + o.amount, 0);
  const cancelled = CLEAN.filter((o) => status(o) === 'Отменён').length;
  const byCity = new Map<string, { n: number; rev: number; cnt: number }>();
  for (const o of CLEAN) { const c = byCity.get(o.city) ?? { n: 0, rev: 0, cnt: 0 }; c.n++; if (inRevenue(o)) { c.rev += o.amount; c.cnt++; } byCity.set(o.city, c); }
  const byCat = new Map<string, { rev: number; cnt: number }>();
  for (const o of rev) { const c = byCat.get(o.category) ?? { rev: 0, cnt: 0 }; c.rev += o.amount; c.cnt++; byCat.set(o.category, c); }
  const leader = [...byCity.entries()].sort((a, b) => b[1].rev - a[1].rev)[0];
  const lastWeek = rev.filter((o) => o.order_date >= '2026-11-24').reduce((a, o) => a + o.amount, 0);
  return {
    rowsDirty: DIRTY.length, orders, totalAll: CLEAN.reduce((a, o) => a + o.amount, 0), revenue, revOrders: rev.length, avg: Math.round(revenue / rev.length),
    cancelled, cancelShare: Math.round((cancelled / orders) * 1000) / 10,
    unknown: UNKNOWN_IDS.length, leaderCity: leader[0], leaderRev: leader[1].rev, lastWeek,
    byCity: [...byCity.entries()].sort((a, b) => b[1].rev - a[1].rev), byCat: [...byCat.entries()].sort((a, b) => b[1].rev - a[1].rev),
    conflictTrue: CLEAN.find((o) => o.order_id === CONFLICT_ID)!.amount,
    revWithCancel: CLEAN.filter((o) => !UNKNOWN_IDS.includes(o.order_id)).reduce((a, o) => a + o.amount, 0),
    revWithUnknown: CLEAN.filter((o) => o.status !== 'Отменён' || UNKNOWN_IDS.includes(o.order_id)).reduce((a, o) => a + o.amount, 0),
  };
})();
