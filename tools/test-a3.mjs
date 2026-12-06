// Урок A3: задания с ошибкой и верно, симуляция A/A, бутстреп в браузере, урок пройден, Tab, телефон.
// Запуск: BASE=https://… node tools/test-a3.mjs
import { chromium } from 'playwright-core';
const BASE = process.env.BASE || 'https://data-analytics-course-theta.vercel.app';
const b = await chromium.launch({ executablePath: 'C:/Program Files/Google/Chrome/Application/chrome.exe' });
const p = await b.newPage({ viewport: { width: 1280, height: 900 } });
const errs = []; p.on('pageerror', (e) => errs.push(e.message));
const K = async (k, n = 1) => { for (let i = 0; i < n; i++) await p.keyboard.press(k); };
const txt = (s) => p.innerText(s).catch(() => '');
const log = []; const ok = (n, c, x = '') => log.push(`${c ? 'OK  ' : 'FAIL'} ${n}${x && !c ? ' — ' + String(x).replace(/\s+/g, ' ').slice(0, 200) : ''}`);
const check = async (ex) => { await p.click(`#${ex} [data-a=check]`); await p.waitForTimeout(60); return txt(`#${ex} .out`); };
const classifyAll = async (ex, vals) => { const s = await p.$$(`#${ex} select`); for (let i = 0; i < s.length; i++) await s[i].selectOption(vals[i]); };

await p.goto(BASE + '/learn/a3/');
await p.evaluate(() => localStorage.clear()); await p.reload();

await classifyAll('cls', ['mean', 'mean', 'mean', 'ratio', 'ratio', 'mean']);
ok('ш1: средний чек как среднее → разбор', (await check('cls')).includes('Верно 5 из 6'), await txt('#cls .out'));
await classifyAll('cls', ['mean', 'mean', 'ratio', 'ratio', 'ratio', 'mean']);
ok('ш1: верно', (await check('cls')).includes('Верно'), await txt('#cls .out'));

// 2. Симуляция: по умолчанию 1 заказ, «очень похожи»; затем 5 заказов с клавиатуры
const t0 = Date.now(); await p.click('#runAA'); await p.waitForSelector('#aaOut .la3-res');
const one = await txt('#aaOut'); ok(`ш2: 1 заказ — оба около 5% (${Date.now() - t0} мс)`, one.includes('Оба способа'), one);
await p.focus('#optK [aria-checked="true"]'); await K('ArrowRight', 2);
await p.click('#runAA'); await p.waitForTimeout(300);
const many = await txt('#aaOut'); const nums = [...many.matchAll(/(\d+(?:,\d+)?)%/g)].map((m) => +m[1].replace(',', '.'));
ok(`ш2: 5 похожих заказов — обычная ${nums[0]}%, дельта ${nums[1]}%`, nums[0] > 15 && nums[1] < 9, many);
ok('ш2: цель шага', await p.$eval('#g2', (g) => g.classList.contains('ok')).catch(() => false));

// 3. Дельта-метод
await p.click('#d1 .chip'); ok('ш3: вывод Python показан', (await txt('#d1')).includes('[-726.8; 861.6]'), await txt('#d1'));
const pick = async (want) => { for (const it of await p.$$('#pick .ex-item')) { const box = await it.$('input'); const on = want(await it.innerText()); if ((await box.isChecked()) !== on) await box.click(); } };
await pick((q) => q.includes('значимый') || q.includes('включает 0'));
ok('ш3: «значимо» → разбор', !(await check('pick')).includes('Верно') && (await txt('#pick')).includes('z = 0,17'), await txt('#pick .out'));
await pick((q) => q.includes('включает 0') || q.includes('не больше одной') || q.includes('от конверсии'));
ok('ш3: верно', (await check('pick')).includes('Верно'), await txt('#pick .out'));

// 4. Бутстреп
const t1 = Date.now(); await p.click('#runBoot'); await p.waitForSelector('#bootOut svg', { timeout: 20000 });
const bo = await txt('#bootOut'); const m = bo.match(/бутстрепа: \[(−\d[\d\s ]*); (\d[\d\s ]*)\] ₸/);
ok(`ш4: бутстреп за ${Date.now() - t1} мс, интервал ${m?.[0]}`, !!m, bo);
const ORDER = ['В каждой группе', 'Посчитать метрику', 'Записать разницу', 'Повторить', 'Взять 2,5'];
ok('ш4: перемешанный порядок → разбор', (await check('order')).includes('На своих местах'));
for (let t = 0; t < ORDER.length; t++) { const qs = await p.$$eval('#order .ex-item .q', (x) => x.map((e) => e.textContent)); let pos = qs.findIndex((q) => q.startsWith(ORDER[t])); while (pos > t) { await p.click(`#order [data-mv="up"][data-p="${pos}"]`); pos--; } }
ok('ш4: порядок верно', (await check('order')).includes('Верно'), await txt('#order .out'));

// 5. Colab
await p.fill('#colab input', '14739.5'); ok('ш5: средний чек вместо ошибки → разбор', (await check('colab')).includes('сам средний чек'), await txt('#colab .out'));
await p.fill('#colab input', '377.7'); ok('ш5: число совпало', (await check('colab')).includes('совпало'), await txt('#colab .out'));

for (const a of [1, 1, 1, 1]) { await p.focus('#quiz .opt[tabindex="0"]'); await K('ArrowDown', a); await K('Tab'); await K('Enter'); await K('Enter'); }
ok('урок пройден', (await txt('#finishHead')) === 'Урок пройден', `целей ${await p.$$eval('.goal.ok', (x) => x.length)}`);

await p.goto(BASE + '/learn/a3/');
const seen = new Set();
for (let i = 0; i < 200; i++) { await K('Tab'); seen.add(await p.evaluate(() => { const a = document.activeElement; const g = a?.closest('[id]'); return (a?.id || '') + '|' + (g?.id || ''); })); }
const all = [...seen].join(' ');
const need = ['cls', 'optK', 'optS', 'runAA', 'd1', 'pick', 'runBoot', 'order', 'colab', 'quiz'];
const miss = need.filter((n) => !all.includes(n));
ok(`Tab: достижимы ${need.length - miss.length}/${need.length}`, !miss.length, miss.join(', '));

const mp = await b.newPage({ viewport: { width: 375, height: 800 } });
await mp.goto(BASE + '/learn/a3/'); await mp.click('#runAA'); await mp.waitForSelector('#aaOut .la3-res');
const over = await mp.evaluate(() => document.documentElement.scrollWidth - innerWidth);
ok('телефон: нет горизонтальной прокрутки', over <= 1, `лишние ${over}px`);

console.log(log.join('\n')); console.log(errs.length ? 'ОШИБКИ: ' + errs.join(' | ') : 'ошибок на странице нет');
await b.close();
