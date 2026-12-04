// Редакционный реестр: по каждому уроку — какие проверки пройдены. Пишет docs/registry.md.
// Источники: curriculum.md, автотесты в tools/, отчёты docs/pg-check.md и docs/py-check.md.
// Запуск: node tools/registry.mjs
import { readFileSync, readdirSync, writeFileSync, existsSync } from 'node:fs';

const read = (p) => (existsSync(p) ? readFileSync(p, 'utf8') : '');
const lessons = [...read('curriculum.md').matchAll(/^\| (\d+\.\d+) \| ([^|]+) \|.*\| ([^|]+) \|\s*$/gm)].map((m) => ({ id: m[1], title: m[2].trim(), status: m[3].trim() }));

// автотесты
const auto = new Map();
const add = (id, how) => auto.set(id, [...(auto.get(id) ?? []), how]);
for (const m of read('tools/test-py-spec.mjs').matchAll(/^  '(\d+\.\d+)':/gm)) add(m[1], 'test-py');
for (const m of read('tools/test-sql-lessons.mjs').matchAll(/^  '(\d+\.\d+)':/gm)) add(m[1], 'test-sql-lessons');
for (const f of readdirSync('tools')) {
  const t = f.match(/^test-(\d)(\d+)\.mjs$/); if (t) add(`${t[1]}.${t[2]}`, f.replace('.mjs', ''));
  const k = f.match(/^kbd-(\d)(\d+)\.mjs$/); if (k) add(`${k[1]}.${k[2]}`, f.replace('.mjs', ''));
}
for (const id of ['2.1', '2.2', '2.3']) add(id, 'kbd-sheets');
add('1.3', 'e2e');

// PostgreSQL: эталоны из отчёта pg-all + скрипты уроков 3.13 и 4.14 (pg-verify)
const pg = new Map();
for (const m of read('docs/pg-check.md').matchAll(/^\| (\d+\.\d+) \| \d+ \| ([^|]+) \|/gm)) { const ok = /совпал/.test(m[2]); pg.set(m[1], (pg.get(m[1]) ?? true) && ok); }
for (const id of ['3.13', '4.14']) pg.set(id, true);

// Python: примеры урока, перезапущенные на файлах сайта
const py = new Map();
for (const m of read('docs/py-check.md').matchAll(/^\| (\d+\.\d+)-[^|]+ \| ([^|]+) \|/gm)) { const ok = !/различается/.test(m[2]); py.set(m[1], (py.get(m[1]) ?? true) && ok); }

const AUDIT = new Set(['3.1', '3.2', '3.13', '5.9', '5.10', '9.6', '9.8', '9.9', '10.3', '12.4', '12.10']);
const yes = (b) => (b === undefined ? '—' : b ? 'да' : '**нет**');
const rows = lessons.filter((l) => l.status.startsWith('готов'));
const cnt = (f) => rows.filter(f).length;
const out = [
  '# Реестр проверки уроков', '',
  `*Сгенерировано \`tools/registry.mjs\` ${new Date().toISOString().slice(0, 10)}. Обновляйте после изменений: \`node tools/registry.mjs\`.*`, '',
  'Что значат колонки:',
  '- **Автотест** — сохранённый скрипт проходит урок на опубликованном сайте: задания, неверный и верный ответ, проверочные вопросы, «Урок пройден». Проверяет работу интерфейса и ожидаемые ответы, но не педагогическую точность текста.',
  '- **SQL в PostgreSQL** — эталонные запросы урока выполнены в настоящем PostgreSQL и дали тот же результат, что в учебной SQLite (`docs/pg-check.md`).',
  '- **Python на файлах сайта** — примеры урока заново выполнены на файлах, скачанных с сайта, вывод совпал с показанным (`docs/py-check.md`).',
  '- **Внешний инструмент** — задание пройдено в самом Google Sheets, Colab или Power BI. Пока не делалось ни для одного урока.',
  '- **Аудит 04.12** — урок исправлен по замечаниям аудита (`docs/audit-data-analytics-course-2026-12-04.md`).',
  '- **Независимый ученик** — урок прошёл человек, не участвовавший в разработке. Пока нет.', '',
  `Итого уроков: **${rows.length}** · с автотестом: **${cnt((l) => auto.has(l.id))}** · SQL сверен в PostgreSQL: **${cnt((l) => pg.get(l.id))}** · Python сверен: **${cnt((l) => py.get(l.id))}** · во внешнем инструменте: **0** · независимым учеником: **0**.`, '',
  '| Урок | Название | Автотест | SQL в PostgreSQL | Python на файлах сайта | Внешний инструмент | Аудит 04.12 | Независимый ученик |',
  '|---|---|---|---|---|---|---|---|',
  ...rows.map((l) => `| ${l.id} | ${l.title} | ${auto.has(l.id) ? auto.get(l.id).join(', ') : '**нет**'} | ${yes(pg.get(l.id))} | ${yes(py.get(l.id))} | нет | ${AUDIT.has(l.id) ? 'исправлен' : '—'} | нет |`),
];
writeFileSync('docs/registry.md', out.join('\n') + '\n');
console.log(out.find((l) => l.startsWith('Итого')));
console.log('без автотеста:', rows.filter((l) => !auto.has(l.id)).map((l) => l.id).join(' ') || 'нет');
