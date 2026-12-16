// Урок B5: LTV/CAC, два SQL-задания, кривая окупаемости, ловушки, урок пройден, Tab, телефон.
import { chromium } from 'playwright-core';
const BASE = process.env.BASE || 'https://data-analytics-course-theta.vercel.app';
const b = await chromium.launch({ executablePath: 'C:/Program Files/Google/Chrome/Application/chrome.exe' });
const p = await b.newPage({ viewport: { width: 1280, height: 900 } });
const errs = []; p.on('pageerror', (e) => errs.push(e.message));
const K = async (k, n = 1) => { for (let i = 0; i < n; i++) await p.keyboard.press(k); };
const txt = (s) => p.innerText(s).catch(() => '');
const log = []; const ok = (n, c, x = '') => log.push(`${c ? 'OK  ' : 'FAIL'} ${n}${x && !c ? ' — ' + String(x).replace(/\s+/g, ' ').slice(0, 260) : ''}`);
const check = async (ex) => { await p.click(`#${ex} [data-a=check]`); await p.waitForTimeout(60); return txt(`#${ex} .out`); };
const classifyAll = async (ex, vals) => { const s = await p.$$(`#${ex} select`); for (let i = 0; i < s.length; i++) await s[i].selectOption(vals[i]); };
const pick = async (ex, want) => { for (const it of await p.$$(`#${ex} .ex-item`)) { const box = await it.$('input'); const on = want(await it.innerText()); if ((await box.isChecked()) !== on) await box.click(); } };

await p.goto(BASE + '/learn/b5/');
await p.evaluate(() => localStorage.clear()); await p.reload();

await classifyAll('cls', ['loss', 'good', 'thin', 'good']); ok('ш1: выручка вместо прибыли → разбор', (await check('cls')).includes('Верно 3 из 4'), await txt('#cls .out'));
await classifyAll('cls', ['loss', 'good', 'thin', 'loss']); ok('ш1: верно', (await check('cls')).includes('Верно'));

await p.waitForSelector('#tasks textarea', { timeout: 20000 });
const run = async (q) => { await p.fill('#tasks textarea', q); await p.focus('#tasks textarea'); await K('Control+Enter'); await p.waitForTimeout(600); return txt('#tasks .out'); };
const C = "WITH c AS (SELECT user_id, channel, signup_date FROM users WHERE signup_date <= '2026-10-05') ";
const R = "(SELECT c.channel, SUM(e.amount) AS revenue FROM c JOIN events AS e ON e.user_id = c.user_id WHERE e.event = 'purchase' AND julianday(e.event_date) - julianday(c.signup_date) < 56 GROUP BY c.channel) AS r";
await p.click('#tasks [data-t="0"]');
const buyers = C + "SELECT c.channel, ROUND(1.0 * SUM(e.amount) / COUNT(DISTINCT c.user_id)) AS ltv56 FROM c JOIN events AS e ON e.user_id = c.user_id WHERE e.event = 'purchase' AND julianday(e.event_date) - julianday(c.signup_date) < 56 GROUP BY c.channel";
ok('ш2.1: деление на покупателей → разбор', (await run(buyers)).includes('покупателей'), await txt('#tasks .out'));
ok('ш2.1: верно', (await run(C + `SELECT n.channel, ROUND(1.0 * r.revenue / n.users) AS ltv56 FROM (SELECT channel, COUNT(*) AS users FROM c GROUP BY channel) AS n JOIN ${R} ON r.channel = n.channel`)).includes('Верно'), await txt('#tasks .out'));
await p.click('#tasks [data-t="1"]');
const LTV = C.replace('WITH ', 'WITH ').trim() + `, ltv AS (SELECT n.channel, 1.0 * r.revenue / n.users AS ltv56 FROM (SELECT channel, COUNT(*) AS users FROM c GROUP BY channel) AS n JOIN ${R} ON r.channel = n.channel), cac AS (SELECT m.channel, 1.0 * SUM(m.spend) / (SELECT COUNT(*) FROM users AS u WHERE u.channel = m.channel) AS cac FROM marketing AS m GROUP BY m.channel) `;
ok('ш2.2: без маржи → разбор', (await run(LTV + 'SELECT ltv.channel, ROUND(ltv.ltv56 / cac.cac, 2) AS ltv_cac FROM ltv JOIN cac ON cac.channel = ltv.channel WHERE cac.cac > 0')).includes('маржу'), await txt('#tasks .out'));
ok('ш2.2: верно', (await run(LTV + 'SELECT ltv.channel, ROUND(0.4 * ltv.ltv56 / cac.cac, 2) AS ltv_cac FROM ltv JOIN cac ON cac.channel = ltv.channel WHERE cac.cac > 0')).includes('Верно'), await txt('#tasks .out'));

ok('ш3: график и таблица', (await p.$('#chart svg')) !== null && (await txt('#ctab')).includes('referral'));
await p.fill('#n3 input', '1'); ok('ш3: неделя 1 → разбор', (await check('n3')).includes('меньше CAC'), await txt('#n3 .out'));
await p.fill('#n3 input', '2'); ok('ш3: неделя 2 верно', (await check('n3')).includes('Верно'), await txt('#n3 .out'));

await pick('pick', (q) => q.includes('отключить'));
ok('ш4: «отключить» → не верно', !(await check('pick')).includes('Верно'));
await pick('pick', (q) => q.includes('40 пользователей') || q.includes('без одинакового срока') || q.includes('Средний CAC'));
ok('ш4: верно', (await check('pick')).includes('Верно'), await txt('#pick .out'));

for (const a of [1, 1, 1, 1]) { await p.focus('#quiz .opt[tabindex="0"]'); await K('ArrowDown', a); await K('Tab'); await K('Enter'); await K('Enter'); }
ok('урок пройден', (await txt('#finishHead')) === 'Урок пройден', `целей ${await p.$$eval('.goal.ok', (x) => x.length)}`);

await p.goto(BASE + '/learn/b5/');
const seen = new Set();
for (let i = 0; i < 140; i++) { await K('Tab'); seen.add(await p.evaluate(() => { const a = document.activeElement; const g = a?.closest('[id]'); return (a?.id || '') + '|' + (g?.id || ''); })); }
const all = [...seen].join(' ');
const need = ['cls', 'tasks', 'n3', 'pick', 'quiz'];
const miss = need.filter((x) => !all.includes(x));
ok(`Tab: достижимы ${need.length - miss.length}/${need.length}`, !miss.length, miss.join(', '));

const mp = await b.newPage({ viewport: { width: 375, height: 800 } });
await mp.goto(BASE + '/learn/b5/');
const over = await mp.evaluate(() => document.documentElement.scrollWidth - innerWidth);
ok('телефон: нет горизонтальной прокрутки', over <= 1, `лишние ${over}px`);
console.log(log.join('\n')); console.log(errs.length ? 'ОШИБКИ: ' + errs.join(' | ') : 'ошибок на странице нет');
await b.close();
