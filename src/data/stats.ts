/**
 * Учебные выборки раздела 5 (вымышленные, детерминированные — одно зерно, одни и те же числа).
 * Все уроки статистики работают на одних и тех же данных, чтобы числа можно было сравнивать между уроками.
 */
import { rng, normal } from '../lib/stats';

/** 500 заказов декабря: суммы скошены вправо (много небольших, немного крупных). Округлены до 100 ₸. */
export const DEC_AMOUNTS: number[] = (() => {
  const r = rng(2026);
  return Array.from({ length: 500 }, () => {
    const v = Math.exp(normal(r, Math.log(15000), 0.62));
    return Math.max(1500, Math.round(Math.min(v, 160000) / 100) * 100);
  });
})();

/** Время доставки по городу, часов: почти симметричное распределение около 26 часов. */
export const DELIVERY_HOURS: number[] = (() => {
  const r = rng(77);
  return Array.from({ length: 400 }, () => Math.round(Math.min(44, Math.max(10, normal(r, 26, 5))) * 10) / 10);
})();

/** Час оформления заказа: два пика — обед и вечер. */
export const ORDER_HOURS: number[] = (() => {
  const r = rng(5);
  return Array.from({ length: 500 }, () => {
    const h = r() < 0.4 ? normal(r, 13, 1.6) : normal(r, 21, 1.4);
    return Math.max(0, Math.min(23, Math.floor(h)));
  });
})();

/** 300 стандартных нормальных значений: симулятор умножает их на выбранный разброс. */
export const Z300: number[] = (() => { const r = rng(314); return Array.from({ length: 300 }, () => normal(r)); })();

/** Доставка в двух городах: одинаковое среднее, разный разброс (часы). */
export const DELIVERY_CITY: { city: string; hours: number[] }[] = [
  { city: 'Город А', hours: (() => { const r = rng(11); return Array.from({ length: 200 }, () => Math.round(Math.max(18, Math.min(34, normal(r, 26, 2.2))) * 10) / 10); })() },
  { city: 'Город Б', hours: (() => { const r = rng(12); return Array.from({ length: 200 }, () => Math.round(Math.max(6, Math.min(48, normal(r, 26, 7.5))) * 10) / 10); })() },
];

/** 60 летних дней: температура, продажи вентиляторов и заказы мороженого — обе величины зависят от жары. */
export const SUMMER: { temp: number; fans: number; ice: number }[] = (() => {
  const r = rng(606);
  return Array.from({ length: 60 }, () => {
    const temp = Math.round(normal(r, 28, 5));
    return { temp, fans: Math.max(0, Math.round(4 + 1.6 * (temp - 20) + normal(r, 0, 3))), ice: Math.max(0, Math.round(30 + 6 * (temp - 20) + normal(r, 0, 10))) };
  });
})();

/** 80 заказов: срок доставки (дни) и оценка 1–5 — чем дольше, тем ниже оценка. */
export const DELIVERY_RATING: { days: number; rating: number }[] = (() => {
  const r = rng(808);
  return Array.from({ length: 80 }, () => { const days = 1 + Math.floor(r() * 7); return { days, rating: Math.max(1, Math.min(5, Math.round(5.4 - 0.45 * days + normal(r, 0, 0.7)))) }; });
})();
