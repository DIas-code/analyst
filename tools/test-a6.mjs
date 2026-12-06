// Урок A6: RFM в браузере совпадает с выводом Python, задания с ошибкой и верно, Colab, урок пройден, Tab, телефон.
// Запуск: BASE=https://… node tools/test-a6.mjs
import { chromium } from 'playwright-core';
const BASE = process.env.BASE || 'https://data-analytics-course-theta.vercel.app';
const b = await chromium.launch({ executablePath: 'C:/Program Files/Google/Chrome/Application/chrome.exe' });
const p = await b.newPage({ viewport: { width: 1280, height: 900 } });
const errs = []; p.on('pageerror', (e) => errs.push(e.message));
const K = async (k, n = 1) => { for (let i = 0; i < n; i++) await p.keyboard.press(k); };
const txt = (s) => p.innerText(s).catch(() => '');
const log = []; const ok = (n, c, x = '') => log.push(`${c ? 'OK  ' : 'FAIL'} ${n}${x && !c ? ' — ' + String(x).replace(/\s+/g, ' ').slice(0, 220) : ''}`);
const check = async (ex) => { await p.click(`#${ex} [data-a=check]`); await p.waitForTimeout(60); return txt(`#${ex} .out`); };
const classifyAll = async (ex, vals) => { const s = await p.$$(`#${ex} select`); for (let i = 0; i < s.length; i++) await s[i].selectOption(vals[i]); };

await p.goto(BASE + '/learn/a6/');
await p.evaluate(() => localStorage.clear()); await p.reload();

await classifyAll('cls', ['R', 'F', 'M', 'F', 'R']); ok('ш1: средний чек как F → разбор', (await check('cls')).includes('Верно 4 из 5'), await txt('#cls .out'));
await classifyAll('cls', ['R', 'F', 'M', 'M', 'R']); ok('ш1: верно', (await check('cls')).includes('Верно'));

await p.click('#d1 .chip >> nth=0'); ok('ш2: RFM-таблица', (await txt('#d1')).includes('286 покупателей'));
await p.click('#d1 .chip >> nth=1'); ok('ш2: ошибка qcut показана', (await txt('#d1')).includes('Bin edges must be unique'));

// таблица сегментов в браузере = выводу Python (119 / 68 / 58 / 41)
const sum = await txt('#sum');
const n = (seg) => +(sum.match(new RegExp(seg + '\\s+(\\d+)'))?.[1] ?? -1);
ok('ш4: браузер = Python по сегментам', n('спящие разовые') === 119 && n('лучшие') === 68 && n('новые разовые') === 58 && n('под угрозой') === 41, sum);
ok('ш4: всего 286 и 7 249 000 ₸', /286 покупателей, 7\s249\s000 ₸/.test(sum), sum);

await p.click('#d2 .chip'); ok('ш3: вывод сегментов', (await txt('#d2')).includes('под угрозой'));
// U0001 3 покупки 18 дн → best; U0002 1 / 61 → sleep; U0003 2 / 74 → risk; U0004 2 / 17 → best; U0005 1 / 75 → sleep; U0409 1 / 2 → fresh
const qs = await p.$$eval('#seg .q', (x) => x.map((e) => e.textContent)); log.push('     ' + qs.join(' | '));
await classifyAll('seg', ['best', 'sleep', 'sleep', 'best', 'sleep', 'fresh']); ok('ш3: U0003 спящий → разбор', (await check('seg')).includes('Верно 5 из 6'), await txt('#seg .out'));
await classifyAll('seg', ['best', 'sleep', 'risk', 'best', 'sleep', 'fresh']); ok('ш3: верно', (await check('seg')).includes('Верно'), await txt('#seg .out'));

await classifyAll('act', ['best', 'fresh', 'risk', 'sleep']); ok('ш4: действия перепутаны → разбор', (await check('act')).includes('Верно 2 из 4'));
await classifyAll('act', ['best', 'risk', 'fresh', 'sleep']); ok('ш4: действия верно', (await check('act')).includes('Верно'));
await p.fill('#n4 input', '23.8'); ok('ш4: доля людей → разбор', (await check('n4')).includes('доля покупателей'), await txt('#n4 .out'));
await p.fill('#n4 input', '38.9'); ok('ш4: доля выручки 38,9%', (await check('n4')).includes('Верно'), await txt('#n4 .out'));

await p.fill('#colab input', '41'); ok('ш5: порог 30 → разбор', (await check('colab')).includes('45'), await txt('#colab .out'));
await p.fill('#colab input', '19'); ok('ш5: число совпало', (await check('colab')).includes('совпало'));

for (const a of [1, 1, 1, 1]) { await p.focus('#quiz .opt[tabindex="0"]'); await K('ArrowDown', a); await K('Tab'); await K('Enter'); await K('Enter'); }
ok('урок пройден', (await txt('#finishHead')) === 'Урок пройден', `целей ${await p.$$eval('.goal.ok', (x) => x.length)}`);

await p.goto(BASE + '/learn/a6/');
const seen = new Set();
for (let i = 0; i < 160; i++) { await K('Tab'); seen.add(await p.evaluate(() => { const a = document.activeElement; const g = a?.closest('[id]'); return (a?.id || '') + '|' + (g?.id || ''); })); }
const all = [...seen].join(' ');
const need = ['cls', 'd1', 'd2', 'seg', 'act', 'n4', 'colab', 'quiz'];
const miss = need.filter((x) => !all.includes(x));
ok(`Tab: достижимы ${need.length - miss.length}/${need.length}`, !miss.length, miss.join(', '));

const mp = await b.newPage({ viewport: { width: 375, height: 800 } });
await mp.goto(BASE + '/learn/a6/');
const over = await mp.evaluate(() => document.documentElement.scrollWidth - innerWidth);
ok('телефон: нет горизонтальной прокрутки', over <= 1, `лишние ${over}px`);

console.log(log.join('\n')); console.log(errs.length ? 'ОШИБКИ: ' + errs.join(' | ') : 'ошибок на странице нет');
await b.close();
