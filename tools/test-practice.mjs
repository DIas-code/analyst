// Сквозной тест страниц практики: верные и неверные решения, статусы, подсказки и эталон, черновики после перезагрузки,
// вставка и загрузка результата pandas (CSV, JSON), копирование заготовки, клавиатура, мобильный экран, сохранность прогресса уроков.
// Запуск: BASE=http://127.0.0.1:4399 node --experimental-strip-types --import ./tools/ts-hook.mjs tools/test-practice.mjs
import { chromium } from 'playwright-core';
import { readFileSync, writeFileSync, mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { BANK as SQLB } from '../src/data/practice/sql-3-10.ts';
import { BANK as PYB } from '../src/data/practice/py-7-4.ts';

const BASE = process.env.BASE || 'http://127.0.0.1:4399';
const ANS = JSON.parse(readFileSync('src/data/practice/py-answers.json', 'utf8'));
const b = await chromium.launch({ executablePath: 'C:/Program Files/Google/Chrome/Application/chrome.exe' });
const log = []; const ok = (n, c, x = '') => log.push(`${c ? 'OK  ' : 'FAIL'} ${n}${x && !c ? ' — ' + String(x).replace(/\s+/g, ' ').slice(0, 180) : ''}`);
const ctx = await b.newContext({ viewport: { width: 1280, height: 900 }, permissions: ['clipboard-read', 'clipboard-write'] });
const p = await ctx.newPage(); const errs = []; p.on('pageerror', (e) => errs.push(e.message));
const txt = (s) => p.innerText(s).catch(() => '');
const order = (bank) => ['warm', 'fix', 'apply', 'mix', 'review'].flatMap((k) => bank.tasks.filter((t) => t.tier === k));

// прогресс уроков до практики — должен остаться прежним
await p.goto(`${BASE}/`);
const before = '{"v":1,"lessons":{"3.10":{"steps":[1,2],"passed":"2026-12-01T00:00:00.000Z"}},"ex":{"3.10/rev":{"solved":true,"attempts":1}}}';
await p.evaluate((v) => { localStorage.clear(); localStorage.setItem('da-progress-v1', v); }, before);

/* ===================== SQL ===================== */
await p.goto(`${BASE}/practice/3-10/`);
await p.waitForSelector('.pr-item');
const sqlTasks = order(SQLB);
ok('SQL: в списке все задачи', (await p.$$('.pr-item')).length === SQLB.tasks.length, (await p.$$('.pr-item')).length);
const pick = async (i) => { await p.click(`.pr-item[data-i="${i}"]`); await p.waitForSelector('#prT'); };
const type = async (q) => { await p.fill('.pr-task textarea', q); };
const run = async () => { await p.focus('.pr-task textarea'); await p.keyboard.press('Control+Enter'); await p.waitForFunction(() => !!document.querySelector('.pr-task .out .msg'), null, { timeout: 15000 }); await p.waitForTimeout(80); return txt('.pr-task .out'); };

// эталон закрыт до первой попытки
await pick(0);
ok('SQL: эталон закрыт до попытки', await p.$eval('[data-a=sol]', (x) => x.disabled));
// для каждой задачи: типичная ошибка → разбор; затем решение (не обязательно эталонное) → засчитано
for (const [i, t] of sqlTasks.entries()) {
  await pick(i);
  if (t.start) ok(`SQL ${t.id}: в редакторе код с ошибкой`, (await p.inputValue('.pr-task textarea')) === t.start);
  for (const m of t.mistakes ?? []) {
    await type(m.code); const out = await run();
    const expectMsg = m.msg.slice(0, 25);
    ok(`SQL ${t.id}: ошибка не засчитана`, !/Решено/.test(out), out);
    ok(`SQL ${t.id}: разбор ошибки «${expectMsg}…»`, out.includes(expectMsg) || /PostgreSQL это ошибка/.test(out), out);
  }
  await type(t.alt ? t.alt.code : t.solution); const out = await run();
  ok(`SQL ${t.id}: решение засчитано`, /Решено/.test(out), out);
}
// статусы: первая задача — решена самостоятельно; ошибки в других задачах дали попытки — это «с подсказкой»? нет: подсказки не открывались
ok('SQL: статус «решено самостоятельно»', (await txt('.pr-sum')).includes('Решено самостоятельно: ' + SQLB.tasks.length), await txt('.pr-sum'));
// подсказка → статус «с подсказкой» после «решить ещё раз»
await pick(1); await p.click('[data-a=again]');
ok('SQL: «Решить ещё раз» очищает редактор', (await p.inputValue('.pr-task textarea')) === '');
await p.click('[data-a=hint]');
ok('SQL: подсказка показана', (await txt('.pr-hints')).includes('Подсказка 1'));
await type(sqlTasks[1].solution); await run();
ok('SQL: решено с подсказкой (лучший статус остаётся «самостоятельно»)', (await txt('.att')).includes('Решено самостоятельно') && (await txt('.pr-task .out')).includes('Решено с подсказкой'), await txt('.att'));
// новая задача: неверная попытка → эталон открыт → статус «решение просмотрено»
await p.waitForTimeout(500); // дождаться отложенного сохранения черновика
await p.evaluate(() => { const s = JSON.parse(localStorage.getItem('da-practice-v1')); delete s.t['3.10/w-units']; localStorage.setItem('da-practice-v1', JSON.stringify(s)); });
await p.reload(); await p.waitForSelector('.pr-item');
const iu = sqlTasks.findIndex((t) => t.id === 'w-units'); await pick(iu);
await type('SELECT 1'); await run();
ok('SQL: после попытки эталон доступен', !(await p.$eval('[data-a=sol]', (x) => x.disabled)));
await p.click('[data-a=sol]');
ok('SQL: эталон с разбором', (await txt('.pr-sol')).includes('SUM(qty)') && (await txt('.pr-sol')).length > 80);
ok('SQL: статус «решение просмотрено»', (await txt(`.pr-item[data-i="${iu}"]`)).includes('Решение просмотрено'), await txt(`.pr-item[data-i="${iu}"]`));
// черновик сохраняется после перезагрузки
const ia = sqlTasks.findIndex((t) => t.id === 'a-days'); await pick(ia); await p.click('[data-a=again]');
await type('SELECT event_date -- мой черновик'); await p.waitForTimeout(450);
await p.reload(); await p.waitForSelector('.pr-item'); await pick(ia);
ok('SQL: черновик сохранился после перезагрузки', (await p.inputValue('.pr-task textarea')).includes('мой черновик'));
// клавиатура: стрелки в списке и Enter
await p.focus('.pr-item[data-i="0"]'); await p.keyboard.press('ArrowDown'); await p.keyboard.press('Enter');
ok('SQL: выбор задачи с клавиатуры', (await p.evaluate(() => document.activeElement?.id)) === 'prT' && (await txt('.pr-meta')).includes('задача 2'));
// адрес задачи в URL
await p.goto(`${BASE}/practice/3-10/#m-cancel`); await p.waitForSelector('#prT');
ok('SQL: ссылка на конкретную задачу', (await txt('#prT')).includes('отменяют'));

/* ===================== pandas ===================== */
await p.goto(`${BASE}/practice/7-4/`); await p.waitForSelector('.pr-item');
const pyTasks = order(PYB);
ok('PY: в списке все задачи', (await p.$$('.pr-item')).length === PYB.tasks.length);
const check = async (v) => { await p.fill('#prSub', v); await p.focus('#prSub'); await p.keyboard.press('Control+Enter'); await p.waitForTimeout(80); return txt('.pr-task .out'); };
for (const [i, t] of pyTasks.entries()) {
  await pick(i); const a = ANS[`7.4/${t.id}`];
  for (const m of a.mistakes) { const out = await check(m.out); ok(`PY ${t.id}: ошибка не засчитана и объяснена`, !/Решено/.test(out) && out.includes(m.msg.slice(0, 25)), out); }
  const out = await check(a.out); ok(`PY ${t.id}: верный результат засчитан`, /Решено/.test(out), out);
}
// другие названия столбцов засчитываются (сравнение по порядку) с пояснением
await pick(0); await p.click('[data-a=again]');
let out = await check('город,сколько\nАлматы,41\nАстана,45\nКараганда,12\nШымкент,22');
ok('PY: другие названия столбцов — засчитано с пояснением', /Решено/.test(out) && out.includes('Названия столбцов отличаются'), out);
// print без show — понятная ошибка
await p.click('[data-a=again]');
out = await check('city\nАлматы    41\nАстана    45');
ok('PY: вывод print() вместо show() — объяснение', /show/.test(out) || /Строк|Столбцов/.test(out), out);
// неверное число строк / порядок
const iSort = pyTasks.findIndex((t) => t.id === 'f-sort'); await pick(iSort); await p.click('[data-a=again]');
out = await check('city,amount\nКараганда,274100\nШымкент,611300\nАстана,907400\nАлматы,1275900');
ok('PY: верные значения в другом порядке — подсказка про сортировку', out.includes('порядок строк'), out);
// загрузка файла CSV и JSON
const dir = mkdtempSync(join(tmpdir(), 'prt-'));
const iRep = pyTasks.findIndex((t) => t.id === 'a-repeat'); await pick(iRep); await p.click('[data-a=again]');
writeFileSync(join(dir, 'r.txt'), '15'); await p.setInputFiles('[data-a=file]', join(dir, 'r.txt')); await p.waitForTimeout(150);
ok('PY: загрузка файла с числом', /Решено/.test(await txt('.pr-task .out')), await txt('.pr-task .out'));
const iEv = pyTasks.findIndex((t) => t.id === 'f-events'); await pick(iEv); await p.click('[data-a=again]');
writeFileSync(join(dir, 'r.json'), JSON.stringify([{ event: 'add_to_cart', events: 915, users: 424 }, { event: 'purchase', events: 436, users: 286 }, { event: 'view_item', events: 2353, users: 507 }, { event: 'visit', events: 3755, users: 519 }]));
await p.setInputFiles('[data-a=file]', join(dir, 'r.json')); await p.waitForTimeout(150);
ok('PY: загрузка JSON (records)', /Решено/.test(await txt('.pr-task .out')), await txt('.pr-task .out'));
writeFileSync(join(dir, 'r.csv'), ANS['7.4/f-events'].out.replace(/\n/g, '\r\n'));
await p.click('[data-a=again]'); await p.setInputFiles('[data-a=file]', join(dir, 'r.csv')); await p.waitForTimeout(150);
ok('PY: загрузка CSV (Windows-переводы строк)', /Решено/.test(await txt('.pr-task .out')), await txt('.pr-task .out'));
// черновик кода и результата сохраняются
await p.fill('#prDraft', 'result = events.groupby("event")  # черновик'); await p.waitForTimeout(450);
await p.reload(); await p.waitForSelector('.pr-item'); await pick(iEv);
ok('PY: черновик кода сохранился', (await p.inputValue('#prDraft')).includes('# черновик'));
// копирование: задача и заготовка
await p.click('[data-a=copy]'); const clip = await p.evaluate(() => navigator.clipboard.readText());
ok('PY: скопированы условие, загрузка данных и show()', clip.includes('pd.read_csv(BASE + "events.csv")') && clip.includes('def show(result)') && clip.includes('# Практика 7.4'), clip.slice(0, 200));
// заготовка выполнима: код из буфера + эталон дают тот же вывод — проверяется отдельно в Python (см. отчёт)
writeFileSync(join(dir, 'clip.py'), clip.replace('result = ...', PYB.tasks.find((t) => t.id === 'f-events').solution));

// прогресс уроков не изменился
ok('Прогресс уроков не изменён', (await p.evaluate(() => localStorage.getItem('da-progress-v1'))) === before);

/* ===================== остальные банки SQL: каждое решение и каждая ошибка в браузере ===================== */
const { BANKS } = await import('../src/data/practice/index.ts');
for (const bank of BANKS.filter((x) => x.kind === 'sql' && x.lesson !== '3.10')) {
  await p.goto(`${BASE}/practice/${bank.lesson.replace('.', '-')}/`); await p.waitForSelector('.pr-item');
  ok(`SQL ${bank.lesson}: в списке все задачи`, (await p.$$('.pr-item')).length === bank.tasks.length);
  let solved = 0, caught = 0, mist = 0;
  for (const [i, t] of order(bank).entries()) {
    await pick(i);
    for (const m of [...(t.mistakes ?? []), ...(t.start ? [{ code: t.start, msg: '' }] : [])]) { mist++; await type(m.code); const out = await run(); if (!/Решено/.test(out) && (!m.msg || out.includes(m.msg.slice(0, 25)) || /PostgreSQL это ошибка/.test(out))) caught++; else ok(`SQL ${bank.lesson}/${t.id}: ошибка распознана`, false, out); }
    await type(t.alt ? t.alt.code : t.solution); const out = await run();
    if (/Решено/.test(out)) solved++; else ok(`SQL ${bank.lesson}/${t.id}: решение засчитано`, false, out);
  }
  ok(`SQL ${bank.lesson}: решения засчитаны ${solved} из ${bank.tasks.length}, ошибки распознаны ${caught} из ${mist}`, solved === bank.tasks.length && caught === mist);
}

/* ===================== остальные банки Python: верный вывод засчитан, вывод ошибки — нет ===================== */
for (const bank of BANKS.filter((x) => x.kind === 'py' && x.lesson !== '7.4')) {
  await p.goto(`${BASE}/practice/${bank.lesson.replace('.', '-')}/`); await p.waitForSelector('.pr-item');
  let solved = 0, caught = 0, mist = 0;
  for (const [i, t] of order(bank).entries()) {
    await pick(i); const a = ANS[`${bank.lesson}/${t.id}`];
    if (t.given) ok(`PY ${bank.lesson}/${t.id}: блок «Дано» показан`, (await txt('.pr-given')).includes(t.given.split('\n')[0].slice(0, 20)));
    for (const m of a.mistakes) { mist++; const out = await check(m.out); if (!/Решено/.test(out) && out.includes(m.msg.slice(0, 25))) caught++; else ok(`PY ${bank.lesson}/${t.id}: ошибка распознана`, false, out); }
    const out = await check(a.out); if (/Решено/.test(out)) solved++; else ok(`PY ${bank.lesson}/${t.id}: верный вывод засчитан`, false, out);
  }
  ok(`PY ${bank.lesson}: решения засчитаны ${solved} из ${bank.tasks.length}, ошибки распознаны ${caught} из ${mist}`, solved === bank.tasks.length && caught === mist);
}

/* ===================== мобильный экран ===================== */
const m = await b.newPage({ viewport: { width: 375, height: 760 }, isMobile: true, hasTouch: true });
for (const path of ['/practice/3-10/', '/practice/7-4/']) {
  await m.goto(BASE + path); await m.waitForSelector('#prT');
  ok(`Мобильный ${path}: список свёрнут, сначала задача`, !(await m.$eval('.pr-det', (d) => d.open)));
  ok(`Мобильный ${path}: нет горизонтальной прокрутки`, await m.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 1), await m.evaluate(() => document.documentElement.scrollWidth));
  await m.tap('.pr-det summary'); await m.waitForSelector('.pr-item[data-i="2"]', { state: 'visible' });
  await m.tap('.pr-item[data-i="2"]'); await m.waitForTimeout(100);
  ok(`Мобильный ${path}: список сворачивается после выбора`, !(await m.$eval('.pr-det', (d) => d.open)));
  const box = await m.$eval('.pr-task', (e) => e.getBoundingClientRect().width);
  ok(`Мобильный ${path}: задача во всю ширину`, box > 300, box);
}
ok('Ошибки JavaScript на страницах', !errs.length, errs.join(' | '));
console.log(log.filter((l) => l.startsWith('FAIL')).join('\n'));
console.log(`OK: ${log.filter((l) => l.startsWith('OK')).length} · FAIL: ${log.filter((l) => l.startsWith('FAIL')).length}`);
writeFileSync(join(dir, 'log.txt'), log.join('\n')); console.log('Журнал:', join(dir, 'log.txt'));
await b.close();
