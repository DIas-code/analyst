// Проверка банков задач практики (src/data/practice/*).
// SQL: эталон выполняется в SQLite сайта и в настоящем PostgreSQL; альтернативное решение должно дать тот же результат;
//      типичные ошибки — другой результат (иначе разбор ошибки никогда не покажется); у сортируемых задач нет «ничьих» на границе.
// pandas: эталоны, альтернативы и ошибки выполняются по-настоящему (tools/practice-py.py); результаты сравниваются тем же
//      модулем, что на сайте (src/lib/practice-compare.ts); эталонные ответы пишутся в src/data/practice/py-answers.json.
// Запуск: node --experimental-strip-types --import ./tools/ts-hook.mjs tools/practice-check.mjs [--show]
import { readdirSync, writeFileSync, readFileSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { runLite, runPg, same } from './db-node.mjs';
import { parseSubmission, compare } from '../src/lib/practice-compare.ts';
import { pgLint } from '../src/lib/sql.ts';

const show = process.argv.includes('--show');
const banks = [];
for (const f of readdirSync('src/data/practice').filter((x) => /^(sql|py)-.*\.ts$/.test(x))) banks.push((await import(`../src/data/practice/${f}`)).BANK);
let bad = 0; const log = (ok, m) => { if (!ok) bad++; if (!ok || show) console.log(`${ok ? 'OK  ' : 'FAIL'} ${m}`); };
let checked = 0;

for (const b of banks.filter((x) => x.kind === 'sql')) {
  const ids = new Set();
  for (const t of b.tasks) {
    checked++;
    const tag = `${b.lesson}/${t.id}`;
    log(!ids.has(t.id), `${tag} уникальный id`); ids.add(t.id);
    let want;
    try { want = runLite(t.solution); } catch (e) { log(false, `${tag} эталон в SQLite: ${e.message}`); continue; }
    log(want.rows.length > 0, `${tag} эталон возвращает строки (${want.rows.length})`);
    try { const p = await runPg(t.solution); log(same(want, p, t.ordered), `${tag} эталон: PostgreSQL = SQLite`); } catch (e) { log(false, `${tag} эталон в PostgreSQL: ${e.message.split('\n')[0]}`); }
    if (t.alt) { try { log(same(want, runLite(t.alt.code), t.ordered), `${tag} альтернатива совпадает с эталоном`); } catch (e) { log(false, `${tag} альтернатива: ${e.message}`); } }
    for (const m of [...(t.mistakes ?? []), ...(t.start ? [{ code: t.start, msg: 'стартовый код с ошибкой' }] : [])]) {
      // сайт ловит ошибку, только если результат другой или её распознаёт проверка диалекта (pgLint) — PostgreSQL на сайте не запускается
      const linted = !!pgLint(m.code);
      try { log(!same(want, runLite(m.code), t.ordered) || linted, `${tag} ошибка распознаётся сайтом${linted ? ' (проверкой диалекта)' : ''}: ${m.msg.slice(0, 50)}`); } catch { log(true, `${tag} ошибка падает в SQLite: ${m.msg.slice(0, 50)}`); }
    }
    const lim = t.solution.match(/LIMIT\s+(\d+)/i);
    if (lim && t.ordered) {
      const full = runLite(t.solution.replace(/LIMIT\s+\d+/i, '')); const n = +lim[1];
      if (full.rows.length > n) log(JSON.stringify(full.rows[n - 1].slice(1)) !== JSON.stringify(full.rows[n].slice(1)), `${tag} нет равенства на границе LIMIT ${n}`);
    }
    if (show) console.log('   ', want.columns.join(' | '), '\n   ', want.rows.slice(0, 8).map((r) => r.join(' | ')).join('\n    '));
  }
}

const py = banks.filter((x) => x.kind === 'py');
if (py.length) {
  const jobs = py.flatMap((b) => b.tasks.map((t) => ({ key: `${b.lesson}/${t.id}`, data: t.data.map((d) => [d.var, d.name]), solution: t.solution, alt: t.alt?.code ?? null, mistakes: (t.mistakes ?? []).map((m) => m.code), start: t.start ?? null })));
  writeFileSync('tools/.practice-jobs.json', JSON.stringify(jobs));
  const out = JSON.parse(execFileSync('python', ['tools/practice-py.py', 'tools/.practice-jobs.json'], { encoding: 'utf8', maxBuffer: 64e6, env: { ...process.env, PYTHONIOENCODING: 'utf-8' } }));
  const answers = {};
  for (const b of py) {
    const ids = new Set();
    for (const t of b.tasks) {
      checked++;
      const key = `${b.lesson}/${t.id}`, r = out[key];
      log(!ids.has(t.id), `${key} уникальный id`); ids.add(t.id);
      log(!r.error, `${key} эталон выполняется${r.error ? ': ' + r.error : ''}`);
      if (r.error) continue;
      const want = parseSubmission(r.out);
      log(want.kind === (t.answer === 'number' ? 'number' : 'table'), `${key} эталон даёт ${t.answer === 'number' ? 'число' : 'таблицу'} (${want.kind})`);
      log(compare(want, want, { ordered: t.ordered, tol: t.tol }).ok, `${key} эталон принимается проверкой сайта`);
      const cmp = (o) => compare(parseSubmission(o ?? ''), want, { ordered: t.ordered, tol: t.tol });
      if (t.alt) log(!r.alt_error && cmp(r.alt_out).ok, `${key} альтернатива засчитывается${r.alt_error ? ': ' + r.alt_error : ''}`);
      (r.mistakes ?? []).forEach((m, i) => log(!!m.error || !cmp(m.out).ok, `${key} ошибка не засчитывается: ${(t.mistakes[i]?.msg ?? '').slice(0, 50)}`));
      if (t.start) log(!!r.start_error || !cmp(r.start_out).ok, `${key} стартовый код с ошибкой не засчитывается`);
      answers[key] = { out: r.out, mistakes: (r.mistakes ?? []).map((m, i) => ({ out: m.out, msg: t.mistakes[i].msg })).filter((m) => m.out) };
      if (show) console.log('   ', r.out.replace(/\n/g, ' ⏎ ').slice(0, 260));
    }
  }
  writeFileSync('src/data/practice/py-answers.json', JSON.stringify(answers, null, 1));
}
// повторы по сути: две задачи банка с одинаковым результатом эталона
for (const b of banks) {
  const seen = new Map();
  const pyAns = b.kind === 'py' ? JSON.parse(readFileSync('src/data/practice/py-answers.json', 'utf8')) : {};
  for (const t of b.tasks) {
    let sig;
    if (b.kind === 'sql') { try { const r = runLite(t.solution); sig = JSON.stringify([r.columns.length, r.rows.map((x) => JSON.stringify(x)).sort()]); } catch { continue; } }
    else sig = pyAns[`${b.lesson}/${t.id}`]?.out;
    if (!sig) continue;
    log(!seen.has(sig), `${b.lesson}/${t.id} результат не повторяет задачу ${seen.get(sig) ?? ''}`); seen.set(sig, t.id);
  }
}
console.log(bad ? `\nПроблем: ${bad}` : `\nЗадач проверено: ${checked}. Все проверки банков пройдены.`);
process.exit(bad ? 1 : 0);
