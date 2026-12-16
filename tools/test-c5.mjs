// Урок C5: проблемы дашборда, шесть исправлений с перерисовкой, тема, стайлгайд, урок пройден, Tab, телефон.
import { lesson } from './lt.mjs';
const t = await lesson('c5');
const { p } = t;

t.ok('ш1: «до» — числа с копейками и Chart 1', /5073000\.00/.test(await t.txt('#dash1')) && (await t.txt('#dash1')).includes('Chart 1'));
await t.picks('pick1', (q) => q.includes('3D'), (q) => !q.includes('3D'), 'ш1 проблемы');

const boxes = await p.$$('#fix input');
await boxes[0].check(); await boxes[2].check();
t.ok('ш2: частично — 2 из 6', (await t.txt('#fixNote')).includes('2 из 6'));
for (const x of boxes) await x.check();
const d2 = await t.txt('#dash2');
t.ok('ш2: «после» — млн ₸, сравнение, заголовки-выводы', d2.includes('млн ₸') && d2.includes('к ноябрю 2025') && d2.includes('лучший месяц'), d2.slice(0, 200));
t.ok('ш2: KPI сверху', (await p.$eval('#dash2 .lc5-dash', (e) => e.firstElementChild.className)) === 'lc5-kpis');
t.ok('ш2: все исправления', (await t.txt('#fixNote')).includes('Все шесть'));

await t.cls('theme', ['dataColors', 'foreground', 'background', 'textClasses'], ['dataColors', 'background', 'foreground', 'textClasses'], 'ш3 тема');
await t.cls('guide', ['all', 'all', 'all', 'all', 'task', 'all'], ['all', 'all', 'all', 'task', 'task', 'all'], 'ш4 стайлгайд');
await t.quiz();
await t.tab(['pick1', 'fix', 'theme', 'guide', 'quiz']);
await t.done();
