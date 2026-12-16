// Урок E3: файлы dbt, две модели с компиляцией ref/source, тесты, граф, урок пройден, Tab, телефон.
import { lesson } from './lt.mjs';
const t = await lesson('e3');
const { p } = t;

await t.cls('cls', ['model', 'model', 'yml', 'yml', 'yml', 'yml'], ['model', 'model', 'yml', 'yml', 'cfg', 'yml'], 'ш1 файлы');

await p.waitForSelector('#tasks textarea', { timeout: 20000 });
const run = async (q) => { await p.fill('#tasks textarea', q); await p.focus('#tasks textarea'); await t.K('Control+Enter'); await p.waitForTimeout(600); return t.txt('#tasks .out'); };
const STG = "SELECT order_id, customer_id, city, amount, status, order_date, CASE WHEN status = 'Отменён' THEN 1 ELSE 0 END AS is_cancelled";
t.ok('ш2.1: таблица вместо source → требование', (await run(STG + ' FROM orders')).includes('source'), await t.txt('#tasks .out'));
t.ok('ш2.1: неизвестный источник → ошибка компиляции', (await run(STG + " FROM {{ source('shop', 'ordrs') }}")).includes('не описан'), await t.txt('#tasks .out'));
const o1 = await run(STG + " FROM {{ source('shop', 'orders') }}");
t.ok('ш2.1: верно + скомпилированный SQL', o1.includes('Верно') && o1.includes('Скомпилированный'), o1);
await p.click('#tasks [data-t="1"]');
const M = "SELECT city, COUNT(*) AS orders, SUM(amount) AS revenue FROM {{ ref('stg_orders') }}";
t.ok('ш2.2: с отменами → разбор', (await run(M + ' GROUP BY city')).includes('1008'), await t.txt('#tasks .out'));
t.ok('ш2.2: неизвестная модель → ошибка', (await run("SELECT * FROM {{ ref('stg_order') }}")).includes('не найдена'), await t.txt('#tasks .out'));
t.ok('ш2.2: верно', (await run(M + ' WHERE is_cancelled = 0 GROUP BY city')).includes('Верно'), await t.txt('#tasks .out'));
await p.click('#tasks details.cmp summary'); t.ok('ш2.2: CTE в скомпилированном', (await t.txt('#tasks details.cmp')).includes('WITH stg_orders AS'));

await t.cls('tests', ['unique', 'nn', 'av', 'rel'], ['unique', 'av', 'nn', 'rel'], 'ш3 тесты');
const want = ['Проверить источники', 'Собрать stg', 'Запустить тесты staging', 'Собрать mart', 'Запустить тесты витрины'];
for (let k = 0; k < 20; k++) {
  const items = await p.$$eval('#ord .ex-item .q', (x) => x.map((e) => e.textContent));
  const i = items.findIndex((x, j) => !x.includes(want[j])); if (i < 0) break;
  const from = items.findIndex((x) => x.includes(want[i]));
  await (await p.$$('#ord [data-mv="up"]'))[from].click();
}
t.ok('ш4: порядок верен', (await t.check('ord')).includes('Верно'), await t.txt('#ord .out'));
await t.picks('pick', (q) => q.includes('загружает') || q.includes('Вместо ref'), (q) => q.includes('не будет строить') || q.includes('git'), 'ш4 утверждения');
await t.quiz();
await t.tab(['cls', 'tasks', 'tests', 'ord', 'pick', 'quiz'], 220);
await t.done();
