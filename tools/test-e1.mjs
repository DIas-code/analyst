// Урок E1: слои, путь данных, заказ на трёх слоях, правила, урок пройден, Tab, телефон.
import { lesson } from './lt.mjs';
const t = await lesson('e1');
const { p } = t;

await t.cls('cls', ['raw', 'stg', 'stg', 'raw', 'stg', 'mart'], ['raw', 'stg', 'mart', 'raw', 'stg', 'mart'], 'ш1 слои');
// порядок: двигаем кнопками вверх, пока не совпадёт с эталоном
const want = ['Источник', 'Загрузка', 'Staging', 'Витрины', 'BI'];
for (let k = 0; k < 20; k++) {
  const items = await p.$$eval('#ord .ex-item .q', (x) => x.map((e) => e.textContent));
  const i = items.findIndex((x, j) => !x.includes(want[j])); if (i < 0) break;
  const from = items.findIndex((x) => x.includes(want[i]));
  await (await p.$$('#ord [data-mv="up"]'))[from].click();
}
t.ok('ш2: порядок верен', (await t.check('ord')).includes('Верно'), await t.txt('#ord .out'));
for (const k of ['raw', 'stg', 'mart']) await p.click(`#flow [data-k="${k}"]`);
t.ok('ш3: витрина показана', /64\s500/.test(await t.txt('#layer')), await t.txt('#layer'));
t.ok('ш3: raw без дублей → разбор', (await t.answer('n31', 126500)).includes('без дублей'));
t.ok('ш3: raw 191 000 верно', (await t.answer('n31', 191000)).includes('Верно'));
t.ok('ш3: с отменой → разбор', (await t.answer('n32', 126500)).includes('отменённый'));
t.ok('ш3: 64 500 верно', (await t.answer('n32', 64500)).includes('Верно'));
await t.picks('pick', (q) => q.includes('проще посчитать') || q.includes('удалять'), (q) => q.includes('не правят') || q.includes('Бизнес-правила') || q.includes('одной таблице'), 'ш4 правила');
await t.quiz();
await t.tab(['cls', 'ord', 'flow', 'n31', 'n32', 'pick', 'quiz']);
await t.done();
