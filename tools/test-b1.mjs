// Урок B1: параметры UTM, сборщик ссылки, чистка меток в таблице, каналы GA4, ошибки в ссылках, урок пройден, Tab, телефон.
// Запуск: BASE=https://… node tools/test-b1.mjs
import { chromium } from 'playwright-core';
const BASE = process.env.BASE || 'https://data-analytics-course-theta.vercel.app';
const b = await chromium.launch({ executablePath: 'C:/Program Files/Google/Chrome/Application/chrome.exe' });
const p = await b.newPage({ viewport: { width: 1280, height: 900 } });
const errs = []; p.on('pageerror', (e) => errs.push(e.message));
const K = async (k, n = 1) => { for (let i = 0; i < n; i++) await p.keyboard.press(k); };
const T = (t) => p.keyboard.type(t);
const txt = (s) => p.innerText(s).catch(() => '');
const log = []; const ok = (n, c, x = '') => log.push(`${c ? 'OK  ' : 'FAIL'} ${n}${x && !c ? ' — ' + String(x).replace(/\s+/g, ' ').slice(0, 220) : ''}`);
const check = async (ex) => { await p.click(`#${ex} [data-a=check]`); await p.waitForTimeout(60); return txt(`#${ex} .out`); };
const classifyAll = async (ex, vals) => { const s = await p.$$(`#${ex} select`); for (let i = 0; i < s.length; i++) await s[i].selectOption(vals[i]); };

await p.goto(BASE + '/learn/b1/');
await p.evaluate(() => localStorage.clear()); await p.reload();

await classifyAll('cls', ['source', 'medium', 'campaign', 'term', 'term']); ok('ш1: content↔term → разбор', (await check('cls')).includes('Верно 4 из 5'), await txt('#cls .out'));
await classifyAll('cls', ['source', 'medium', 'campaign', 'content', 'term']); ok('ш1: верно', (await check('cls')).includes('Верно'));

// сборщик
await p.fill('#u_s', 'Рассылка'); await p.fill('#u_m', 'Email'); await p.fill('#u_c', 'winter sale'); await p.fill('#u_ct', 'button_bottom');
const url1 = await txt('#url'); ok('ш2: кириллица видна как %D0…', url1.includes('%D0'), url1);
ok('ш2: плохая ссылка — не все проверки', (await p.$$eval('#bchk li.ok', (x) => x.length)) < 4, await txt('#bchk'));
await p.fill('#u_s', 'newsletter'); await p.fill('#u_m', 'email'); await p.fill('#u_c', 'winter_sale_2026');
ok('ш2: хорошая ссылка — 4 проверки', (await p.$$eval('#bchk li.ok', (x) => x.length)) === 4, await txt('#bchk'));
ok('ш2: цель шага выполнена', (await p.$$eval('.goal.ok', (x) => x.length)) >= 2);

// таблица
const at = (r, c) => `#grid td[data-r="${r}"][data-c="${c}"]`;
const put = async (r, c, f) => { await p.click(at(r, c)); await K('Delete'); await T(f); await K('Enter'); };
const fill = async (c1, c2) => { await p.click(at(1, c1)); await p.keyboard.down('Shift'); await K('ArrowDown', 11); if (c2 > c1) await K('ArrowRight', c2 - c1); await p.keyboard.up('Shift'); await p.keyboard.press('Control+d'); };
await put(1, 2, '=LOWER(B2)'); ok('ш3: C2 без протягивания → «протяните»', (await check('ex3')).includes('Протяните'), await txt('#ex3 .out'));
await fill(2, 2); ok('ш3: без TRIM → пробелы', (await check('ex3')).includes('пробел'), await txt('#ex3 .out'));
await put(1, 2, '=LOWER(TRIM(B2))'); await fill(2, 2);
await put(1, 3, '=XLOOKUP(B2;$F$2:$F$7;$G$2:$G$7)'); await fill(3, 3);
ok('ш3: поиск по B → разбор', (await check('ex3')).includes('очищенному C'), await txt('#ex3 .out'));
await put(1, 3, '=XLOOKUP(C2;F2:F7;G2:G7)'); await fill(3, 3);
ok('ш3: без $ → справочник уехал', (await check('ex3')).includes('уехал'), await txt('#ex3 .out'));
await put(1, 3, '=XLOOKUP(C2;$F$2:$F$7;$G$2:$G$7)'); await fill(3, 3);
ok('ш3: верно', (await check('ex3')).includes('Метки очищены'), await txt('#ex3 .out'));
const after = await txt('#after'); ok('ш3: 11 написаний → 3 источника', /11\s*разных.*3\s*источника.*instagram 7, google 3, facebook 2/s.test(after), after);

// каналы
await classifyAll('grp', ['paid_search', 'organic_search', 'paid_social', 'paid_social', 'organic_social', 'email', 'referral', 'direct']);
ok('ш4: stories как Paid Social → разбор', (await check('grp')).includes('Верно 7 из 8'), await txt('#grp .out'));
await classifyAll('grp', ['paid_search', 'organic_search', 'paid_social', 'organic_social', 'organic_social', 'email', 'referral', 'direct']);
ok('ш4: верно', (await check('grp')).includes('Верно'), await txt('#grp .out'));
await p.fill('#n4 input', '400'); ok('ш4: 400 → не хватает stories', (await check('n4')).includes('stories'), await txt('#n4 .out'));
await p.fill('#n4 input', '750'); ok('ш4: 750 верно', (await check('n4')).includes('Верно'), await txt('#n4 .out'));

// ошибки в ссылках
const pick = async (want) => { for (const it of await p.$$('#pick .ex-item')) { const box = await it.$('input'); const on = want(await it.innerText()); if ((await box.isChecked()) !== on) await box.click(); } };
await pick((q) => q.includes('Зимняя') || q.includes('Instagram'));
ok('ш5: две из четырёх → не верно', !(await check('pick')).includes('Верно'), await txt('#pick .out'));
await pick((q) => q.includes('Зимняя') || q.includes('Instagram') || q.includes('main_banner') || q.includes('WhatsApp'));
ok('ш5: верно', (await check('pick')).includes('Верно'), await txt('#pick .out'));

for (const a of [1, 1, 1, 1]) { await p.focus('#quiz .opt[tabindex="0"]'); await K('ArrowDown', a); await K('Tab'); await K('Enter'); await K('Enter'); }
ok('урок пройден', (await txt('#finishHead')) === 'Урок пройден', `целей ${await p.$$eval('.goal.ok', (x) => x.length)}`);

await p.goto(BASE + '/learn/b1/');
const seen = new Set();
for (let i = 0; i < 160; i++) { await K('Tab'); seen.add(await p.evaluate(() => { const a = document.activeElement; const g = a?.closest('[id]'); return (a?.id || '') + '|' + (g?.id || ''); })); }
const all = [...seen].join(' ');
const need = ['cls', 'u_s', 'u_ct', 'bEx', 'fill', 'showF', 'grid', 'ex3', 'grp', 'n4', 'pick', 'quiz'];
const miss = need.filter((x) => !all.includes(x));
ok(`Tab: достижимы ${need.length - miss.length}/${need.length}`, !miss.length, miss.join(', '));

const mp = await b.newPage({ viewport: { width: 375, height: 800 } });
await mp.goto(BASE + '/learn/b1/');
const over = await mp.evaluate(() => document.documentElement.scrollWidth - innerWidth);
ok('телефон: нет горизонтальной прокрутки', over <= 1, `лишние ${over}px`);

console.log(log.join('\n')); console.log(errs.length ? 'ОШИБКИ: ' + errs.join(' | ') : 'ошибок на странице нет');
await b.close();
