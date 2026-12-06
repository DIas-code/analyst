// Урок A4: задания с ошибкой и верно, ползунок, вывод Python, Colab, урок пройден, Tab, телефон, файл ab_cuped.csv.
// Запуск: BASE=https://… node tools/test-a4.mjs
import { chromium } from 'playwright-core';
const BASE = process.env.BASE || 'https://data-analytics-course-theta.vercel.app';
const b = await chromium.launch({ executablePath: 'C:/Program Files/Google/Chrome/Application/chrome.exe' });
const p = await b.newPage({ viewport: { width: 1280, height: 900 } });
const errs = []; p.on('pageerror', (e) => errs.push(e.message));
const K = async (k, n = 1) => { for (let i = 0; i < n; i++) await p.keyboard.press(k); };
const txt = (s) => p.innerText(s).catch(() => '');
const log = []; const ok = (n, c, x = '') => log.push(`${c ? 'OK  ' : 'FAIL'} ${n}${x && !c ? ' — ' + String(x).replace(/\s+/g, ' ').slice(0, 200) : ''}`);
const check = async (ex) => { await p.click(`#${ex} [data-a=check]`); await p.waitForTimeout(60); return txt(`#${ex} .out`); };
const classifyAll = async (ex, vals) => { const s = await p.$$(`#${ex} select`); for (let i = 0; i < s.length; i++) await s[i].selectOption(vals[i]); };

const csv = await (await fetch(BASE + '/files/ab_cuped.csv')).text();
ok('файл ab_cuped.csv: 6000 строк', csv.trim().split('\n').length === 6001 && csv.startsWith('user_id,group,revenue_before,revenue'), csv.slice(0, 80));

await p.goto(BASE + '/learn/a4/');
await p.evaluate(() => localStorage.clear()); await p.reload();
ok('ш1: диаграмма и корреляция 0,77', (await p.$('#sc svg')) !== null && (await txt('#scNote')).includes('0,77'), await txt('#scNote'));
await classifyAll('why1', ['test']); ok('ш1: «тест» → разбор', (await check('why1')).includes('Верно 0 из 1'), await txt('#why1 .out'));
await classifyAll('why1', ['habit']); ok('ш1: верно', (await check('why1')).includes('Верно'), await txt('#why1 .out'));

await classifyAll('cov', ['yes', 'yes', 'yes', 'no', 'yes', 'no']);
ok('ш2: визиты в тесте → разбор', (await check('cov')).includes('Верно 5 из 6'), await txt('#cov .out'));
await classifyAll('cov', ['yes', 'no', 'yes', 'no', 'yes', 'no']);
ok('ш2: верно', (await check('cov')).includes('Верно'), await txt('#cov .out'));

await p.focus('#sR'); await K('ArrowRight', 5);
ok('ш3: ползунок ρ = 0,75 → 56%', (await txt('#calc')).includes('56%'), await txt('#calc'));
await p.fill('#n3 input', '77'); ok('ш3: корреляция вместо ρ² → разбор', (await check('n3')).includes('ρ²'), await txt('#n3 .out'));
await p.fill('#n3 input', '59'); ok('ш3: верно', (await check('n3')).includes('Верно'), await txt('#n3 .out'));

await p.click('#d1 .chip'); ok('ш4: вывод Python', (await txt('#d1')).includes('z = 4.00'), await txt('#d1'));
const pick = async (want) => { for (const it of await p.$$('#pick .ex-item')) { const box = await it.$('input'); const on = want(await it.innerText()); if ((await box.isChecked()) !== on) await box.click(); } };
await pick((q) => q.includes('нарисовал'));
ok('ш4: «нарисовал эффект» → разбор', !(await check('pick')).includes('Верно') && (await txt('#pick')).includes('A/A'), await txt('#pick .out'));
await pick((q) => q.includes('сузил') || q.includes('неравны') || q.includes('меньшей выборке'));
ok('ш4: верно', (await check('pick')).includes('Верно'), await txt('#pick .out'));

await p.fill('#colab input', '0.97'); ok('ш5: обычный z → разбор', (await check('colab')).includes('обычного теста'), await txt('#colab .out'));
await p.fill('#colab input', '2.43'); ok('ш5: число совпало', (await check('colab')).includes('совпало'), await txt('#colab .out'));

for (const a of [1, 1, 1, 1]) { await p.focus('#quiz .opt[tabindex="0"]'); await K('ArrowDown', a); await K('Tab'); await K('Enter'); await K('Enter'); }
ok('урок пройден', (await txt('#finishHead')) === 'Урок пройден', `целей ${await p.$$eval('.goal.ok', (x) => x.length)}`);

await p.goto(BASE + '/learn/a4/');
const seen = new Set();
for (let i = 0; i < 160; i++) { await K('Tab'); seen.add(await p.evaluate(() => { const a = document.activeElement; const g = a?.closest('[id]'); return (a?.id || '') + '|' + (g?.id || ''); })); }
const all = [...seen].join(' ');
const need = ['why1', 'cov', 'sR', 'n3', 'd1', 'pick', 'colab', 'quiz'];
const miss = need.filter((n) => !all.includes(n));
ok(`Tab: достижимы ${need.length - miss.length}/${need.length}`, !miss.length, miss.join(', '));

const mp = await b.newPage({ viewport: { width: 375, height: 800 } });
await mp.goto(BASE + '/learn/a4/');
const over = await mp.evaluate(() => document.documentElement.scrollWidth - innerWidth);
ok('телефон: нет горизонтальной прокрутки', over <= 1, `лишние ${over}px`);
await mp.goto(BASE + '/data/');
ok('страница данных: есть ab_cuped', (await mp.innerText('body')).includes('ab_cuped'));

console.log(log.join('\n')); console.log(errs.length ? 'ОШИБКИ: ' + errs.join(' | ') : 'ошибок на странице нет');
await b.close();
