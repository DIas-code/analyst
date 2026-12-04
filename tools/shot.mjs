// Проверка страниц: скриншоты + ошибки консоли. Использование:
// node tools/shot.mjs <путь> <файл.png> [ширина] [тема light|dark] [js-сценарий]
import { chromium } from 'playwright-core';
const [, , path = '/', out = 'shot.png', w = '1280', theme = 'light', script = ''] = process.argv;
const browser = await chromium.launch({ executablePath: 'C:/Program Files/Google/Chrome/Application/chrome.exe' });
const page = await browser.newPage({ viewport: { width: +w, height: 900 }, colorScheme: theme });
const errs = [];
page.on('console', (m) => { if (m.type() === 'error' || m.type() === 'warning') errs.push(m.type() + ': ' + m.text()); });
page.on('pageerror', (e) => errs.push('pageerror: ' + e.message));
await page.goto((process.env.BASE || 'http://localhost:4321') + path, { waitUntil: 'load' });
if (script) { const r = await page.evaluate(script); if (r !== undefined) console.log('script:', JSON.stringify(r)); await page.waitForTimeout(400); }
await page.screenshot({ path: out, fullPage: process.env.FULL !== '0' });
const overflow = await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth);
console.log(JSON.stringify({ errs, overflow }));
await browser.close();
