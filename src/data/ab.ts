/**
 * A/B-тест раздела 10 (вымышленный, детерминированный): новый экран оплаты.
 * 14 дней, пользователи случайно делятся 50/50. Конверсия A ≈ 10%, B ≈ 11,2%; сумма покупки — одинаковая в среднем.
 */
import { rng, normal } from '../lib/stats';

export interface AbRow { user_id: string; group: 'A' | 'B'; day: number; converted: 0 | 1; revenue: number }

export const AB: AbRow[] = (() => {
  const r = rng(31337), rows: AbRow[] = [];
  for (let i = 0; i < 16000; i++) {
    const group = r() < 0.5 ? 'A' : 'B';
    const day = 1 + Math.floor(r() * 14);
    const p = group === 'A' ? 0.1 : 0.112;
    const converted = r() < p ? 1 : 0;
    const revenue = converted ? Math.round(Math.exp(normal(r, Math.log(13000), 0.55)) / 100) * 100 : 0;
    rows.push({ user_id: `T${String(i + 1).padStart(5, '0')}`, group, day, converted, revenue });
  }
  return rows;
})();
