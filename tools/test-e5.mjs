// Урок E5: DAG, cron и логическая дата, симулятор падения, backfill, диагностика, урок пройден, Tab, телефон.
import { lesson } from './lt.mjs';
const t = await lesson('e5');
const { p } = t;

await t.picks('par', (q) => q.includes('раньше dbt_build') || q.includes('по кругу'), (q) => q.includes('одновременно') || q.includes('обе загрузки'), 'ш1 параллельность');
await t.cls('cron', ['d3', 'h', 'mon', 'm15', 'mon'], ['d3', 'h', 'mon', 'm15', 'm1'], 'ш2 cron');
t.ok('ш2: 16 → разбор', (await t.answer('n2', 16)).includes('конца интервала'));
t.ok('ш2: 17 верно', (await t.answer('n2', 17)).includes('Верно'));

await p.click('#sim [data-t="extract_ads"]');
t.ok('ш3: extract_ads → 4 не запустились', (await t.txt('#simNote')).includes('load_ads_raw, dbt_build, refresh_bi, notify_team'), await t.txt('#simNote'));
t.ok('ш3: в схеме upstream_failed', (await t.txt('#sim')).includes('upstream_failed'));
await p.click('#sim [data-t="dbt_build"]'); await p.focus('#sim [data-t="notify_team"]'); await t.K('Enter');
t.ok('ш3: клавиатура — notify_team', (await t.txt('#simNote')).includes('последняя задача'), await t.txt('#simNote'));
await t.picks('pick3', (q) => q.includes('extract_orders') || q.includes('задача extract_ads'), (q) => ['load_ads_raw', 'dbt_build', 'refresh_bi', 'notify_team'].some((x) => q.includes(x)), 'ш3 что не запустится');

t.ok('ш4: история запусков', (await t.txt('#runs')).includes('failed (extract_ads)'));
t.ok('ш4: 4 → разбор', (await t.answer('n4', 4)).includes('свои дни'));
t.ok('ш4: 1 верно', (await t.answer('n4', 1)).includes('Верно'));
await t.cls('diag', ['paused', 'fail', 'fail', 'notyet', 'bi'], ['paused', 'fail', 'upstream', 'notyet', 'bi'], 'ш5 диагностика');
await t.quiz();
await t.tab(['par', 'cron', 'n2', 'sim', 'pick3', 'n4', 'diag', 'quiz'], 220);
await t.done();
