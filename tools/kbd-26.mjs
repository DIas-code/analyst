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
const put = async (g, f, rows) => { await p.focus(cell(g)); await K('ArrowDown'); await K('ArrowUp'); await K('Delete'); await T(f); await K('Enter'); await K('ArrowUp'); if (rows) { await sel(rows); await p.keyboard.press('Control+d'); } };
await p.goto(BASE + '/learn/2-6/');
// Playwright набирает кириллицу без keydown — входим в режим правки клавишей F2
await p.focus(cell('grid1')); await K('F2'); await p.keyboard.press('Control+a'); await T('Астана'); await K('Enter'); await T('15000'); await K('Enter');
ok('2.6 ш1 условия', (await txt('#out1')).includes('Астана'), await txt('#out1'));
await put('grid2', '=SUMIF(H2;C2:C11;E2:E11)', 0);
ok('2.6 ш2: перепутан SUMIF', (await check('ex2')).length > 0, await txt('#ex2 .out'));
await put('grid2', '=SUMIFS(E2:E11;C2:C11;H2)', 3);
ok('2.6 ш2: диапазоны уехали', (await check('ex2')).includes('уехали'), await txt('#ex2 .out'));
await put('grid2', '=SUMIFS($E$2:$E$11;$C$2:$C$11;H2)', 3);
ok('2.6 ш2 верно', (await check('ex2')).includes('Верно'));
await p.focus(cell('grid3'));
await T('=COUNTIFS($C$2:$C$11;H2;$F$2:$F$11;"<>Отменён")'); await K('Tab');
await T('=SUMIFS($E$2:$E$11;$C$2:$C$11;H2)'); await K('Tab');
await T('=AVERAGEIFS($E$2:$E$11;$C$2:$C$11;H2;$F$2:$F$11;"<>Отменён")'); await K('Enter');
await p.focus(cell('grid3')); await K('ArrowUp'); await K('ArrowLeft', 2); await sel(3); await sel(2, 'ArrowRight'); await p.keyboard.press('Control+d');
ok('2.6 ш3: отмены не исключены', (await check('ex3')).includes('Отмены'), await txt('#ex3 .out'));
await p.focus(cell('grid3')); await K('ArrowDown'); await K('ArrowUp'); await K('ArrowRight'); await K('Delete');
await T('=SUMIFS($E$2:$E$11;$C$2:$C$11;H2;$F$2:$F$11;"<>Отменён")'); await K('Enter'); await K('ArrowUp'); await sel(3); await p.keyboard.press('Control+d');
ok('2.6 ш3 верно', (await check('ex3')).includes('Верно'), await txt('#ex3 .out'));
for (const t of ['только', '<>Отменён', 'Пояснение']) { const li = (await p.$$('#ex4a .ex-item')); for (const x of li) if ((await x.innerText()).includes(t)) { await (await x.$('input')).focus(); await K('Space'); } }
ok('2.6 ш4а что не так', (await check('ex4a')).includes('Верно'), await txt('#ex4a .out'));
await p.focus(cell('grid4')); await K('F2');
for (let i = 0; i < 2; i++) await K('ArrowLeft'); // перед закрывающей кавычкой и скобкой
await K('ArrowLeft', 7); await T('<>'); await K('Enter');
ok('2.6 ш4б исправлено', (await check('ex4b')).includes('Верно'), (await txt('#ex4b .out')) + ' | ' + (await txt('#grid4 .gstatus')));
for (const a of [1, 1, 1, 1]) { await p.focus('#quiz .opt[tabindex="0"]'); await K('ArrowDown', a); await K('Tab'); await K('Enter'); await K('Enter'); }
ok('2.6 урок пройден', (await txt('#finishHead')) === 'Урок пройден', `целей ${await p.$$eval('.goal.ok', (x) => x.length)}`);
console.log(log.join('\n')); console.log(errs.length ? 'ОШИБКИ: ' + errs.join(' | ') : 'ошибок на странице нет');
await b.close();
