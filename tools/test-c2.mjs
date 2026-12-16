// Урок C2: контексты, CALCULATE (матрица сайта), четыре числа Power BI с разборами, ошибки, урок пройден, Tab, телефон, файл.
import { lesson, BASE } from './lt.mjs';
const t = await lesson('c2');
const { p } = t;

const csv = await (await fetch(BASE + '/files/orders_2y.csv')).text();
const lines = csv.trim().split('\n');
t.ok('файл orders_2y.csv: 3084 заказа', lines.length === 3085 && lines[0] === 'order_id,order_date,city,category,amount,status', lines[0]);
// независимый пересчёт из файла
const rows = lines.slice(1).map((l) => l.split(',')).map(([id, d, c, cat, a, s]) => ({ d, c, a: +a, s }));
const ok = rows.filter((r) => r.s !== 'Отменён'); const S = (f) => ok.filter(f).reduce((x, r) => x + r.a, 0);
const ytd = S((r) => r.d >= '2026-01-01'), ly = S((r) => r.d.startsWith('2025-11')), nov = S((r) => r.d.startsWith('2026-11'));
const ast = S((r) => r.d.startsWith('2026-11') && r.c === 'Астана');
t.note(`из файла: YTD ${ytd}, ноябрь 2025 ${ly}, ноябрь 2026 ${nov}, рост ${((nov / ly - 1) * 100).toFixed(1)}%, Астана ${(ast / nov * 100).toFixed(1)}%`);

await t.cls('ctx', ['row', 'row', 'cell', 'err'], ['row', 'same', 'cell', 'err'], 'ш1 контексты');
await t.cls('calc', ['ast', 'blank', 'all', 'blank'], ['ast', 'alm', 'all', 'blank'], 'ш2 CALCULATE');
const mx = await t.txt('#mx'); t.ok('ш2: матрица показана, у Астаны KEEPFILTERS пусто', /Астана[^\n]*\(пусто\)/.test(mx), mx);

t.ok('ш3: YTD за всё время → разбор', (await t.answer('n1', S(() => true))).includes('23 месяца'));
t.ok('ш3: YTD верно', (await t.answer('n1', ytd)).includes('совпало'));
t.ok('ш3: год назад = текущий → разбор', (await t.answer('n2', nov)).includes('SAMEPERIODLASTYEAR'));
t.ok('ш3: год назад верно', (await t.answer('n2', ly)).includes('совпало'));
t.ok('ш3: рост дробью → разбор', (await t.answer('n3', ((nov / ly - 1)).toFixed(3))).includes('дробью'));
t.ok('ш3: рост верно', (await t.answer('n3', ((nov / ly - 1) * 100).toFixed(1))).includes('совпало'));
t.ok('ш3: ALL(orders) → разбор', (await t.answer('n4', (ast / S(() => true) * 100).toFixed(2))).includes('ALL(orders)'));
t.ok('ш3: доля верно', (await t.answer('n4', (ast / nov * 100).toFixed(1))).includes('совпало'));

await t.picks('pick', (q) => q.includes('одно и то же'), (q) => q.includes('таблица дат без пропусков') || q.includes('Срез «Город»') || q.includes('пересчитывается'), 'ш4 ошибки');
await t.quiz();
await t.tab(['ctx', 'calc', 'n1', 'n2', 'n3', 'n4', 'pick', 'quiz']);
await t.done();
