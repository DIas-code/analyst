// Урок 2.9 с клавиатуры.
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
const log = []; const ok = (n, c, x = '') => log.push(`${c ? 'OK  ' : 'FAIL'} ${n}${x ? ' — ' + x.replace(/\s+/g, ' ').slice(0, 160) : ''}`);
const check = async (ex) => { await p.focus(`#${ex} [data-a=check]`); await K('Enter'); return txt(`#${ex} .out`); };
const num = async (ex, v) => { await p.focus(`#${ex} input`); await p.keyboard.press('Control+a'); await T(String(v)); await K('Enter'); return txt(`#${ex} .out`); };

await p.goto(BASE + '/learn/2-9/');
await p.focus(cell('grid1')); await T('=COUNTIF($A$2:$A$13;A2)'); await K('Enter');
ok('2.9 ш1: число вместо TRUE', (await check('ex1')).includes('число'), await txt('#ex1 .out'));
await p.focus(cell('grid1')); await K('ArrowUp'); await K('F2'); await T('>1'); await K('Enter'); await K('ArrowUp'); await sel(11); await p.keyboard.press('Control+d');
ok('2.9 ш1 верно', (await check('ex1')).includes('конфликт'), await txt('#ex1 .out'));
await p.focus('#tools2 [data-t=dedup]'); await K('Enter'); await p.waitForTimeout(800); // пояснение появляется с анимацией
const early = await txt('#out2');
await p.focus('#tools2 [data-t=undo]'); await K('Enter');
for (const t of ['trim', 'replace', 'dedup']) { await p.focus(`#tools2 [data-t=${t}]`); await K('Enter'); }
ok('2.9 ш2 инструменты', early.includes('после чистки текста') && (await txt('#out2')).includes('Три инструмента') && /383\s850/.test(await txt('#stat2')), (await txt('#stat2')));
// ш3: Playwright набирает кириллицу без keydown — правим через F2
await p.focus(cell('grid3')); await K('F2'); await T('Доставленно'); await K('Enter');
const bad3 = await txt('#out3');
await p.focus(cell('grid3')); await K('ArrowUp'); await K('F2'); await T('в пути'); await K('Enter');
ok('2.9 ш3 проверка ввода', bad3.includes('Недопустимые') && (await txt('#out3')).includes('принято'), bad3);
ok('2.9 ш4: повторы остались', (await num('ex4a', 448200)).includes('повтор'));
await num('ex4a', 376200);
ok('2.9 ш4: строки вместо заказов', (await num('ex4b', 14)).includes('COUNTUNIQUE'));
ok('2.9 ш4 верно, честный заголовок', (await num('ex4b', 10)).includes('Число совпало'));
for (const a of [2, 1, 1, 1]) { await p.focus('#quiz .opt[tabindex="0"]'); await K('ArrowDown', a); await K('Tab'); await K('Enter'); await K('Enter'); }
ok('2.9 урок пройден', (await txt('#finishHead')) === 'Урок пройден', `целей ${await p.$$eval('.goal.ok', (x) => x.length)}`);
console.log(log.join('\n')); console.log(errs.length ? 'ОШИБКИ: ' + errs.join(' | ') : 'ошибок на странице нет');
await b.close();
