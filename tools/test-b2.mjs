// Урок B2: сессии, вовлечённость/отказы, уникальные пользователи, расхождения, экскурсия-самопроверка, урок пройден, Tab, телефон.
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
const pick = async (ex, want) => { for (const it of await p.$$(`#${ex} .ex-item`)) { const box = await it.$('input'); const on = want(await it.innerText()); if ((await box.isChecked()) !== on) await box.click(); } };

await p.goto(BASE + '/learn/b2/');
await p.evaluate(() => localStorage.clear()); await p.reload();

await p.fill('#n1 input', '3'); ok('ш1: 3 (посетители) → разбор', (await check('n1')).includes('посетители'), await txt('#n1 .out'));
await p.fill('#n1 input', '5'); ok('ш1: 5 сессий', (await check('n1')).includes('Верно'), await txt('#n1 .out'));

await classifyAll('eng', ['n', 'y', 'n', 'y', 'n', 'y']); ok('ш2: S3 как невовлечённая → разбор', (await check('eng')).includes('Верно 5 из 6'), await txt('#eng .out'));
await classifyAll('eng', ['n', 'y', 'y', 'y', 'n', 'y']); ok('ш2: верно', (await check('eng')).includes('Верно'));
await p.fill('#n2 input', '33.3'); ok('ш2: отказы GA4 вместо Метрики → разбор', (await check('n2')).includes('15 секунд'), await txt('#n2 .out'));
await p.fill('#n2 input', '50'); ok('ш2: 50% верно', (await check('n2')).includes('Верно'), await txt('#n2 .out'));

ok('ш3: сумма по дням 6 820', (await txt('#days')).replace(/\s/g, '').includes('6820'));
await pick('pick3', (q) => q.includes('ошибка GA4'));
ok('ш3: «ошибка GA4» → не верно', !(await check('pick3')).includes('Верно'));
await pick('pick3', (q) => q.includes('дважды') || q.includes('складываются в недельные') || q.includes('сразу за месяц'));
ok('ш3: верно', (await check('pick3')).includes('Верно'), await txt('#pick3 .out'));

await pick('pick4', (q) => q.includes('врёт'));
ok('ш4: «одна врёт» → не верно', !(await check('pick4')).includes('Верно'));
await pick('pick4', (q) => q.includes('Блокировщики') || q.includes('новая сессия') || q.includes('не на всех') || q.includes('часовой'));
ok('ш4: верно', (await check('pick4')).includes('Верно'), await txt('#pick4 .out'));

for (const c of await p.$$('#tour input')) await c.check();
ok('ш5: экскурсия — честная самооценка', (await txt('#tourNote')).includes('сайт не видит'), await txt('#tourNote'));

for (const a of [1, 1, 1, 1]) { await p.focus('#quiz .opt[tabindex="0"]'); await K('ArrowDown', a); await K('Tab'); await K('Enter'); await K('Enter'); }
ok('урок пройден', (await txt('#finishHead')) === 'Урок пройден', `целей ${await p.$$eval('.goal.ok', (x) => x.length)}`);

await p.goto(BASE + '/learn/b2/');
const seen = new Set();
for (let i = 0; i < 140; i++) { await K('Tab'); seen.add(await p.evaluate(() => { const a = document.activeElement; const g = a?.closest('[id]'); return (a?.id || '') + '|' + (g?.id || ''); })); }
const all = [...seen].join(' ');
const need = ['n1', 'eng', 'n2', 'pick3', 'pick4', 'tour', 'quiz'];
const miss = need.filter((x) => !all.includes(x));
ok(`Tab: достижимы ${need.length - miss.length}/${need.length}`, !miss.length, miss.join(', '));

const mp = await b.newPage({ viewport: { width: 375, height: 800 } });
await mp.goto(BASE + '/learn/b2/');
const over = await mp.evaluate(() => document.documentElement.scrollWidth - innerWidth);
ok('телефон: нет горизонтальной прокрутки', over <= 1, `лишние ${over}px`);
console.log(log.join('\n')); console.log(errs.length ? 'ОШИБКИ: ' + errs.join(' | ') : 'ошибок на странице нет');
await b.close();
