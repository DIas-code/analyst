// Показывает результаты эталонов одного банка SQL (первые строки) — для сверки чисел в разборах.
// Запуск: node --experimental-strip-types --import ./tools/ts-hook.mjs tools/practice-peek.mjs sql-9-3
import { runLite } from './db-node.mjs';

const f = process.argv[2];
const { BANK } = await import(`../src/data/practice/${f}.ts`);
for (const t of BANK.tasks) {
  try {
    const r = runLite(t.solution);
    console.log(`${t.id}: ${r.columns.join(' | ')}  (${r.rows.length} стр.)`);
    for (const row of r.rows.slice(0, 6)) console.log('   ', row.join(' | '));
  } catch (e) { console.log(`${t.id}: ОШИБКА ${e.message}`); }
}
process.exit(0);
