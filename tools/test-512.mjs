// Сквозная проверка 5.12: четыре набора, сила связи, третья переменная, причинность, тест.
import { chromium } from 'playwright-core';
const BASE = process.env.BASE || 'http://localhost:4321';
const b = await chromium.launch({ executablePath: 'C:/Program Files/Google/Chrome/Application/chrome.exe' });
const p = await b.newPage({ viewport: { width: 1280, height: 900 } });
const errs = []; p.on('pageerror', (e) => errs.push(e.message));
const log = []; const ok = (n, c, x = '') => log.push(`${c ? 'OK  ' : 'FAIL'} ${n}${x ? ' — ' + x.replace(/\s+/g, ' ').slice(0, 220) : ''}`);
const K = async (k, n = 1) => { for (let i = 0; i < n; i++) await p.keyboard.press(k); };
const txt = (q) => p.innerText(q).catch(() => '');
await p.goto(`${BASE}/learn/5-12/`, { waitUntil: 'load' });
const says = [];
await p.click('#dc [data-i="0"]'); says.push(await txt('#say1'));
for (let i = 0; i < 3; i++) { await p.focus('#dc [aria-checked="true"]'); await K('ArrowRight'); says.push(await txt('#say1')); }
ok('четыре набора', await p.$eval('#g1', (g) => g.classList.contains('ok')), says.map((s) => s.slice(0, 12)).join(' | '));
await p.focus('#rhoR'); await K('ArrowLeft', 2); await K('ArrowRight', 6);
ok('сила связи', await p.$eval('#g2', (g) => g.classList.contains('ok')), await txt('#say2'));
const s3 = [];
for (let i = 0; i < 3; i++) { await p.click(`#tc [data-i="${i}"]`); s3.push(await txt('#say3')); }
ok('третья переменная: r без температуры около 0', /r = −?0([,.]0\d)?\./.test(s3[2]) || /r = −?0,0/.test(s3[2]), s3.join(' || '));
const ids = await p.$$eval('clipPath', (c) => c.map((x) => x.id));
ok('уникальные id clipPath', new Set(ids).size === ids.length, ids.join(','));
const sels = await p.$$('#cls select');
for (const [i, v] of ['cause', 'assoc', 'assoc', 'assoc', 'cause'].entries()) await sels[i].selectOption(v);
await p.click('#cls [data-a="check"]');
ok('причинность', (await txt('#cls .out')).includes('Верно'), await txt('#cls .out'));
for (const a of [1, 1, 1, 1]) { await p.focus('#quiz .opt[tabindex="0"]'); await K('ArrowDown', a); await K('Tab'); await K('Enter'); await K('Enter'); }
ok('5.12 урок пройден', (await txt('#finishHead')) === 'Урок пройден', `целей ${await p.$$eval('.goal.ok', (x) => x.length)}`);
if (errs.length) ok('ошибки страницы', false, errs.join(' | '));
console.log(log.join('\n'));
await b.close();
