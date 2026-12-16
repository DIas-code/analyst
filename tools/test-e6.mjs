// Урок E6: термины, порядок, симулятор сбоя и дедупликации, опоздавшие события, урок пройден, Tab, телефон.
import { lesson } from './lt.mjs';
const t = await lesson('e6');
const { p } = t;

await t.cls('cls', ['producer', 'topic', 'part', 'part', 'group'], ['producer', 'topic', 'part', 'offset', 'group'], 'ш1 термины');
await t.picks('pick', (q) => q.includes('всех событий топика') || q.includes('удаляется'), (q) => q.includes('ключ — user_id') || q.includes('независимо'), 'ш2 порядок');

t.ok('ш3: без сбоя 10 покупок', (await t.txt('#simv')).includes('покупок 10'));
await p.check('#crash'); t.ok('ш3: сбой → 12 и повторы', (await t.txt('#simv')).includes('покупок 12') && (await t.txt('#simv')).includes('повтор после перезапуска'), await t.txt('#simv .note'));
await p.check('#dedup'); t.ok('ш3: дедупликация → 10', (await t.txt('#simv')).includes('покупок 10') && (await t.txt('#simv')).includes('отброшены'));
t.ok('ш3: 10 → разбор', (await t.answer('n31', 10)).includes('Включите только сбой'));
t.ok('ш3: 12 верно', (await t.answer('n31', 12)).includes('Верно'));
t.ok('ш3: настоящая выручка → разбор', (await t.answer('n32', 135700)).includes('настоящая'));
t.ok('ш3: 161 200 верно', (await t.answer('n32', 161200)).includes('Верно'));
t.ok('ш4: по приходу → разбор', (await t.answer('n4', 25000)).includes('event_time'));
t.ok('ш4: 53 500 верно', (await t.answer('n4', 53500)).includes('Верно'));
await t.quiz();
await t.tab(['cls', 'pick', 'crash', 'dedup', 'n31', 'n32', 'n4', 'quiz']);
await t.done();
