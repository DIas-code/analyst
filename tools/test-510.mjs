// Сквозная проверка 5.10: H0/H1, перемешивание, размер выборки, чтение p-value, тест.
import { chromium } from 'playwright-core';
const BASE = process.env.BASE || 'http://localhost:4321';
const b = await chromium.launch({ executablePath: 'C:/Program Files/Google/Chrome/Application/chrome.exe' });
const p = await b.newPage({ viewport: { width: 1280, height: 900 } });
const errs = []; p.on('pageerror', (e) => errs.push(e.message));
const log = []; const ok = (n, c, x = '') => log.push(`${c ? 'OK  ' : 'FAIL'} ${n}${x ? ' — ' + x.replace(/\s+/g, ' ').slice(0, 220) : ''}`);
const K = async (k, n = 1) => { for (let i = 0; i < n; i++) await p.keyboard.press(k); };
const txt = (q) => p.innerText(q).catch(() => '');
await p.goto(`${BASE}/learn/5-10/`, { waitUntil: 'load' });
const sels = await p.$$('#cls select');
for (const [i, v] of ['h0', 'h1', 'h0', 'h1'].entries()) await sels[i].selectOption(v);
await p.click('#cls [data-a="check"]');
ok('H0/H1', (await txt('#cls .out')).includes('Верно'), await txt('#cls .out'));
await p.click('#shuffle');
const pv = Number((await txt('#pOut')).match(/p-value\s+([\d,]+)/)[1].replace(',', '.'));
ok('перестановочный p-value около 0,15', pv > 0.1 && pv < 0.22, await txt('#pOut'));
await p.click('#nc [data-i="0"]'); const n1 = await txt('#nOut'); await p.click('#nc [data-i="1"]');
ok('1 000 — не значимо, 5 000 — значимо', /не значимо/.test(n1) && /значимо/.test(await txt('#nOut')) && !/не значимо/.test(await txt('#nOut')), n1 + ' || ' + (await txt('#nOut')));
for (const it of await p.$$('#pick .ex-item')) { const q = await it.innerText(); if (/примерно в 3%|статистически значима/.test(q)) await (await it.$('input')).check(); }
await p.click('#pick [data-a="check"]');
ok('чтение p-value', (await txt('#pick .out')).includes('Верно'), await txt('#pick .out'));
for (const a of [1, 1, 1, 1]) { await p.focus('#quiz .opt[tabindex="0"]'); await K('ArrowDown', a); await K('Tab'); await K('Enter'); await K('Enter'); }
ok('5.10 урок пройден', (await txt('#finishHead')) === 'Урок пройден', `целей ${await p.$$eval('.goal.ok', (x) => x.length)}`);
if (errs.length) ok('ошибки страницы', false, errs.join(' | '));
console.log(log.join('\n'));
await b.close();
