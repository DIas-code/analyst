// Проверка страниц на ширине телефона: нет горизонтальной прокрутки и ошибок JS.
// Запуск: MSYS_NO_PATHCONV=1 node tools/phone.mjs /data/ /course/
import { chromium } from 'playwright-core';
const BASE = process.env.BASE || 'https://data-analytics-course-theta.vercel.app';
const b = await chromium.launch({ executablePath: 'C:/Program Files/Google/Chrome/Application/chrome.exe' });
for (const path of process.argv.slice(2)) {
  const p = await b.newPage({ viewport: { width: 375, height: 800 } });
  const errs = []; p.on('pageerror', (e) => errs.push(e.message));
  await p.goto(BASE + path);
  const over = await p.evaluate(() => document.documentElement.scrollWidth - innerWidth);
  console.log(`${path} — ${over <= 1 ? 'без прокрутки' : `лишние ${over}px`}${errs.length ? ', ОШИБКИ: ' + errs.join(' | ') : ''}`);
  await p.close();
}
await b.close();
