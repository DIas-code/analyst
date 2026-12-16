/**
 * Учебные данные: интернет-магазин в Казахстане, ноябрь 2026. Всё вымышлено.
 * Заказы 1001–1010 совпадают с таблицей orders из эталонного урока WHERE,
 * поэтому уроки раздела 1 готовят к нему на тех же данных.
 */

export interface Col { k: string; ru: string; t: 'num' | 'text' | 'date' | 'bool'; d: string }

export const customers = [
  { customer_id: 'C001', name: 'Айгерим С.', city: 'Алматы', phone: '+7 701 555 01 12', registered: '2025-03-14', subscribed: true },
  { customer_id: 'C002', name: 'Даниил К.', city: 'Астана', phone: '+7 702 555 23 40', registered: '2026-01-09', subscribed: false },
  { customer_id: 'C003', name: 'Мария П.', city: 'Шымкент', phone: '+7 705 555 31 08', registered: '2024-11-30', subscribed: true },
  { customer_id: 'C004', name: 'Ержан Т.', city: 'Астана', phone: '+7 707 555 44 19', registered: '2026-06-02', subscribed: false },
  { customer_id: 'C005', name: 'Ольга Н.', city: 'Алматы', phone: '+7 701 555 52 77', registered: '2025-08-21', subscribed: true },
  { customer_id: 'C006', name: 'Тимур А.', city: 'Караганда', phone: '+7 700 555 60 05', registered: '2026-02-17', subscribed: false },
  { customer_id: 'C007', name: 'Асель Б.', city: 'Астана', phone: '+7 747 555 71 31', registered: '2025-05-05', subscribed: true },
  { customer_id: 'C008', name: 'Игорь Л.', city: 'Алматы', phone: '+7 777 555 83 64', registered: '2026-09-28', subscribed: false },
  { customer_id: 'C009', name: 'Дана М.', city: 'Шымкент', phone: '+7 708 555 92 46', registered: '2025-12-12', subscribed: true },
  { customer_id: 'C010', name: 'Руслан Ж.', city: 'Астана', phone: '+7 701 555 10 58', registered: '2026-04-01', subscribed: false },
  { customer_id: 'C011', name: 'Асель Б.', city: 'Алматы', phone: '+7 776 555 11 90', registered: '2026-10-03', subscribed: false },
];

export const products = [
  { product_id: 'P01', product: 'Наушники беспроводные', category: 'Электроника', price: 39900 },
  { product_id: 'P02', product: 'Чехол для телефона', category: 'Электроника', price: 9000 },
  { product_id: 'P03', product: 'Книга «Основы анализа»', category: 'Книги', price: 3100 },
  { product_id: 'P04', product: 'Футболка', category: 'Одежда', price: 4500 },
  { product_id: 'P05', product: 'Худи', category: 'Одежда', price: 9500 },
  { product_id: 'P06', product: 'Смартфон', category: 'Электроника', price: 119000 },
  { product_id: 'P07', product: 'Зарядное устройство', category: 'Электроника', price: 4000 },
  { product_id: 'P08', product: 'Плед', category: 'Дом', price: 14900 },
  { product_id: 'P09', product: 'Подушка', category: 'Дом', price: 4900 },
  { product_id: 'P10', product: 'Книга «Город и люди»', category: 'Книги', price: 5400 },
  { product_id: 'P11', product: 'Книга «Карта степи»', category: 'Книги', price: 4400 },
  { product_id: 'P12', product: 'Куртка', category: 'Одежда', price: 31400 },
  { product_id: 'P13', product: 'Кружка', category: 'Дом', price: 2500 },
  { product_id: 'P14', product: 'Свеча', category: 'Дом', price: 2400 },
  { product_id: 'P15', product: 'Колонка', category: 'Электроника', price: 76500 },
  { product_id: 'P16', product: 'Настольная лампа', category: 'Дом', price: 11000 },
];

/** Те же 10 заказов, что в уроке WHERE, плюс номер клиента. */
export const orders = [
  { order_id: 1001, customer_id: 'C001', customer: 'Айгерим С.', city: 'Алматы', category: 'Электроника', amount: 48900, status: 'Доставлен', order_date: '2026-11-02' },
  { order_id: 1002, customer_id: 'C002', customer: 'Даниил К.', city: 'Астана', category: 'Книги', amount: 6200, status: 'Доставлен', order_date: '2026-11-03' },
  { order_id: 1003, customer_id: 'C003', customer: 'Мария П.', city: 'Шымкент', category: 'Одежда', amount: 18500, status: 'В пути', order_date: '2026-11-05' },
  { order_id: 1004, customer_id: 'C004', customer: 'Ержан Т.', city: 'Астана', category: 'Электроника', amount: 132000, status: 'Отменён', order_date: '2026-11-06' },
  { order_id: 1005, customer_id: 'C005', customer: 'Ольга Н.', city: 'Алматы', category: 'Дом', amount: 24700, status: 'Доставлен', order_date: '2026-11-08' },
  { order_id: 1006, customer_id: 'C006', customer: 'Тимур А.', city: 'Караганда', category: 'Книги', amount: 9800, status: 'В пути', order_date: '2026-11-09' },
  { order_id: 1007, customer_id: 'C007', customer: 'Асель Б.', city: 'Астана', category: 'Одежда', amount: 31400, status: 'Доставлен', order_date: '2026-11-11' },
  { order_id: 1008, customer_id: 'C008', customer: 'Игорь Л.', city: 'Алматы', category: 'Дом', amount: 12300, status: 'Отменён', order_date: '2026-11-12' },
  { order_id: 1009, customer_id: 'C009', customer: 'Дана М.', city: 'Шымкент', category: 'Электроника', amount: 76500, status: 'Доставлен', order_date: '2026-11-14' },
  { order_id: 1010, customer_id: 'C010', customer: 'Руслан Ж.', city: 'Астана', category: 'Дом', amount: 15900, status: 'В пути', order_date: '2026-11-15' },
];

/** Повторные заказы второй половины месяца — нужны, чтобы показать «один клиент — много заказов». */
export const ordersLate = [
  { order_id: 1011, customer_id: 'C001', customer: 'Айгерим С.', city: 'Алматы', category: 'Книги', amount: 8500, status: 'Доставлен', order_date: '2026-11-18' },
  { order_id: 1012, customer_id: 'C007', customer: 'Асель Б.', city: 'Астана', category: 'Дом', amount: 19800, status: 'Доставлен', order_date: '2026-11-21' },
  { order_id: 1013, customer_id: 'C001', customer: 'Айгерим С.', city: 'Алматы', category: 'Одежда', amount: 9500, status: 'В пути', order_date: '2026-11-25' },
  { order_id: 1014, customer_id: 'C011', customer: 'Асель Б.', city: 'Алматы', category: 'Электроника', amount: 9000, status: 'В пути', order_date: '2026-11-27' },
];

/** Позиции заказов 1001–1010: одна строка — один товар в заказе. Суммы сходятся с orders.amount. */
export const orderItems = [
  { item_id: 1, order_id: 1001, product_id: 'P01', qty: 1, price: 39900 },
  { item_id: 2, order_id: 1001, product_id: 'P02', qty: 1, price: 9000 },
  { item_id: 3, order_id: 1002, product_id: 'P03', qty: 2, price: 3100 },
  { item_id: 4, order_id: 1003, product_id: 'P04', qty: 2, price: 4500 },
  { item_id: 5, order_id: 1003, product_id: 'P05', qty: 1, price: 9500 },
  { item_id: 6, order_id: 1004, product_id: 'P06', qty: 1, price: 119000 },
  { item_id: 7, order_id: 1004, product_id: 'P02', qty: 1, price: 9000 },
  { item_id: 8, order_id: 1004, product_id: 'P07', qty: 1, price: 4000 },
  { item_id: 9, order_id: 1005, product_id: 'P08', qty: 1, price: 14900 },
  { item_id: 10, order_id: 1005, product_id: 'P09', qty: 2, price: 4900 },
  { item_id: 11, order_id: 1006, product_id: 'P10', qty: 1, price: 5400 },
  { item_id: 12, order_id: 1006, product_id: 'P11', qty: 1, price: 4400 },
  { item_id: 13, order_id: 1007, product_id: 'P12', qty: 1, price: 31400 },
  { item_id: 14, order_id: 1008, product_id: 'P13', qty: 3, price: 2500 },
  { item_id: 15, order_id: 1008, product_id: 'P14', qty: 2, price: 2400 },
  { item_id: 16, order_id: 1009, product_id: 'P15', qty: 1, price: 76500 },
  { item_id: 17, order_id: 1010, product_id: 'P16', qty: 1, price: 11000 },
  { item_id: 18, order_id: 1010, product_id: 'P09', qty: 1, price: 4900 },
];

export const ORDER_COLS: Col[] = [
  { k: 'order_id', ru: 'номер', t: 'num', d: 'уникальный номер заказа.' },
  { k: 'customer', ru: 'клиент', t: 'text', d: 'имя покупателя.' },
  { k: 'city', ru: 'город', t: 'text', d: 'город доставки.' },
  { k: 'category', ru: 'категория', t: 'text', d: 'раздел каталога.' },
  { k: 'amount', ru: 'сумма, ₸', t: 'num', d: 'сумма заказа в тенге.' },
  { k: 'status', ru: 'статус', t: 'text', d: 'Доставлен, В пути или Отменён.' },
  { k: 'order_date', ru: 'дата', t: 'date', d: 'дата оформления заказа.' },
];

/** Самопроверка данных при сборке: суммы позиций должны совпадать с суммами заказов. */
for (const o of orders) {
  const s = orderItems.filter((i) => i.order_id === o.order_id).reduce((a, i) => a + i.qty * i.price, 0);
  if (s !== o.amount) throw new Error(`shop.ts: позиции заказа ${o.order_id} дают ${s}, а amount = ${o.amount}`);
}
for (const i of orderItems) {
  const p = products.find((x) => x.product_id === i.product_id)!;
  if (p.price !== i.price) throw new Error(`shop.ts: цена позиции ${i.item_id} не совпадает с ценой товара ${p.product_id}`);
}

/** Себестоимость единицы товара (закупка), ₸ — вымышленная. Используется с урока D3 (маржинальность). */
export const costs = [
  { product_id: 'P01', unit_cost: 24000 }, { product_id: 'P02', unit_cost: 3600 }, { product_id: 'P03', unit_cost: 2100 }, { product_id: 'P04', unit_cost: 1800 },
  { product_id: 'P05', unit_cost: 4300 }, { product_id: 'P06', unit_cost: 101000 }, { product_id: 'P07', unit_cost: 1900 }, { product_id: 'P08', unit_cost: 7400 },
  { product_id: 'P09', unit_cost: 2200 }, { product_id: 'P10', unit_cost: 3700 }, { product_id: 'P11', unit_cost: 3000 }, { product_id: 'P12', unit_cost: 15700 },
  { product_id: 'P13', unit_cost: 1000 }, { product_id: 'P14', unit_cost: 900 }, { product_id: 'P15', unit_cost: 58000 }, { product_id: 'P16', unit_cost: 5800 },
];
