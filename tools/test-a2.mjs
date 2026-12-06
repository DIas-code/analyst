// Урок A2: ошибки с разбором и верные решения во всех заданиях, SQL в браузере, урок пройден, Tab-аудит, телефон.
// Запуск: BASE=https://… node tools/test-a2.mjs
import { chromium } from 'playwright-core';
const BASE = process.env.BASE || 'https://data-analytics-course-theta.vercel.app';
const b = await chromium.launch({ executablePath: 'C:/Program Files/Google/Chrome/Application/chrome.exe' });
const p = await b.newPage({ viewport: { width: 1280, height: 900 } });
const errs = []; p.on('pageerror', (e) => errs.push(e.message));
const K = async (k, n = 1) => { for (let i = 0; i < n; i++) await p.keyboard.press(k); };
const txt = (s) => p.innerText(s).catch(() => '');
const log = []; const ok = (n, c, x = '') => log.push(`${c ? 'OK  ' : 'FAIL'} ${n}${x && !c ? ' — ' + String(x).replace(/\s+/g, ' ').slice(0, 160) : ''}`);
const check = async (ex) => { await p.click(`#${ex} [data-a=check]`); await p.waitForTimeout(60); return txt(`#${ex} .out`); };
const classifyAll = async (ex, vals) => { const s = await p.$$(`#${ex} select`); for (let i = 0; i < s.length; i++) await s[i].selectOption(vals[i]); };

await p.goto(BASE + '/learn/a2/');
await p.evaluate(() => localStorage.clear()); await p.reload();

// 1. Поля события
await classifyAll('fields', ['what', 'who', 'when', 'prop', 'prop', 'tech', 'prop']);
const o1 = await check('fields');
ok('ш1: app_version как свойство → разбор', o1.includes('Верно 6 из 7') && (await txt('#fields')).includes('служебное поле'), o1);
await classifyAll('fields', ['what', 'who', 'when', 'prop', 'prop', 'tech', 'tech']);
ok('ш1: верно', (await check('fields')).includes('Верно'), await txt('#fields .out'));

// 2. Имена
await classifyAll('names', ['good', 'good', 'bad', 'bad', 'good', 'bad']);
ok('ш2: ошибка разобрана', (await check('names')).includes('Верно 5 из 6'), await txt('#names .out'));
await classifyAll('names', ['good', 'bad', 'bad', 'bad', 'good', 'bad']);
ok('ш2: верно', (await check('names')).includes('Верно'), await txt('#names .out'));

// 3. Порядок: сначала как есть (неверно), затем расставить кнопками
ok('ш3: перемешанный порядок → разбор', (await check('order')).includes('На своих местах'), await txt('#order .out'));
const ORDER = ['Сформулировать вопросы', 'Выписать события', 'Для каждого события', 'Согласовать план', 'После релиза', 'Обновлять план'];
for (let t = 0; t < ORDER.length; t++) {
  const qs = await p.$$eval('#order .ex-item .q', (x) => x.map((e) => e.textContent));
  let pos = qs.findIndex((q) => q.startsWith(ORDER[t]));
  while (pos > t) { await p.click(`#order [data-mv="up"][data-p="${pos}"]`); pos--; }
}
ok('ш3: порядок верно', (await check('order')).includes('Верно'), await txt('#order .out'));
await classifyAll('need', ['have', 'have', 'prop', 'new', 'prop']);
ok('ш3: канал без users → разбор', (await check('need')).includes('Верно 4 из 5'), await txt('#need .out'));
await classifyAll('need', ['have', 'join', 'prop', 'new', 'prop']);
ok('ш3: вопросы → данные верно', (await check('need')).includes('Верно'), await txt('#need .out'));

// 4. SQL
await p.waitForSelector('#tasks textarea', { timeout: 20000 });
const run = async (q) => { await p.fill('#tasks textarea', q); await p.focus('#tasks textarea'); await K('Control+Enter'); await p.waitForTimeout(400); return txt('#tasks .out'); };
await p.click('#tasks [data-t="0"]');
ok('4.1: = NULL → разбор', (await run("SELECT COUNT(*) AS n FROM events WHERE event = 'purchase' AND amount = NULL")).includes('IS NULL'), await txt('#tasks .out'));
ok('4.1: верно', (await run("SELECT COUNT(*) AS n FROM events WHERE event = 'purchase' AND amount IS NULL")).includes('Верно'), await txt('#tasks .out'));
await p.click('#tasks [data-t="1"]');
ok('4.2: без имени столбца → разбор', (await run('SELECT COUNT(*) FROM events WHERE user_id NOT IN (SELECT user_id FROM users)')).includes('AS n'), await txt('#tasks .out'));
ok('4.2: верно (LEFT JOIN)', (await run('SELECT COUNT(*) AS n FROM events e LEFT JOIN users u ON u.user_id = e.user_id WHERE u.user_id IS NULL')).includes('Верно'), await txt('#tasks .out'));
await p.click('#tasks [data-t="2"]');
ok('4.3: строки вместо групп → разбор', (await run('SELECT SUM(c) AS groups FROM (SELECT COUNT(*) AS c FROM events GROUP BY user_id, event_date, event, amount HAVING COUNT(*) > 1) t')).includes('строки, а не группы'), await txt('#tasks .out'));
ok('4.3: верно', (await run('SELECT COUNT(*) AS groups FROM (SELECT user_id, event_date, event, amount FROM events GROUP BY user_id, event_date, event, amount HAVING COUNT(*) > 1) t')).includes('Верно'), await txt('#tasks .out'));
ok('4.3: разбор «дубль или повтор» показан', (await txt('#dupNote')).includes('event_id'));

// 5. План
const pick = async (want) => { for (const it of await p.$$('#plan .ex-item')) { const box = await it.$('input'); const on = want(await it.innerText()); if ((await box.isChecked()) !== on) await box.click(); } };
await pick((q) => /similar_shown|similar_clicked|source|ab_group|similar_shown_P01/.test(q));
ok('ш5: событие на каждый товар → разбор', !(await check('plan')).includes('Верно') && (await txt('#plan')).includes('свойство'), await txt('#plan .out'));
await pick((q) => /similar_shown —|similar_clicked|source|ab_group/.test(q) && !q.includes('P01'));
ok('ш5: верно', (await check('plan')).includes('Верно'), await txt('#plan .out'));
ok('ш5: фрагмент плана показан', (await txt('#planTable')).includes('similar_clicked'));

// 6. Квиз
for (const a of [1, 1, 1, 1]) { await p.focus('#quiz .opt[tabindex="0"]'); if (a) await K('ArrowDown', a); else await K('Space'); await K('Tab'); await K('Enter'); await K('Enter'); }
ok('урок пройден', (await txt('#finishHead')) === 'Урок пройден', `целей ${await p.$$eval('.goal.ok', (x) => x.length)}`);

// Tab-аудит
await p.goto(BASE + '/learn/a2/');
const seen = new Set();
for (let i = 0; i < 260; i++) { await K('Tab'); seen.add(await p.evaluate(() => { const a = document.activeElement; const g = a?.closest('[id]'); return (a?.id || '') + '|' + (g?.id || ''); })); }
const all = [...seen].join(' ');
const need = ['fields', 'names', 'order', 'need', 'tasks', 'plan', 'quiz'];
const miss = need.filter((n) => !all.includes(n));
ok(`Tab: достижимы ${need.length - miss.length}/${need.length}`, !miss.length, miss.join(', '));

const m = await b.newPage({ viewport: { width: 375, height: 800 } });
await m.goto(BASE + '/learn/a2/');
const over = await m.evaluate(() => document.documentElement.scrollWidth - innerWidth);
ok('телефон: нет горизонтальной прокрутки', over <= 1, `лишние ${over}px`);

console.log(log.join('\n')); console.log(errs.length ? 'ОШИБКИ: ' + errs.join(' | ') : 'ошибок на странице нет');
await b.close();
