// Общий тест SQL-уроков: демонстрации, задания (неверно → разбор, верно), проверка, прохождение.
// Сценарии уроков описаны в SPEC ниже. Запуск: node tools/test-sql-lessons.mjs 3.4 3.5
import { chromium } from 'playwright-core';
const BASE = process.env.BASE || 'http://localhost:4321';
const SPEC = {
  '3.4': { demos: ['d1', 'd2', 'd3'], tasks: [
    [["SELECT order_id, city FROM orders WHERE city = 'Шымкент' AND city = 'Караганда'", ''], ["SELECT order_id, city FROM orders WHERE city IN ('Шымкент', 'Караганда')", 'Верно']],
    [['SELECT order_id, amount FROM orders WHERE amount BETWEEN 30000 AND 10000', 'меньшая граница'], ['SELECT order_id, amount FROM orders WHERE amount BETWEEN 10000 AND 30000', 'Верно']],
    [["SELECT customer FROM orders WHERE customer LIKE 'Д'", 'Без %'], ["SELECT customer FROM orders WHERE customer LIKE 'Д%'", 'Верно']],
  ], quiz: [1, 0, 1, 1] },
  '3.5': { demos: ['d1', 'd2', 'd3'], tasks: [
    [['SELECT order_id, city FROM orders_dec WHERE promo_code = NULL', 'IS NULL'], ['SELECT order_id, city FROM orders_dec WHERE promo_code IS NULL', 'Верно']],
    [['SELECT order_id, amount FROM orders_dec WHERE delivery_days = 0', 'Ноль'], ['SELECT order_id, amount FROM orders_dec WHERE delivery_days IS NULL', 'Верно']],
    [['SELECT order_id, rating FROM orders_dec WHERE rating <> 5', 'OR rating IS NULL'], ['SELECT order_id, rating FROM orders_dec WHERE rating <> 5 OR rating IS NULL', 'Верно']],
  ], quiz: [1, 1, 1, 1] },
};
Object.assign(SPEC, {
  '3.6': { demos: ['d1', 'd2', 'd3'], tasks: [
    [['SELECT order_id, order_date FROM orders ORDER BY order_date', 'DESC'], ['SELECT order_id, order_date FROM orders ORDER BY order_date DESC', 'Верно']],
    [['SELECT order_id, amount FROM orders LIMIT 3', 'без ORDER BY'], ['SELECT order_id, amount FROM orders ORDER BY amount DESC LIMIT 3', 'Верно']],
    [['SELECT category FROM orders ORDER BY category', 'DISTINCT'], ['SELECT DISTINCT category FROM orders ORDER BY category', 'Верно']],
  ], quiz: [2, 1, 1, 2] },
  '3.7': { demos: ['d1', 'd2', 'd3'], tasks: [
    [['SELECT order_id, amount, amount * 0.9 FROM orders', 'AS discounted'], ['SELECT order_id, amount, amount - amount * 0.1 AS discounted FROM orders', 'Верно']],
    [['SELECT order_id, ROUND(amount / 1000, 1) AS amount_k FROM orders', '1000.0'], ['SELECT order_id, ROUND(amount / 1000.0, 1) AS amount_k FROM orders', 'Верно']],
    [["SELECT order_id, city || ' — ' || status AS label FROM orders", 'Верно']],
  ], quiz: [1, 1, 1, 1] },
  '3.8': { demos: ['d1', 'd2', 'd3'], tasks: [
    [["SELECT order_id, amount, CASE WHEN amount >= 10000 THEN 'средний' WHEN amount >= 30000 THEN 'крупный' ELSE 'малый' END AS size FROM orders", 'порядок'], ["SELECT order_id, amount, CASE WHEN amount < 10000 THEN 'малый' WHEN amount < 30000 THEN 'средний' ELSE 'крупный' END AS size FROM orders", 'Верно']],
    [["SELECT order_id, city, CASE WHEN city = 'Астана' THEN 'столица' WHEN city IN ('Алматы', 'Шымкент') THEN 'мегаполис' ELSE 'регион' END AS region FROM orders", 'Верно']],
    [["SELECT order_id, status, CASE WHEN status = 'Отменён' THEN '1' ELSE '0' END AS is_cancelled FROM orders", 'числом'], ["SELECT order_id, status, CASE WHEN status = 'Отменён' THEN 1 ELSE 0 END AS is_cancelled FROM orders", 'Верно']],
  ], quiz: [2, 1, 1, 0] },
  '3.9': { demos: ['d1', 'd2', 'd3'], tasks: [
    [['SELECT SUM(amount) AS revenue FROM orders', 'включая отменённые'], ["SELECT SUM(amount) AS revenue FROM orders WHERE status <> 'Отменён'", 'Верно']],
    [["SELECT ROUND(AVG(amount)) AS avg_check FROM orders WHERE status = 'Доставлен'", 'Верно']],
    [['SELECT COUNT(*) AS rated FROM orders_dec', 'COUNT(rating)'], ['SELECT COUNT(rating) AS rated FROM orders_dec', 'Верно']],
  ], quiz: [1, 0, 1, 1] },
  '3.10': { demos: ['d1', 'd2', 'd3'], tasks: [
    [['SELECT city, customer, SUM(amount) AS revenue FROM orders GROUP BY city', 'GROUP BY'], ["SELECT city, SUM(amount) AS revenue FROM orders GROUP BY city ORDER BY revenue DESC", 'отменённый'], ["SELECT city, SUM(amount) AS revenue FROM orders WHERE status <> 'Отменён' GROUP BY city ORDER BY revenue DESC", 'Верно']],
    [['SELECT category, COUNT(*) AS orders_count FROM orders GROUP BY category', 'Верно']],
    [['SELECT product_id, COUNT(*) AS units FROM order_items GROUP BY product_id', 'штуки'], ['SELECT product_id, SUM(qty) AS units FROM order_items GROUP BY product_id', 'Верно']],
  ], quiz: [1, 1, 0, 2] },
  '3.11': { demos: ['d2', 'd3'], goalOffset: 2, tasks: [
    [['SELECT city, SUM(amount) AS revenue FROM orders GROUP BY city HAVING SUM(amount) > 60000', 'Астана'], ["SELECT city, SUM(amount) AS revenue FROM orders WHERE status <> 'Отменён' GROUP BY city HAVING SUM(amount) > 60000", 'Верно']],
    [['SELECT category, COUNT(*) AS orders_count FROM orders GROUP BY category HAVING COUNT(*) >= 3', 'Верно']],
    [['SELECT category, SUM(amount) AS revenue FROM orders GROUP BY category ORDER BY revenue DESC LIMIT 1', 'отменённый'], ["SELECT category, SUM(amount) AS revenue FROM orders WHERE status <> 'Отменён' GROUP BY category ORDER BY revenue DESC LIMIT 1", 'Верно']],
  ], quiz: [1, 1, 1, 1], pre: async (p, K) => { for (let i = 0; i < 7; i++) { await p.click(`#pipe [data-i="${i}"]`); await p.waitForTimeout(120); } } },
  '3.12': { demos: ['d1', 'd2', 'd3'], tasks: [
    [["SELECT DATE_TRUNC('week', order_date) AS week, SUM(amount) AS revenue FROM orders GROUP BY week ORDER BY week", 'отменённые'], ["SELECT DATE_TRUNC('week', order_date) AS week, SUM(amount) AS revenue FROM orders WHERE status <> 'Отменён' GROUP BY week ORDER BY week", 'Верно']],
    [['SELECT EXTRACT(DOW FROM order_date) AS dow, COUNT(*) AS orders_count FROM orders GROUP BY dow ORDER BY dow', 'ISODOW'], ['SELECT EXTRACT(ISODOW FROM order_date) AS dow, COUNT(*) AS orders_count FROM orders GROUP BY dow ORDER BY dow', 'Верно']],
    [["SELECT order_id, order_date FROM orders WHERE order_date >= '2026-11-09' AND order_date < '2026-11-15'", 'потерян'], ["SELECT order_id, order_date FROM orders WHERE order_date >= '2026-11-09' AND order_date < '2026-11-16'", 'Верно']],
  ], quiz: [2, 1, 2, 2] },
  '4.1': { demos: ['d1', 'd2', 'd3'], tasks: [
    [['SELECT o.order_id, o.amount, c.registered FROM orders AS o JOIN customers AS c ON 1 = 1', 'ON'], ['SELECT order_id, amount, registered FROM orders JOIN customers ON customers.customer_id = orders.customer_id', 'Верно']],
    [['SELECT p.product, COUNT(*) AS units FROM order_items AS i JOIN products AS p ON p.product_id = i.product_id GROUP BY p.product', 'SUM(i.qty)'], ['SELECT p.product, SUM(i.qty) AS units FROM order_items AS i JOIN products AS p ON p.product_id = i.product_id GROUP BY p.product', 'Верно']],
    [["SELECT i.order_id, product, qty FROM order_items i JOIN products p ON p.product_id = i.product_id JOIN orders o ON o.order_id = i.order_id WHERE status = 'Отменён'", 'Верно']],
  ], quiz: [1, 1, 1, 1] },
  '4.2': { demos: ['d1', 'd2', 'd3'], tasks: [
    [['SELECT c.customer_id, c.name FROM customers AS c JOIN orders AS o ON o.customer_id = c.customer_id WHERE o.order_id IS NULL', 'LEFT JOIN'], ['SELECT c.customer_id, c.name FROM customers AS c LEFT JOIN orders AS o ON o.customer_id = c.customer_id WHERE o.order_id IS NULL', 'Верно']],
    [['SELECT c.customer_id, COUNT(*) AS orders_count FROM customers AS c LEFT JOIN orders AS o ON o.customer_id = c.customer_id GROUP BY c.customer_id', 'COUNT(o.order_id)'], ['SELECT c.customer_id, COUNT(o.order_id) AS orders_count FROM customers AS c LEFT JOIN orders AS o ON o.customer_id = c.customer_id GROUP BY c.customer_id', 'Верно']],
    [["SELECT p.product FROM products AS p LEFT JOIN order_items AS i ON i.product_id = p.product_id LEFT JOIN orders AS o ON o.order_id = i.order_id AND o.status <> 'Отменён' WHERE o.order_id IS NULL", 'Чехол'], ["SELECT p.product FROM products AS p LEFT JOIN order_items AS i ON i.product_id = p.product_id LEFT JOIN orders AS o ON o.order_id = i.order_id WHERE o.status <> 'Отменён' GROUP BY p.product HAVING COUNT(o.order_id) = 0", 'Пусто'], ["SELECT p.product FROM products AS p LEFT JOIN order_items AS i ON i.product_id = p.product_id LEFT JOIN orders AS o ON o.order_id = i.order_id AND o.status <> 'Отменён' GROUP BY p.product HAVING COUNT(o.order_id) = 0", 'Верно']],
  ], quiz: [1, 1, 1, 1] },
  '4.3': { demos: ['d1', 'd2', 'd3'], tasks: [
    [["SELECT COUNT(*) AS orders_count FROM order_items AS i JOIN products AS p ON p.product_id = i.product_id WHERE p.category = 'Электроника'", 'DISTINCT'], ["SELECT COUNT(DISTINCT i.order_id) AS orders_count FROM order_items AS i JOIN products AS p ON p.product_id = i.product_id WHERE p.category = 'Электроника'", 'Верно']],
    [['SELECT o.city, ROUND(AVG(o.amount)) AS avg_check FROM orders AS o JOIN order_items AS i ON i.order_id = o.order_id GROUP BY o.city', 'трижды'], ['SELECT city, ROUND(AVG(amount)) AS avg_check FROM orders GROUP BY city', 'Верно']],
    [["SELECT COUNT(DISTINCT i.order_id) AS orders_count, SUM(i.qty) AS units FROM order_items AS i JOIN products AS p ON p.product_id = i.product_id WHERE p.category = 'Дом'", 'Верно']],
  ], quiz: [1, 1, 2, 1] },
  '4.4': { demos: ['d1', 'd2', 'd3'], tasks: [
    [['SELECT order_id, customer_id, amount FROM orders', 'одна таблица'], ['SELECT order_id, customer_id, amount FROM orders UNION ALL SELECT order_id, customer_id, amount FROM orders_late', 'Верно']],
    [['SELECT city FROM orders UNION ALL SELECT city FROM orders_late', 'без ALL'], ['SELECT city FROM orders UNION SELECT city FROM orders_late', 'Верно']],
    [["SELECT '01-15' AS half, SUM(amount) AS revenue FROM orders UNION ALL SELECT '16-30', SUM(amount) FROM orders_late", 'каждой части'], ["SELECT '01-15' AS half, SUM(amount) AS revenue FROM orders WHERE status <> 'Отменён' UNION ALL SELECT '16-30', SUM(amount) FROM orders_late WHERE status <> 'Отменён'", 'Верно']],
  ], quiz: [1, 0, 1, 1] },
  '4.5': { demos: ['d1', 'd2', 'd3'], tasks: [
    [['SELECT order_id, amount FROM orders WHERE amount > 37620', 'зашито'], ['SELECT order_id, amount FROM orders WHERE amount > (SELECT AVG(amount) FROM orders)', 'Верно']],
    [["SELECT o.customer_id, o.customer FROM orders o JOIN order_items i ON i.order_id = o.order_id JOIN products p ON p.product_id = i.product_id WHERE p.category = 'Книги'", 'размножил'], ["SELECT customer_id, customer FROM orders WHERE order_id IN (SELECT i.order_id FROM order_items AS i JOIN products AS p ON p.product_id = i.product_id WHERE p.category = 'Книги')", 'Верно']],
    [["SELECT city, SUM(amount) AS revenue, ROUND(100 * SUM(amount) / (SELECT SUM(amount) FROM orders WHERE status <> 'Отменён'), 1) AS share_pct FROM orders WHERE status <> 'Отменён' GROUP BY city", 'целые'], ["SELECT city, SUM(amount) AS revenue, ROUND(100.0 * SUM(amount) / (SELECT SUM(amount) FROM orders), 1) AS share_pct FROM orders WHERE status <> 'Отменён' GROUP BY city", '25,3'], ["SELECT city, SUM(amount) AS revenue, ROUND(100.0 * SUM(amount) / (SELECT SUM(amount) FROM orders WHERE status <> 'Отменён'), 1) AS share_pct FROM orders WHERE status <> 'Отменён' GROUP BY city", 'Верно']],
  ], quiz: [1, 1, 1, 1] },
  '4.6': { demos: ['d1', 'd2', 'd3'], tasks: [
    [["WITH city_rev AS (SELECT city, SUM(amount) AS revenue FROM orders WHERE status <> 'Отменён' GROUP BY city) SELECT city, revenue FROM city_rev WHERE revenue > (SELECT AVG(amount) FROM orders)", '57 975'], ["WITH city_rev AS (SELECT city, SUM(amount) AS revenue FROM orders WHERE status <> 'Отменён' GROUP BY city) SELECT city, revenue FROM city_rev WHERE revenue > (SELECT AVG(revenue) FROM city_rev)", 'Верно']],
    [['SELECT customer_id, COUNT(*) AS orders_count, SUM(amount) AS total FROM orders GROUP BY customer_id HAVING COUNT(*) > 1', 'одна таблица'], ['WITH month AS (SELECT customer_id, amount FROM orders UNION ALL SELECT customer_id, amount FROM orders_late) SELECT customer_id, COUNT(*) AS orders_count, SUM(amount) AS total FROM month GROUP BY customer_id HAVING COUNT(*) > 1', 'Верно']],
    [["WITH month AS (SELECT customer_id, amount FROM orders UNION ALL SELECT customer_id, amount FROM orders_late), per_customer AS (SELECT customer_id, COUNT(*) AS orders_count, SUM(amount) AS total FROM month GROUP BY customer_id) SELECT CASE WHEN orders_count > 1 THEN 'повторный' ELSE 'разовый' END AS segment, COUNT(*) AS customers, SUM(total) AS revenue FROM per_customer GROUP BY segment", 'C004'], ["WITH month AS (SELECT customer_id, amount FROM orders WHERE status <> 'Отменён' UNION ALL SELECT customer_id, amount FROM orders_late WHERE status <> 'Отменён'), per_customer AS (SELECT customer_id, COUNT(*) AS orders_count, SUM(amount) AS total FROM month GROUP BY customer_id) SELECT CASE WHEN orders_count > 1 THEN 'повторный' ELSE 'разовый' END AS segment, COUNT(*) AS customers, SUM(total) AS revenue FROM per_customer GROUP BY segment", 'Верно']],
  ], quiz: [1, 1, 1, 1] },
  '4.7': { demos: ['d1', 'd2', 'd3'], tasks: [
    [['SELECT city, order_id, order_date, ROW_NUMBER() OVER (ORDER BY order_date) AS n FROM orders', 'PARTITION BY'], ['SELECT city, order_id, order_date, ROW_NUMBER() OVER (PARTITION BY city ORDER BY order_date) AS n FROM orders', 'Верно']],
    [['WITH r AS (SELECT category, order_id, amount, ROW_NUMBER() OVER (PARTITION BY category ORDER BY amount) AS rn FROM orders) SELECT category, order_id, amount FROM r WHERE rn = 1', 'DESC'], ['WITH r AS (SELECT category, order_id, amount, ROW_NUMBER() OVER (PARTITION BY category ORDER BY amount DESC) AS rn FROM orders) SELECT category, order_id, amount FROM r WHERE rn = 1', 'Верно']],
    [['WITH pr AS (SELECT p.category, p.product, SUM(i.qty * i.price) AS revenue FROM order_items AS i JOIN products AS p ON p.product_id = i.product_id GROUP BY p.category, p.product), r AS (SELECT category, product, revenue, ROW_NUMBER() OVER (PARTITION BY category ORDER BY revenue DESC) AS rn FROM pr) SELECT category, product, revenue FROM r WHERE rn <= 2', 'Смартфон'], ["WITH pr AS (SELECT p.category, p.product, SUM(i.qty * i.price) AS revenue FROM order_items AS i JOIN products AS p ON p.product_id = i.product_id JOIN orders AS o ON o.order_id = i.order_id WHERE o.status <> 'Отменён' GROUP BY p.category, p.product), r AS (SELECT category, product, revenue, ROW_NUMBER() OVER (PARTITION BY category ORDER BY revenue DESC) AS rn FROM pr) SELECT category, product, revenue FROM r WHERE rn <= 2", 'Верно']],
  ], quiz: [1, 2, 1, 1] },
  '4.8': { demos: ['d1', 'd2', 'd3'], tasks: [
    [['SELECT order_date, amount, SUM(amount) OVER () AS running_total FROM orders', 'нет ORDER BY'], ['SELECT order_date, amount, SUM(amount) OVER (ORDER BY order_date) AS running_total FROM orders', 'Верно']],
    [['SELECT city, order_date, amount, SUM(amount) OVER (ORDER BY order_date) AS city_running FROM orders', 'PARTITION BY'], ['SELECT city, order_date, amount, SUM(amount) OVER (PARTITION BY city ORDER BY order_date) AS city_running FROM orders', 'Верно']],
    [["WITH month AS (SELECT order_date, amount FROM orders WHERE status <> 'Отменён' UNION ALL SELECT order_date, amount FROM orders_late WHERE status <> 'Отменён') SELECT order_date, amount, ROUND(AVG(amount) OVER (ORDER BY order_date ROWS BETWEEN 3 PRECEDING AND CURRENT ROW)) AS avg3 FROM month", '2 PRECEDING'], ["WITH month AS (SELECT order_date, amount FROM orders WHERE status <> 'Отменён' UNION ALL SELECT order_date, amount FROM orders_late WHERE status <> 'Отменён') SELECT order_date, amount, ROUND(AVG(amount) OVER (ORDER BY order_date ROWS BETWEEN 2 PRECEDING AND CURRENT ROW)) AS avg3 FROM month", 'Верно']],
  ], quiz: [1, 1, 1, 1] },
  '4.9': { demos: ['d1', 'd2', 'd3'], tasks: [
    [['SELECT order_date, amount, LEAD(amount) OVER (ORDER BY order_date) AS prev_amount FROM orders', 'LAG'], ['SELECT order_date, amount, LAG(amount) OVER (ORDER BY order_date) AS prev_amount FROM orders', 'Верно']],
    [["WITH month AS (SELECT order_date, amount FROM orders UNION ALL SELECT order_date, amount FROM orders_late), weekly AS (SELECT DATE_TRUNC('week', order_date) AS week, SUM(amount) AS revenue FROM month GROUP BY week) SELECT week, revenue, LAG(revenue) OVER (ORDER BY week) AS prev_revenue, revenue - LAG(revenue) OVER (ORDER BY week) AS change FROM weekly", '230 300'], ["WITH month AS (SELECT order_date, amount FROM orders WHERE status <> 'Отменён' UNION ALL SELECT order_date, amount FROM orders_late WHERE status <> 'Отменён'), weekly AS (SELECT DATE_TRUNC('week', order_date) AS week, SUM(amount) AS revenue FROM month GROUP BY week) SELECT week, revenue, LAG(revenue) OVER (ORDER BY week) AS prev_revenue, revenue - LAG(revenue) OVER (ORDER BY week) AS change FROM weekly", 'Верно']],
    [['WITH month AS (SELECT customer_id, order_date FROM orders UNION ALL SELECT customer_id, order_date FROM orders_late), x AS (SELECT customer_id, order_date, LAG(order_date) OVER (ORDER BY order_date) AS prev_date FROM month) SELECT customer_id, order_date, prev_date FROM x WHERE prev_date IS NOT NULL', 'PARTITION BY'], ['WITH month AS (SELECT customer_id, order_date FROM orders UNION ALL SELECT customer_id, order_date FROM orders_late), x AS (SELECT customer_id, order_date, LAG(order_date) OVER (PARTITION BY customer_id ORDER BY order_date) AS prev_date FROM month) SELECT customer_id, order_date, prev_date FROM x WHERE prev_date IS NOT NULL', 'Верно']],
  ], quiz: [1, 0, 1, 1] },
  '9.1': { demos: ['d2'], goalOffset: 2, tasks: [
    [["SELECT COUNT(*) AS buyers FROM events WHERE event = 'purchase' AND event_date >= '2026-11-01' AND event_date < '2026-12-01'", 'покупки'], ["SELECT COUNT(DISTINCT user_id) AS buyers FROM events WHERE event = 'purchase' AND event_date >= '2026-11-01' AND event_date < '2026-12-01'", 'Верно']],
    [["SELECT SUM(amount) AS revenue FROM events WHERE event = 'purchase'", 'период'], ["SELECT SUM(amount) AS revenue FROM events WHERE event = 'purchase' AND event_date >= '2026-11-01' AND event_date < '2026-12-01'", 'Верно']],
  ], quiz: [1, 1, 1, 1], cls: [['cls', ['f', 'g', 'p', 'x', 's']], ['cls2', ['vague', 'ok', 'vague', 'ok']]] },
  '9.2': { demos: ['d2'], goalOffset: 2, tasks: [
    [["SELECT ROUND(AVG(amount)) AS avg_check FROM events WHERE event = 'purchase' AND event_date >= '2026-11-01' AND event_date < '2026-12-01'", 'Верно']],
    [["SELECT ROUND(COUNT(*) / COUNT(DISTINCT user_id), 2) AS per_buyer FROM events WHERE event = 'purchase' AND event_date >= '2026-11-01' AND event_date < '2026-12-01'", '1.0'], ["SELECT ROUND(1.0 * COUNT(*) / COUNT(DISTINCT user_id), 2) AS per_buyer FROM events WHERE event = 'purchase' AND event_date >= '2026-11-01' AND event_date < '2026-12-01'", 'Верно']],
  ], quiz: [1, 1, 1, 1], cls: [['cls', ['mkt', 'prod', 'assort']]], picks: [['pick', /меньше покупателей|29 дней|воронку/]] },
  '9.3': { demos: ['d1'], tasks: [
    [["SELECT ROUND(100.0 * SUM(CASE WHEN event = 'purchase' THEN 1 ELSE 0 END) / SUM(CASE WHEN event = 'add_to_cart' THEN 1 ELSE 0 END), 1) AS cart_to_purchase FROM events WHERE event_date >= '2026-11-01' AND event_date < '2026-12-01'", 'DISTINCT'], ["SELECT ROUND(100.0 * COUNT(DISTINCT CASE WHEN event = 'purchase' THEN user_id END) / COUNT(DISTINCT CASE WHEN event = 'add_to_cart' THEN user_id END), 1) AS cart_to_purchase FROM events WHERE event_date >= '2026-11-01' AND event_date < '2026-12-01'", 'Верно']],
    [["SELECT u.channel, ROUND(100.0 * COUNT(DISTINCT CASE WHEN e.event = 'purchase' THEN e.user_id END) / COUNT(DISTINCT CASE WHEN e.event = 'visit' THEN e.user_id END), 1) AS conv_pct FROM events AS e JOIN users AS u ON u.user_id = e.user_id WHERE e.event_date >= '2026-11-01' AND event_date < '2026-12-01' GROUP BY u.channel ORDER BY conv_pct DESC LIMIT 1", 'лучший'], ["SELECT u.channel, ROUND(100.0 * COUNT(DISTINCT CASE WHEN e.event = 'purchase' THEN e.user_id END) / COUNT(DISTINCT CASE WHEN e.event = 'visit' THEN e.user_id END), 1) AS conv_pct FROM events AS e JOIN users AS u ON u.user_id = e.user_id WHERE e.event_date >= '2026-11-01' AND event_date < '2026-12-01' GROUP BY u.channel ORDER BY conv_pct LIMIT 1", 'Верно']],
  ], quiz: [1, 1, 1, 1], cls: [['cls', ['p']]], picks: [['pick', /скрывает разброс|начать с пользователей/]], pre: async (p) => { await p.waitForSelector('#d3 .chips .chip'); await p.click('#d3 .chips .chip'); } },
  '9.4': { demos: ['d1', 'd2'], tasks: [
    [["SELECT COUNT(DISTINCT user_id) AS avg_dau FROM events WHERE event_date >= '2026-11-01' AND event_date < '2026-12-01'", 'MAU'], ["WITH d AS (SELECT event_date, COUNT(DISTINCT user_id) AS dau FROM events WHERE event_date >= '2026-11-01' AND event_date < '2026-12-01' GROUP BY event_date) SELECT ROUND(AVG(dau), 1) AS avg_dau FROM d", 'Верно']],
    [["SELECT DATE_TRUNC('week', event_date) AS week, COUNT(DISTINCT user_id) AS wau FROM events WHERE event_date >= '2026-11-02' AND event_date < '2026-11-30' GROUP BY week ORDER BY wau DESC LIMIT 1", 'Верно']],
  ], quiz: [1, 1, 1, 1], cls: [['cls', ['ok', 'low', 'ok']]] },
  '9.5': { demos: ['d2'], goalOffset: 2, tasks: [
    [["SELECT ROUND(100.0 * COUNT(DISTINCT CASE WHEN CAST((julianday(e.event_date) - julianday(u.signup_date)) / 7 AS INTEGER) = 1 THEN u.user_id END) / COUNT(DISTINCT u.user_id), 1) AS retention_w1 FROM users AS u JOIN events AS e ON e.user_id = u.user_id", 'Верно']],
    [["SELECT u.channel, ROUND(100.0 * COUNT(DISTINCT CASE WHEN CAST((julianday(e.event_date) - julianday(u.signup_date)) / 7 AS INTEGER) = 4 THEN u.user_id END) / COUNT(DISTINCT u.user_id), 1) AS retention_w4 FROM users AS u JOIN events AS e ON e.user_id = u.user_id GROUP BY u.channel ORDER BY retention_w4 LIMIT 1", 'DESC'], ["SELECT u.channel, ROUND(100.0 * COUNT(DISTINCT CASE WHEN CAST((julianday(e.event_date) - julianday(u.signup_date)) / 7 AS INTEGER) = 4 THEN u.user_id END) / COUNT(DISTINCT u.user_id), 1) AS retention_w4 FROM users AS u JOIN events AS e ON e.user_id = u.user_id GROUP BY u.channel ORDER BY retention_w4 DESC LIMIT 1", 'Верно']],
  ], quiz: [1, 1, 1, 1], cls: [['cls', ['c', 'w', 'r']]], picks: [['pick', /между неделей 0|похоже — 53|столбец/]] },
  '9.6': { demos: ['d2'], goalOffset: 2, tasks: [
    [['SELECT ROUND(1.0 * (SELECT SUM(spend) FROM marketing) / (SELECT COUNT(*) FROM users)) AS cac', 'Верно']],
    [["SELECT ROUND(1.0 * (SELECT SUM(amount) FROM events WHERE event = 'purchase') / (SELECT COUNT(DISTINCT user_id) FROM events WHERE event = 'purchase')) AS arpu", 'ARPPU'], ["SELECT ROUND(1.0 * (SELECT SUM(amount) FROM events WHERE event = 'purchase') / (SELECT COUNT(*) FROM users)) AS arpu", 'Верно']],
  ], quiz: [1, 1, 1, 1], cls: [['cls', ['cac', 'arpu', 'ltv']]], pre: async (p, K) => { await p.focus('#mR'); await K('ArrowRight'); await K('ArrowRight'); } },
  '9.8': { demos: ['d2'], goalOffset: 2, tasks: [
    [["SELECT COUNT(DISTINCT e.user_id) AS old_buyers FROM events AS e JOIN users AS u ON u.user_id = e.user_id WHERE e.event = 'purchase' AND e.event_date >= '2026-11-01' AND e.event_date < '2026-12-01'", 'регистрации'], ["SELECT COUNT(DISTINCT e.user_id) AS old_buyers FROM events AS e JOIN users AS u ON u.user_id = e.user_id WHERE e.event = 'purchase' AND e.event_date >= '2026-11-01' AND e.event_date < '2026-12-01' AND u.signup_date < '2026-11-01'", 'Верно']],
    [['SELECT substr(signup_date, 1, 7) AS month, COUNT(*) AS signups FROM users GROUP BY month', 'Верно']],
  ], quiz: [1, 1, 1, 1], pre: async (p) => { const keys = ['Проверить данные', 'Сравнить', 'Разложить', 'Разрезать', 'Найти события', 'Сформулировать']; for (let t = 0; t < keys.length; t++) { const items = await p.$$eval('#ord .ex-item .q', (x) => x.map((e) => e.textContent)); let pos = items.findIndex((x) => x.startsWith(keys[t])); while (pos > t) { await p.click(`#ord [data-mv="up"][data-p="${pos}"]`); pos--; } } await p.click('#ord [data-a="check"]'); await p.click('#d3 .chips .chip'); }, picks: [['pick', /почти целиком|Instagram — канал|гипотеза, её нужно/]] },
  '9.9': { demos: [], tasks: [
    [["SELECT ROUND(100.0 * COUNT(DISTINCT CASE WHEN event = 'purchase' THEN user_id END) / COUNT(DISTINCT CASE WHEN event = 'visit' THEN user_id END), 1) AS conv_pct FROM events WHERE event_date >= '2026-11-01' AND event_date < '2026-12-01'", 'Верно']],
    [["SELECT ROUND(100.0 * COUNT(DISTINCT CASE WHEN CAST((julianday(e.event_date) - julianday(u.signup_date)) / 7 AS INTEGER) = 1 THEN u.user_id END) / COUNT(DISTINCT u.user_id), 1) AS retention_w1 FROM users AS u JOIN events AS e ON e.user_id = u.user_id", 'Верно']],
    [["SELECT u.channel, ROUND(100.0 * COUNT(DISTINCT CASE WHEN e.event = 'purchase' THEN e.user_id END) / COUNT(DISTINCT CASE WHEN e.event = 'visit' THEN e.user_id END), 1) AS conv_pct FROM events AS e JOIN users AS u ON u.user_id = e.user_id WHERE e.event_date >= '2026-11-01' AND event_date < '2026-12-01' GROUP BY u.channel", 'Верно']],
  ], quiz: [1, 1, 1, 1], picks: [['pick', /Воронка ноября|Удержание по когортам|по каналам/]], pre: async (p, K) => { for (const [h, v] of [['colab', 31.9], ['n2', 59], ['n3', 16.9]]) { await p.fill(`#${h} input`, String(v)); await p.focus(`#${h} input`); await K('Enter'); } for (const c of await p.$$('#rub input')) await c.check(); await p.click('#showEx'); } },
  '11.4': { demos: ['d1'], tasks: [
    [["SELECT SUM(amount) AS revenue FROM (SELECT amount, status FROM orders UNION ALL SELECT amount, status FROM orders_late) AS nov WHERE status = 'Доставлен'", 'не тот'], ["SELECT SUM(amount) AS revenue FROM (SELECT amount, status FROM orders UNION ALL SELECT amount, status FROM orders_late) AS nov WHERE status <> 'Отменён'", 'Верно']],
    [["SELECT ROUND(100.0 * SUM(CASE WHEN status = 'Отменён' THEN 1 ELSE 0 END) / COUNT(*), 1) AS cancel_pct FROM (SELECT amount, status FROM orders UNION ALL SELECT amount, status FROM orders_late) AS nov", 'Верно']],
  ], quiz: [1, 1, 1, 1], cls: [['cls', ['def', 'src', 'filt', 'owner', 'upd', 'warn']]], picks: [['pick', /Ссылка на карточку|разных таблицах|решение финансов/]] },
  '11.7': { demos: ['d2'], goalOffset: 2, tasks: [
    [['SELECT o.city, SUM(o.amount) AS revenue FROM orders AS o JOIN order_items AS i ON i.order_id = o.order_id GROUP BY o.city', 'order_items'], ['SELECT city, SUM(amount) AS revenue FROM orders GROUP BY city', 'Верно']],
    [['SELECT (SELECT COUNT(*) FROM orders AS o JOIN order_items AS i ON i.order_id = o.order_id) AS joined_rows, (SELECT COUNT(*) FROM orders) AS orders_rows', 'Верно']],
  ], quiz: [1, 1, 1, 1], cls: [['cls', ['sum', 'rows', 'range', 'src', 'mag']]], picks: [['pick', /строк стало больше|втрое|больше 100|круглый/]] },
  '11.10': { demos: [], tasks: [
    [["SELECT COUNT(CASE WHEN status = 'Отменён' THEN 1 END) / COUNT(*) * 100 AS cancel_pct FROM orders", 'целочисленное'], ["SELECT ROUND(100.0 * COUNT(CASE WHEN status = 'Отменён' THEN 1 END) / COUNT(*), 1) AS cancel_pct FROM orders", 'Верно']],
    [["SELECT ROUND(AVG(amount)) AS avg_check FROM orders WHERE status <> 'отменён'", 'фильтр не исключил'], ["SELECT ROUND(AVG(amount)) AS avg_check FROM orders WHERE status <> 'Отменён'", 'Верно']],
  ], quiz: [1, 1, 1, 1], cls: [['cls', ['check', 'check', 'never', 'never', 'self', 'check']]], pre: async (p, K) => { await p.fill('#n1 input', '-51.3'); await p.focus('#n1 input'); await K('Enter'); await p.fill('#n1 input', '-33.9'); await p.focus('#n1 input'); await K('Enter'); const keys = ['Прочитать', 'Посчитать', 'Запустить на том', 'Проверить края', 'Запустить на полных']; for (let t = 0; t < keys.length; t++) { const items = await p.$$eval('#ord .ex-item .q', (x) => x.map((e) => e.textContent)); let pos = items.findIndex((x) => x.startsWith(keys[t])); while (pos > t) { await p.click(`#ord [data-mv="up"][data-p="${pos}"]`); pos--; } } await p.click('#ord [data-a="check"]'); } },
  '12.2': { demos: [], tasks: [
    [["SELECT category, SUM(amount) AS revenue FROM (SELECT customer_id, category, amount, status FROM orders UNION ALL SELECT customer_id, category, amount, status FROM orders_late) AS nov WHERE status <> 'Отменён' GROUP BY category ORDER BY revenue DESC", 'Верно']],
    [["SELECT customer_id FROM (SELECT customer_id, category, amount, status FROM orders UNION ALL SELECT customer_id, category, amount, status FROM orders_late) AS nov WHERE status <> 'Отменён' GROUP BY customer_id HAVING COUNT(*) >= 2", 'repeat_customers'], ["SELECT COUNT(*) AS repeat_customers FROM (SELECT customer_id FROM (SELECT customer_id, category, amount, status FROM orders UNION ALL SELECT customer_id, category, amount, status FROM orders_late) AS nov WHERE status <> 'Отменён' GROUP BY customer_id HAVING COUNT(*) >= 2) AS r", 'Верно']],
  ], quiz: [1, 1, 1], picks: [['pick', /4\.14|8\.11|Новый вопрос/]], cls: [['cls', ['sql', 'q', 'rep', 'root']]], pre: async (p) => { for (const c of await p.$$('#rub input')) await c.check(); await p.click('#showEx'); } },
  '12.4': { demos: [], tasks: [
    [["SELECT u.channel, ROUND(100.0 * COUNT(DISTINCT e.user_id) / COUNT(DISTINCT u.user_id), 1) AS buyer_pct FROM users AS u LEFT JOIN events AS e ON e.user_id = u.user_id WHERE e.event = 'purchase' GROUP BY u.channel", '100%'], ["SELECT u.channel, ROUND(100.0 * COUNT(DISTINCT e.user_id) / COUNT(DISTINCT u.user_id), 1) AS buyer_pct FROM users AS u LEFT JOIN events AS e ON e.user_id = u.user_id AND e.event = 'purchase' GROUP BY u.channel", 'Верно']],
    [["WITH m AS (SELECT user_id, channel, signup_date FROM users WHERE signup_date <= '2026-10-31'), r AS (SELECT m.channel, COUNT(DISTINCT m.user_id) AS users, SUM(CASE WHEN e.event = 'purchase' AND julianday(e.event_date) - julianday(m.signup_date) < 30 THEN e.amount ELSE 0 END) AS revenue FROM m LEFT JOIN events AS e ON e.user_id = m.user_id GROUP BY m.channel), c AS (SELECT u.channel, 1.0 * COALESCE(SUM(s.spend), 0) / (SELECT COUNT(*) FROM users AS x WHERE x.channel = u.channel) AS cac FROM (SELECT DISTINCT channel FROM users) AS u LEFT JOIN marketing AS s ON s.channel = u.channel GROUP BY u.channel) SELECT r.channel, ROUND(1.0 * r.revenue / r.users * 0.3 - c.cac) AS profit_30d FROM r JOIN c ON c.channel = r.channel", 'Верно']],
  ], quiz: [1, 1, 1], picks: [['pick', /Referral окупает|перенести часть|условной марже/]], pre: async (p) => { const keys = ['Рекомендация', 'Воронка', 'Удержание', 'Каналы', 'Ограничения', 'Приложение']; for (let t = 0; t < keys.length; t++) { const items = await p.$$eval('#ord .ex-item .q', (x) => x.map((e) => e.textContent)); let pos = items.findIndex((x) => x.startsWith(keys[t])); while (pos > t) { await p.click(`#ord [data-mv="up"][data-p="${pos}"]`); pos--; } } await p.click('#ord [data-a="check"]'); for (const c of await p.$$('#rub input')) await c.check(); } },
  '12.7': { demos: [], tasks: [
    [['SELECT MAX(amount) AS second_max FROM orders', 'максимум'], ['SELECT DISTINCT amount AS second_max FROM orders ORDER BY amount DESC LIMIT 1 OFFSET 1', 'Верно']],
    [['SELECT o.order_id, o.amount FROM (SELECT order_id, amount FROM orders UNION ALL SELECT order_id, amount FROM orders_late) AS o LEFT JOIN order_items AS i ON i.order_id = o.order_id', 'слишком много'], ['SELECT o.order_id, o.amount FROM (SELECT order_id, amount FROM orders UNION ALL SELECT order_id, amount FROM orders_late) AS o WHERE NOT EXISTS (SELECT 1 FROM order_items AS i WHERE i.order_id = o.order_id)', 'Верно']],
    [['SELECT city, order_id, amount FROM (SELECT city, order_id, amount, ROW_NUMBER() OVER (PARTITION BY city ORDER BY amount DESC) AS rn FROM orders) AS t WHERE rn = 1', 'Верно']],
  ], quiz: [1, 1, 1], picks: [['pick', /WHERE фильтрует|LEFT JOIN сохраняет|ROW_NUMBER, RANK/]], cls: [['cls', ['good', 'bad', 'good', 'bad']]], pre: async (p) => { const keys = ['Уточнить', 'Проговорить', 'Написать', 'Проверить', 'Обсудить']; for (let t = 0; t < keys.length; t++) { const items = await p.$$eval('#ord .ex-item .q', (x) => x.map((e) => e.textContent)); let pos = items.findIndex((x) => x.startsWith(keys[t])); while (pos > t) { await p.click(`#ord [data-mv="up"][data-p="${pos}"]`); pos--; } } await p.click('#ord [data-a="check"]'); } },
  '12.9': { demos: [], tasks: [
    [["SELECT city, SUM(amount) AS revenue FROM (SELECT customer_id, city, amount, status FROM orders UNION ALL SELECT customer_id, city, amount, status FROM orders_late) AS nov WHERE status <> 'Отменён' GROUP BY city ORDER BY revenue DESC", 'Верно']],
    [["SELECT ROUND(100.0 * SUM(CASE WHEN n >= 2 THEN 1 ELSE 0 END) / COUNT(*), 1) AS repeat_pct FROM (SELECT customer_id, COUNT(*) AS n FROM (SELECT customer_id, city, amount, status FROM orders UNION ALL SELECT customer_id, city, amount, status FROM orders_late) AS nov WHERE status <> 'Отменён' GROUP BY customer_id) AS c", 'Верно']],
  ], quiz: [1, 1, 1], picks: [['pick', /Выписать|неясно|Сначала посмотреть/]], cls: [['cls', ['write', 'write', 'write', 'no', 'write']]], pre: async (p) => { const keys = ['Короткое', 'Рекомендации', 'Допущения', 'Подробный', 'Приложение']; for (let t = 0; t < keys.length; t++) { const items = await p.$$eval('#ord .ex-item .q', (x) => x.map((e) => e.textContent)); let pos = items.findIndex((x) => x.startsWith(keys[t])); while (pos > t) { await p.click(`#ord [data-mv="up"][data-p="${pos}"]`); pos--; } } await p.click('#ord [data-a="check"]'); for (const c of await p.$$('#rub input')) await c.check(); } },
});
const which = process.argv.slice(2);
const b = await chromium.launch({ executablePath: 'C:/Program Files/Google/Chrome/Application/chrome.exe' });
const log = []; const ok = (n, c, x = '') => log.push(`${c ? 'OK  ' : 'FAIL'} ${n}${x ? ' — ' + x.replace(/\s+/g, ' ').slice(0, 140) : ''}`);
for (const id of which) {
  const s = SPEC[id]; const p = await b.newPage({ viewport: { width: 1280, height: 900 } });
  const errs = []; p.on('pageerror', (e) => errs.push(e.message));
  const K = async (k, n = 1) => { for (let i = 0; i < n; i++) await p.keyboard.press(k); };
  const txt = (q) => p.innerText(q).catch(() => '');
  await p.goto(`${BASE}/learn/${id.replace('.', '-')}/`);
  await p.waitForSelector(s.demos.length ? `#${s.demos[0]} table` : '#tasks textarea', { timeout: 20000 });
  if (!s.demos.length) await p.waitForTimeout(2000); // база загружается в фоне
  if (s.pre) await s.pre(p, K);
  for (const [di, d] of s.demos.entries()) {
    const chips = await p.$$(`#${d} .chips .chip`);
    for (let i = 0; i < chips.length; i++) { await p.focus(`#${d} .chips .chip >> nth=${i}`); await K('Enter'); await p.waitForTimeout(150); }
    ok(`${id} демо ${di + 1}`, await p.$eval(`#g${di + 1 + (s.goalOffset ? s.goalOffset - 1 : 0)}`, (g) => g.classList.contains('ok')), await txt(`#${d} .say`));
  }
  for (const [ti, steps] of s.tasks.entries()) {
    await p.click(`#tasks [data-t="${ti}"]`);
    for (const [q, expect] of steps) {
      await p.fill('#tasks textarea', q); await p.focus('#tasks textarea'); await K('Control+Enter'); await p.waitForTimeout(250);
      const out = await txt('#tasks .out');
      ok(`${id} задание ${ti + 1}: ${expect || 'неверно'}`, expect ? out.includes(expect) : !out.includes('Верно'), out);
    }
  }
  for (const [host, re] of s.picks ?? []) {
    for (const it of await p.$$(`#${host} .ex-item`)) { const q = await it.innerText(); if (re.test(q)) await (await it.$('input')).check(); }
    await p.click(`#${host} [data-a="check"]`); ok(`${id} выбор #${host}`, (await txt(`#${host} .out`)).includes('Верно'), await txt(`#${host} .out`));
  }
  for (const [host, vals] of s.cls ?? []) {
    const sels = await p.$$(`#${host} select`); for (const [i, v] of vals.entries()) await sels[i].selectOption(v);
    await p.click(`#${host} [data-a="check"]`); ok(`${id} классификация #${host}`, (await txt(`#${host} .out`)).includes('Верно'), await txt(`#${host} .out`));
  }
  for (const a of s.quiz) { await p.focus('#quiz .opt[tabindex="0"]'); if (a === 0) await K('Space'); else await K('ArrowDown', a); await K('Tab'); await K('Enter'); await K('Enter'); }
  ok(`${id} урок пройден`, (await txt('#finishHead')) === 'Урок пройден', `целей ${await p.$$eval('.goal.ok', (x) => x.length)}`);
  if (errs.length) ok(`${id} ошибки страницы`, false, errs.join(' | '));
  await p.close();
}
console.log(log.join('\n'));
await b.close();
