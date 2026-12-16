// Урок D3: маржа и наценка, два SQL-задания с разборами, маржинальный доход формулами, безубыточность, выводы, Tab, телефон.
import { lesson, BASE } from './lt.mjs';
const t = await lesson('d3');
const { p } = t;

const csv = (await (await fetch(BASE + '/files/costs.csv')).text()).trim().split('\n');
t.ok('costs.csv: 16 товаров', csv.length === 17 && csv[0].includes('unit_cost'), csv[0]);

t.ok('ш1: наценка вместо маржи → разбор', (await t.answer('n11', 100)).includes('наценка'));
t.ok('ш1: маржа 50 верно', (await t.answer('n11', 50)).includes('Верно'));
t.ok('ш1: наценка 100 верно', (await t.answer('n12', 100)).includes('Верно'));

await p.waitForSelector('#tasks textarea', { timeout: 20000 });
const run = async (q) => { await p.fill('#tasks textarea', q); await p.focus('#tasks textarea'); await t.K('Control+Enter'); await p.waitForTimeout(600); return t.txt('#tasks .out'); };
const J = 'FROM order_items AS i JOIN orders AS o ON o.order_id = i.order_id JOIN products AS p ON p.product_id = i.product_id JOIN costs AS c ON c.product_id = i.product_id';
const M = 'SUM(i.qty * (i.price - c.unit_cost))';
const Q1 = (w) => `SELECT p.category, SUM(i.qty * i.price) AS revenue, ${M} AS margin, ROUND(100.0 * ${M} / SUM(i.qty * i.price), 1) AS margin_pct ${J} ${w} GROUP BY p.category`;
t.ok('ш2.1: с отменами → разбор', (await run(Q1(''))).includes('257 400'), await t.txt('#tasks .out'));
t.ok('ш2.1: верно', (await run(Q1("WHERE o.status <> 'Отменён'"))).includes('Верно'), await t.txt('#tasks .out'));
await p.click('#tasks [data-t="1"]');
t.ok('ш2.2: делим сам на себя → разбор', (await run(`SELECT p.product, ${M} AS margin, ROUND(100.0 * ${M} / ${M}, 1) AS share_pct ${J} WHERE o.status <> 'Отменён' GROUP BY p.product`)).includes('OVER ()'), await t.txt('#tasks .out'));
t.ok('ш2.2: верно', (await run(`SELECT p.product, ${M} AS margin, ROUND(100.0 * ${M} / SUM(${M}) OVER (), 1) AS share_pct ${J} WHERE o.status <> 'Отменён' GROUP BY p.product`)).includes('Верно'), await t.txt('#tasks .out'));
t.ok('ш2: вывод про выручку и маржу', (await t.txt('#after2')).includes('43% маржи'));

const at = (r, c) => `#grid td[data-r="${r}"][data-c="${c}"]`;
const put = async (r, c, f) => { await p.click(at(r, c)); await t.K('Delete'); await t.type(f); await t.K('Enter'); };
const fill = async () => { await p.click(at(1, 3)); await p.keyboard.down('Shift'); await t.K('ArrowDown', 3); await t.K('ArrowRight', 2); await p.keyboard.up('Shift'); await p.click('#fill'); };
await put(1, 3, '=B2*H1'); await put(1, 4, '=$H$2'); await put(1, 5, '=B2-C2'); await fill();
t.ok('ш3: без $ → комиссия уехала', (await t.check('ex3')).includes('уехала'), await t.txt('#ex3 .out'));
await put(1, 3, '=B2*$H$1'); await fill();
t.ok('ш3: валовая маржа → разбор', (await t.check('ex3')).includes('валовая маржа'), await t.txt('#ex3 .out'));
await put(1, 5, '=B2-C2-D2-E2'); await fill();
const o = await t.check('ex3'); t.ok('ш3: верно, свеча убыточна', o.includes('Верно') && o.includes('Свеча'), o);
t.ok('ш3: по валовой марже → разбор', (await t.answer('n3', 112)).includes('валовую'));
t.ok('ш3: 400 верно', (await t.answer('n3', 400)).includes('Верно'));

await t.picks('pick', (q) => q.includes('Убрать из каталога') || q.includes('рекламный бюджет'), (q) => q.includes('наборах') || q.includes('скидок') || q.includes('Премию'), 'ш4 выводы');
await t.quiz();
await t.tab(['n11', 'n12', 'tasks', 'fill', 'showF', 'grid', 'ex3', 'n3', 'pick', 'quiz']);
await t.done();
