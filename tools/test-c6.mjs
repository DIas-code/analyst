// Урок C6: роли публикации, статическая роль, симулятор динамического RLS, ловушки, урок пройден, Tab, телефон.
import { lesson, BASE } from './lt.mjs';
const t = await lesson('c6');
const { p } = t;

const rows = (await (await fetch(BASE + '/files/orders_2y.csv')).text()).trim().split('\n').slice(1).map((l) => l.split(','))
  .filter((r) => r[5] !== 'Отменён' && r[1].startsWith('2026-11'));
const by = (c) => rows.filter((r) => r[2] === c).reduce((a, r) => a + +r[4], 0);
const tot = rows.reduce((a, r) => a + +r[4], 0);

await t.cls('roles', ['viewer', 'member', 'web', 'viewer', 'viewer'], ['viewer', 'member', 'web', 'none', 'viewer'], 'ш1 роли');
t.ok('ш2: итог сети → разбор', (await t.answer('n2', tot)).includes('всех городов'));
t.ok('ш2: Алматы верно', (await t.answer('n2', by('Алматы'))).includes('Верно'));

for (const u of ['aigerim', 'olga', 'new.hire']) { await p.click(`#who [data-u^="${u}@"]`); t.note(`${u}: ${(await t.txt('#view')).replace(/\s+/g, ' ').slice(0, 140)}`); }
t.ok('ш3: новый сотрудник видит пустой отчёт', (await t.txt('#view')).includes('Пустой отчёт'));
await p.click('#who [data-u^="aigerim@"]'); t.ok('ш3: у Айгерим доля 100%', /Алматы[\s\S]*100%/.test(await t.txt('#view')));
t.ok('ш3: только Шымкент → разбор', (await t.answer('n31', by('Шымкент'))).includes('две строки'));
t.ok('ш3: Ольга верно', (await t.answer('n31', by('Шымкент') + by('Караганда'))).includes('Верно'));
t.ok('ш3: доля без RLS → разбор', (await t.answer('n32', (by('Алматы') / tot * 100).toFixed(1))).includes('не снимает фильтр безопасности'));
t.ok('ш3: 100 верно', (await t.answer('n32', 100)).includes('Верно'));

await t.picks('pick', (q) => q.includes('скрыть страницу') || q.includes('безопасно'), (q) => q.includes('только на зрителей') || q.includes('Просмотреть как') || q.includes('поддерживать'), 'ш4 ловушки');
await t.quiz();
await t.tab(['roles', 'n2', 'who', 'n31', 'n32', 'pick', 'quiz']);
await t.done();
