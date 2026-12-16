/**
 * План продаж на 2026 год по категориям (вымышленный): выручка того же месяца 2025 года × 1,15,
 * округлённая до 10 000 ₸. «Широкий» вид — категории в строках, месяцы в столбцах — как его присылает
 * финансовый отдел. Для уроков C3 (Power Query: unpivot, merge) и D2 (план-факт).
 */
import { ORDERS_2Y } from './orders2y';

export const PLAN_CATS = ['Электроника', 'Одежда', 'Дом', 'Книги'];
export const PLAN_MONTHS = Array.from({ length: 12 }, (_, i) => `2026-${String(i + 1).padStart(2, '0')}-01`);

/** plan[категория][месяц 0..11] */
export const PLAN: Record<string, number[]> = (() => {
  const base: Record<string, number[]> = Object.fromEntries(PLAN_CATS.map((c) => [c, Array(12).fill(0)]));
  for (const o of ORDERS_2Y) if (o.status !== 'Отменён' && o.order_date.startsWith('2025')) base[o.category][+o.order_date.slice(5, 7) - 1] += o.amount;
  return Object.fromEntries(PLAN_CATS.map((c) => [c, base[c].map((v) => Math.round((v * 1.15) / 10000) * 10000)]));
})();

export const PLAN_CSV = ['category,' + PLAN_MONTHS.join(','), ...PLAN_CATS.map((c) => [c, ...PLAN[c]].join(','))].join('\n') + '\n';
