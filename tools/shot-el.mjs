// Скриншот одного элемента после сценария. node tools/shot-el.mjs <путь> <селектор> <файл.png> [ширина] [тема] [js]
import { chromium } from 'playwright-core';
const [, , path, sel, out, w = '1280', theme = 'light', script = ''] = process.argv;
const b = await chromium.launch({ executablePath: 'C:/Program Files/Google/Chrome/Application/chrome.exe' });
const p = await b.newPage({ viewport: { width: +w, height: 900 }, colorScheme: theme });
await p.goto((process.env.BASE || 'http://localhost:4321') + path, { waitUntil: 'load' });
await p.waitForSelector(sel);
if (script) { await p.evaluate(script); await p.waitForTimeout(1500); }
await (await p.$(sel)).screenshot({ path: out });
await b.close();
