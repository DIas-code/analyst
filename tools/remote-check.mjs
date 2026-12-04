// Проверка опубликованного сайта: страницы, обновление вкладки, переходы, прогресс, шрифты.
import { chromium } from 'playwright-core';
const BASE = process.env.BASE;
const b = await chromium.launch({ executablePath: 'C:/Program Files/Google/Chrome/Application/chrome.exe' });
const p = await b.newPage();
const errs = []; p.on('pageerror', (e) => errs.push(p.url() + ' :: ' + e.message));
p.on('console', (m) => { if (m.type() === 'error' && !/kaspersky/i.test(m.text() + (m.location()?.url ?? ''))) errs.push(p.url() + ' :: ' + m.text()); });
const out = [];
const ok = (n, c, x = '') => out.push(`${c ? 'OK  ' : 'FAIL'} ${n}${x ? ' — ' + x : ''}`);
const pages = ['/', '/course/', '/progress/', '/data/', '/section/1/', '/section/2/', ...['1-1','1-2','1-3','1-4','1-5','1-6','1-7','2-1','2-2','2-3','2-4','1-8','2-5'].map((s) => `/learn/${s}/`)];
for (const path of pages) {
  const r = await p.goto(BASE + path, { waitUntil: 'load' });
  const t1 = await p.title();
  await p.reload({ waitUntil: 'load' });
  const t2 = await p.title();
  const isLesson = path.startsWith('/learn/');
  const widgets = isLesson ? await p.$$eval('.goal', (g) => g.length) : 0;
  const font = await p.evaluate(() => document.fonts.check('16px Onest'));
  ok(path, r.status() === 200 && t1 === t2 && (!isLesson || widgets === 5) && font, `${r.status()} «${t2.slice(0, 40)}»${isLesson ? ` целей: ${widgets}` : ''}${font ? '' : ' шрифт Onest не загружен'}`);
}
// Переходы по ссылкам после обновления вкладки
await p.goto(BASE + '/course/'); await p.reload();
await p.click('a[href="/learn/1-1/"]'); await p.waitForLoadState('load');
ok('карта → урок 1.1 после обновления', p.url().endsWith('/learn/1-1/'));
await p.reload(); await p.click('a[href="/section/1/"]'); await p.waitForLoadState('load');
ok('урок → раздел 1 после обновления', p.url().endsWith('/section/1/'));
await p.goBack(); await p.waitForLoadState('load');
ok('кнопка «Назад»', p.url().endsWith('/learn/1-1/'));
await p.reload(); await p.click('header a[href="/course/"]'); await p.waitForLoadState('load');
ok('урок → карта через верхнее меню', p.url().endsWith('/course/'));
// Прогресс переживает обновление и виден на карте
await p.goto(BASE + '/learn/1-1/');
for (let i = 0; i < 5; i++) await p.click(`#cycle [data-i="${i}"]`);
await p.reload({ waitUntil: 'load' });
ok('цель шага сохранилась после обновления', await p.$eval('#g1', (g) => g.classList.contains('ok')));
await p.goto(BASE + '/');
ok('главная предлагает продолжить 1.1', (await p.innerText('#contTitle')).includes('1.1'), await p.innerText('#contSub'));
// Прямой заход по адресу с якорем
await p.goto(BASE + '/learn/2-2/#s3', { waitUntil: 'load' }); await p.waitForTimeout(1500); // плавная прокрутка
ok('прямая ссылка на шаг /learn/2-2/#s3', await p.evaluate(() => Math.abs(document.getElementById('s3').getBoundingClientRect().top) < 120));
const r404 = await p.goto(BASE + '/learn/2-6/');
ok('запланированный урок 2.6 не открывается (404)', r404.status() === 404);
console.log(out.join('\n'));
console.log(errs.length ? 'ОШИБКИ: ' + [...new Set(errs)].join('\n') : 'ошибок в консоли нет');
await b.close();
