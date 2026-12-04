// Сквозная проверка 5.2: меры с клавиатуры, ползунок, выбор меры, медиана вручную, тест.
import { chromium } from 'playwright-core';
const BASE = process.env.BASE || 'http://localhost:4321';
const b = await chromium.launch({ executablePath: 'C:/Program Files/Google/Chrome/Application/chrome.exe' });
const p = await b.newPage({ viewport: { width: 1280, height: 900 } });
const errs = []; p.on('pageerror', (e) => errs.push(e.message));
const log = []; const ok = (n, c, x = '') => log.push(`${c ? 'OK  ' : 'FAIL'} ${n}${x ? ' — ' + x.replace(/\s+/g, ' ').slice(0, 170) : ''}`);
const K = async (k, n = 1) => { for (let i = 0; i < n; i++) await p.keyboard.press(k); };
const txt = (q) => p.innerText(q).catch(() => '');
await p.goto(`${BASE}/learn/5-2/`, { waitUntil: 'load' });
await p.focus('#mc [tabindex="0"]'); await K('ArrowRight'); await K('ArrowRight');
ok('мода подсвечивает 4 заказа', (await p.$$('#row span.on')).length === 4, await txt('#say1'));
await K('ArrowRight');
ok('три меры', await p.$eval('#g1', (g) => g.classList.contains('ok')), await txt('#say1'));
const before = await txt('#sim');
await p.focus('#big'); await K('PageUp', 3); await K('End');
const after = await txt('#sim');
ok('ползунок двигает среднее, а медиану почти нет', before !== after && /\+/.test(after), after);
ok('цель шага 2', await p.$eval('#g2', (g) => g.classList.contains('ok')));
const sels = await p.$$('#cls select');
for (const [i, v] of ['median', 'mean', 'mode', 'median', 'mean'].entries()) await sels[i].selectOption(v);
await p.click('#cls [data-a="check"]');
ok('выбор меры', (await txt('#cls .out')).includes('Верно'), await txt('#cls .out'));
for (const [h, w, e, r] of [['#q1', 18500, 'пятое', 21600], ['#q2', 21600, 'нечётное', 18500]]) {
  await p.fill(`${h} input`, String(w)); await p.focus(`${h} input`); await K('Enter'); ok(`${h} ошибка`, (await txt(`${h} .out`)).includes(e), await txt(`${h} .out`));
  await p.fill(`${h} input`, String(r)); await K('Enter'); ok(`${h} верно`, (await txt(`${h} .out`)).includes('Верно'), await txt(`${h} .out`));
}
for (const a of [1, 2, 1, 1]) { await p.focus('#quiz .opt[tabindex="0"]'); await K('ArrowDown', a); await K('Tab'); await K('Enter'); await K('Enter'); }
ok('5.2 урок пройден', (await txt('#finishHead')) === 'Урок пройден', `целей ${await p.$$eval('.goal.ok', (x) => x.length)}`);
if (errs.length) ok('ошибки страницы', false, errs.join(' | '));
console.log(log.join('\n'));
await b.close();
