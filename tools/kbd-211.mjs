// Мини-проект 2.11: прохождение с клавиатуры, сверка чисел с эталоном, скачивание файла.
import { chromium } from 'playwright-core';
import { ANSWERS as A } from '../src/data/project211.ts';
const BASE = process.env.BASE || 'http://localhost:4321';
const b = await chromium.launch({ executablePath: 'C:/Program Files/Google/Chrome/Application/chrome.exe' });
const ctx = await b.newContext({ acceptDownloads: true });
const p = await ctx.newPage();
const errs = []; p.on('pageerror', (e) => errs.push(e.message));
const K = async (k, n = 1) => { for (let i = 0; i < n; i++) await p.keyboard.press(k); };
const txt = (s) => p.innerText(s).catch(() => '');
const log = []; const ok = (n, c, x = '') => log.push(`${c ? 'OK  ' : 'FAIL'} ${n}${x ? ' — ' + x.replace(/\s+/g, ' ').slice(0, 140) : ''}`);
const num = async (ex, v) => { await p.focus(`#${ex} input`); await p.keyboard.press('Control+a'); await p.keyboard.type(String(v).replace('.', ',')); await K('Enter'); return txt(`#${ex} .out`); };

await p.goto(BASE + '/learn/2-11/');
for (const x of await p.$$('#ex1 .ex-item')) { const t = await x.innerText(); if (!/Прогноз|телефон|октябрём/.test(t)) { await (await x.$('input')).focus(); await K('Space'); } }
await p.focus('#ex1 [data-a=check]'); await K('Enter');
ok('2.11 ш1 задание', (await txt('#ex1 .out')).includes('Верно'));
const [dl] = await Promise.all([p.waitForEvent('download'), (async () => { await p.focus('#dl'); await K('Enter'); })()]);
const path = await dl.path(); const fs = await import('node:fs');
const lines = fs.readFileSync(path, 'utf8').trim().split(/\r?\n/);
ok('2.11 файл скачивается', lines.length === A.rowsDirty + 1, `${dl.suggestedFilename()}: ${lines.length - 1} строк`);
ok('2.11 ш2: строки до очистки', (await num('ex2a', A.rowsDirty)).includes('до очистки'));
await num('ex2a', A.orders); await num('ex2b', A.totalAll);
ok('2.11 ш2 контроль', await p.$eval('#g2', (g) => g.classList.contains('ok')));
ok('2.11 ш3: выручка с отменами', (await num('ex3a', A.revWithCancel)).includes('отменённые'));
await num('ex3a', A.revenue); await num('ex3b', A.cancelShare);
ok('2.11 ш3: средний чек на все заказы', (await num('ex3c', Math.round(A.revenue / A.orders))).includes('Делить'));
await num('ex3c', A.avg);
ok('2.11 ш3 «Число совпало»', (await num('ex3d', A.leaderRev)).includes('Число совпало'));
ok('2.11 ш3 контроль', await p.$eval('#g3', (g) => g.classList.contains('ok')));
for (const c of await p.$$('#rub input')) { await c.focus(); await K('Space'); }
await p.focus('#showEx'); await K('Enter');
ok('2.11 ш4 разбор открыт', (await txt('#example')).includes('Ограничения данных'), (await txt('#example')).slice(0, 80));
for (const a of [1, 1, 1, 1]) { await p.focus('#quiz .opt[tabindex="0"]'); await K('ArrowDown', a); await K('Tab'); await K('Enter'); await K('Enter'); }
ok('2.11 проект пройден', (await txt('#finishHead')) === 'Урок пройден', `целей ${await p.$$eval('.goal.ok', (x) => x.length)}`);
await p.goto(BASE + '/section/2/');
ok('раздел 2 на карте', (await txt('.scount')).length > 0, await txt('.facts'));
console.log(log.join('\n')); console.log(errs.length ? 'ОШИБКИ: ' + errs.join(' | ') : 'ошибок на странице нет');
await b.close();
