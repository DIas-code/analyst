// Общие помощники браузерных тестов уроков: открыть урок, задания, проверка, Tab, телефон, итог.
import { chromium } from 'playwright-core';
export const BASE = process.env.BASE || 'https://data-analytics-course-theta.vercel.app';

export async function lesson(slug) {
  const b = await chromium.launch({ executablePath: 'C:/Program Files/Google/Chrome/Application/chrome.exe' });
  const p = await b.newPage({ viewport: { width: 1280, height: 900 } });
  const errs = []; p.on('pageerror', (e) => errs.push(e.message));
  const url = `${BASE}/learn/${slug}/`;
  await p.goto(url); await p.evaluate(() => localStorage.clear()); await p.reload();
  const log = [];
  const t = {
    p, b, log,
    K: async (k, n = 1) => { for (let i = 0; i < n; i++) await p.keyboard.press(k); },
    type: (s) => p.keyboard.type(s),
    txt: (s) => p.innerText(s).catch(() => ''),
    num: (s) => +String(s).replace(/\s| /g, '').replace(',', '.').replace('−', '-'),
    ok: (n, c, x = '') => log.push(`${c ? 'OK  ' : 'FAIL'} ${n}${x && !c ? ' — ' + String(x).replace(/\s+/g, ' ').slice(0, 260) : ''}`),
    note: (s) => log.push('     ' + String(s).replace(/\s+/g, ' ').slice(0, 300)),
    check: async (ex) => { await p.click(`#${ex} [data-a=check]`); await p.waitForTimeout(60); return t.txt(`#${ex} .out`); },
    classify: async (ex, vals) => { const s = await p.$$(`#${ex} select`); for (let i = 0; i < s.length; i++) await s[i].selectOption(vals[i]); },
    pick: async (ex, want) => { for (const it of await p.$$(`#${ex} .ex-item`)) { const box = await it.$('input'); const on = want(await it.innerText()); if ((await box.isChecked()) !== on) await box.click(); } },
    answer: async (ex, v) => { await p.fill(`#${ex} input`, String(v)); return t.check(ex); },
    /** Задания с выбором: сначала с ошибкой (ждём «Верно k из n»), потом верно. */
    cls: async (ex, bad, good, label) => {
      await t.classify(ex, bad); const o = await t.check(ex); t.ok(`${label}: ошибка → разбор`, /Верно \d+ из \d+/.test(o), o);
      await t.classify(ex, good); const o2 = await t.check(ex); t.ok(`${label}: верно`, o2.includes('Верно') && !/Верно \d+ из/.test(o2), o2);
    },
    picks: async (ex, bad, good, label) => {
      await t.pick(ex, bad); const o = await t.check(ex); t.ok(`${label}: ошибка → не засчитано`, !o.includes('Верно') || /Верно \d+ из/.test(o), o);
      await t.pick(ex, good); const o2 = await t.check(ex); t.ok(`${label}: верно`, o2.includes('Верно'), o2);
    },
    quiz: async (answers = [1, 1, 1, 1]) => {
      for (const a of answers) { await p.focus('#quiz .opt[tabindex="0"]'); await t.K('ArrowDown', a); await t.K('Tab'); await t.K('Enter'); await t.K('Enter'); }
      t.ok('урок пройден', (await t.txt('#finishHead')) === 'Урок пройден', `целей ${await p.$$eval('.goal.ok', (x) => x.length)}`);
    },
    tab: async (need, n = 160) => {
      await p.goto(url);
      const seen = new Set();
      for (let i = 0; i < n; i++) { await t.K('Tab'); seen.add(await p.evaluate(() => { const a = document.activeElement; const g = a?.closest('[id]'); return (a?.id || '') + '|' + (g?.id || ''); })); }
      const all = [...seen].join(' '); const miss = need.filter((x) => !all.includes(x));
      t.ok(`Tab: достижимы ${need.length - miss.length}/${need.length}`, !miss.length, miss.join(', '));
    },
    done: async () => {
      const mp = await b.newPage({ viewport: { width: 375, height: 800 } });
      await mp.goto(url);
      const over = await mp.evaluate(() => document.documentElement.scrollWidth - innerWidth);
      t.ok('телефон: нет горизонтальной прокрутки', over <= 1, `лишние ${over}px`);
      console.log(log.join('\n')); console.log(errs.length ? 'ОШИБКИ: ' + errs.join(' | ') : 'ошибок на странице нет');
      await b.close();
    },
  };
  return t;
}
