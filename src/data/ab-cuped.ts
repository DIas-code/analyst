/**
 * A/B-тест для урока A4 (вымышленный, детерминированный): персональные рекомендации на главной.
 * 14 дней, 6000 пользователей, которые покупали и раньше; группы 50/50.
 * revenue_before — выручка пользователя за 8 недель до теста, revenue — за 14 дней теста.
 * Привычка тратить у человека устойчива, поэтому две выручки связаны; в группе B покупок в среднем чуть больше.
 */
import { rng, normal } from '../lib/stats';

export interface CupedRow { user_id: string; group: 'A' | 'B'; revenue_before: number; revenue: number }

const poisson = (r: () => number, lam: number) => { let k = 0, p = 1; const L = Math.exp(-lam); do { k++; p *= r(); } while (p > L); return k - 1; };
const spend = (r: () => number, n: number) => { let s = 0; for (let i = 0; i < n; i++) s += Math.round(Math.exp(normal(r, Math.log(12000), 0.5)) / 100) * 100; return s; };

export const AB_CUPED: CupedRow[] = (() => {
  const r = rng(4242), rows: CupedRow[] = [];
  for (let i = 0; i < 6000; i++) {
    const group = r() < 0.5 ? 'A' : 'B';
    const rate = Math.exp(normal(r, Math.log(0.9), 1.0));            // покупок за 14 дней — у каждого своя привычка; до теста окно вчетверо длиннее
    const before = spend(r, poisson(r, rate * 4));
    const during = spend(r, poisson(r, rate * (group === 'B' ? 1.08 : 1)));
    rows.push({ user_id: `C${String(i + 1).padStart(5, '0')}`, group, revenue_before: before, revenue: during });
  }
  return rows;
})();
