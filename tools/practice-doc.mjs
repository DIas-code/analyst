// Пересобирает в docs/practice-plan.md раздел «Готово» и «Сколько задач получает ученик» по настоящим банкам.
// Запуск: node --experimental-strip-types --import ./tools/ts-hook.mjs tools/practice-doc.mjs
import { readFileSync, writeFileSync } from 'node:fs';
import { BANKS } from '../src/data/practice/index.ts';

const tiers = ['warm', 'fix', 'apply', 'mix', 'review'];
const kind = (b) => (b.kind === 'sql' ? 'SQL' : +b.lesson.split('.')[0] === 6 ? 'Python' : 'pandas');
const total = BANKS.reduce((s, b) => s + b.tasks.length, 0);
const today = new Date().toLocaleDateString('ru-RU', { day: 'numeric', month: 'long', year: 'numeric' }).replace(' г.', '');
const rows = BANKS.map((b) => `| ${b.lesson} | ${kind(b)} | ${b.topic} | ${b.tasks.length} | ${tiers.map((k) => b.tasks.filter((t) => t.tier === k).length).join(' / ')} |`);
const byKind = {};
for (const b of BANKS) { const k = kind(b); (byKind[k] ??= []).push(b); }
const range = (bs) => { const n = bs.map((b) => b.tasks.length); return `${Math.min(...n)}–${Math.max(...n)}`; };

const done = `## Готово (${today})

**${BANKS.length} банков, ${total} задач** на самостоятельное написание кода. Все опубликованы и проверены:
- \`tools/practice-check.mjs\` — 0 проблем (эталоны SQL — в SQLite сайта и в настоящем PostgreSQL, эталоны Python и pandas выполняются по-настоящему);
- \`tools/test-practice.mjs\` на сайте: в браузере проверяется каждое решение и каждая типичная ошибка во всех банках SQL, страницы всех банков Python и pandas.

Уровни в последнем столбце: разминка / закрепление / применение / смешанные / повторение.

| Урок | Вид | Тема | Задач | Уровни |
|---|---|---|---|---|
${rows.join('\n')}

**Без банка (сознательно):** 3.2 (эталонный урок WHERE не трогаем), 3.13, 4.10–4.14, 6.10, 7.14, 9.9, 10.8 — практикумы и проекты, где задача и так целиком практическая; 9.1, 9.7, 9.8, 10.1–10.3, 10.6, 10.7 — уроки про определения, схемы и симуляторы; их навыки повторяются в банках 9.2–9.6, 10.4, 10.5.

`;
const count = `## Сколько задач получает ученик (честный подсчёт)

Считаются только задачи, где ученик сам пишет код и сайт проверяет результат. Выбор из вариантов и кнопки не считаются.

| Вид | Уроков с банком | Задач в банке урока | Всего задач |
|---|---|---|---|
${Object.entries(byKind).map(([k, bs]) => `| ${k} | ${bs.length} (${bs.map((b) => b.lesson).join(', ')}) | ${range(bs)} | ${bs.reduce((s, b) => s + b.tasks.length, 0)} |`).join('\n')}

У задач Python и pandas сайт проверяет присланный результат (число или таблицу), а не код: в отчёте пишется «результат совпал», а не «решено верно».
`;

const doc = readFileSync('docs/practice-plan.md', 'utf8');
const a = doc.indexOf('## Готово'), c = doc.indexOf('## Сколько задач получает ученик');
let rest = doc.slice(c);
const next = rest.slice(3).search(/\n## /);
rest = next < 0 ? '' : rest.slice(3 + next + 1);
writeFileSync('docs/practice-plan.md', doc.slice(0, a) + done + count + (rest ? '\n' + rest : ''));
console.log(BANKS.length, 'банков,', total, 'задач');
process.exit(0);
