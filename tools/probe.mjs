// Быстрая проверка страницы: node tools/probe.mjs /learn/8-8/ "#cc .chip[data-i=\"3\"]" "#ctx"
import { chromium } from 'playwright-core';
const [, , path, click, read] = process.argv;
const b = await chromium.launch({ executablePath: 'C:/Program Files/Google/Chrome/Application/chrome.exe' });
const p = await b.newPage();
await p.goto((process.env.BASE || 'https://data-analytics-course-theta.vercel.app') + path, { waitUntil: 'load' });
if (click) for (const c of click.split('|')) await p.click(c);
console.log(await p.innerText(read));
console.log('NaN на странице:', (await p.innerText('body')).includes('NaN'), '| svg:', (await p.$$('svg')).length);
await b.close();
