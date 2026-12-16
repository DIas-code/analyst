// Урок B4: один путь, симулятор шести моделей (сумма постоянна), линейная для Instagram, задачи, урок пройден, Tab, телефон.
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
const num = (s) => +String(s).replace(/\s| /g, '').replace(',', '.');

await p.goto(BASE + '/learn/b4/');
await p.evaluate(() => localStorage.clear()); await p.reload();

await classifyAll('cls', ['direct', 'direct', 'instagram', 'all']); ok('ш1: последний значимый = Direct → разбор', (await check('cls')).includes('Верно 3 из 4'), await txt('#cls .out'));
await classifyAll('cls', ['direct', 'google', 'instagram', 'all']); ok('ш1: верно', (await check('cls')).includes('Верно'));

const ig = async () => num((await txt('#bars')).match(/Instagram\s+([\d ,]+)/)[1]);
const sums = [];
for (const k of ['last', 'lastnd', 'first', 'linear', 'decay', 'pos']) {
  await p.click(`#models [data-k="${k}"]`);
  const vals = [...(await txt('#bars')).matchAll(/(Instagram|Google|Email|Referral|Direct)\s+([\d ,]+)/g)].map((m) => num(m[2]));
  sums.push(Math.round(vals.reduce((a, x) => a + x, 0)));
  log.push(`     ${k}: Instagram ${await ig()}`);
}
ok('ш2: сумма в каждой модели 800', sums.every((s) => Math.abs(s - 800) <= 1), sums);
await p.click('#models [data-k="last"]'); const l = await ig(); await p.click('#models [data-k="first"]'); const f = await ig();
ok('ш2: Instagram 50 → 280', l === 50 && f === 280, `${l} → ${f}`);

await p.fill('#n3 input', '280'); ok('ш3: первый клик → разбор', (await check('n3')).includes('первый клик'), await txt('#n3 .out'));
await p.fill('#n3 input', '330'); ok('ш3: 330 → разбор', (await check('n3')).includes('треть'), await txt('#n3 .out'));
await p.fill('#n3 input', '133.3'); ok('ш3: 133,3 верно', (await check('n3')).includes('Верно'), await txt('#n3 .out'));

await classifyAll('task', ['first', 'first', 'multi']); ok('ш4: дожим как первый → разбор', (await check('task')).includes('Верно 2 из 3'));
await classifyAll('task', ['first', 'lastnd', 'multi']); ok('ш4: верно', (await check('task')).includes('Верно'));
await pick('pick', (q) => q.includes('отключить без потерь'));
ok('ш4: «отключить» → не верно', !(await check('pick')).includes('Верно'));
await pick('pick', (q) => q.includes('не доказывает') || q.includes('с 2023') || q.includes('следствие'));
ok('ш4: верно', (await check('pick')).includes('Верно'), await txt('#pick .out'));

for (const a of [1, 1, 1, 1]) { await p.focus('#quiz .opt[tabindex="0"]'); await K('ArrowDown', a); await K('Tab'); await K('Enter'); await K('Enter'); }
ok('урок пройден', (await txt('#finishHead')) === 'Урок пройден', `целей ${await p.$$eval('.goal.ok', (x) => x.length)}`);

await p.goto(BASE + '/learn/b4/');
const seen = new Set();
for (let i = 0; i < 140; i++) { await K('Tab'); seen.add(await p.evaluate(() => { const a = document.activeElement; const g = a?.closest('[id]'); return (a?.id || '') + '|' + (g?.id || ''); })); }
const all = [...seen].join(' ');
const need = ['cls', 'models', 'n3', 'task', 'pick', 'quiz'];
const miss = need.filter((x) => !all.includes(x));
ok(`Tab: достижимы ${need.length - miss.length}/${need.length}`, !miss.length, miss.join(', '));

const mp = await b.newPage({ viewport: { width: 375, height: 800 } });
await mp.goto(BASE + '/learn/b4/');
const over = await mp.evaluate(() => document.documentElement.scrollWidth - innerWidth);
ok('телефон: нет горизонтальной прокрутки', over <= 1, `лишние ${over}px`);
console.log(log.join('\n')); console.log(errs.length ? 'ОШИБКИ: ' + errs.join(' | ') : 'ошибок на странице нет');
await b.close();
