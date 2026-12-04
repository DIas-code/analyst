/** Описания таблиц учебной базы для банков SQL-практики. */
export const T = {
  orders: { name: 'orders', cols: 'order_id, customer_id, customer, city, category, amount (₸), status (Доставлен / В пути / Отменён), order_date — заказы 1–15 ноября, 10 строк' },
  late: { name: 'orders_late', cols: 'те же столбцы, что в orders, — заказы 16–30 ноября, 4 строки' },
  customers: { name: 'customers', cols: 'customer_id, name, city, phone, registered (дата регистрации), subscribed (1 — подписан на рассылку) — 11 клиентов' },
  products: { name: 'products', cols: 'product_id, product, category, price (₸) — справочник, 16 товаров' },
  items: { name: 'order_items', cols: 'item_id, order_id, product_id, qty (штук), price (цена за штуку) — позиции заказов, 18 строк' },
  dec: { name: 'orders_dec', cols: 'order_id, city, amount, promo_code (или NULL), delivery_days (или NULL), rating (1–5 или NULL) — заказы декабря, 8 строк' },
  events: { name: 'events', cols: 'user_id, event_date, event (visit / view_item / add_to_cart / purchase), amount (только у purchase, иначе NULL) — 7 459 событий приложения' },
  users: { name: 'users', cols: 'user_id, signup_date, channel (instagram / google / referral / organic), city — 519 пользователей' },
  marketing: { name: 'marketing', cols: "channel, month ('2026-09' или '2026-10'), spend (₸) — затраты на рекламу, 8 строк" },
};
