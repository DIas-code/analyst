/**
 * Продуктовые данные раздела 9 (вымышленные, детерминированные): пользователи приложения магазина,
 * их события (визит → просмотр товара → корзина → покупка) и затраты на маркетинг по каналам.
 * Регистрации — 8 недель с 7 сентября 2026, события — до 29 ноября 2026 включительно.
 */
import { rng, normal } from '../lib/stats';

export interface User { user_id: string; signup_date: string; channel: string; city: string }
export interface Ev { user_id: string; event_date: string; event: 'visit' | 'view_item' | 'add_to_cart' | 'purchase'; amount: number | null }
export interface Spend { channel: string; month: string; spend: number }

const CH: { name: string; share: number; keep: number; decay: number; buy: number }[] = [
  { name: 'instagram', share: 0.35, keep: 0.55, decay: 0.8, buy: 0.42 },
  { name: 'google', share: 0.3, keep: 0.6, decay: 0.85, buy: 0.5 },
  { name: 'referral', share: 0.15, keep: 0.75, decay: 0.9, buy: 0.58 },
  { name: 'organic', share: 0.2, keep: 0.65, decay: 0.87, buy: 0.5 },
];
const CITIES: [string, number][] = [['Алматы', 0.38], ['Астана', 0.32], ['Шымкент', 0.18], ['Караганда', 0.12]];
const pick = <T,>(r: () => number, xs: { w: number; v: T }[]) => { let x = r(), a = 0; for (const it of xs) { a += it.w; if (x <= a) return it.v; } return xs[xs.length - 1].v; };
const day = (start: string, add: number) => { const d = new Date(start + 'T00:00:00Z'); d.setUTCDate(d.getUTCDate() + add); return d.toISOString().slice(0, 10); };
const LAST = '2026-11-29';

export const { USERS, EVENTS } = (() => {
  const r = rng(9090);
  const users: User[] = [], events: Ev[] = [];
  let id = 1;
  for (let w = 0; w < 8; w++) {
    const n = 55 + Math.floor(r() * 20);
    for (let k = 0; k < n; k++) {
      const ch = pick(r, CH.map((c) => ({ w: c.share, v: c })));
      const signup = day('2026-09-07', w * 7 + Math.floor(r() * 7));
      const u: User = { user_id: `U${String(id++).padStart(4, '0')}`, signup_date: signup, channel: ch.name, city: pick(r, CITIES.map(([v, w2]) => ({ w: w2, v }))) };
      users.push(u);
      for (let wk = 0; wk < 13; wk++) {
        const p = wk === 0 ? 1 : ch.keep * ch.decay ** (wk - 1);
        if (r() > p) continue;
        const visits = 1 + Math.floor(r() * 3);
        for (let v = 0; v < visits; v++) {
          const d = day(signup, wk * 7 + Math.floor(r() * 7));
          if (d > LAST || d < signup) continue;
          events.push({ user_id: u.user_id, event_date: d, event: 'visit', amount: null });
          if (r() < 0.62) {
            events.push({ user_id: u.user_id, event_date: d, event: 'view_item', amount: null });
            if (r() < 0.38) {
              events.push({ user_id: u.user_id, event_date: d, event: 'add_to_cart', amount: null });
              if (r() < ch.buy) events.push({ user_id: u.user_id, event_date: d, event: 'purchase', amount: Math.round(Math.exp(normal(r, Math.log(14000), 0.6)) / 100) * 100 });
            }
          }
        }
      }
    }
  }
  events.sort((a, b) => (a.event_date < b.event_date ? -1 : a.event_date > b.event_date ? 1 : a.user_id < b.user_id ? -1 : 1));
  return { USERS: users, EVENTS: events };
})();

/** Затраты на маркетинг по каналам и месяцам (органика и рефералы — без прямых затрат на рекламу). */
export const SPEND: Spend[] = [
  { channel: 'instagram', month: '2026-09', spend: 820000 }, { channel: 'instagram', month: '2026-10', spend: 760000 },
  { channel: 'google', month: '2026-09', spend: 640000 }, { channel: 'google', month: '2026-10', spend: 600000 },
  { channel: 'referral', month: '2026-09', spend: 150000 }, { channel: 'referral', month: '2026-10', spend: 140000 },
  { channel: 'organic', month: '2026-09', spend: 0 }, { channel: 'organic', month: '2026-10', spend: 0 },
];
