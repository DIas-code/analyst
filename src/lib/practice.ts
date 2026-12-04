/**
 * Страница «Практика»: банк задач на самостоятельное написание кода.
 * SQL — запускается в учебной базе сайта (как в уроках), засчитывается по результату.
 * pandas — код пишется и запускается у ученика (Colab, VS Code); сайт хранит черновик и сверяет присланный результат.
 */
import { esc, msg } from './dom';
import { pyHi } from './pycode';
import * as S from './practice-store';
import { parseSubmission, compare } from './practice-compare';
import { TIERS, type SqlPTask, type PyPTask, type Bank } from '../data/practice/types';

type Task = SqlPTask | PyPTask;
export interface PyAnswer { out: string; mistakes: { out: string; msg: string }[] }
export interface Opts { site: string; show: string; answers: Record<string, PyAnswer> }

const sqlHi = (s: string) => esc(s).replace(/('[^'\n]*'?)|(--[^\n]*)|\b(SELECT|FROM|WHERE|AND|OR|NOT|IN|BETWEEN|LIKE|IS|NULL|ORDER|BY|GROUP|HAVING|LIMIT|AS|DISTINCT|ASC|DESC|CASE|WHEN|THEN|ELSE|END|COUNT|SUM|AVG|MIN|MAX|ROUND|JOIN|LEFT|ON|WITH|UNION|ALL)\b|(\b\d+(?:\.\d+)?\b)/gi,
  (m, s1, c, k, n) => (s1 ? `<span class="str">${s1}</span>` : c ? `<span class="cm">${c}</span>` : k ? `<span class="kw">${k}</span>` : `<span class="num">${n}</span>`));
const plain = (h: string) => h.replace(/<[^>]+>/g, '').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&amp;/g, '&').replace(/&quot;/g, '"');

export function mountPractice(root: HTMLElement, bank: Bank<Task>, o: Opts) {
  const isSql = bank.kind === 'sql';
  const K = (t: Task) => `${bank.lesson}/${t.id}`;
  const tasks = TIERS.flatMap((tr) => bank.tasks.filter((t) => t.tier === tr.k));
  let cur = 0;
  /** Сохранить черновик текущей задачи немедленно (при переключении задачи и уходе со страницы). */
  let flush = () => {};
  window.addEventListener('pagehide', () => flush());
  const narrow = () => matchMedia('(max-width: 900px)').matches;

  root.innerHTML = `
    <div class="pr-sum" aria-live="polite"></div>
    <div class="pr-grid">
      <nav class="pr-list" aria-label="Задачи практики"><details class="pr-det" open><summary>Список задач</summary><div class="pr-items"></div></details></nav>
      <section class="pr-task" aria-labelledby="prT"></section>
    </div>`;
  const $ = <T extends HTMLElement>(s: string, el: ParentNode = root) => el.querySelector<T>(s)!;

  /* ---------- список и сводка ---------- */
  function drawList() {
    let n = 0;
    $('.pr-items').innerHTML = TIERS.filter((tr) => tasks.some((t) => t.tier === tr.k)).map((tr) => `
      <p class="pr-tier-h">${tr.t}<span>${tr.d}</span></p>
      <ul>${tasks.filter((t) => t.tier === tr.k).map((t) => { const i = tasks.indexOf(t), st = S.status(K(t)); n++; return `<li><button type="button" class="pr-item st-${st}" data-i="${i}" ${i === cur ? 'aria-current="true"' : ''}><span class="pr-ic" aria-hidden="true">${S.STATUS[st].i}</span><span class="pr-n">${i + 1}.</span><span class="pr-tt">${esc(t.title)}</span><span class="sr">— ${S.STATUS[st].t}</span></button></li>`; }).join('')}</ul>`).join('');
    const c: Record<S.Status, number> = { none: 0, started: 0, solo: 0, hint: 0, seen: 0 };
    tasks.forEach((t) => c[S.status(K(t))]++);
    $('.pr-sum').innerHTML = `<span><b>${tasks.length}</b> задач</span>${(['solo', 'hint', 'seen', 'started', 'none'] as S.Status[]).map((k) => `<span class="st-${k}"><i aria-hidden="true">${S.STATUS[k].i}</i> ${S.STATUS[k].t}: <b>${c[k]}</b></span>`).join('')}`;
    $('summary', root).textContent = `Список задач · решено ${c.solo + c.hint + c.seen} из ${tasks.length}`;
  }

  /* ---------- одна задача ---------- */
  function draw(i: number, focus = false) {
    flush(); flush = () => {};
    cur = i; const t = tasks[i], k = K(t), st = S.get(k), tier = TIERS.find((x) => x.k === t.tier)!;
    history.replaceState(null, '', `#${t.id}`);
    const dataHtml = t.data.map((d) => `<li><code>${esc(d.name)}</code>${!isSql ? ` · <a href="/files/${esc(d.name)}" download>скачать</a>` : ''} — ${esc(d.cols)}</li>`).join('');
    const bugNote = t.start ? '<p class="note">В редакторе — код коллеги с ошибкой. Исправьте его.</p>' : '';
    $('.pr-task').innerHTML = `
      <p class="pr-meta"><span class="pr-badge">${tier.t}</span> задача ${i + 1} из ${tasks.length} · <span class="pr-st">${S.STATUS[S.status(k)].t}</span></p>
      <h2 id="prT" tabindex="-1">${esc(t.title)}</h2>
      <div class="pr-brief"><p>${t.brief}</p></div>
      <div class="pr-data"><p class="ph">${isSql ? 'Таблицы' : 'Файлы'}</p><ul>${dataHtml}</ul></div>
      ${!isSql && (t as PyPTask).given ? `<div class="pr-given"><p class="ph">Дано — скопируется вместе с заготовкой</p><pre class="sql py">${pyHi((t as PyPTask).given!)}</pre></div>` : ''}
      <p class="pr-need"><b>Нужно получить:</b> ${t.need}</p>
      ${isSql ? sqlBlock(t, st, bugNote) : pyBlock(t as PyPTask, st, bugNote)}
      <div class="acts pr-acts">
        <button type="button" class="ghost" data-a="hint"></button>
        <button type="button" class="ghost" data-a="sol"></button>
        <button type="button" class="ghost" data-a="again" ${st.best ? '' : 'hidden'}>Решить ещё раз</button>
      </div>
      <p class="att" aria-live="polite"></p>
      <div class="pr-hints"></div>
      <div class="out" aria-live="polite"></div>
      <div class="pr-sol" hidden></div>`;
    drawHints(); drawActs();
    if (isSql) setupSql(t as SqlPTask); else setupPy(t as PyPTask);
    drawList();
    if (focus) $('#prT').focus();
  }

  const sqlBlock = (t: Task, st: S.TaskState, bugNote: string) => `
      ${bugNote}
      <div class="ed"><div class="edw"><pre aria-hidden="true"></pre><textarea spellcheck="false" autocapitalize="off" autocomplete="off" aria-label="Ваш SQL-запрос" placeholder="SELECT …\nFROM …">${esc(st.code ?? t.start ?? '')}</textarea></div></div>
      <div class="acts"><button class="btn" type="button" data-a="run">Запустить <kbd>Ctrl ↵</kbd></button><button class="ghost" type="button" data-a="clear">${t.start ? 'Вернуть код коллеги' : 'Очистить'}</button></div>
      <p class="note">Черновик запроса сохраняется в этом браузере. Засчитывается результат: подойдёт любой верный запрос.</p>`;

  const pyBlock = (t: PyPTask, st: S.TaskState, bugNote: string) => `
      <ol class="pr-steps">
        <li><b>Скопируйте задачу</b> в Colab или VS Code: вместе с условием скопируется заготовка, которая загружает данные с сайта и подключает функцию <code>show</code>.
          <div class="acts"><button class="btn" type="button" data-a="copy">Скопировать задачу и заготовку</button></div></li>
        <li><b>Напишите и запустите код</b>. Ответ положите в переменную <code>result</code>${t.answer === 'number' ? ' — это одно число' : t.answer === 'text' ? ' — это одно значение (текст)' : ' — таблицу, список или словарь'}. В конце — <code>show(result)</code>.
          ${bugNote}
          <label class="pr-lbl" for="prDraft">Ваш код — черновик. Сайт его не запускает, а только сохраняет в этом браузере.</label>
          <textarea id="prDraft" class="pr-draft" spellcheck="false" autocapitalize="off" autocomplete="off" rows="8">${esc(st.code ?? t.start ?? '')}</textarea></li>
        <li><b>Вставьте вывод</b> <code>show(result)</code> или загрузите файл с результатом (CSV или JSON) — сайт сверит его с эталоном.
          <label class="pr-lbl" for="prSub">Результат</label>
          <textarea id="prSub" class="pr-draft pr-sub" spellcheck="false" rows="5" placeholder="${t.answer === 'number' ? 'Одно число, например 123' : t.answer === 'text' ? 'Одно значение' : 'Вывод show(result): строка заголовков и строки таблицы через запятую'}">${esc(st.sub ?? '')}</textarea>
          <div class="acts"><button class="btn" type="button" data-a="check">Проверить результат <kbd>Ctrl ↵</kbd></button><label class="ghost pr-file">Загрузить файл<input type="file" accept=".csv,.json,.txt,text/csv,application/json" data-a="file"></label></div></li>
      </ol>
      <div class="extool"><h4>Что проверяет сайт</h4><ul><li><span class="yes">Проверяется:</span> присланный результат — значения, число строк${t.ordered ? ' и их порядок' : ''}; совпадение с типичными ошибками.</li><li><span class="no">Не проверяется:</span> ваш код — сайт его не запускает. Верный результат говорит, что расчёт, скорее всего, верен; сам код сравните с эталоном.</li></ul></div>`;

  function drawHints() {
    const t = tasks[cur], st = S.get(K(t)), n = st.hints ?? 0;
    $('.pr-hints').innerHTML = t.hints.slice(0, n).map((h, j) => msg('hint', `Подсказка ${j + 1} из ${t.hints.length}`, h)).join('');
  }
  function canView() {
    const t = tasks[cur], st = S.get(K(t));
    return !!(st.best || (st.tries ?? 0) >= 1 || (st.hints ?? 0) >= t.hints.length || (!isSql && (st.code ?? '').trim().length >= 20));
  }
  function drawActs() {
    const t = tasks[cur], st = S.get(K(t)), n = st.hints ?? 0;
    const hb = $<HTMLButtonElement>('[data-a=hint]'); hb.disabled = n >= t.hints.length; hb.textContent = n >= t.hints.length ? 'Подсказки закончились' : `Подсказка ${n + 1} из ${t.hints.length}`;
    const sb = $<HTMLButtonElement>('[data-a=sol]'); sb.disabled = !canView();
    sb.textContent = 'Показать эталон'; sb.title = canView() ? '' : isSql ? 'Сначала запустите свой запрос хотя бы раз или откройте все подсказки' : 'Сначала попробуйте решить: напишите код, проверьте результат или откройте все подсказки';
    $('.att').textContent = st.best ? `${S.STATUS[st.best].t}${(st.rounds ?? 0) > 1 ? ` · решено раз: ${st.rounds}` : ''}` : st.tries ? `Попыток: ${st.tries} · подсказок открыто: ${n} из ${t.hints.length}` : canView() ? '' : 'Эталон откроется после первой попытки или всех подсказок.';
    $<HTMLButtonElement>('[data-a=again]').hidden = !st.best;
  }
  function showSolution() {
    const t = tasks[cur], k = K(t);
    if (!S.get(k).best) S.patch(k, { viewed: true });
    const hl = isSql ? sqlHi : pyHi;
    $('.pr-sol').hidden = false;
    $('.pr-sol').innerHTML = `<div class="panel"><p class="ph">Эталон</p><pre class="sql${isSql ? '' : ' py'}">${hl(t.solution)}</pre><div class="pr-expl"><p>${t.explain}</p></div>
      ${t.alt ? `<p class="ph" style="margin-top:14px">Другое верное решение</p><pre class="sql${isSql ? '' : ' py'}">${hl(t.alt.code)}</pre><p class="note">${t.alt.note}</p>` : ''}
      <p class="note">Ваше решение не обязано совпадать с эталоном: засчитывается результат.</p></div>`;
    drawActs(); drawList(); $('.pr-st').textContent = S.STATUS[S.status(k)].t;
  }
  function win(extraHtml = '') {
    const t = tasks[cur], k = K(t), now = S.solved(k);
    const next = tasks.findIndex((x, j) => j !== cur && !S.get(K(x)).best);
    $('.out').innerHTML = msg('ok', { solo: 'Решено самостоятельно', hint: 'Решено с подсказкой', seen: 'Решено после просмотра эталона' }[now], `<p>Результат совпал с эталоном.</p>${extraHtml}`, `<div class="acts">${next >= 0 ? `<button type="button" class="btn" data-go="${next}">Следующая нерешённая →</button>` : '<span class="say">Все задачи банка решены.</span>'}</div>`);
    $('.pr-st').textContent = S.STATUS[S.status(k)].t;
    drawActs(); drawList();
    if (!$('.pr-sol').hidden) return;
    $('.pr-sol').hidden = false; $('.pr-sol').innerHTML = `<details class="panel"><summary>Сравнить с эталоном</summary><pre class="sql${isSql ? '' : ' py'}">${(isSql ? sqlHi : pyHi)(t.solution)}</pre><div class="pr-expl"><p>${t.explain}</p></div>${t.alt ? `<p class="ph">Другое верное решение</p><pre class="sql${isSql ? '' : ' py'}">${(isSql ? sqlHi : pyHi)(t.alt.code)}</pre><p class="note">${t.alt.note}</p>` : ''}</details>`;
  }
  const fail = (title: string, body: string, extra = '') => { const k = K(tasks[cur]); S.patch(k, { tries: (S.get(k).tries ?? 0) + 1 }); $('.out').innerHTML = msg('wn', title, body, extra); $('.pr-st').textContent = S.STATUS[S.status(k)].t; drawActs(); drawList(); };

  /* ---------- SQL ---------- */
  function setupSql(t: SqlPTask) {
    const ta = $<HTMLTextAreaElement>('textarea'), pre = $('.edw pre'), ed = $('.ed'), k = K(t);
    const paint = () => { pre.innerHTML = sqlHi(ta.value) + '\n '; pre.scrollTop = ta.scrollTop; };
    let timer = 0;
    flush = () => { clearTimeout(timer); S.patch(k, { code: ta.value }); };
    ta.addEventListener('input', () => { paint(); clearTimeout(timer); timer = window.setTimeout(() => { S.patch(k, { code: ta.value }); drawList(); }, 300); });
    ta.addEventListener('scroll', () => { pre.scrollTop = ta.scrollTop; });
    ta.addEventListener('keydown', (e) => { if ((e.ctrlKey || e.metaKey) && e.key === 'Enter') { e.preventDefault(); runSqlTask(); } });
    paint();
    async function runSqlTask() {
      const src = ta.value; S.patch(k, { code: src });
      if (!src.trim()) { $('.out').innerHTML = msg('wn', 'Запрос пустой', 'Напишите запрос — начните со слова <code>SELECT</code>.'); return; }
      const sql = await import('./sql'), { resultTable } = await import('./sqleditor');
      const r = await sql.runSql(src);
      if ('message' in r) { ed.className = 'ed e-bad'; fail('Ошибка в запросе', r.message, r.original ? `<p class="dbmsg">Сообщение базы данных: <code>${esc(r.original)}</code></p>` : ''); return; }
      const lint = sql.pgLint(src);
      if (lint) { ed.className = 'ed e-bad'; fail('В PostgreSQL это ошибка', lint, resultTable(r)); return; }
      const want = (await sql.runSql(t.solution)) as import('./sql').SqlResult;
      const c = sql.sameResult(r, want, t.ordered);
      if (c.ok) { ed.className = 'ed e-ok'; win(resultTable(r)); return; }
      ed.className = 'ed e-wn';
      let known = '';
      for (const m of t.mistakes ?? []) { const mr = await sql.runSql(m.code); if (!('message' in mr) && sql.sameResult(r, mr, t.ordered).ok) { known = m.msg; break; } }
      const base = c.why === 'columns-order' ? 'Столбцы те, но в другом порядке. Порядок задаётся в SELECT.'
        : c.why === 'columns' ? `Нужны столбцы: ${want.columns.map((x) => `<code>${esc(x)}</code>`).join(', ')}. Сейчас: ${r.columns.map((x) => `<code>${esc(x)}</code>`).join(', ')}.`
        : c.why === 'rows-order' ? 'Строки верные, но в другом порядке — проверьте сортировку.'
        : want.rows.length === r.rows.length ? `Строк столько, сколько нужно (${r.rows.length}), но значения отличаются. Проверьте условия и вычисления.`
        : `Нужно строк: ${want.rows.length}, получилось: ${r.rows.length}.`;
      fail('Запрос сработал, но результат не тот', `<p>${known || base}</p>`, resultTable(r));
    }
    root.querySelector('[data-a=run]')!.addEventListener('click', runSqlTask);
    root.querySelector('[data-a=clear]')!.addEventListener('click', () => { ta.value = t.start ?? ''; S.patch(k, { code: ta.value }); paint(); ed.className = 'ed'; ta.focus(); drawList(); });
    import('./sql').then((m) => m.loadDb());
  }

  /* ---------- pandas ---------- */
  function setupPy(t: PyPTask) {
    const k = K(t), draft = $<HTMLTextAreaElement>('#prDraft'), sub = $<HTMLTextAreaElement>('#prSub');
    let timer = 0;
    flush = () => { clearTimeout(timer); S.patch(k, { code: draft.value, sub: sub.value }); };
    const saveLater = (p: Partial<S.TaskState>) => { clearTimeout(timer); timer = window.setTimeout(() => { S.patch(k, p); drawActs(); drawList(); }, 300); };
    draft.addEventListener('input', () => saveLater({ code: draft.value }));
    sub.addEventListener('input', () => saveLater({ sub: sub.value }));
    const check = () => {
      S.patch(k, { code: draft.value, sub: sub.value });
      const ans = o.answers[k];
      if (!ans) { $('.out').innerHTML = msg('bad', 'Эталон не найден', 'Ответ к этой задаче ещё не подготовлен.'); return; }
      const got = parseSubmission(sub.value), want = parseSubmission(ans.out);
      if (got.kind === 'error') { $('.out').innerHTML = msg('wn', 'Не удалось прочитать результат', `<p>${got.message}</p>`); return; }
      const v = compare(got, want, { ordered: t.ordered, tol: t.tol });
      if (v.ok) { win(v.note ? `<p class="note">${v.note}</p>` : ''); return; }
      const known = ans.mistakes.find((m) => compare(got, parseSubmission(m.out), { ordered: t.ordered, tol: t.tol }).ok);
      fail('Результат не совпал с эталоном', `<p>${known ? known.msg : v.why}</p>${v.note ? `<p class="note">${v.note}</p>` : ''}`);
    };
    root.querySelector('[data-a=check]')!.addEventListener('click', check);
    sub.addEventListener('keydown', (e) => { if ((e.ctrlKey || e.metaKey) && e.key === 'Enter') { e.preventDefault(); check(); } });
    root.querySelector<HTMLInputElement>('[data-a=file]')!.addEventListener('change', async (e) => {
      const f = (e.target as HTMLInputElement).files?.[0]; if (!f) return;
      if (f.size > 2_000_000) { $('.out').innerHTML = msg('wn', 'Файл слишком большой', 'Для проверки нужен только результат задачи — обычно это несколько строк.'); return; }
      sub.value = await f.text(); check();
    });
    root.querySelector('[data-a=copy]')!.addEventListener('click', async (e) => {
      const b = e.currentTarget as HTMLButtonElement;
      const text = taskText(t);
      try { await navigator.clipboard.writeText(text); b.textContent = 'Скопировано — вставьте в ячейку'; }
      catch { draft.value = draft.value || text; b.textContent = 'Буфер обмена недоступен — текст вставлен в черновик'; }
      setTimeout(() => (b.textContent = 'Скопировать задачу и заготовку'), 3000);
    });
  }
  const taskText = (t: PyPTask) => [
    `# Практика ${bank.lesson} · ${plain(t.title)}`,
    ...plain(t.brief).split(/(?<=[.!?»])\s+/).map((x) => `# ${x}`),
    `# Нужно получить: ${plain(t.need)}`,
    '',
    'import pandas as pd',
    `BASE = "${o.site}/files/"`,
    o.show.trim(),
    ...t.data.map((d) => `${d.var} = pd.read_csv(BASE + "${d.name}")${d.as === 'records' ? '.to_dict("records")  # список словарей' : ''}`),
    ...(t.given ? ['', '# Дано', t.given] : []),
    '',
    t.start ? t.start : '# ваш код: ответ положите в переменную result\nresult = ...',
    '',
    'show(result)  # вывод вставьте на сайте для проверки',
    '',
  ].join('\n');

  /* ---------- общие действия ---------- */
  root.addEventListener('click', (e) => {
    const el = e.target as HTMLElement;
    const it = el.closest<HTMLElement>('.pr-item'); if (it) { draw(+it.dataset.i!, true); if (narrow()) $<HTMLDetailsElement>('.pr-det').open = false; return; }
    const go = el.closest<HTMLElement>('[data-go]'); if (go) { draw(+go.dataset.go!, true); return; }
    const a = el.closest<HTMLElement>('[data-a]')?.dataset.a; const t = tasks[cur], k = K(t);
    if (a === 'hint') { const n = S.get(k).hints ?? 0; if (n < t.hints.length) { S.patch(k, { hints: n + 1 }); drawHints(); drawActs(); drawList(); $('.pr-st').textContent = S.STATUS[S.status(k)].t; } }
    if (a === 'sol' && canView()) showSolution();
    if (a === 'again') { flush = () => {}; S.restart(k, t.start ?? ''); draw(cur, true); }
  });
  $('.pr-items').addEventListener('keydown', (e) => {
    const b = (e.target as HTMLElement).closest<HTMLElement>('.pr-item'); if (!b || !['ArrowDown', 'ArrowUp'].includes(e.key)) return;
    e.preventDefault(); const all = [...root.querySelectorAll<HTMLElement>('.pr-item')], i = all.indexOf(b);
    all[(i + (e.key === 'ArrowDown' ? 1 : all.length - 1)) % all.length].focus();
  });

  window.addEventListener('hashchange', () => { const i = tasks.findIndex((t) => `#${t.id}` === location.hash); if (i >= 0 && i !== cur) draw(i, true); });
  const fromHash = tasks.findIndex((t) => `#${t.id}` === location.hash);
  const firstOpen = tasks.findIndex((t) => !S.get(K(t)).best);
  draw(fromHash >= 0 ? fromHash : Math.max(firstOpen, 0));
  if (narrow()) $<HTMLDetailsElement>('.pr-det').open = false;   // на телефоне сначала задача, список — по нажатию
  if (!S.canPersist()) root.insertAdjacentHTML('afterbegin', msg('wn', 'Прогресс не сохранится', 'Браузер запрещает сохранять данные (например, в приватном режиме). Задачи работают, но после закрытия страницы черновики пропадут.'));
}
