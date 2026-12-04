// Урок 2.7 с клавиатуры, включая типичные ошибки поиска.
import { chromium } from 'playwright-core';
const BASE = process.env.BASE || 'http://localhost:4321';
const b = await chromium.launch({ executablePath: 'C:/Program Files/Google/Chrome/Application/chrome.exe' });
const p = await b.newPage({ viewport: { width: 1280, height: 900 } });
const errs = []; p.on('pageerror', (e) => errs.push(e.message));
const K = async (k, n = 1) => { for (let i = 0; i < n; i++) await p.keyboard.press(k); };
const T = (t) => p.keyboard.type(t);
const txt = (s) => p.innerText(s).catch(() => '');
const cell = (g) => `#${g} td[tabindex="0"]`;
const sel = async (n, dir = 'ArrowDown') => { await p.keyboard.down('Shift'); await K(dir, n); await p.keyboard.up('Shift'); };
const log = []; const ok = (n, c, x = '') => log.push(`${c ? 'OK  ' : 'FAIL'} ${n}${x ? ' — ' + x.replace(/\s+/g, ' ').slice(0, 140) : ''}`);
const check = async (ex) => { await p.focus(`#${ex} [data-a=check]`); await K('Enter'); return txt(`#${ex} .out`); };
// Playwright набирает кириллицу без keydown, поэтому правка — через F2 и выделение всего текста
const put = async (g, f, rows) => { await p.focus(cell(g)); await K('ArrowDown'); await K('ArrowUp'); await K('F2'); await p.keyboard.press('Control+a'); await T(f); await K('Enter'); await K('ArrowUp'); if (rows) { await sel(rows); await p.keyboard.press('Control+d'); } };

await p.goto(BASE + '/learn/2-7/');
for (const k of ['P12', 'P01', 'P99']) { await p.focus(cell('grid1')); await K('ArrowUp'); await K('F2'); await p.keyboard.press('Control+a'); await T(k); await K('Enter'); }
ok('2.7 ш1 поиск и #N/A', (await txt('#out1')).includes('#N/A'), await txt('#out1'));
await put('grid2', '=XLOOKUP(B2;G2:G17;H2:H17)', 7);
const e2 = await check('ex2');
ok('2.7 ш2: незакреплённый справочник не принят', e2.length > 0 && !e2.includes('Верно'), e2);
await put('grid2', '=XLOOKUP(B2;$G$2:$G$17;$H$2:$H$17)', 7);
await p.focus(cell('grid2')); await K('ArrowDown'); await K('ArrowUp'); await K('ArrowRight');
await K('F2'); await p.keyboard.press('Control+a'); await T('=XLOOKUP(B2;$G$2:$G$17;$I$2:$I$17)'); await K('Enter'); await K('ArrowUp'); await sel(7); await p.keyboard.press('Control+d');
ok('2.7 ш2 верно', (await check('ex2')).includes('Верно'), await txt('#ex2 .out'));
await p.focus('#mode3 .chip'); await K('Enter'); const s3a = await txt('#say3'); await K('Tab'); await K('Enter');
ok('2.7 ш3 демо TRUE/FALSE', s3a.includes('Неверно') && (await txt('#say3')).includes('совпали'), s3a);
await put('grid3', '=VLOOKUP(B2;$H$2:$K$17;4)', 7);
ok('2.7 ш3: без FALSE не принято', !(await check('ex3')).startsWith('Верно'), await txt('#ex3 .out'));
await put('grid3', '=VLOOKUP(B2;$H$2:$K$17;4;FALSE)', 7);
ok('2.7 ш3 верно', (await check('ex3')).includes('Верно'), await txt('#ex3 .out'));
for (const t of ['четвёртого аргумента', 'IFERROR превращает', 'пробелом']) for (const x of await p.$$('#ex4a .ex-item')) if ((await x.innerText()).includes(t)) { await (await x.$('input')).focus(); await K('Space'); }
ok('2.7 ш4а что не так', (await check('ex4a')).includes('Верно'), await txt('#ex4a .out'));
await put('grid4', '=XLOOKUP(B2;$H$2:$H$17;$K$2:$K$17;"нет в справочнике")', 7);
ok('2.7 ш4б: ключ с пробелом', (await check('ex4b')).includes('пробел'), await txt('#ex4b .out'));
await put('grid4', '=XLOOKUP(TRIM(B2);$H$2:$H$17;$K$2:$K$17;"нет в справочнике")', 7);
ok('2.7 ш4б верно', (await check('ex4b')).includes('Верно'), await txt('#ex4b .out'));
for (const a of [1, 1, 1, 1]) { await p.focus('#quiz .opt[tabindex="0"]'); await K('ArrowDown', a); await K('Tab'); await K('Enter'); await K('Enter'); }
ok('2.7 урок пройден', (await txt('#finishHead')) === 'Урок пройден', `целей ${await p.$$eval('.goal.ok', (x) => x.length)}`);
console.log(log.join('\n')); console.log(errs.length ? 'ОШИБКИ: ' + errs.join(' | ') : 'ошибок на странице нет');
await b.close();
