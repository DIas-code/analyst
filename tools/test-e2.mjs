// Урок E2: виды фактов, выбор типа SCD, переключатель SCD 1/2, ловушка соединения, урок пройден, Tab, телефон.
import { lesson } from './lt.mjs';
const t = await lesson('e2');
const { p } = t;

await t.cls('cls', ['tx', 'snap', 'tx', 'tx', 'snap'], ['tx', 'snap', 'acc', 'tx', 'snap'], 'ш1 факты');
await t.cls('kind', ['2', '2', '2', '1'], ['1', '2', '2', '1'], 'ш2 тип SCD');
await p.click('#scd [data-t="1"]'); t.ok('ш3: тип 1 — Айгерим в Астане', /Астана\s+(100\s000|100 000)/.test(await t.txt('#scdv')), (await t.txt('#scdv')).slice(-200));
await p.click('#scd [data-t="2"]'); t.ok('ш3: тип 2 — версии', (await t.txt('#scdv')).includes('9999-12-31'));
t.ok('ш3: тип 2 вместо 1 → разбор', (await t.answer('n31', 90000)).includes('для типа 2'));
t.ok('ш3: SCD1 40 000 верно', (await t.answer('n31', 40000)).includes('Верно'));
t.ok('ш3: SCD2 90 000 верно', (await t.answer('n32', 90000)).includes('Верно'));
t.ok('ш4: настоящая выручка → разбор', (await t.answer('n4', 140000)).includes('две строки'));
t.ok('ш4: 230 000 верно', (await t.answer('n4', 230000)).includes('Верно'));
await t.quiz();
await t.tab(['cls', 'kind', 'scd', 'n31', 'n32', 'n4', 'quiz']);
await t.done();
