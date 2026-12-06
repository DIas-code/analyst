// Урок A5: задания с ошибкой и верно, симулятор трендов, плацебо, вывод с самопроверкой, урок пройден, Tab, телефон.
// Запуск: BASE=https://… node tools/test-a5.mjs
import { chromium } from 'playwright-core';
const BASE = process.env.BASE || 'https://data-analytics-course-theta.vercel.app';
const b = await chromium.launch({ executablePath: 'C:/Program Files/Google/Chrome/Application/chrome.exe' });
const p = await b.newPage({ viewport: { width: 1280, height: 900 } });
const errs = []; p.on('pageerror', (e) => errs.push(e.message));
const K = async (k, n = 1) => { for (let i = 0; i < n; i++) await p.keyboard.press(k); };
const txt = (s) => p.innerText(s).catch(() => '');
const log = []; const ok = (n, c, x = '') => log.push(`${c ? 'OK  ' : 'FAIL'} ${n}${x && !c ? ' — ' + String(x).replace(/\s+/g, ' ').slice(0, 220) : ''}`);
const check = async (ex) => { await p.click(`#${ex} [data-a=check]`); await p.waitForTimeout(60); return txt(`#${ex} .out`); };
const classifyAll = async (ex, vals) => { const s = await p.$$(`#${ex} select`); for (let i = 0; i < s.length; i++) await s[i].selectOption(vals[i]); };
const num = (s) => +String(s).replace(/\s| /g, '').replace(',', '.').replace('−', '-');

await p.goto(BASE + '/learn/a5/');
await p.evaluate(() => localStorage.clear()); await p.reload();

// числа из страницы
const cap = await txt('#ch1 figcaption');
const [pre, post] = [...cap.matchAll(/([\d ]+(?:,\d)?) (?:до|после)/g)].map((m) => num(m[1]));
const naive = Math.round((post - pre) * 10) / 10;
log.push(`     Астана: до ${pre}, после ${post}, «до и после» ${naive}`);
await p.fill('#n1 input', String(naive)); ok('ш1: «до и после» верно', (await check('n1')).includes('Верно'), await txt('#n1 .out'));
await classifyAll('why1', ['all']); ok('ш1: «всё — эффект» → разбор', (await check('why1')).includes('Верно 0 из 1'));
await classifyAll('why1', ['mix']); ok('ш1: верно', (await check('why1')).includes('Верно'));

await classifyAll('ctl', ['good', 'good', 'bad', 'bad']); ok('ш2: Караганда → разбор', (await check('ctl')).includes('Верно 3 из 4'), await txt('#ctl .out'));
await classifyAll('ctl', ['good', 'bad', 'bad', 'bad']); ok('ш2: верно', (await check('ctl')).includes('Верно'));

const cells = await p.$$eval('#tbl td', (x) => x.map((e) => e.textContent));
const [aB, aA, lB, lA] = [cells[1], cells[2], cells[4], cells[5]].map(num);
const did = Math.round(((aA - aB) - (lA - lB)) * 10) / 10;
log.push(`     таблица: Астана ${aB} → ${aA}, Алматы ${lB} → ${lA}, DiD ${did}`);
ok('ш3: DiD близко к заложенным 40', Math.abs(did - 40) < 8, did);
await p.fill('#n3 input', String(naive)); ok('ш3: «до и после» → разбор', (await check('n3')).includes('Вычтите рост'), await txt('#n3 .out'));
await p.fill('#n3 input', String(did)); ok('ш3: верно', (await check('n3')).includes('Верно'), await txt('#n3 .out'));
ok('ш3: график с контрфактом', (await txt('#ch3')).includes('без акции'));

const sim0 = await txt('#sim'); log.push(`     симулятор при 0: ${sim0.replace(/\s+/g, ' ')}`);
await p.focus('#sG'); await K('ArrowRight', 4);
const sim4 = await txt('#sim'); log.push(`     симулятор при +4: ${sim4.replace(/\s+/g, ' ')}`);
ok('ш4: при +4 ошибка большая', /Ошибка\s*\+\d\d/.test(sim4), sim4);
const plcQ = await p.$$eval('#plc .q', (x) => x.map((e) => e.textContent)); log.push('     плацебо: ' + plcQ.map((q) => q.match(/Получилось (\S+)\./)?.[1]).join(' / '));
const plc = plcQ.map((q) => num(q.match(/Получилось (\S+)\./)[1]));
ok('ш4: плацебо с Алматы около 0, с Карагандой — нет', Math.abs(plc[0]) <= 8 && Math.abs(plc[1]) > 15, plc);
await classifyAll('plc', ['zero', 'forty']); ok('ш4: плацебо ошибка → разбор', (await check('plc')).includes('Верно 1 из 2'));
await classifyAll('plc', ['zero', 'zero']); ok('ш4: плацебо верно', (await check('plc')).includes('Верно')); log.push('     ' + (await txt('#plc .ex-why')).replace(/\s+/g, ' ').slice(0, 260));

await p.fill('#txt', 'Доставка сработала'); ok('ш5: неполный вывод', (await p.$$eval('#chk li.ok', (x) => x.length)) < 4);
await p.fill('#txt', 'Эффект около 40 заказов в неделю по сравнению с Алматы; держится на допущении параллельных трендов; перед раскаткой проверить маржу.');
ok('ш5: все признаки', (await p.$$eval('#chk li.ok', (x) => x.length)) === 4, await txt('#chk'));
await p.click('#showEx'); const ex = await txt('#exText'); ok('ш5: эталон открыт', ex.includes('Алматы'), ex);
log.push('     эталон: ' + ex.slice(0, 200));

for (const a of [1, 1, 1, 1]) { await p.focus('#quiz .opt[tabindex="0"]'); await K('ArrowDown', a); await K('Tab'); await K('Enter'); await K('Enter'); }
ok('урок пройден', (await txt('#finishHead')) === 'Урок пройден', `целей ${await p.$$eval('.goal.ok', (x) => x.length)}`);

await p.goto(BASE + '/learn/a5/');
const seen = new Set();
for (let i = 0; i < 160; i++) { await K('Tab'); seen.add(await p.evaluate(() => { const a = document.activeElement; const g = a?.closest('[id]'); return (a?.id || '') + '|' + (g?.id || ''); })); }
const all = [...seen].join(' ');
const need = ['n1', 'why1', 'ctl', 'n3', 'sG', 'plc', 'txt', 'showEx', 'quiz'];
const miss = need.filter((n) => !all.includes(n));
ok(`Tab: достижимы ${need.length - miss.length}/${need.length}`, !miss.length, miss.join(', '));

const mp = await b.newPage({ viewport: { width: 375, height: 800 } });
await mp.goto(BASE + '/learn/a5/');
const over = await mp.evaluate(() => document.documentElement.scrollWidth - innerWidth);
ok('телефон: нет горизонтальной прокрутки', over <= 1, `лишние ${over}px`);

console.log(log.join('\n')); console.log(errs.length ? 'ОШИБКИ: ' + errs.join(' | ') : 'ошибок на странице нет');
await b.close();
