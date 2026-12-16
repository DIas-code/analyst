// Урок D1: три отчёта, P&L формулами с разборами, денежный поток, баланс, урок пройден, Tab, телефон.
import { lesson } from './lt.mjs';
const t = await lesson('d1');
const { p } = t;

await t.cls('cls', ['both', 'both', 'pl', 'cf', 'cf', 'both'], ['both', 'pl', 'pl', 'cf', 'cf', 'both'], 'ш1 отчёты');

const at = (r) => `#grid td[data-r="${r}"][data-c="1"]`;
const put = async (r, f) => { await p.click(at(r)); await t.K('Delete'); await t.type(f); await t.K('Enter'); };
await put(3, '=B2+B3'); await put(8, '=B4-SUM(B5:B8)'); await put(10, '=B9-B10'); await put(11, '=B11*0.2'); await put(12, '=B11-B12'); await put(13, '=B13/B2');
t.ok('ш2: валовая сложена → разбор', (await t.check('ex2')).includes('сложено'));
await put(3, '=B2-B3'); await put(8, '=B4-SUM(B5:B7)');
t.ok('ш2: не вся сумма расходов → разбор', (await t.check('ex2')).includes('Не вычтена одна статья'), await t.txt('#ex2 .out'));
await put(8, '=B4-SUM(B5:B8)'); await put(11, '=B2*0.2');
t.ok('ш2: налог с выручки → разбор', (await t.check('ex2')).includes('с выручки'), await t.txt('#ex2 .out'));
await put(11, '=B11*0.2');
const o = await t.check('ex2'); t.ok('ш2: P&L верно, чистая прибыль 191 360', o.includes('Верно') && t.num(o.match(/Чистая прибыль ([\d\s ]+) ₸/)?.[1] ?? '') === 191360, o);

t.ok('ш3: прибыль вместо потока → разбор', (await t.answer('n3', 191360)).includes('чистая прибыль'));
t.ok('ш3: без отсрочки → разбор', (await t.answer('n3', -868640)).includes('отсрочка'));
t.ok('ш3: −568 640 верно', (await t.answer('n3', -568640)).includes('Верно'));

await t.cls('bal', ['a', 'a', 'l', 'l', 'l', 'e'], ['a', 'a', 'a', 'l', 'l', 'e'], 'ш4 баланс');
t.ok('ш4: сложено → разбор', (await t.answer('n4', 13550000)).includes('Сложено'));
t.ok('ш4: 2 850 000 верно', (await t.answer('n4', 2850000)).includes('Верно'));
await t.quiz();
await t.tab(['cls', 'showF', 'grid', 'ex2', 'n3', 'bal', 'n4', 'quiz']);
await t.done();
