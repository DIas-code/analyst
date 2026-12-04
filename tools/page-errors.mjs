// Ошибки страницы на опубликованном сайте: node tools/page-errors.mjs /learn/7-2/
import { chromium } from 'playwright-core';
const BASE = process.env.BASE || 'https://data-analytics-course-theta.vercel.app';
const b = await chromium.launch({ executablePath: 'C:/Program Files/Google/Chrome/Application/chrome.exe' });
for (const path of process.argv.slice(2)) {
  const p = await b.newPage(); const errs = [];
  p.on('pageerror', (e) => errs.push(e.message)); p.on('console', (m) => { if (m.type() === 'error') errs.push(m.text()); });
  const r = await p.goto(BASE + path, { waitUntil: 'load' }); await p.waitForTimeout(800);
  console.log(path, r.status(), errs.length ? errs.join(' | ') : 'без ошибок');
  await p.close();
}
await b.close();
