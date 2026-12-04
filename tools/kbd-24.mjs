// Урок 2.4 с клавиатуры, включая типичные ошибки и их диагностику.
import { chromium } from 'playwright-core';
const BASE = process.env.BASE || 'http://localhost:4321';
const b = await chromium.launch({ executablePath: 'C:/Program Files/Google/Chrome/Application/chrome.exe' });
const p = await b.newPage({ viewport: { width: 1280, height: 900 } });
const errs = []; p.on('pageerror', (e) => errs.push(e.message));
const K = async (k, n = 1) => { for (let i = 0; i < n; i++) await p.keyboard.press(k); };
const T = (t) => p.keyboard.type(t);
const txt = (s) => p.innerText(s).catch(() => '');
const cell = (g) => `#${g} td[tabindex="0"]`;
const sel = async (n) => { await p.keyboard.down('Shift'); await K('ArrowDown', n); await p.keyboard.up('Shift'); };
const log = []; const ok = (n, c, x = '') => log.push(`${c ? 'OK  ' : 'FAIL'} ${n}${x ? ' — ' + x.replace(/\s+/g, ' ').slice(0, 140) : ''}`);
const check = async (ex) => { await p.focus(`#${ex} [data-a=check]`); await K('Enter'); return txt(`#${ex} .out`); };
const rewrite = async (g, formula, rows) => { await p.focus(cell(g)); await K('Delete'); await T(formula); await K('Enter'); await K('ArrowUp'); await sel(rows); await p.keyboard.press('Control+d'); };

await p.goto(BASE + '/learn/2-4/');
// шаг 1: порог и условие
await p.focus(cell('grid1')); await K('ArrowRight', 2); await T('15000'); await K('Enter'); // H2
await K('ArrowUp'); await K('ArrowLeft', 2);   // F2
await T('=D2=Отменён'); await K('Enter');
ok('2.4 ш1: текст без кавычек → подсказка', (await txt('#out1')).includes('без кавычек'), await txt('#out1'));
await K('ArrowUp'); await K('Delete'); await T('=D2="отменён"'); await K('Enter'); await K('ArrowUp'); await sel(9); await p.keyboard.press('Control+d');
ok('2.4 ш1: условие и порог', (await txt('#out1')).includes('работает'), await txt('#out1'));
// шаг 2: схема IF по выбору строки
await p.focus(cell('grid2a')); await K('ArrowDown', 3);
ok('2.4 ш2: схема IF для строки', (await txt('#why2')).includes('строки'), await txt('#why2'));
// доставка: сначала с кавычками, потом граница, потом верно
await rewrite('grid2', '=IF(C2>=20000;"0";"1500")', 10);
ok('2.4 ш2: числа в кавычках', (await check('ex2')).includes('текст'), await txt('#ex2 .out'));
await rewrite('grid2', '=IF(C2>20000;0;1500)', 10);
ok('2.4 ш2: граница 20 000', (await check('ex2')).includes('границе'), await txt('#ex2 .out'));
await rewrite('grid2', '=IF(C2>=20000;0;1500)', 10);
ok('2.4 ш2: доставка верно', (await check('ex2')).includes('Верно'));
// шаг 3: три примера и приоритет
await p.focus('#pre3 .chip'); await K('Enter'); await K('Tab'); await K('Enter'); await K('Tab'); await K('Enter');
await rewrite('grid3', '=OR(B2="Астана";B2="Алматы";D2="В пути")', 9);
ok('2.4 ш3: всё внутри OR', (await check('ex3')).includes('Слишком много'), await txt('#ex3 .out'));
await rewrite('grid3', '=AND(OR(B2="Астана";B2="Алматы");D2="В пути")', 9);
ok('2.4 ш3: приоритет верно', (await check('ex3')).includes('Верно'));
// шаг 4: неверный порядок, граница, #N/A, верно
await rewrite('grid4', '=IFS(B2>=10000;"средний";B2>=30000;"крупный";TRUE;"малый")', 7);
ok('2.4 ш4: неверный порядок', (await check('ex4')).includes('порядок'), await txt('#ex4 .out'));
await rewrite('grid4', '=IFS(B2<=10000;"малый";B2<=30000;"средний";TRUE;"крупный")', 7);
ok('2.4 ш4: граница', (await check('ex4')).includes('границе'), await txt('#ex4 .out'));
await rewrite('grid4', '=IFS(B2<10000;"малый";B2<30000;"средний")', 7);
ok('2.4 ш4: #N/A', (await check('ex4')).includes('#N/A'), await txt('#ex4 .out'));
await rewrite('grid4', '=IFS(B2<10000;"малый";B2<30000;"средний";TRUE;"крупный")', 7);
ok('2.4 ш4: категории верно', (await check('ex4')).includes('Верно'));
for (const a of [1, 1, 2, 1]) { await p.focus('#quiz .opt[tabindex="0"]'); if (a === 0) await K('Space'); else await K('ArrowDown', a); await K('Tab'); await K('Enter'); await K('Enter'); }
ok('2.4 урок пройден', (await txt('#finishHead')) === 'Урок пройден', `целей ${await p.$$eval('.goal.ok', (x) => x.length)}`);
// Tab-аудит
await p.goto(BASE + '/learn/2-4/');
const seen = new Set();
for (let i = 0; i < 300; i++) { await K('Tab'); seen.add(await p.evaluate(() => { const a = document.activeElement; const g = a?.closest('[id]'); return (a?.id || '') + '|' + (g?.id || ''); })); }
const all = [...seen].join(' ');
const need = ['grid1', 'fill1', 'showF1', 'grid2a', 'grid2', 'ex2', 'pre3', 'grid3', 'ex3', 'grid4', 'ex4', 'quiz'];
const miss = need.filter((n) => !all.includes(n));
ok(`2.4 Tab: достижимы ${need.length - miss.length}/${need.length}`, !miss.length, miss.join(', '));
console.log(log.join('\n')); console.log(errs.length ? 'ОШИБКИ: ' + errs.join(' | ') : 'ошибок на странице нет');
await b.close();
