// Урок E7: объём чтения, партиции и ключ, перевод диалекта (2 SQL), ловушки, урок пройден, Tab, телефон.
import { lesson } from './lt.mjs';
const t = await lesson('e7');
const { p } = t;

t.ok('ш1: 320 → разбор', (await t.answer('n1', 320)).includes('строковая'));
t.ok('ш1: 8 верно', (await t.answer('n1', 8)).includes('Верно'));
t.ok('ш2: 16 → разбор', (await t.answer('n2', 16)).includes('одну партицию'));
t.ok('ш2: 0,67 верно', (await t.answer('n2', 0.67)).includes('Верно'));
await t.cls('cls', ['fast', 'fast', 'fast', 'slow'], ['fast', 'slow', 'fast', 'slow'], 'ш2 ключ');

await p.waitForSelector('#tasks textarea', { timeout: 20000 });
const run = async (q) => { await p.fill('#tasks textarea', q); await p.focus('#tasks textarea'); await t.K('Control+Enter'); await p.waitForTimeout(600); return t.txt('#tasks .out'); };
const M = "date_trunc('month', event_date)";
t.ok('ш3.1: все события → разбор', (await run(`SELECT ${M} AS month, COUNT(*) AS purchases, SUM(amount) AS revenue, COUNT(DISTINCT user_id) AS users FROM events GROUP BY ${M} ORDER BY month`)).includes('попали все события'), await t.txt('#tasks .out'));
t.ok('ш3.1: условие в WHERE → разбор', (await run(`SELECT ${M} AS month, COUNT(*) AS purchases, SUM(amount) AS revenue, COUNT(DISTINCT user_id) AS users FROM events WHERE event = 'purchase' GROUP BY ${M} ORDER BY month`)).includes('в WHERE'), await t.txt('#tasks .out'));
t.ok('ш3.1: FILTER верно', (await run(`SELECT ${M} AS month, COUNT(*) FILTER (WHERE event = 'purchase') AS purchases, SUM(amount) FILTER (WHERE event = 'purchase') AS revenue, COUNT(DISTINCT user_id) AS users FROM events GROUP BY ${M} ORDER BY month`)).includes('Верно'), await t.txt('#tasks .out'));
await p.click('#tasks [data-t="1"]');
const J = "FROM events AS e JOIN users AS u ON u.user_id = e.user_id WHERE e.event = 'purchase' GROUP BY u.channel";
t.ok('ш3.2: без DISTINCT → разбор', (await run(`SELECT u.channel, COUNT(e.user_id) AS buyers, COUNT(*) AS purchases ${J}`)).includes('DISTINCT'), await t.txt('#tasks .out'));
t.ok('ш3.2: верно', (await run(`SELECT u.channel, COUNT(DISTINCT e.user_id) AS buyers, COUNT(*) AS purchases ${J}`)).includes('Верно'), await t.txt('#tasks .out'));

await t.picks('pick', (q) => q.includes('SELECT *') || q.includes('точное число') || q.includes('UPDATE'), (q) => q.includes('ReplacingMergeTree') || q.includes('правую таблицу'), 'ш4 ловушки');
await t.quiz();
await t.tab(['n1', 'n2', 'cls', 'tasks', 'pick', 'quiz'], 220);
await t.done();
