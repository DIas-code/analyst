// Урок 2.8: конструктор сводной таблицы с клавиатуры и три задачи.
import { chromium } from 'playwright-core';
const BASE = process.env.BASE || 'http://localhost:4321';
const b = await chromium.launch({ executablePath: 'C:/Program Files/Google/Chrome/Application/chrome.exe' });
const p = await b.newPage({ viewport: { width: 1280, height: 900 } });
const errs = []; p.on('pageerror', (e) => errs.push(e.message));
const K = async (k, n = 1) => { for (let i = 0; i < n; i++) await p.keyboard.press(k); };
const txt = (s) => p.innerText(s).catch(() => '');
const log = []; const ok = (n, c, x = '') => log.push(`${c ? 'OK  ' : 'FAIL'} ${n}${x ? ' — ' + x.replace(/\s+/g, ' ').slice(0, 140) : ''}`);
// выбор в <select> клавиатурой: фокус и стрелки до нужного значения
const pick = async (sel, value) => {
  await p.focus(sel);
  const opts = await p.$$eval(sel + ' option', (o) => o.map((x) => x.value));
  const cur = await p.$eval(sel, (s) => s.value);
  const d = opts.indexOf(value) - opts.indexOf(cur);
  await K(d > 0 ? 'ArrowDown' : 'ArrowUp', Math.abs(d) || 0);
};
const box = async (sel) => { await p.focus(sel); await K('Space'); };
const num = async (ex, v) => { await p.focus(`#${ex} input`); await p.keyboard.type(String(v)); await K('Enter'); return txt(`#${ex} .out`); };

await p.goto(BASE + '/learn/2-8/');
await pick('#p1-r', 'city'); await pick('#p1-v', 'revenue'); await pick('#p1-a', 'SUM');
ok('2.8 ш1 выручка по городам', (await txt('#p1-say')).includes('Готово'), await txt('#p1-t'));
await pick('#p2-c', 'category'); await pick('#p2-a', 'COUNT'); await pick('#p2-v', 'order_id'); await pick('#p2-a', 'COUNTUNIQUE');
ok('2.8 ш2 столбцы и функции', (await txt('#p2-say')).includes('COUNTUNIQUE'), await txt('#p2-say'));
await box('#pv3 input[data-f="status"][value="Отменён"]'); await box('#p3-p');
ok('2.8 ш3 фильтр и доли', (await txt('#p3-say')).includes('23%'), await txt('#p3-say'));
ok('2.8 ш4а: с отменами', (await num('ex4a', 257400)).includes('включая отменённый'));
await p.focus('#ex4a input'); await p.keyboard.press('Control+a'); await p.keyboard.type('125400'); await K('Enter');
ok('2.8 ш4а верно', (await txt('#ex4a .out')).includes('Верно'));
ok('2.8 ш4б: строки вместо штук', (await num('ex4b', 6)).includes('строк'));
await p.focus('#ex4b input'); await p.keyboard.press('Control+a'); await p.keyboard.type('10'); await K('Enter');
ok('2.8 ш4в: COUNTA вместо заказов', (await num('ex4c', 6)).includes('COUNTUNIQUE'));
await p.focus('#ex4c input'); await p.keyboard.press('Control+a'); await p.keyboard.type('3'); await K('Enter');
ok('2.8 ш4 все задачи', (await p.$eval('#g4', (g) => g.classList.contains('ok'))));
for (const a of [1, 2, 1, 1]) { await p.focus('#quiz .opt[tabindex="0"]'); await K('ArrowDown', a); await K('Tab'); await K('Enter'); await K('Enter'); }
ok('2.8 урок пройден', (await txt('#finishHead')) === 'Урок пройден', `целей ${await p.$$eval('.goal.ok', (x) => x.length)}`);
console.log(log.join('\n')); console.log(errs.length ? 'ОШИБКИ: ' + errs.join(' | ') : 'ошибок на странице нет');
await b.close();
