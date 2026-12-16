// Урок D4: части ряда, график год к году, примеры Python, Colab-сверка, урок пройден, Tab, телефон.
import { lesson } from './lt.mjs';
const t = await lesson('d4');
const { p } = t;

await t.cls('cls', ['season', 'season', 'trend', 'resid', 'resid', 'resid'], ['season', 'season', 'trend', 'resid', 'resid', 'trend'], 'ш1 части');
t.ok('ш2: график и таблица', (await p.$$('#chart polyline')).length === 2 && (await t.txt('#ctab')).includes('11,5%'), await t.txt('#ctab'));
await p.click('#d2 .chip >> nth=0'); t.ok('ш2: 23 месяца', (await t.txt('#d2')).includes('23 месяца'));
await p.click('#d2 .chip >> nth=1'); t.ok('ш2: рост к году 11.5', (await t.txt('#d2')).includes('11.5'));
t.ok('ш2: к июню → разбор', (await t.answer('n2', -34.5)).includes('к июню'));
t.ok('ш2: 0,1 верно', (await t.answer('n2', 0.1)).includes('Верно'));
for (const i of [0, 1, 2]) await p.click(`#d3 .chip >> nth=${i}`);
t.ok('ш3: остаток', (await t.txt('#d3')).includes('73507'));
await p.fill('#colab input', '29295'); t.ok('ш4: без центрирования → разбор', (await t.check('colab')).includes('центрирована'), await t.txt('#colab .out'));
await p.fill('#colab input', '29253'); t.ok('ш4: число совпало', (await t.check('colab')).includes('совпало'), await t.txt('#colab .out'));
await t.quiz();
await t.tab(['cls', 'd2', 'n2', 'd3', 'colab', 'quiz']);
await t.done();
