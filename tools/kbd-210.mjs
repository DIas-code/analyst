// Урок 2.10 с клавиатуры + скриншот графиков.
import { chromium } from 'playwright-core';
const BASE = process.env.BASE || 'http://localhost:4321';
const SHOT = process.env.SHOT;
const b = await chromium.launch({ executablePath: 'C:/Program Files/Google/Chrome/Application/chrome.exe' });
const p = await b.newPage({ viewport: { width: 1280, height: 900 } });
const errs = []; p.on('pageerror', (e) => errs.push(e.message));
const K = async (k, n = 1) => { for (let i = 0; i < n; i++) await p.keyboard.press(k); };
const txt = (s) => p.innerText(s).catch(() => '');
const log = []; const ok = (n, c, x = '') => log.push(`${c ? 'OK  ' : 'FAIL'} ${n}${x ? ' — ' + x.replace(/\s+/g, ' ').slice(0, 140) : ''}`);
const press = async (sel) => { await p.focus(sel); await K('Enter'); };
await p.goto(BASE + '/learn/2-10/');
await press('[data-q="0"]'); await press('[data-k="bar"]'); await press('[data-q="1"]'); await press('[data-k="line"]'); await press('[data-q="2"]'); await press('[data-k="pie"]');
ok('2.10 ш1 три вопроса', await p.$eval('#g1', (g) => g.classList.contains('ok')), await txt('#out1'));
for (const f of ['zero', 'values', 'title']) { await p.focus(`[data-fix="${f}"]`); await K('Space'); }
ok('2.10 ш2 честный график', (await txt('#say2')).includes('11%'), await txt('#say2'));
const s3 = await p.$$('#ex3 select'); for (const [i, v] of ['line', 'pie', 'axis', 'sort'].entries()) await s3[i].selectOption(v);
await press('#ex3 [data-a=check]');
ok('2.10 ш3 ошибки графиков', (await txt('#ex3 .out')).includes('Верно'));
for (const x of await p.$$('#ex4 .ex-item')) { const t = await x.innerText(); if (t.includes('четверть') || t.includes('первое снижение')) { await (await x.$('input')).focus(); await K('Space'); } }
await press('#ex4 [data-a=check]');
ok('2.10 ш4 заголовки', (await txt('#ex4 .out')).includes('Верно'), await txt('#ex4 .out'));
for (const a of [1, 1, 1, 2]) { await p.focus('#quiz .opt[tabindex="0"]'); await K('ArrowDown', a); await K('Tab'); await K('Enter'); await K('Enter'); }
ok('2.10 урок пройден', (await txt('#finishHead')) === 'Урок пройден', `целей ${await p.$$eval('.goal.ok', (x) => x.length)}`);
if (SHOT) { await (await p.$('#s3')).screenshot({ path: SHOT }); }
console.log(log.join('\n')); console.log(errs.length ? 'ОШИБКИ: ' + errs.join(' | ') : 'ошибок на странице нет');
await b.close();
