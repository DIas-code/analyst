// Прохождение уроков 2.1–2.3 только с клавиатуры.
// К началу виджета переходим через focus() (как после нескольких Tab), все действия — клавишами.
// Отдельно: аудит порядка Tab — все ли элементы управления достижимы.
import { chromium } from 'playwright-core';
const BASE = process.env.BASE || 'http://localhost:4321';
const b = await chromium.launch({ executablePath: 'C:/Program Files/Google/Chrome/Application/chrome.exe' });
const p = await b.newPage({ viewport: { width: 1280, height: 900 } });
const errs = []; p.on('pageerror', (e) => errs.push(e.message));
const K = (k, n = 1) => (async () => { for (let i = 0; i < n; i++) await p.keyboard.press(k); })();
const type = (t) => p.keyboard.type(t);
const focus = (sel) => p.focus(sel);
const txt = (sel) => p.innerText(sel).catch(() => '');
const goals = () => p.$$eval('.goal.ok', (x) => x.length);
const log = [];
const step = (name, ok, extra = '') => log.push(`${ok ? 'OK  ' : 'FAIL'} ${name}${extra ? ' — ' + extra : ''}`);
const cell = (grid) => `#${grid} td[tabindex="0"]`;
const active = () => p.evaluate(() => { const a = document.activeElement; return a ? (a.id || a.getAttribute('aria-label') || a.textContent.trim().slice(0, 40)) : ''; });

async function quiz(answers) {
  for (const a of answers) {
    await focus('#quiz .opt[tabindex="0"]');
    if (a === 0) await K('Space'); else await K('ArrowDown', a); // выбрать вариант a
    await K('Tab'); await K('Enter'); // Проверить
    await K('Enter'); // Следующий вопрос (фокус переводится на него)
  }
}

async function tabAudit(path, mustReach) {
  await p.goto(BASE + path);
  const seen = new Set();
  for (let i = 0; i < 400; i++) {
    await p.keyboard.press('Tab');
    const d = await p.evaluate(() => { const a = document.activeElement; if (!a) return ''; const g = a.closest('[id]'); return (a.id ? '#' + a.id : '') + '|' + (g ? g.id : '') + '|' + a.tagName; });
    seen.add(d);
  }
  const all = [...seen].join(' ');
  const missing = mustReach.filter((m) => !all.includes(m));
  step(`Tab ${path}: достижимы ${mustReach.length - missing.length}/${mustReach.length}`, !missing.length, missing.join(', '));
}

/* ===== 2.1 ===== */
await p.goto(BASE + '/learn/2-1/');
await focus(cell('grid1'));                       // A2
await K('ArrowRight', 4); await K('ArrowDown', 3); // E5
step('2.1 задание 1: E5 стрелками', (await txt('#tasks1 li:nth-child(1)')).includes('E5:'));
await K('ArrowLeft', 4);
await p.keyboard.down('Shift'); await K('Tab'); await K('Tab'); await p.keyboard.up('Shift'); // в поле адреса
const onName = await p.evaluate(() => document.activeElement?.className);
await type('C7'); await K('Enter');
step('2.1 задание 2: поле адреса → C7', (await txt('#tasks1 li:nth-child(2)')).includes('Караганда'), `фокус был на ${onName}`);
await K('ArrowRight', 2); await K('ArrowUp', 5); // E2
await p.keyboard.down('Shift'); await K('ArrowDown', 9); await p.keyboard.up('Shift');
step('2.1 задание 3: Shift+стрелки E2:E11', (await txt('#tasks1 li:nth-child(3)')).includes('376 200'), await txt('#grid1 .gstatus'));
await focus('#fmts .chip'); for (let i = 0; i < 3; i++) { await K('Tab'); await K('Enter'); }
await focus(cell('grid2b')); await K('ArrowRight'); await K('ArrowDown', 4); // B6
step('2.1 шаг 2: форматы и число-текст', (await goals()) >= 2, await txt('#out2'));
await focus('#sep .chip'); await K('Enter'); await K('Tab'); await K('Enter'); // запятая → точка с запятой
await focus('#loc .chip'); await K('Tab'); await K('Enter'); // Казахстан
step('2.1 шаг 3: импорт', (await txt('#impSay')).includes('правильно'));
await focus('#ex4 input'); await type('404501,5'); await K('Enter');
step('2.1 шаг 4: число из Sheets', (await txt('#ex4 .out')).includes('совпало'));
await quiz([1, 1, 1, 1]);
step('2.1 урок пройден', (await txt('#finishHead')) === 'Урок пройден', `целей: ${await goals()}`);

/* ===== 2.2 ===== */
await p.goto(BASE + '/learn/2-2/');
await focus(cell('grid1')); // D2
await type('=B2*C2'); await K('Enter');
await K('ArrowLeft'); await K('ArrowUp'); await type('3'); await K('Enter');
step('2.2 шаг 1: формула и пересчёт', (await txt('#out1')).includes('пересчиталась'));
await focus(cell('grid2'));
await p.keyboard.down('Shift'); await K('ArrowDown', 5); await p.keyboard.up('Shift');
await p.keyboard.press('Control+d');
await focus('#showF2'); await K('Space');
step('2.2 шаг 2: Ctrl+D и показ формул', (await txt('#out2')).includes('сдвинулись'), (await txt('#grid2 tbody')).slice(0, 0));
await focus(cell('grid3')); // E2
await type('=D2*(1-G2)'); await K('Enter'); await K('ArrowUp');
await p.keyboard.down('Shift'); await K('ArrowDown', 5); await p.keyboard.up('Shift');
await p.keyboard.press('Control+d');
await focus('#chk3'); await K('Enter');
step('2.2 шаг 3: диагноз «уехавшей» ссылки', (await txt('#out3')).includes('уехала'));
await focus(cell('grid3'));      // активная ячейка после Ctrl+D — E2
await K('F2'); await K('ArrowLeft'); await K('F4'); await K('Enter');
await K('ArrowUp');
await p.keyboard.down('Shift'); await K('ArrowDown', 5); await p.keyboard.up('Shift');
await p.keyboard.press('Control+d');
await focus('#chk3'); await K('Enter');
step('2.2 шаг 3: F4 → $G$2, всё верно', (await txt('#out3')).includes('во всех строках'), await txt('#out3'));
await focus(cell('grid4')); // C12
await type('=SUM(C2:C11)'); await K('Enter');
await K('ArrowRight'); await K('ArrowUp', 10); // D2
await type('=C2/C12'); await K('Enter'); await K('ArrowUp');
await p.keyboard.down('Shift'); await K('ArrowDown', 9); await p.keyboard.up('Shift');
await p.keyboard.press('Control+d');
await focus('#chk4'); await K('Enter');
step('2.2 шаг 4: диагноз #DIV/0!', (await txt('#out4')).includes('#DIV/0!'));
await focus(cell('grid4'));      // активная — D2
await K('F2'); await K('F4'); await K('F4'); await K('Enter'); await K('ArrowUp'); // C12 → $C$12 → C$12
await p.keyboard.down('Shift'); await K('ArrowDown', 9); await p.keyboard.up('Shift');
await p.keyboard.press('Control+d');
await focus('#pct4'); await K('Enter');
await focus('#chk4'); await K('Enter');
step('2.2 шаг 4: доли верны', (await txt('#out4')).includes('Верно'), (await txt('#out4')).slice(0, 80));
await quiz([1, 1, 0, 1]);
step('2.2 урок пройден', (await txt('#finishHead')) === 'Урок пройден', `целей: ${await goals()}`);

/* ===== 2.3 ===== */
await p.goto(BASE + '/learn/2-3/');
await focus('#s1on2'); await K('Space');
await focus('#s1go'); await K('Enter');
step('2.3 шаг 1: два уровня сортировки', (await txt('#out1')).includes('Двухуровневая'), (await txt('#grid1 tbody tr:nth-child(1)')).replace(/\s+/g, ' '));
await focus('#bad2'); await K('Enter');
const broken = await txt('#out2');
await focus(cell('grid2')); await p.keyboard.press('Control+z');
await p.waitForTimeout(50);
step('2.3 шаг 2: поломка и Ctrl+Z', broken.includes('не на своих местах') && (await txt('#out2')).includes('восстановлены'));
await focus('#filterUI3 input[value="Алматы"]'); await K('Space');
const f3 = await txt('#out3');
await focus('#f3clr'); await K('Enter');
step('2.3 шаг 3: фильтр и снятие', f3.includes('Скрыто') && (await txt('#out3')).includes('снят'), f3.slice(0, 120));
for (const c of ['Астана', 'Караганда', 'Шымкент']) { await focus(`#filterUI4 input[value="${c}"]`); await K('Space'); }
for (const st of ['В пути', 'Отменён']) { await focus(`#filterUI4 input[value="${st}"]`); await K('Space'); }
const subtotal = (await txt('#grid4 tbody tr:last-child')).replace(/\s+/g, ' ');
await focus('#ex4a input'); await type('73600'); await K('Enter');
step('2.3 шаг 4а: Алматы, доставлено', (await txt('#ex4a .out')).includes('Верно'), subtotal);
await focus('#f4clr'); await K('Enter');
for (const st of ['Доставлен', 'Отменён']) { await focus(`#filterUI4 input[value="${st}"]`); await K('Space'); }
await focus('#s4c1'); await K('ArrowDown', 2); // city → amount
await focus('#s4d1'); await K('ArrowDown');    // от большего
await focus('#s4go'); await K('Enter');
const first = (await txt('#grid4 tbody tr:first-child')).replace(/\s+/g, ' ');
await focus('#ex4b input'); await type('1003'); await K('Enter');
step('2.3 шаг 4б: В пути, самый дорогой', (await txt('#ex4b .out')).includes('Верно'), first);
await quiz([1, 1, 1, 2]);
step('2.3 урок пройден', (await txt('#finishHead')) === 'Урок пройден', `целей: ${await goals()}`);

/* ===== Tab-аудит ===== */
await tabAudit('/learn/2-1/', ['grid1', 'grid2b', '#fmts'.slice(1) && 'fmts', 'sep', 'loc', '#dl', 'ex4', 'quiz']);
await tabAudit('/learn/2-2/', ['grid1', '#fill2', '#showF2', 'grid2', '#fill3', '#chk3', 'grid3', '#fill4', '#pct4', 'grid4', '#chk4', '#hint4', 'quiz']);
await tabAudit('/learn/2-3/', ['#s1c1', '#s1on2', '#s1go', 'grid1', '#bad2', '#undo2', 'grid2', 'filterUI3', '#f3clr', 'grid3', '#s4c1', 'filterUI4', 'grid4', 'ex4a', 'ex4b', 'quiz']);

console.log(log.join('\n'));
console.log(errs.length ? 'ОШИБКИ СТРАНИЦЫ: ' + errs.join(' | ') : 'ошибок на страницах нет');
await b.close();
