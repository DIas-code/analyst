// Урок D5: разбиение, три прогноза и график, MAPE вручную, Colab-прогноз на декабрь, урок пройден, Tab, телефон.
import { lesson } from './lt.mjs';
const t = await lesson('d5');
const { p } = t;

await t.picks('pick', (q) => q.includes('случайно') || q.includes('обучающими'), (q) => q.includes('откладывают') || q.includes('только по обучающей'), 'ш1 разбиение');
await p.click('#d1 .chip'); t.ok('ш1: 20 мес. обучения', (await t.txt('#d1')).includes('20 мес.'));
await p.click('#d2 .chip'); t.ok('ш2: рост 1.196', (await t.txt('#d2')).includes('1.196'));
t.ok('ш2: график 4 линии', (await p.$$('#chart polyline')).length === 4);
t.ok('ш2: без роста → разбор', (await t.answer('n2', 4551400)).includes('без роста'));
t.ok('ш2: 5 444 000 верно', (await t.answer('n2', 5444000)).includes('Верно'));
t.ok('ш3: делили на прогноз → разбор', (await t.answer('n3', 23.4)).includes('на факт'));
t.ok('ш3: 18,9 верно', (await t.answer('n3', 18.9)).includes('Верно'));
await p.click('#d3 .chip'); t.ok('ш3: MAPE 8.7%', (await t.txt('#d3')).includes('8.7%'));
await p.fill('#colab input', '4309000'); t.ok('ш4: рост за янв–авг → разбор', (await t.check('colab')).includes('январь–август'), await t.txt('#colab .out'));
await p.fill('#colab input', '4197000'); t.ok('ш4: число совпало', (await t.check('colab')).includes('совпало'), await t.txt('#colab .out'));
await t.quiz();
await t.tab(['pick', 'd1', 'd2', 'n2', 'n3', 'd3', 'colab', 'quiz']);
await t.done();
