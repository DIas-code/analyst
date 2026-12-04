// Сквозной тест: пройти урок 1.3 через интерфейс, проверить прогресс и карту.
import { chromium } from 'playwright-core';
const b = await chromium.launch({ executablePath: 'C:/Program Files/Google/Chrome/Application/chrome.exe' });
const p = await b.newPage();
const errs = []; p.on('pageerror', (e) => errs.push(e.message));
await p.goto('http://localhost:4321/learn/1-3/');
await p.click('#t1 tr[data-row="1001"]'); await p.click('#t1 th[data-col="amount"]');
// шаг 2 с клавиатуры — выбор через selectOption
const ans = ['text','num','date','bool','text','text','num'];
const sels = await p.$$('#ex2 select');
for (let i = 0; i < sels.length; i++) await sels[i].selectOption(ans[i]);
await p.click('#ex2 [data-a=check]');
await p.click('#tType [data-t=text]'); await p.click('#tType [data-t=num]');
for (const t of await p.$$('#ex4 .ex-item')) { const q = await t.innerText(); if (/сумма|дата|количество/.test(q)) await (await t.$('input')).check(); }
await p.click('#ex4 [data-a=check]');
for (const a of [1,1,1,1]) { await p.click(`#quiz [data-o="${a}"]`); await p.click('#quiz [data-q=check]'); await p.click('#quiz [data-q=next]'); }
const fin = await p.innerText('#finishHead');
const pct = await p.innerText('#pct');
await p.goto('http://localhost:4321/course/');
const badge = await p.innerText('[data-row="1.3"] .badge');
const next = await p.innerText('.lrow.nextup .lt');
await p.goto('http://localhost:4321/section/1/');
const sec = await p.innerText('.scount');
console.log(JSON.stringify({ fin, pct, badge, next, sec, errs }));
await b.close();
