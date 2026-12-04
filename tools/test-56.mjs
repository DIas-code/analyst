// Сквозная проверка 5.6: случайные выборки, размер, смещение, классификация, тест.
import { chromium } from 'playwright-core';
const BASE = process.env.BASE || 'http://localhost:4321';
const b = await chromium.launch({ executablePath: 'C:/Program Files/Google/Chrome/Application/chrome.exe' });
const p = await b.newPage({ viewport: { width: 1280, height: 900 } });
const errs = []; p.on('pageerror', (e) => errs.push(e.message));
const log = []; const ok = (n, c, x = '') => log.push(`${c ? 'OK  ' : 'FAIL'} ${n}${x ? ' — ' + x.replace(/\s+/g, ' ').slice(0, 200) : ''}`);
const K = async (k, n = 1) => { for (let i = 0; i < n; i++) await p.keyboard.press(k); };
const txt = (q) => p.innerText(q).catch(() => '');
await p.goto(`${BASE}/learn/5-6/`, { waitUntil: 'load' });
for (let i = 0; i < 5; i++) await p.click('#draw1');
ok('пять выборок', await p.$eval('#g1', (g) => g.classList.contains('ok')), await txt('#log1'));
await p.click('#nc [data-i="0"]'); const s10 = await txt('#say2');
await p.focus('#nc [data-i="0"]'); await K('ArrowRight'); await K('ArrowRight');
ok('три размера', await p.$eval('#g2', (g) => g.classList.contains('ok')), s10 + ' || ' + (await txt('#say2')));
await p.click('#bc [data-i="0"]'); await p.click('#bc [data-i="1"]');
ok('смещение', await p.$eval('#g3', (g) => g.classList.contains('ok')), await txt('#say3'));
const sels = await p.$$('#cls select');
for (const [i, v] of ['ok', 'bias', 'bias', 'ok', 'bias'].entries()) await sels[i].selectOption(v);
await p.click('#cls [data-a="check"]');
ok('классификация', (await txt('#cls .out')).includes('Верно'), await txt('#cls .out'));
for (const a of [1, 1, 1, 1]) { await p.focus('#quiz .opt[tabindex="0"]'); await K('ArrowDown', a); await K('Tab'); await K('Enter'); await K('Enter'); }
ok('5.6 урок пройден', (await txt('#finishHead')) === 'Урок пройден', `целей ${await p.$$eval('.goal.ok', (x) => x.length)}`);
if (errs.length) ok('ошибки страницы', false, errs.join(' | '));
console.log(log.join('\n'));
await b.close();
