// Урок A1: каждое задание — типичная ошибка с разбором и верное решение; таблица с клавиатуры; урок пройден; Tab-аудит; телефон.
// Запуск: BASE=https://… node tools/test-a1.mjs
import { chromium } from 'playwright-core';
const BASE = process.env.BASE || 'https://data-analytics-course-theta.vercel.app';
const b = await chromium.launch({ executablePath: 'C:/Program Files/Google/Chrome/Application/chrome.exe' });
const p = await b.newPage({ viewport: { width: 1280, height: 900 } });
const errs = []; p.on('pageerror', (e) => errs.push(e.message));
const K = async (k, n = 1) => { for (let i = 0; i < n; i++) await p.keyboard.press(k); };
const T = (t) => p.keyboard.type(t);
const txt = (s) => p.innerText(s).catch(() => '');
const log = []; const ok = (n, c, x = '') => log.push(`${c ? 'OK  ' : 'FAIL'} ${n}${x && !c ? ' — ' + String(x).replace(/\s+/g, ' ').slice(0, 160) : ''}`);
const check = async (ex) => { await p.click(`#${ex} [data-a=check]`); await p.waitForTimeout(60); return txt(`#${ex} .out`); };
const classifyAll = async (ex, vals) => { const s = await p.$$(`#${ex} select`); for (let i = 0; i < s.length; i++) await s[i].selectOption(vals[i]); };

await p.goto(BASE + '/learn/a1/');
await p.evaluate(() => localStorage.clear()); await p.reload();

// 1. Гипотезы: ошибка, затем верно
await classifyAll('cls', ['hyp', 'fact', 'hyp', 'idea', 'hyp', 'fact']);
ok('ш1: ошибка разобрана', (await check('cls')).includes('Верно 5 из 6'), await txt('#cls .out'));
await classifyAll('cls', ['idea', 'fact', 'hyp', 'idea', 'hyp', 'fact']);
ok('ш1: верно', (await check('cls')).includes('Верно'), await txt('#cls .out'));

// 2. ICE
await p.fill('#n1 input', '24'); ok('ш2: сумма вместо произведения', (await check('n1')).includes('сумма'), await txt('#n1 .out'));
await p.fill('#n1 input', '504'); ok('ш2: ICE верно', (await check('n1')).includes('Верно'), await txt('#n1 .out'));
await classifyAll('lead1', ['1', 'n', 'n', 'n', 'n']);
ok('ш2: лидер ICE', (await check('lead1')).includes('Верно'), await txt('#lead1 .out'));

// 3. RICE — с клавиатуры: сначала сумма, затем умножение на effort, затем верно и протянуть
const cell = '#grid td[tabindex="0"]';
const put = async (f) => { await p.click('#grid td[data-r="1"][data-c="5"]'); await K('Delete'); await T(f); await K('Enter'); await K('ArrowUp'); };
const fill = async () => { await p.click('#grid td[data-r="1"][data-c="5"]'); await p.keyboard.down('Shift'); await K('ArrowDown', 4); await p.keyboard.up('Shift'); await p.keyboard.press('Control+d'); };
await put('=B2+C2+D2+E2');
ok('ш3: сумма → разбор', (await check('ex3')).includes('сумма'), await txt('#ex3 .out'));
await put('=B2*C2*D2*E2'); await fill();
ok('ш3: effort умножен → разбор', (await check('ex3')).includes('поделён'), await txt('#ex3 .out'));
await put('=B2*C2*D2/E2');
ok('ш3: не протянуто → разбор', (await check('ex3')).includes('Протяните'), await txt('#ex3 .out'));
await fill();
ok('ш3: RICE верно', (await check('ex3')).includes('Верно'), await txt('#ex3 .out'));
const rank = await txt('#rank');
ok('ш3: порядок RICE показан, первая — оплата', /1\s+Новая страница оплаты\s+114/.test(rank), rank);

// 4. Ловушки: сначала лишний пункт, затем верно
const pick = async (want) => { const items = await p.$$('#pick .ex-item'); for (const it of items) { const q = await it.innerText(); const box = await it.$('input'); const on = want(q); if ((await box.isChecked()) !== on) await box.click(); } };
await pick((q) => q.includes('тест можно не делать'));
ok('ш4: неверный пункт разобран', (await check('pick')).length > 0 && !(await txt('#pick .out')).includes('Верно'), await txt('#pick .out'));
await pick((q) => q.includes('маржа') || q.includes('вкус') || q.includes('дешёвый тест'));
ok('ш4: верно', (await check('pick')).includes('Верно'), await txt('#pick .out'));

// 5. Своя гипотеза: самопроверка и эталон
await p.fill('#txt', 'Добавить похожие товары');
ok('ш5: неполная гипотеза — не все признаки', (await p.$$eval('#chk li.ok', (x) => x.length)) < 4);
await p.fill('#txt', 'Если показывать похожие товары в карточке, то доля добавивших в корзину вырастет на 3 п. п., потому что люди найдут подходящий вариант');
ok('ш5: все признаки', (await p.$$eval('#chk li.ok', (x) => x.length)) === 4, await txt('#chk'));
await p.click('#showEx'); ok('ш5: эталон открыт', await p.isVisible('#example'));

// 6. Квиз
for (const a of [1, 2, 1, 1]) { await p.focus('#quiz .opt[tabindex="0"]'); if (a) await K('ArrowDown', a); else await K('Space'); await K('Tab'); await K('Enter'); await K('Enter'); }
ok('урок пройден', (await txt('#finishHead')) === 'Урок пройден', `целей ${await p.$$eval('.goal.ok', (x) => x.length)}`);

// Tab-аудит
await p.goto(BASE + '/learn/a1/');
const seen = new Set();
for (let i = 0; i < 220; i++) { await K('Tab'); seen.add(await p.evaluate(() => { const a = document.activeElement; const g = a?.closest('[id]'); return (a?.id || '') + '|' + (g?.id || ''); })); }
const all = [...seen].join(' ');
const need = ['cls', 'n1', 'lead1', 'grid', 'ex3', 'pick', 'txt', 'showEx', 'quiz'];
const miss = need.filter((n) => !all.includes(n));
ok(`Tab: достижимы ${need.length - miss.length}/${need.length}`, !miss.length, miss.join(', '));

// Телефон: нет горизонтальной прокрутки страницы
const m = await b.newPage({ viewport: { width: 375, height: 800 } });
await m.goto(BASE + '/learn/a1/');
const over = await m.evaluate(() => document.documentElement.scrollWidth - innerWidth);
ok('телефон: нет горизонтальной прокрутки', over <= 1, `лишние ${over}px`);

console.log(log.join('\n')); console.log(errs.length ? 'ОШИБКИ: ' + errs.join(' | ') : 'ошибок на странице нет');
await b.close();
