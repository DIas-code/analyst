// Урок D2: знак отклонений, план-факт (три числа из файлов), объём и чек, комментарий, урок пройден, Tab, телефон.
import { lesson, BASE } from './lt.mjs';
const t = await lesson('d2');

const plan = (await (await fetch(BASE + '/files/plan_2026.csv')).text()).trim().split('\n').slice(1).map((l) => l.split(','));
const ord = (await (await fetch(BASE + '/files/orders_2y.csv')).text()).trim().split('\n').slice(1).map((l) => l.split(',')).filter((r) => r[5] !== 'Отменён');
const F = ord.filter((r) => r[1].startsWith('2026-11')).reduce((a, r) => a + +r[4], 0);
const P = plan.reduce((a, r) => a + +r[11], 0);
const dev = plan.map((r) => ord.filter((o) => o[1].startsWith('2026-11') && o[3] === r[0]).reduce((a, o) => a + +o[4], 0) - +r[11]);
const st = (m) => { const x = ord.filter((r) => r[1].startsWith(m)); const s = x.reduce((a, r) => a + +r[4], 0); return { n: x.length, a: s / x.length }; };
const A = st('2025-11'), B = st('2026-11');
const vol = Math.round((B.n - A.n) * A.a), price = Math.round((B.a - A.a) * B.n);
t.note(`из файлов: факт ${F}, план ${P}, отклонение ${F - P}, выполнение ${(F / P * 100).toFixed(1)}%, худшее ${Math.min(...dev)}, объём ${vol}, чек ${price}`);

await t.cls('cls', ['good', 'good', 'good', 'bad', 'bad'], ['good', 'bad', 'good', 'bad', 'bad'], 'ш1 знак');
t.ok('ш2: обратный знак → разбор', (await t.answer('n21', P - F)).includes('Знак обратный'));
t.ok('ш2: отклонение совпало', (await t.answer('n21', F - P)).includes('совпало'));
t.ok('ш2: относительное → разбор', (await t.answer('n22', ((F - P) / P * 100).toFixed(1))).includes('относительное'));
t.ok('ш2: выполнение совпало', (await t.answer('n22', (F / P * 100).toFixed(1))).includes('совпало'));
const second = [...dev].sort((a, b) => a - b)[1];
t.ok('ш2: не худшая категория → разбор', (await t.answer('n23', second)).includes('ещё большим'));
t.ok('ш2: худшая совпала', (await t.answer('n23', Math.min(...dev))).includes('совпало'));
t.ok('ш2: таблица план-факт показана', (await t.txt('#after2')).includes('Итого'));
t.ok('ш3: объём по новому чеку → разбор', (await t.answer('n31', Math.round((B.n - A.n) * B.a))).includes('старому чеку'));
t.ok('ш3: объём верно', (await t.answer('n31', vol)).includes('Верно'));
t.ok('ш3: чек на старом объёме → разбор', (await t.answer('n32', Math.round((B.a - A.a) * A.n))).includes('новом объёме'));
t.ok('ш3: чек верно', (await t.answer('n32', price)).includes('Верно'));
await t.picks('pick', (q) => q.includes('продажи плохие'), (q) => q.includes('96,8%') || q.includes('11,5%') || q.includes('занижен'), 'ш4 комментарий');
await t.quiz();
await t.tab(['cls', 'n21', 'n22', 'n23', 'n31', 'n32', 'pick', 'quiz']);
await t.done();
