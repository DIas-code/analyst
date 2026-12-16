// Урок B3: метрики, таблица ДРР/ROMI с разборами, два SQL-задания, ловушки, урок пройден, Tab, телефон.
import { chromium } from 'playwright-core';
const BASE = process.env.BASE || 'https://data-analytics-course-theta.vercel.app';
const b = await chromium.launch({ executablePath: 'C:/Program Files/Google/Chrome/Application/chrome.exe' });
const p = await b.newPage({ viewport: { width: 1280, height: 900 } });
const errs = []; p.on('pageerror', (e) => errs.push(e.message));
const K = async (k, n = 1) => { for (let i = 0; i < n; i++) await p.keyboard.press(k); };
const T = (t) => p.keyboard.type(t);
const txt = (s) => p.innerText(s).catch(() => '');
const log = []; const ok = (n, c, x = '') => log.push(`${c ? 'OK  ' : 'FAIL'} ${n}${x && !c ? ' — ' + String(x).replace(/\s+/g, ' ').slice(0, 220) : ''}`);
const check = async (ex) => { await p.click(`#${ex} [data-a=check]`); await p.waitForTimeout(60); return txt(`#${ex} .out`); };
const classifyAll = async (ex, vals) => { const s = await p.$$(`#${ex} select`); for (let i = 0; i < s.length; i++) await s[i].selectOption(vals[i]); };
const pick = async (ex, want) => { for (const it of await p.$$(`#${ex} .ex-item`)) { const box = await it.$('input'); const on = want(await it.innerText()); if ((await box.isChecked()) !== on) await box.click(); } };

await p.goto(BASE + '/learn/b3/');
await p.evaluate(() => localStorage.clear()); await p.reload();

await classifyAll('cls', ['roas', 'drr', 'romi', 'roas', 'romi']); ok('ш1: «ниже — лучше» как ROAS → разбор', (await check('cls')).includes('Верно 4 из 5'), await txt('#cls .out'));
await classifyAll('cls', ['roas', 'drr', 'romi', 'drr', 'romi']); ok('ш1: верно', (await check('cls')).includes('Верно'));

const at = (r, c) => `#grid td[data-r="${r}"][data-c="${c}"]`;
const put = async (r, c, f) => { await p.click(at(r, c)); await K('Delete'); await T(f); await K('Enter'); };
const fill = async (c) => { await p.click(at(1, c)); await p.keyboard.down('Shift'); await K('ArrowDown', 2); await p.keyboard.up('Shift'); await p.keyboard.press('Control+d'); };
await put(1, 3, '=C2/B2'); ok('ш2: ROAS вместо ДРР → разбор', (await check('ex2')).includes('ROAS'), await txt('#ex2 .out'));
await put(1, 3, '=B2/C2'); ok('ш2: D2 верна → протяните', (await check('ex2')).includes('Протяните'), await txt('#ex2 .out'));
await fill(3);
await put(1, 4, '=(C2-B2)/B2'); ok('ш2: ROMI по выручке → разбор', (await check('ex2')).includes('маржу'), await txt('#ex2 .out'));
await put(1, 4, '=(C2*H1-B2)/B2'); await fill(4); ok('ш2: без $ → маржа уехала', (await check('ex2')).includes('уехала'), await txt('#ex2 .out'));
await put(1, 4, '=(C2*$H$1-B2)/B2'); await fill(4);
const w = await check('ex2'); ok('ш2: верно, ROMI Instagram −52,7%', w.includes('Верно') && /instagram: ДРР 84,6%, ROMI -52,7%/.test(w), w);

await p.waitForSelector('#tasks textarea', { timeout: 20000 });
const run = async (q) => { await p.fill('#tasks textarea', q); await p.focus('#tasks textarea'); await K('Control+Enter'); await p.waitForTimeout(500); return txt('#tasks .out'); };
const REV = "r AS (SELECT u.channel, SUM(e.amount) AS revenue FROM events AS e JOIN users AS u ON u.user_id = e.user_id WHERE e.event = 'purchase' GROUP BY u.channel)";
const S = 'WITH s AS (SELECT channel, SUM(spend) AS spend FROM marketing GROUP BY channel), ' + REV;
await p.click('#tasks [data-t="0"]');
ok('ш3.1: с organic → разбор', (await run(S + ' SELECT s.channel, ROUND(100.0 * s.spend / r.revenue, 1) AS drr FROM s JOIN r ON r.channel = s.channel')).includes('organic'), await txt('#tasks .out'));
ok('ш3.1: верно', (await run(S + ' SELECT s.channel, ROUND(100.0 * s.spend / r.revenue, 1) AS drr FROM s JOIN r ON r.channel = s.channel WHERE s.spend > 0')).includes('Верно'), await txt('#tasks .out'));
await p.click('#tasks [data-t="1"]');
const M = "WITH s AS (SELECT month, SUM(spend) AS spend FROM marketing GROUP BY month), r AS (SELECT substr(u.signup_date, 1, 7) AS month, SUM(e.amount) AS revenue FROM events AS e JOIN users AS u ON u.user_id = e.user_id WHERE e.event = 'purchase' AND u.channel <> 'organic' GROUP BY 1) ";
ok('ш3.2: без имени drr → разбор', (await run(M + 'SELECT s.month, ROUND(100.0 * s.spend / r.revenue, 1) FROM s JOIN r ON r.month = s.month')).includes('AS drr'), await txt('#tasks .out'));
ok('ш3.2: верно', (await run(M + 'SELECT s.month, ROUND(100.0 * s.spend / r.revenue, 1) AS drr FROM s JOIN r ON r.month = s.month')).includes('Верно'), await txt('#tasks .out'));
ok('ш3: подсказка про горизонт', (await txt('#monthNote')).includes('горизонте'));

await pick('pick', (q) => q.includes('ROAS 1,2'));
ok('ш4: «ROAS 1,2 окупилось» → не верно', !(await check('pick')).includes('Верно'));
await pick('pick', (q) => q.includes('ДРР 20%') || q.includes('пришла бы и так') || q.includes('короткого горизонта'));
ok('ш4: верно', (await check('pick')).includes('Верно'), await txt('#pick .out'));

for (const a of [1, 1, 1, 1]) { await p.focus('#quiz .opt[tabindex="0"]'); await K('ArrowDown', a); await K('Tab'); await K('Enter'); await K('Enter'); }
ok('урок пройден', (await txt('#finishHead')) === 'Урок пройден', `целей ${await p.$$eval('.goal.ok', (x) => x.length)}`);

await p.goto(BASE + '/learn/b3/');
const seen = new Set();
for (let i = 0; i < 160; i++) { await K('Tab'); seen.add(await p.evaluate(() => { const a = document.activeElement; const g = a?.closest('[id]'); return (a?.id || '') + '|' + (g?.id || ''); })); }
const all = [...seen].join(' ');
const need = ['cls', 'fill', 'showF', 'grid', 'ex2', 'tasks', 'pick', 'quiz'];
const miss = need.filter((x) => !all.includes(x));
ok(`Tab: достижимы ${need.length - miss.length}/${need.length}`, !miss.length, miss.join(', '));

const mp = await b.newPage({ viewport: { width: 375, height: 800 } });
await mp.goto(BASE + '/learn/b3/');
const over = await mp.evaluate(() => document.documentElement.scrollWidth - innerWidth);
ok('телефон: нет горизонтальной прокрутки', over <= 1, `лишние ${over}px`);
console.log(log.join('\n')); console.log(errs.length ? 'ОШИБКИ: ' + errs.join(' | ') : 'ошибок на странице нет');
await b.close();
