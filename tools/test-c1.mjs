// Урок C1: снежинка со схемой по выбору, звезда, зерно, роли даты, урок пройден, Tab, телефон.
import { lesson } from './lt.mjs';
const t = await lesson('c1');
const { p } = t;

await t.classify('snow', ['sales', 'sales', 'sales', 'customers', 'sales']);
t.ok('ш1: схема рисует неверную связь пунктиром', (await p.$$eval('#dg1 line[stroke-dasharray]', (x) => x.length)) === 1);
await t.cls('snow', ['sales', 'sales', 'sales', 'customers', 'sales'], ['sales', 'products', 'sales', 'customers', 'sales'], 'ш1 снежинка');
t.ok('ш1: на схеме 5 верных связей', (await p.$$eval('#dg1 line:not([stroke-dasharray])', (x) => x.length)) === 5);

t.ok('ш2: 5 → разбор', (await t.answer('n2', 5)).includes('снежинка'));
t.ok('ш2: 3 верно', (await t.answer('n2', 3)).includes('Верно'));
await t.picks('pick2', (q) => q.includes('другие числа'), (q) => q.includes('не беда') || q.includes('проще'), 'ш2 звезда');

await t.cls('grain', ['line', 'line', 'catmonth', 'event'], ['line', 'order', 'catmonth', 'event'], 'ш3 зерно');
await t.picks('plan', (q) => q.includes('products по category'), (q) => q.includes('первому дню') || q.includes('небольшая снежинка'), 'ш3 план');
await t.picks('pick4', (q) => q.includes('обе связи активными'), (q) => q.includes('Активная связь') || q.includes('USERELATIONSHIP считает') || q.includes('две копии'), 'ш4 роли');

await t.quiz();
await t.tab(['snow', 'n2', 'pick2', 'grain', 'plan', 'pick4', 'quiz']);
await t.done();
