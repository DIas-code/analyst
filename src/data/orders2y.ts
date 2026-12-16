/**
 * Заказы учебного магазина за 23 месяца: январь 2025 — ноябрь 2026 (вымышленные, детерминированные).
 * Для уроков C2–C4 и D: функции дат DAX (с начала года, тот же период прошлого года), план-факт, сезонность.
 * В 2026 году заказов в среднем на ~15% больше, чем в 2025; ноябрь и декабрь — сезон распродаж.
 */
import { rng } from '../lib/stats';

export interface Order2y { order_id: number; order_date: string; city: string; category: string; amount: number; status: string }

const CITIES: [string, number][] = [['Алматы', 0.36], ['Астана', 0.32], ['Шымкент', 0.18], ['Караганда', 0.14]];
const CATS: [string, number, number, number][] = [['Электроника', 0.25, 25000, 180000], ['Одежда', 0.28, 6000, 45000], ['Дом', 0.27, 4000, 40000], ['Книги', 0.2, 2500, 15000]];
// сезонность по месяцам (январь … декабрь): летний спад, пик в ноябре
const SEASON = [0.85, 0.85, 0.95, 1.0, 1.0, 0.9, 0.85, 0.9, 1.05, 1.1, 1.45, 1.3];
const pick = <T,>(r: () => number, xs: [T, number, ...unknown[]][]) => { let x = r(), a = 0; for (const it of xs) { a += it[1]; if (x <= a) return it; } return xs[xs.length - 1]; };

export const ORDERS_2Y: Order2y[] = (() => {
  const r = rng(20252026), out: Order2y[] = [];
  let id = 100001;
  const d = new Date(Date.UTC(2025, 0, 1)), end = Date.UTC(2026, 10, 30);
  while (d.getTime() <= end) {
    const y = d.getUTCFullYear(), m = d.getUTCMonth(), wd = d.getUTCDay();
    const lam = 4 * SEASON[m] * (y === 2026 ? 1.15 : 1) * (wd === 0 || wd === 6 ? 1.2 : 1);
    // число заказов за день — Пуассон
    let k = 0, p = 1; const Lm = Math.exp(-lam); do { k++; p *= r(); } while (p > Lm); k--;
    for (let i = 0; i < k; i++) {
      const city = pick(r, CITIES)[0] as string;
      const cat = pick(r, CATS) as [string, number, number, number];
      const amount = Math.round((cat[2] + r() * r() * (cat[3] - cat[2])) / 100) * 100;
      const status = r() < 0.08 ? 'Отменён' : 'Доставлен';
      out.push({ order_id: id++, order_date: d.toISOString().slice(0, 10), city, category: cat[0], amount, status });
    }
    d.setUTCDate(d.getUTCDate() + 1);
  }
  return out;
})();
