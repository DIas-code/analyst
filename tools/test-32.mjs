// Урок 3.2 (перенесённый WHERE): пять шагов, ошибки, настоящая база, прогресс.
import { chromium } from 'playwright-core';
const BASE = process.env.BASE || 'http://localhost:4321';
const SHOT = process.env.SHOT;
const b = await chromium.launch({ executablePath: 'C:/Program Files/Google/Chrome/Application/chrome.exe' });
const p = await b.newPage({ viewport: { width: 1280, height: 900 } });
const errs = []; p.on('pageerror', (e) => errs.push(e.message));
const K = async (k, n = 1) => { for (let i = 0; i < n; i++) await p.keyboard.press(k); };
const txt = (s) => p.innerText(s).catch(() => '');
const log = []; const ok = (n, c, x = '') => log.push(`${c ? 'OK  ' : 'FAIL'} ${n}${x ? ' — ' + x.replace(/\s+/g, ' ').slice(0, 150) : ''}`);
const setCode = async (q) => { await p.fill('#code', q); await p.focus('#code'); await p.keyboard.press('Control+Enter'); await p.waitForTimeout(300); return txt('#out'); };

await p.goto(BASE + '/learn/3-2/');
await p.waitForFunction(() => document.getElementById('dbState')?.textContent?.includes('готова'), null, { timeout: 20000 });
ok('3.2 база загрузилась', true, await txt('#dbState'));
await p.focus('#t1 th[data-col="city"]'); await K('Enter');
ok('3.2 ш1', await p.$eval('#g1', (g) => g.classList.contains('ok')));
for (const i of [1, 2, 3]) { await p.focus(`#presets .chip[data-i="${i}"]`); await K('Enter'); }
ok('3.2 ш2', await p.$eval('#g2', (g) => g.classList.contains('ok')));
for (const c of ['select', 'from', 'where']) await p.click(`#qbox [data-c="${c}"]`);
ok('3.2 ш3', await p.$eval('#g3', (g) => g.classList.contains('ok')));
ok('3.2 ш4: текст без кавычек — понятная ошибка оригинала', (await setCode("SELECT *\nFROM orders\nWHERE city = Астана")).includes('без кавычек'));
ok('3.2 ш4: опечатка в таблице + сообщение базы', (await setCode("SELECT * FROM order WHERE city = 'Астана'")).includes('orders'), await txt('#out'));
ok('3.2 ш4: верно', (await setCode("SELECT *\nFROM orders\nWHERE city = 'Астана';")).includes('Верно'));
await p.click('#tabs [data-t="1"]');
const beyond = await setCode('SELECT customer, amount FROM orders WHERE amount > 30000 ORDER BY amount DESC');
ok('3.2 ш4: ORDER BY (сверх урока) выполнен базой', beyond.includes('следующих уроков'), beyond);
for (const a of [0, 1, 0]) { await p.click(`#quiz [data-o="${a}"]`); await p.click('#qCheck'); await p.click('#qNext'); }
ok('3.2 ш5 и урок пройден', (await p.$$eval('.bar .dn', (x) => x.length)) === 5, `шагов: ${await txt('#pct')}`);
const st = await p.evaluate(() => localStorage.getItem('da-progress-v1'));
ok('3.2 прогресс сохранён', /"3\.2":\{"steps":\[1,2,3,4,5\],"passed"/.test(st), st.slice(0, 120));
await p.reload(); await p.waitForTimeout(500);
ok('3.2 после обновления шаги остаются выполненными', (await p.$$eval('.bar .dn', (x) => x.length)) === 5);
if (SHOT) { await p.goto(BASE + '/learn/3-2/'); await p.screenshot({ path: SHOT }); }
console.log(log.join('\n')); console.log(errs.length ? 'ОШИБКИ: ' + errs.join(' | ') : 'ошибок на странице нет');
await b.close();
