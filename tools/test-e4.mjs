// Урок E4: свойства качества, три SQL-теста, ложная тревога (демо + числа), правила, урок пройден, Tab, телефон.
import { lesson } from './lt.mjs';
const t = await lesson('e4');
const { p } = t;

await t.cls('cls', ['fresh', 'full', 'val', 'ref', 'uniq', 'uniq'], ['fresh', 'full', 'val', 'ref', 'cons', 'uniq'], 'ш1 свойства');

await p.waitForSelector('#tasks textarea', { timeout: 20000 });
const run = async (q) => { await p.fill('#tasks textarea', q); await p.focus('#tasks textarea'); await t.K('Control+Enter'); await p.waitForTimeout(600); return t.txt('#tasks .out'); };
t.ok('ш2.1: все имена → разбор', (await run('SELECT name, COUNT(*) AS n FROM customers GROUP BY name')).includes('только нарушения'), await t.txt('#tasks .out'));
t.ok('ш2.1: верно', (await run('SELECT name, COUNT(*) AS n FROM customers GROUP BY name HAVING COUNT(*) > 1')).includes('Верно'), await t.txt('#tasks .out'));
await p.click('#tasks [data-t="1"]');
const B = 'SELECT o.order_id, o.amount, COALESCE(SUM(i.qty * i.price), 0) AS items_sum FROM orders AS o LEFT JOIN order_items AS i ON i.order_id = o.order_id GROUP BY o.order_id, o.amount';
t.ok('ш2.2: все заказы → разбор', (await run(B)).includes('Выведены все заказы'), await t.txt('#tasks .out'));
t.ok('ш2.2: 0 строк — верно', (await run(B + ' HAVING o.amount <> COALESCE(SUM(i.qty * i.price), 0)')).includes('Ноль строк'), await t.txt('#tasks .out'));
await p.click('#tasks [data-t="2"]');
t.ok('ш2.3: число пустых → разбор', (await run('SELECT COUNT(*) AS total, COUNT(*) - COUNT(rating) AS rating_null_pct, COUNT(*) - COUNT(delivery_days) AS delivery_null_pct FROM orders_dec')).includes('доля'), await t.txt('#tasks .out'));
t.ok('ш2.3: верно', (await run('SELECT COUNT(*) AS total, ROUND(100.0 * (COUNT(*) - COUNT(rating)) / COUNT(*), 1) AS rating_null_pct, ROUND(100.0 * (COUNT(*) - COUNT(delivery_days)) / COUNT(*), 1) AS delivery_null_pct FROM orders_dec')).includes('Верно'), await t.txt('#tasks .out'));

await p.click('#demo [data-k="a"]'); await p.waitForTimeout(400); t.ok('ш3: демо — 4 нарушения', (await t.txt('#demo')).includes('4 нарушения'), await t.txt('#demo .say'));
await p.click('#demo [data-k="b"]'); await p.waitForTimeout(400); t.ok('ш3: демо — 0 строк', (await t.txt('#demo .say')).includes('Строк: 0'));
t.ok('ш3: 8 → разбор', (await t.answer('n31', 8)).includes('по строке на группу'));
t.ok('ш3: 4 верно', (await t.answer('n31', 4)).includes('Верно'));
t.ok('ш3: 0 верно', (await t.answer('n32', 0)).includes('Верно'));
await t.picks('pick', (q) => q.includes('удалить плохие') || q.includes('Чем больше тестов'), (q) => q.includes('уровень') || q.includes('сообщают') || q.includes('без причины'), 'ш4 правила');
await t.quiz();
await t.tab(['cls', 'tasks', 'demo', 'n31', 'n32', 'pick', 'quiz'], 220);
await t.done();
