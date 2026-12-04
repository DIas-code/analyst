// Сквозная проверка 5.11: виды ошибок, ложные тревоги, мощность, множественные сравнения, тест.
import { chromium } from 'playwright-core';
const BASE = process.env.BASE || 'http://localhost:4321';
const b = await chromium.launch({ executablePath: 'C:/Program Files/Google/Chrome/Application/chrome.exe' });
const p = await b.newPage({ viewport: { width: 1280, height: 900 } });
const errs = []; p.on('pageerror', (e) => errs.push(e.message));
const log = []; const ok = (n, c, x = '') => log.push(`${c ? 'OK  ' : 'FAIL'} ${n}${x ? ' — ' + x.replace(/\s+/g, ' ').slice(0, 220) : ''}`);
const K = async (k, n = 1) => { for (let i = 0; i < n; i++) await p.keyboard.press(k); };
const txt = (q) => p.innerText(q).catch(() => '');
await p.goto(`${BASE}/learn/5-11/`, { waitUntil: 'load' });
const sels = await p.$$('#cls select');
for (const [i, v] of ['i', 'ii', 'ok', 'ok'].entries()) await sels[i].selectOption(v);
await p.click('#cls [data-a="check"]');
ok('виды ошибок', (await txt('#cls .out')).includes('Верно'), await txt('#cls .out'));
await p.click('#aa'); const s1 = await txt('#say2'); await p.click('#aa');
const fa = Number((await txt('#say2')).match(/(\d+) из 100/)[1]);
ok('ложные тревоги около 5', fa <= 12 && await p.$eval('#g2', (g) => g.classList.contains('ok')), s1 + ' || ' + (await txt('#say2')));
await p.click('#ab'); const low = await txt('#pwOut');
await p.focus('#nR'); await K('End'); await p.click('#ab');
const hi = Number((await txt('#pwOut')).match(/заметили\s+(\d+) из 100/)[1]);
ok('мощность растёт с n', hi >= 85 && await p.$eval('#g3', (g) => g.classList.contains('ok')), low + ' || ' + (await txt('#pwOut')));
await p.fill('#q1 input', '100'); await p.focus('#q1 input'); await K('Enter'); ok('множественные: ошибка', (await txt('#q1 .out')).includes('складывать'), await txt('#q1 .out'));
await p.fill('#q1 input', '64.2'); await K('Enter'); ok('множественные: верно', (await txt('#q1 .out')).includes('Верно'), await txt('#q1 .out'));
for (const a of [1, 1, 1, 1]) { await p.focus('#quiz .opt[tabindex="0"]'); await K('ArrowDown', a); await K('Tab'); await K('Enter'); await K('Enter'); }
ok('5.11 урок пройден', (await txt('#finishHead')) === 'Урок пройден', `целей ${await p.$$eval('.goal.ok', (x) => x.length)}`);
if (errs.length) ok('ошибки страницы', false, errs.join(' | '));
console.log(log.join('\n'));
await b.close();
