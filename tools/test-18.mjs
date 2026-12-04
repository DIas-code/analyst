import { chromium } from 'playwright-core';
const BASE = process.env.BASE || 'http://localhost:4321';
const b = await chromium.launch({ executablePath: 'C:/Program Files/Google/Chrome/Application/chrome.exe' });
const p = await b.newPage();
const errs = []; p.on('pageerror', (e) => errs.push(e.message));
const K = async (k, n = 1) => { for (let i = 0; i < n; i++) await p.keyboard.press(k); };
const txt = (s) => p.innerText(s).catch(() => '');
const log = []; const ok = (n, c, x = '') => log.push(`${c ? 'OK  ' : 'FAIL'} ${n}${x ? ' — ' + x.replace(/\s+/g, ' ').slice(0, 130) : ''}`);
await p.goto(BASE + '/learn/1-8/');
// шаг 1: одна ошибка, затем верно
const a1 = ['direct','direct','direct','direct','indirect','indirect','direct','attr'];
const s1 = await p.$$('#ex1 select');
for (let i = 0; i < s1.length; i++) await s1[i].selectOption(i === 6 ? 'attr' : a1[i]);
await p.focus('#ex1 [data-a=check]'); await K('Enter');
ok('1.8 ш1: разбор ошибки про customer_id', (await txt('#ex1 .ex-item:nth-child(7) .ex-why')).includes('карточк'), await txt('#ex1 .ex-item:nth-child(7) .ex-why'));
await s1[6].selectOption('direct'); await p.focus('#ex1 [data-a=check]'); await K('Enter');
ok('1.8 ш1 верно', (await txt('#ex1 .out')).includes('Верно'));
// шаг 2а: клавиатура — Space по чекбоксам
for (const li of await p.$$('#ex2a .ex-item')) { const t = await li.innerText(); if (/^(city|возрастная|spent|псевдоним)/.test(t.trim()) || /город|возрастная группа|сумма покупок|псевдоним/.test(t)) { await (await li.$('input')).focus(); await K('Space'); } }
await p.focus('#ex2a [data-a=check]'); await K('Enter');
ok('1.8 ш2а минимизация', (await txt('#ex2a .out')).includes('Верно'), await txt('#ex2a .out'));
const s2 = await p.$$('#ex2b select'); const a2 = ['no','ok','no','prep'];
for (let i = 0; i < s2.length; i++) await s2[i].selectOption(a2[i]);
await p.focus('#ex2b [data-a=check]'); await K('Enter');
ok('1.8 ш2б ситуации', (await txt('#ex2b .out')).includes('Верно'));
// шаг 3: чекбоксы пробелом, затем группа
for (const k of ['drop','pseudo','age']) { await p.focus(`#tr input[data-t=${k}]`); await K('Space'); }
const t3 = await txt('#t3n');
await p.focus('#groups [data-g="Астана · 30–39"]'); await K('Enter');
const wrong = await txt('#out3');
await p.focus('#groups [data-g="Караганда · 50+"]'); await K('Enter');
ok('1.8 ш3 обезличивание и группа', t3.includes('прямых идентификаторов: 0') && wrong.includes('2 человека') && (await txt('#out3')).includes('выдаёт'), t3 + ' | ' + wrong);
const s4 = await p.$$('#ex4 select'); const a4 = ['bias','bias','ok','bias','ok'];
for (let i = 0; i < s4.length; i++) await s4[i].selectOption(a4[i]);
await p.focus('#ex4 [data-a=check]'); await K('Enter');
ok('1.8 ш4 смещение', (await txt('#ex4 .out')).includes('Верно'));
for (const a of [2, 1, 1, 1]) { await p.focus('#quiz .opt[tabindex="0"]'); if (a === 0) await K('Space'); else await K('ArrowDown', a); await K('Tab'); await K('Enter'); await K('Enter'); }
ok('1.8 урок пройден', (await txt('#finishHead')) === 'Урок пройден', `целей ${await p.$$eval('.goal.ok', (x) => x.length)}`);
console.log(log.join('\n')); console.log(errs.length ? 'ОШИБКИ: ' + errs.join(' | ') : 'ошибок на странице нет');
await b.close();
