/**
 * Учебные файлы для Python-практики: читаются прямо из Colab по ссылке
 * pd.read_csv('https://…/files/orders_nov.csv'). Всё вымышлено, персональных данных нет.
 */
import type { APIRoute } from 'astro';
import { orders, ordersLate, products, orderItems, customers, costs } from '../../data/shop';
import { CLEAN, CSV as DIRTY_CSV } from '../../data/project211';
import { rng } from '../../lib/stats';
import { DEC_AMOUNTS } from '../../data/stats';
import { USERS, EVENTS, SPEND } from '../../data/events';
import { AB } from '../../data/ab';
import { AB_CUPED } from '../../data/ab-cuped';
import { ORDERS_2Y } from '../../data/orders2y';
import { PLAN_CSV } from '../../data/plan2026';

const csv = (cols: string[], rows: object[]) =>
  [cols.join(','), ...rows.map((r) => cols.map((c) => { const v = (r as Record<string, unknown>)[c]; const s = typeof v === 'boolean' ? (v ? 'true' : 'false') : String(v ?? ''); return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s; }).join(','))].join('\n') + '\n';

const FILES: Record<string, () => string> = {
  'orders_nov.csv': () => csv(['order_id', 'customer_id', 'city', 'category', 'amount', 'status', 'order_date'], [...orders, ...ordersLate]),
  'order_items.csv': () => csv(['item_id', 'order_id', 'product_id', 'qty', 'price'], orderItems),
  'products.csv': () => csv(['product_id', 'product', 'category', 'price'], products),
  'costs.csv': () => csv(['product_id', 'unit_cost'], costs),
  'customers.csv': () => csv(['customer_id', 'city', 'registered', 'subscribed'], customers),
  'dec_amounts.csv': () => csv(['order_id', 'amount'], DEC_AMOUNTS.map((amount, i) => ({ order_id: 5001 + i, amount }))),
  'orders_month.csv': () => csv(['order_id', 'order_date', 'customer_id', 'city', 'category', 'amount', 'status'], CLEAN),
  'orders_dirty.csv': () => DIRTY_CSV,
  'users.csv': () => csv(['user_id', 'signup_date', 'channel', 'city'], USERS),
  'events.csv': () => csv(['user_id', 'event_date', 'event', 'amount'], EVENTS),
  'marketing.csv': () => csv(['channel', 'month', 'spend'], SPEND),
  'ab_test.csv': () => csv(['user_id', 'group', 'day', 'converted', 'revenue'], AB),
  'ab_cuped.csv': () => csv(['user_id', 'group', 'revenue_before', 'revenue'], AB_CUPED),
  'orders_2y.csv': () => csv(['order_id', 'order_date', 'city', 'category', 'amount', 'status'], ORDERS_2Y),
  'plan_2026.csv': () => PLAN_CSV,
  // та же таблица orders_dec, что в SQL-уроке 3.5: пустые поля — пропуски
  'orders_dec.csv': () => `order_id,city,amount,promo_code,delivery_days,rating
3001,Алматы,25400,WINTER10,2,5
3002,Астана,8900,,3,
3003,Шымкент,41200,,,
3004,Алматы,15600,WINTER10,1,4
3005,Караганда,7300,,4,3
3006,Астана,62000,VIP5,2,
3007,Алматы,11900,,,
3008,Шымкент,19800,,3,5
`,
  'customers_month.csv': () => {
    // справочник клиентов для orders_month.csv; у 3 клиентов из заказов записи нет — чтобы merge показал пропуски
    const ids = [...new Set(CLEAN.map((o) => o.customer_id))].sort();
    const r = rng(4040), segs = ['новый', 'постоянный', 'постоянный', 'спящий'];
    const rows = ids.slice(3).map((customer_id) => ({ customer_id, registered: `202${4 + Math.floor(r() * 3)}-${String(1 + Math.floor(r() * 12)).padStart(2, '0')}-${String(1 + Math.floor(r() * 28)).padStart(2, '0')}`, segment: segs[Math.floor(r() * segs.length)], subscribed: r() < 0.45 }));
    return csv(['customer_id', 'registered', 'segment', 'subscribed'], rows);
  },
  'orders_nov.json': () => JSON.stringify([...orders, ...ordersLate].map(({ customer, ...o }) => o), null, 1) + '\n',
};

export function getStaticPaths() { return Object.keys(FILES).map((file) => ({ params: { file } })); }

export const GET: APIRoute = ({ params }) => {
  const f = params.file!;
  return new Response(FILES[f](), { headers: { 'Content-Type': f.endsWith('.json') ? 'application/json; charset=utf-8' : 'text/csv; charset=utf-8' } });
};
