/**
 * SQL-редактор для уроков раздела 3 — в стиле эталонного урока WHERE:
 * подсветка, кнопки-вставки, Ctrl+Enter, настоящая база SQLite, сравнение с эталоном,
 * понятное объяснение ошибок, лесенка подсказок, решение после двух попыток.
 */
import { esc, msg, plural } from './dom';
import * as P from './progress';
import { runSql, sameResult, pgLint, loadDb, type SqlResult } from './sql';

const hi = (s: string) => esc(s).replace(/('[^'\n]*'?)|\b(SELECT|FROM|WHERE|AND|OR|NOT|ORDER|BY|LIMIT|AS|DISTINCT|GROUP|HAVING|ASC|DESC)\b|(\b\d+\b)|(\*)/gi,
  (m, a, k, n, o) => (a ? `<span class="str">${a}</span>` : k ? `<span class="kw">${k}</span>` : n ? `<span class="num">${n}</span>` : `<span class="op">${o}</span>`));

export function resultTable(r: SqlResult, cap = 'Результат') {
  const n = r.rows.length;
  const fmt = (v: unknown) => (typeof v === 'number' && Math.abs(v) >= 10000 ? v.toLocaleString('ru-RU') : esc(v ?? 'NULL'));
  return `<div class="tw"><div class="tcap"><span class="mono">${cap}</span><span class="c"><b>${n}</b> ${plural(n, 'строка', 'строки', 'строк')} × ${r.columns.length}</span></div><div class="scroll"><table><thead><tr>${r.columns.map((c) => `<th><span class="cn">${esc(c)}</span></th>`).join('')}</tr></thead><tbody>${r.rows.map((row) => `<tr>${row.map((v) => `<td class="${typeof v === 'number' ? 'r' : ''}">${fmt(v)}</td>`).join('')}</tr>`).join('') || `<tr><td colspan="${r.columns.length}" class="mutecell" style="text-align:center;padding:18px">Ни одной строки</td></tr>`}</tbody></table></div></div>`;
}

export interface SqlTask {
  id: string;
  title: string;
  brief: string;           // HTML
  need: string;            // «Ожидается: …»
  start?: string;
  /** Требование к тексту запроса: даже при верном результате вернуть сообщение, если не выполнено. */
  require?: (q: string) => string | null;
  solution: string;
  hints: string[];
  ordered?: boolean;
  /** Дополнительная диагностика: текст ошибки по запросу и результату, либо null. */
  why?: (q: string, r: SqlResult, want: SqlResult) => string | null;
  ok: string;
  /** Компиляция перед запуском (например, {{ ref('…') }} в dbt → обычный SQL). Ошибка — throw new Error(текст). */
  prep?: (q: string) => string;
}

export function sqlTasks(host: HTMLElement, lessonId: string, tasks: SqlTask[], ins: string[], onSolved: (n: number) => void) {
  const st = tasks.map((t) => ({ code: t.start ?? '', tries: 0, hint: 0, ok: false, out: '' }));
  let cur = 0;
  host.innerHTML = `
    <div class="tabs" role="tablist" aria-label="Задания"></div>
    <div class="task">
      <div class="panel brief"></div>
      <div>
        <div class="ed"><div class="edw"><pre aria-hidden="true"></pre><textarea spellcheck="false" autocapitalize="off" autocomplete="off" aria-label="SQL-запрос"></textarea></div>
          <div class="ins">${ins.map((x) => `<button type="button" data-x="${esc(x)}">${esc(x)}</button>`).join('')}</div></div>
        <div class="acts"><button class="btn sqlrun" type="button">Запустить <kbd>Ctrl ↵</kbd></button><button class="ghost" type="button" data-a="hint"></button><button class="ghost" type="button" data-a="sol" hidden>Показать решение</button><button class="ghost" type="button" data-a="reset">Сбросить</button></div>
        <p class="att" aria-live="polite"></p>
      </div>
    </div>
    <div class="out" aria-live="polite"></div>`;
  const q = <T extends HTMLElement>(s: string) => host.querySelector<T>(s)!;
  const ta = q<HTMLTextAreaElement>('textarea'), pre = q('pre'), out = q('.out'), ed = q('.ed');
  const paint = () => { pre.innerHTML = hi(ta.value) + '\n '; pre.scrollTop = ta.scrollTop; };
  function drawTabs() { q('.tabs').innerHTML = tasks.map((t, i) => `<button type="button" role="tab" aria-selected="${i === cur}" class="tab${i === cur ? ' on' : ''}${st[i].ok ? ' ok' : ''}" data-t="${i}">${i + 1}. ${esc(t.title)}</button>`).join(''); }
  function drawAtt() {
    const s = st[cur], t = tasks[cur];
    q('.att').textContent = s.ok ? 'Задание решено' : s.tries ? `Попытка ${s.tries + 1} · подсказок открыто: ${s.hint} из ${t.hints.length}` : '';
    const hb = q<HTMLButtonElement>('[data-a=hint]'); hb.disabled = s.hint >= t.hints.length; hb.textContent = s.hint >= t.hints.length ? 'Подсказки закончились' : `Подсказка ${s.hint + 1} из ${t.hints.length}`;
    q<HTMLButtonElement>('[data-a=sol]').hidden = s.ok || !(s.tries >= 2 || s.hint >= t.hints.length);
  }
  let loaded = false;
  function load(i: number) {
    if (loaded) st[cur].code = ta.value; loaded = true; cur = i; const t = tasks[i];
    drawTabs(); q('.brief').innerHTML = `<p>${t.brief}</p><p class="need">${t.need}</p>`;
    ta.value = st[i].code; ta.placeholder = 'SELECT …\nFROM …'; out.innerHTML = st[i].out || '<div class="empty">Нажмите «Запустить» — здесь появится результат или разбор ошибки.</div>';
    ed.className = 'ed'; paint(); drawAtt();
  }
  const show = (h: string, cls: string) => { st[cur].out = h; out.innerHTML = h; ed.className = 'ed ' + cls; };
  async function run() {
    const t = tasks[cur], s = st[cur], src = ta.value; s.code = src;
    if (!src.trim()) { show(msg('wn', 'Запрос пустой', 'Начните со слова <code>SELECT</code>.'), 'e-wn'); return; }
    let exec = src;
    if (t.prep) {
      try { exec = t.prep(src); } catch (e) { s.tries++; P.setEx(lessonId, t.id, { attempts: s.tries }); show(msg('bad', 'Ошибка компиляции', esc((e as Error).message)), 'e-bad'); drawAtt(); return; }
    }
    const cmp = t.prep ? `<details class="cmp"><summary>Скомпилированный SQL — что на самом деле выполнилось</summary><pre class="sql">${esc(exec)}</pre></details>` : '';
    const r = await runSql(exec);
    if ('message' in r) { s.tries++; P.setEx(lessonId, t.id, { attempts: s.tries }); show(msg('bad', 'Ошибка', r.message, r.original ? `<p class="dbmsg">Сообщение базы данных: <code>${esc(r.original)}</code></p>` : '') + cmp, 'e-bad'); drawAtt(); return; }
    const lint = pgLint(exec);
    if (lint) { s.tries++; show(msg('bad', 'В PostgreSQL это ошибка', lint) + resultTable(r), 'e-bad'); drawAtt(); return; }
    const req = t.require?.(src);
    if (req) { s.tries++; P.setEx(lessonId, t.id, { attempts: s.tries }); show(msg('wn', 'Результат может совпасть, но условие задания не выполнено', `<p>${req}</p>`) + resultTable(r), 'e-wn'); drawAtt(); return; }
    const want = (await runSql(t.prep ? t.prep(t.solution) : t.solution)) as SqlResult;
    const c = sameResult(r, want, t.ordered);
    if (c.ok) {
      s.ok = true; P.setEx(lessonId, t.id, { solved: true, attempts: s.tries + 1, hints: s.hint }); drawTabs();
      const next = st.findIndex((x) => !x.ok);
      show(msg('ok', s.tries ? 'Верно' : 'Верно с первой попытки', t.ok, `<div class="acts">${next >= 0 ? `<button class="ghost" type="button" data-task="${next}">Следующее задание →</button>` : ''}</div>`) + resultTable(r) + cmp, 'e-ok');
      drawAtt(); onSolved(st.filter((x) => x.ok).length); return;
    }
    s.tries++; P.setEx(lessonId, t.id, { attempts: s.tries });
    const extra = t.why?.(src, r, want);
    const base = c.why === 'columns-order' ? 'Столбцы те, но в другом порядке. Порядок столбцов в результате задаётся порядком в SELECT.'
      : c.why === 'columns' ? `Нужны столбцы: ${want.columns.map((x) => `<code>${esc(x)}</code>`).join(', ')}. Сейчас: ${r.columns.map((x) => `<code>${esc(x)}</code>`).join(', ')}.`
      : c.why === 'rows-order' ? 'Строки те же, но в другом порядке.'
      : want.rows.length === r.rows.length ? `Строк столько, сколько нужно (${r.rows.length}), но значения отличаются. Проверьте условия и вычисления.`
      : `Нужно ${want.rows.length} ${plural(want.rows.length, 'строка', 'строки', 'строк')}, получилось ${r.rows.length}.`;
    show(msg('wn', 'Запрос сработал, но результат не тот', `<p>${extra ?? base}</p>`) + resultTable(r) + cmp, 'e-wn'); drawAtt();
  }
  ta.addEventListener('input', paint);
  ta.addEventListener('scroll', () => { pre.scrollTop = ta.scrollTop; });
  ta.addEventListener('keydown', (e) => { if ((e.ctrlKey || e.metaKey) && e.key === 'Enter') { e.preventDefault(); run(); } });
  q('.sqlrun').addEventListener('click', () => run());
  host.addEventListener('click', (e) => {
    const el = e.target as HTMLElement;
    const tb = el.closest<HTMLElement>('[data-t]'); if (tb) { load(+tb.dataset.t!); return; }
    const nt = el.closest<HTMLElement>('[data-task]'); if (nt) { load(+nt.dataset.task!); ta.focus(); return; }
    const x = el.closest<HTMLElement>('.ins [data-x]');
    if (x) { const v = x.dataset.x!, a = ta.selectionStart, z = ta.selectionEnd, before = ta.value.slice(0, a); const sp = before && !/[\s(]$/.test(before) && v !== ',' && v !== ';' ? ' ' : ''; const t = sp + (v === "'…'" ? "''" : v) + (v === ',' ? ' ' : ''); ta.value = before + t + ta.value.slice(z); const pos = a + t.length - (v === "'…'" ? 1 : 0); ta.focus(); ta.setSelectionRange(pos, pos); paint(); return; }
    const a = el.closest<HTMLElement>('[data-a]')?.dataset.a;
    const t = tasks[cur], s = st[cur];
    if (a === 'hint' && s.hint < t.hints.length) { const i = s.hint++; P.setEx(lessonId, t.id, { hints: s.hint }); out.querySelector('.m-hint')?.remove(); out.querySelector('.empty')?.remove(); out.insertAdjacentHTML('afterbegin', msg('hint', `Подсказка ${i + 1} из ${t.hints.length}`, t.hints[i])); s.out = out.innerHTML; drawAtt(); }
    if (a === 'sol') { ta.value = t.solution; paint(); ta.focus(); out.insertAdjacentHTML('afterbegin', msg('hint', 'Решение вставлено', 'Прочитайте его и нажмите «Запустить».')); }
    if (a === 'reset') { ta.value = t.start ?? ''; s.out = ''; out.innerHTML = '<div class="empty">Нажмите «Запустить» — здесь появится результат или разбор ошибки.</div>'; ed.className = 'ed'; paint(); ta.focus(); }
  });
  load(0);
  loadDb();
}

/* ---------- демонстрация: варианты запроса на кнопках ---------- */
export interface DemoVariant { k: string; l: string; q: string; say: (r: SqlResult) => string }
const hlq = (s: string) => esc(s).replace(/('[^']*')/g, '<span class="str">$1</span>').replace(/\b(SELECT|FROM|WHERE|AND|OR|NOT|IN|BETWEEN|LIKE|IS|NULL|ORDER|BY|LIMIT|DISTINCT|ASC|DESC|AS|CASE|WHEN|THEN|ELSE|END|COALESCE|COUNT|SUM|AVG|MIN|MAX|GROUP|HAVING|ROUND|CAST)\b/g, '<span class="kw">$1</span>');

/** Кнопки-варианты → запрос, результат настоящей базы и пояснение. onSeen(n) — сколько вариантов открыто пользователем. */
export function demo(host: HTMLElement, variants: DemoVariant[], onSeen: (n: number) => void, label = 'Вариант запроса') {
  host.innerHTML = `<div class="chips" role="group" aria-label="${esc(label)}"></div><pre class="sql l3demo-q"></pre><p class="say" aria-live="polite"></p><div class="l3demo-r"></div>`;
  const chips = host.querySelector<HTMLElement>('.chips')!, qEl = host.querySelector<HTMLElement>('pre')!, say = host.querySelector<HTMLElement>('.say')!, rEl = host.querySelector<HTMLElement>('.l3demo-r')!;
  const seen = new Set<string>();
  let cur = variants[0].k;
  async function draw(user: boolean) {
    chips.innerHTML = variants.map((v) => `<button type="button" class="chip" data-k="${v.k}" aria-pressed="${v.k === cur}">${esc(v.l)}${seen.has(v.k) && v.k !== cur ? ' ✓' : ''}</button>`).join('');
    const v = variants.find((x) => x.k === cur)!;
    qEl.innerHTML = hlq(v.q);
    const r = await runSql(v.q);
    if ('message' in r) { rEl.innerHTML = msg('bad', 'Ошибка', r.message, r.original ? `<p class="dbmsg">Сообщение базы данных: <code>${esc(r.original)}</code></p>` : ''); say.innerHTML = ''; if (user) { seen.add(cur); onSeen(seen.size); } return; }
    rEl.innerHTML = resultTable(r); say.innerHTML = v.say(r);
    if (user) { seen.add(cur); onSeen(seen.size); }
  }
  chips.addEventListener('click', (e) => { const b = (e.target as HTMLElement).closest<HTMLElement>('[data-k]'); if (!b) return; cur = b.dataset.k!; draw(true).then(() => chips.querySelector<HTMLElement>(`[data-k="${cur}"]`)?.focus()); });
  loadDb().then(() => draw(false));
}
