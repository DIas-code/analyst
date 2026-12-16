// Урок C4: режимы, шлюз, профиль столбцов (два числа из файла), скорость, урок пройден, Tab, телефон.
import { lesson, BASE } from './lt.mjs';
const t = await lesson('c4');

const rows = (await (await fetch(BASE + '/files/orders_2y.csv')).text()).trim().split('\n').slice(1).map((l) => l.split(','));
const first = new Set(rows.slice(0, 1000).map((r) => r[1])).size, all = new Set(rows.map((r) => r[1])).size;
t.note(`из файла: различных дат по первым 1000 строкам ${first}, по всем ${all}`);

await t.cls('mode', ['import', 'dq', 'dq', 'dq'], ['import', 'dq', 'import', 'dq'], 'ш1 режим');
await t.cls('gw', ['yes', 'yes', 'yes', 'no', 'no'], ['yes', 'yes', 'no', 'no', 'no'], 'ш2 шлюз');
t.ok('ш3: всё вместо первых 1000 → разбор', (await t.answer('n31', all)).includes('первым 1000'));
t.ok('ш3: первые 1000 совпало', (await t.answer('n31', first)).includes('совпало'));
t.ok('ш3: дни диапазона → разбор', (await t.answer('n32', 699)).includes('дней в диапазоне'));
t.ok('ш3: весь набор совпало', (await t.answer('n32', all)).includes('совпало'));
t.ok('ш3: вывод про пропущенные дни', (await t.txt('#after3')).includes('заказов не было'));
await t.picks('pick', (q) => q.includes('двунаправленную') || q.includes('всегда быстрее'), (q) => q.includes('Удалить') || q.includes('Разбить') || q.includes('25 визуалов') || q.includes('добавочное'), 'ш4 скорость');
await t.quiz();
await t.tab(['mode', 'gw', 'n31', 'n32', 'pick', 'quiz']);
await t.done();
