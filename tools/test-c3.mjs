// Урок C3: операции, порядок шагов, разворот плана, три числа план-факт (пересчёт из файлов), ошибки, урок пройден, Tab, телефон.
import { lesson, BASE } from './lt.mjs';
const t = await lesson('c3');
const { p } = t;

const plan = (await (await fetch(BASE + '/files/plan_2026.csv')).text()).trim().split('\n').map((l) => l.split(','));
t.ok('файл plan_2026.csv: 4 категории × 12 месяцев', plan.length === 5 && plan[0].length === 13, plan[0].join(','));
const ord = (await (await fetch(BASE + '/files/orders_2y.csv')).text()).trim().split('\n').slice(1).map((l) => l.split(','));
const yearPlan = plan.slice(1).flatMap((r) => r.slice(1).map(Number)).reduce((a, x) => a + x, 0);
const ok = ord.filter((r) => r[5] !== 'Отменён');
const el = ok.filter((r) => r[3] === 'Электроника' && r[1].startsWith('2026')).reduce((a, r) => a + +r[4], 0);
const od = ok.filter((r) => r[3] === 'Одежда' && r[1].startsWith('2026-11')).reduce((a, r) => a + +r[4], 0) - +plan.find((r) => r[0] === 'Одежда')[11];
t.note(`из файлов: годовой план ${yearPlan}, Электроника 2026 ${el}, Одежда ноябрь факт − план ${od}`);

await t.cls('ops', ['unpivot', 'group', 'append', 'append'], ['unpivot', 'group', 'merge', 'append'], 'ш1 операции');
// порядок: читаем текущий порядок и переставляем кнопками до верного
const want = ['Источник', 'Повышенные', 'Отменено', 'Изменённый'];
const items = async () => p.$$eval('#ord .ex-item .q', (x) => x.map((e) => e.textContent));
t.note('порядок на старте: ' + (await items()).map((s) => s.slice(0, 12)).join(' | '));
for (let guard = 0; guard < 20; guard++) {
  const cur = await items(); const i = cur.findIndex((s, k) => !s.includes(want[k])); if (i < 0) break;
  const j = cur.findIndex((s) => s.includes(want[i]));
  const up = await p.$$('#ord [data-mv="up"]');
  if (!up.length) { t.note('кнопки перестановки не найдены'); break; }
  await up[j].click();
}
const o2 = await t.check('ord'); t.ok('ш1 шаги: верно', o2.includes('Верно'), o2);

t.ok('ш2: 4 → разбор', (await t.answer('n2', 4)).includes('до разворота'));
t.ok('ш2: 48 верно', (await t.answer('n2', 48)).includes('Верно'));
t.ok('ш2: длинная таблица показана', (await t.txt('#long')).includes('из 48'));

t.ok('ш3: план 0 → разбор', (await t.answer('n31', 0)).includes('текстом'));
t.ok('ш3: годовой план совпал', (await t.answer('n31', yearPlan)).includes('совпало'));
t.ok('ш3: факт с отменами → разбор', (await t.answer('n32', ord.filter((r) => r[3] === 'Электроника' && r[1].startsWith('2026')).reduce((a, r) => a + +r[4], 0))).includes('отменённые'));
t.ok('ш3: факт совпал', (await t.answer('n32', el)).includes('совпало'));
t.ok('ш3: обратный знак → разбор', (await t.answer('n33', -od)).includes('план − факт'));
t.ok('ш3: отклонение совпало', (await t.answer('n33', od)).includes('совпало'));

await t.picks('pick', (q) => q.includes('найдёт пары'), (q) => q.includes('переименовали') || q.includes('устойчив') || q.includes('сломается на компьютере'), 'ш4 хрупкость');
await t.quiz();
await t.tab(['ops', 'ord', 'n2', 'n31', 'n32', 'n33', 'pick', 'quiz'], 200);
await t.done();
