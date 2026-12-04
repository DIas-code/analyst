// Общая сквозная проверка Python-уроков: node tools/test-py.mjs 6.1 [6.2 …]
// Шаги урока описаны в SPEC: демо (все варианты), выбор утверждений, классификация, числа Colab, тест.
import { chromium } from 'playwright-core';
import { SPEC } from './test-py-spec.mjs';
const BASE = process.env.BASE || 'http://localhost:4321';
const b = await chromium.launch({ executablePath: 'C:/Program Files/Google/Chrome/Application/chrome.exe' });
const log = []; const ok = (n, c, x = '') => log.push(`${c ? 'OK  ' : 'FAIL'} ${n}${x ? ' — ' + String(x).replace(/\s+/g, ' ').slice(0, 170) : ''}`);
for (const id of process.argv.slice(2)) {
  const s = SPEC[id]; const p = await b.newPage({ viewport: { width: 1280, height: 900 } });
  const errs = []; p.on('pageerror', (e) => errs.push(e.message));
  const K = async (k, n = 1) => { for (let i = 0; i < n; i++) await p.keyboard.press(k); };
  const txt = (q) => p.innerText(q).catch(() => '');
  await p.goto(`${BASE}/learn/${id.replace('.', '-')}/`, { waitUntil: 'load' });
  for (const d of s.demos ?? []) {
    const n = (await p.$$(`#${d} .chips .chip`)).length;
    await p.click(`#${d} .chip[data-i="0"]`);
    for (let i = 1; i < n; i++) { await p.focus(`#${d} .chip[aria-checked="true"]`); await K('ArrowRight'); }
    ok(`${id} демо ${d}: ${n} вариантов`, !(await txt(`#${d}`)).includes('undefined'), (await txt(`#${d} .say`)));
  }
  if (s.order) {
    const [host, keys] = s.order;
    for (let t = 0; t < keys.length; t++) {
      const items = await p.$$eval(`#${host} .ex-item .q`, (x) => x.map((e) => e.textContent));
      let pos = items.findIndex((x) => x.startsWith(keys[t]));
      while (pos > t) { await p.click(`#${host} [data-mv="up"][data-p="${pos}"]`); pos--; }
    }
    await p.click(`#${host} [data-a="check"]`); ok(`${id} порядок #${host}`, (await txt(`#${host} .out`)).includes('Верно'), await txt(`#${host} .out`));
  }
  if (s.pre) await s.pre(p, K);
  // explore: нажать каждую кнопку, вкладку и вариант внутри блока (виджеты «посмотрите все варианты»)
  for (const host of s.explore ?? []) {
    const sel = `#${host} button:not([disabled]), #${host} [role="tab"], #${host} [role="radio"], #${host} .chip`;
    const n = (await p.$$(sel)).length;
    for (let i = 0; i < n; i++) { const el = (await p.$$(sel))[i]; if (el) { await el.click().catch(() => {}); await p.waitForTimeout(60); } }
    for (const sl of await p.$$(`#${host} select`)) { const vals = await sl.$$eval('option', (o) => o.map((x) => x.value)); for (const v of vals) await sl.selectOption(v).catch(() => {}); }
    for (const c of await p.$$(`#${host} input[type="checkbox"]`)) await c.check().catch(() => {});
    for (const r of await p.$$(`#${host} input[type="range"]`)) { await r.focus(); await K('Home'); for (let i = 0; i < 80; i++) await K('ArrowRight'); }
  }
  for (const c of s.clicks ?? []) await p.click(`#${c}`);
  if (s.rubric) { for (const c of await p.$$('#rub input')) await c.check(); await p.click('#showEx'); ok(`${id} разбор открыт`, (await txt('#example')).length > 100); }
  for (const [outer, inner] of s.nested ?? []) {
    const n = (await p.$$(`#${outer} .chip`)).length;
    for (let i = 0; i < n; i++) { await p.click(`#${outer} .chip[data-i="${i}"]`); const m = (await p.$$(`#${inner} .chip`)).length; for (let j = 0; j < m; j++) await p.click(`#${inner} .chip[data-i="${j}"]`); }
    ok(`${id} вложенные варианты #${outer}`, !(await txt('body')).includes('NaN'), '');
  }
  for (const c of s.charts ?? []) {
    const n = (await p.$$(`#${c} .chip`)).length;
    for (let i = 0; i < n; i++) await p.click(`#${c} .chip[data-i="${i}"]`);
    ok(`${id} варианты #${c}`, !(await txt('body')).includes('NaN') && !(await txt('body')).includes('undefined'), '');
  }
  for (const [host, re] of s.picks ?? []) {
    for (const it of await p.$$(`#${host} .ex-item`)) { const q = await it.innerText(); if (re.test(q)) await (await it.$('input')).check(); }
    await p.click(`#${host} [data-a="check"]`); ok(`${id} выбор #${host}`, (await txt(`#${host} .out`)).includes('Верно'), await txt(`#${host} .out`));
  }
  for (const [host, vals] of s.cls ?? []) {
    const sels = await p.$$(`#${host} select`); for (const [i, v] of vals.entries()) await sels[i].selectOption(v);
    await p.click(`#${host} [data-a="check"]`); ok(`${id} классификация #${host}`, (await txt(`#${host} .out`)).includes('Верно'), await txt(`#${host} .out`));
  }
  for (const [host, wrong, expect, right] of s.nums ?? []) {
    if (wrong !== null) { await p.fill(`#${host} input`, String(wrong)); await p.focus(`#${host} input`); await K('Enter'); ok(`${id} #${host} неверно`, (await txt(`#${host} .out`)).includes(expect), await txt(`#${host} .out`)); }
    await p.fill(`#${host} input`, String(right)); await p.focus(`#${host} input`); await K('Enter'); ok(`${id} #${host} верно`, /Число совпало|Верно/.test(await txt(`#${host} .out`)), await txt(`#${host} .out`));
  }
  if (s.solBtn) { await p.click(`#${s.solBtn}`); ok(`${id} решение открыто`, (await txt('#sol')).length > 50, (await txt('#sol')).slice(0, 80)); }
  for (const a of s.quiz) { await p.focus('#quiz .opt[tabindex="0"]'); if (a === 0) await K('Space'); else await K('ArrowDown', a); await K('Tab'); await K('Enter'); await K('Enter'); }
  if (s.debug) console.log(id, 'цели:', await p.$$eval('.goal', (g) => g.map((x) => (x.classList.contains('ok') ? '✓' : '·') + x.id).join(' ')));
  ok(`${id} урок пройден`, (await txt('#finishHead')) === 'Урок пройден', `целей ${await p.$$eval('.goal.ok', (x) => x.length)} из ${await p.$$eval('.goal', (x) => x.length)}`);
  if (errs.length) ok(`${id} ошибки страницы`, false, errs.join(' | '));
  await p.close();
}
console.log(log.join('\n'));
await b.close();
