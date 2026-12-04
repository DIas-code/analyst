/**
 * Повторяющиеся типы самостоятельных заданий. У каждого:
 *  - «Проверить» с разбором по каждому пункту (почему ответ неверен, а не только «неверно»);
 *  - лесенка подсказок; правильный ответ открывается только после двух неудачных попыток;
 *  - число попыток сохраняется в прогрессе.
 * Уникальные для темы механики пишутся в файле урока; эти — для типовых случаев.
 */
import { esc, msg, seededShuffle } from './dom';
import * as P from './progress';

interface Base {
  lessonId: string;
  exId: string;
  hints?: string[];
  /** Короткий вывод после верного решения: зачем это аналитику. */
  success: string;
  onSolved?: () => void;
  checkLabel?: string;
  /** Заголовок при совпадении. Для заданий во внешнем инструменте — «Число совпало», а не «Верно». */
  winTitle?: string;
}

/** Общая обвязка: кнопки, подсказки, попытки, вывод сообщений. */
function shell(el: HTMLElement, b: Base, body: string) {
  const st = P.ex(b.lessonId, b.exId);
  let tries = 0, hint = 0, solved = false;
  el.classList.add('ex');
  el.innerHTML = `${st.solved ? `<p class="note" style="margin-top:0">Вы уже решали это задание. Можно решить ещё раз.</p>` : ''}${body}
    <div class="acts">
      <button class="btn" type="button" data-a="check">${b.checkLabel ?? 'Проверить'}</button>
      ${b.hints?.length ? `<button class="ghost" type="button" data-a="hint">Подсказка 1 из ${b.hints.length}</button>` : ''}
      <button class="ghost" type="button" data-a="show" hidden>Показать ответ</button>
      <button class="ghost" type="button" data-a="reset">Сбросить</button>
    </div>
    <p class="att" aria-live="polite"></p>
    <div class="out" aria-live="polite"></div>`;
  const out = el.querySelector<HTMLElement>('.out')!;
  const att = el.querySelector<HTMLElement>('.att')!;
  const hb = el.querySelector<HTMLButtonElement>('[data-a="hint"]');
  const sb = el.querySelector<HTMLButtonElement>('[data-a="show"]')!;

  const api = {
    out, el,
    get solved() { return solved; },
    get tries() { return tries; },
    fail(html: string) {
      tries++;
      P.setEx(b.lessonId, b.exId, { attempts: P.ex(b.lessonId, b.exId).attempts + 1 });
      setOut(html);
      paintAtt();
    },
    incomplete(html: string) { setOut(html); },
    win(extra = '') {
      solved = true;
      P.setEx(b.lessonId, b.exId, { solved: true, attempts: P.ex(b.lessonId, b.exId).attempts + 1 });
      setOut(msg('ok', b.winTitle ?? (tries ? 'Верно' : 'Верно с первой попытки'), b.success, extra));
      paintAtt();
      b.onSolved?.();
    },
    reset() { tries = 0; solved = false; out.innerHTML = ''; paintAtt(); },
  };
  function setOut(html: string) {
    const h = out.querySelector('.m-hint')?.outerHTML ?? '';
    out.innerHTML = h + html;
  }
  function paintAtt() {
    att.textContent = solved ? 'Задание решено' : tries ? `Попытка ${tries + 1}${b.hints?.length ? ` · подсказок открыто: ${hint} из ${b.hints.length}` : ''}` : '';
    sb.hidden = solved || !(tries >= 2 || (b.hints && hint >= b.hints.length));
    if (hb) { hb.disabled = hint >= b.hints!.length; hb.textContent = hint >= b.hints!.length ? 'Подсказки закончились' : `Подсказка ${hint + 1} из ${b.hints!.length}`; }
  }
  hb?.addEventListener('click', () => {
    if (!b.hints || hint >= b.hints.length) return;
    const i = hint++;
    P.setEx(b.lessonId, b.exId, { hints: hint });
    out.querySelector('.m-hint')?.remove();
    out.insertAdjacentHTML('afterbegin', msg('hint', `Подсказка ${i + 1} из ${b.hints.length}`, b.hints[i]));
    paintAtt();
  });
  return { api, sb, paintAtt };
}

/* ======================= Распределить по категориям ======================= */

export interface ClassifyItem {
  q: string;                         // HTML пункта
  a: string;                         // верное значение
  /** Почему выбранный вариант неверен: по значению варианта или одна строка на все случаи. */
  why: Record<string, string> | string;
  /** Пояснение, показываемое после решения. */
  ok?: string;
}
export interface ClassifyCfg extends Base {
  options: { v: string; l: string }[];
  items: ClassifyItem[];
  /** Подпись к выпадающему списку для экранного диктора. */
  label?: string;
}

export function classify(el: HTMLElement, c: ClassifyCfg) {
  const body = `<ul class="ex-items">${c.items.map((it, i) => `
    <li class="ex-item" data-i="${i}"><span class="q">${it.q}</span>
      <select aria-label="${esc(c.label ?? 'Ответ')} для пункта ${i + 1}"><option value="">— выберите —</option>${c.options.map((o) => `<option value="${esc(o.v)}">${o.l}</option>`).join('')}</select>
      <span class="ex-why"></span></li>`).join('')}</ul>`;
  const { api, sb } = shell(el, c, body);
  const rows = [...el.querySelectorAll<HTMLElement>('.ex-item')];
  const sel = (i: number) => rows[i].querySelector('select')!;

  el.addEventListener('change', (e) => {
    const li = (e.target as HTMLElement).closest<HTMLElement>('.ex-item');
    if (li) { li.classList.remove('ok', 'bad'); li.querySelector('.ex-why')!.innerHTML = ''; }
  });
  el.addEventListener('click', (e) => {
    const a = (e.target as HTMLElement).closest<HTMLElement>('[data-a]')?.dataset.a;
    if (a === 'check') check();
    if (a === 'reset') { rows.forEach((r, i) => { sel(i).value = ''; r.classList.remove('ok', 'bad'); r.querySelector('.ex-why')!.innerHTML = ''; }); api.reset(); }
    if (a === 'show') { c.items.forEach((it, i) => { sel(i).value = it.a; }); check(true); }
  });

  function check(shown = false) {
    const empty = c.items.filter((_, i) => !sel(i).value).length;
    if (empty) { api.incomplete(msg('wn', 'Ответ не полный', `Выберите вариант для каждого пункта — осталось ${empty}.`)); return; }
    let right = 0;
    c.items.forEach((it, i) => {
      const v = sel(i).value, ok = v === it.a, w = rows[i].querySelector('.ex-why')!;
      rows[i].classList.toggle('ok', ok); rows[i].classList.toggle('bad', !ok);
      if (ok) { right++; w.innerHTML = it.ok ? `✓ ${it.ok}` : '✓ Верно'; }
      else w.innerHTML = '✕ ' + (typeof it.why === 'string' ? it.why : it.why[v] ?? it.why['*'] ?? 'Подумайте ещё раз.');
    });
    if (right === c.items.length) {
      if (shown) api.out.innerHTML = msg('hint', 'Ответ показан', 'Прочитайте пояснения у каждого пункта — именно в них смысл задания. Затем нажмите «Проверить», чтобы засчитать задание.');
      else api.win();
      sb.hidden = true;
    }
    else api.fail(msg('wn', `Верно ${right} из ${c.items.length}`, 'Пункты с ошибкой отмечены красным, под каждым — почему этот вариант не подходит. Исправьте их и проверьте снова.'));
  }
  return api;
}

/* ======================= Выбрать все подходящие ======================= */

export interface PickItem { q: string; correct: boolean; why: string }
export interface PickCfg extends Base { items: PickItem[]; seed?: number }

export function pickMany(el: HTMLElement, c: PickCfg) {
  const order = c.seed ? seededShuffle(c.items.map((_, i) => i), c.seed) : c.items.map((_, i) => i);
  const body = `<ul class="ex-items">${order.map((i) => `
    <li class="ex-item" data-i="${i}"><label class="ex-pick"><input type="checkbox"><span class="q">${c.items[i].q}</span></label><span class="ex-why"></span></li>`).join('')}</ul>`;
  const { api } = shell(el, c, body);
  const rows = [...el.querySelectorAll<HTMLElement>('.ex-item')];
  const box = (r: HTMLElement) => r.querySelector<HTMLInputElement>('input')!;

  el.addEventListener('change', (e) => {
    const li = (e.target as HTMLElement).closest<HTMLElement>('.ex-item');
    if (li) { li.classList.remove('ok', 'bad'); li.querySelector('.ex-why')!.innerHTML = ''; }
  });
  el.addEventListener('click', (e) => {
    const a = (e.target as HTMLElement).closest<HTMLElement>('[data-a]')?.dataset.a;
    if (a === 'check') check(false);
    if (a === 'reset') { rows.forEach((r) => { box(r).checked = false; r.classList.remove('ok', 'bad'); r.querySelector('.ex-why')!.innerHTML = ''; }); api.reset(); }
    if (a === 'show') { rows.forEach((r) => { box(r).checked = c.items[+r.dataset.i!].correct; }); check(true); }
  });

  function check(reveal: boolean) {
    if (!rows.some((r) => box(r).checked)) { api.incomplete(msg('wn', 'Ничего не выбрано', 'Отметьте все пункты, которые считаете подходящими.')); return; }
    let extra = 0, missed = 0;
    const full = reveal || api.tries >= 1;
    rows.forEach((r) => {
      const it = c.items[+r.dataset.i!], on = box(r).checked, w = r.querySelector('.ex-why')!;
      r.classList.remove('ok', 'bad'); w.innerHTML = '';
      if (on && it.correct) { r.classList.add('ok'); w.innerHTML = '✓ ' + it.why; }
      else if (on && !it.correct) { extra++; r.classList.add('bad'); w.innerHTML = '✕ ' + it.why; }
      else if (!on && it.correct) { missed++; if (full) { r.classList.add('bad'); w.innerHTML = '✕ Пропущено: ' + it.why; } }
    });
    if (!extra && !missed) {
      if (reveal) api.out.innerHTML = msg('hint', 'Ответ показан', 'Прочитайте пояснения у отмеченных пунктов. Затем нажмите «Проверить», чтобы засчитать задание.');
      else api.win();
      return;
    }
    const parts = [];
    if (extra) parts.push(`лишних: ${extra} — они отмечены красным, под ними объяснение`);
    if (missed) parts.push(full ? `пропущено: ${missed} — отмечены красным` : `пропущено подходящих: ${missed}`);
    api.fail(msg('wn', 'Пока не всё', `<p>${parts.join('; ')}.</p>${!full && missed ? '<p>Если не получится со второй попытки, пропущенные пункты подсветятся.</p>' : ''}`));
  }
  return api;
}

/* ======================= Расставить по порядку ======================= */

export interface OrderCfg extends Base { items: string[]; why?: string[]; seed?: number }

export function orderItems(el: HTMLElement, c: OrderCfg) {
  let cur = seededShuffle(c.items.map((_, i) => i), c.seed ?? 3);
  if (cur.every((v, i) => v === i)) cur.reverse();
  const start = cur.slice();
  const { api } = shell(el, c, `<ol class="ex-items" aria-label="Порядок шагов"></ol>`);
  const list = el.querySelector('ol')!;
  let marks: Record<number, 'ok' | 'bad'> = {};
  let revealed = false;
  let focusAfter: [number, string] | null = null;

  function draw() {
    list.innerHTML = cur.map((i, p) => `
      <li class="ex-item ${marks[p] ?? ''}"><span class="ex-order"><span class="pos" aria-hidden="true">${p + 1}</span><span class="q">${c.items[i]}</span></span>
        <span class="mv"><button type="button" data-mv="up" data-p="${p}" aria-label="Поднять «${esc(c.items[i].replace(/<[^>]+>/g, ''))}» выше"${p === 0 ? ' disabled' : ''}>↑</button><button type="button" data-mv="down" data-p="${p}" aria-label="Опустить ниже"${p === cur.length - 1 ? ' disabled' : ''}>↓</button></span>
        ${(api.solved || revealed) && c.why ? `<span class="ex-why">${c.why[i]}</span>` : ''}</li>`).join('');
    if (focusAfter) { list.querySelector<HTMLElement>(`[data-p="${focusAfter[0]}"][data-mv="${focusAfter[1]}"]`)?.focus() ?? list.querySelector<HTMLElement>(`[data-p="${focusAfter[0]}"]:not(:disabled)`)?.focus(); focusAfter = null; }
  }
  el.addEventListener('click', (e) => {
    const t = e.target as HTMLElement;
    const mv = t.closest<HTMLElement>('[data-mv]');
    if (mv) {
      const p = +mv.dataset.p!, q = mv.dataset.mv === 'up' ? p - 1 : p + 1;
      [cur[p], cur[q]] = [cur[q], cur[p]]; marks = {};
      focusAfter = [q, mv.dataset.mv!]; draw(); return;
    }
    const a = t.closest<HTMLElement>('[data-a]')?.dataset.a;
    if (a === 'check') check();
    if (a === 'reset') { cur = start.slice(); marks = {}; revealed = false; api.reset(); draw(); }
    if (a === 'show') { cur = c.items.map((_, i) => i); marks = {}; revealed = true; check(true); }
  });
  function check(shown = false) {
    let right = 0; marks = {};
    cur.forEach((v, p) => { marks[p] = v === p ? 'ok' : 'bad'; if (v === p) right++; });
    if (right === cur.length) { if (shown) { draw(); api.out.innerHTML = msg('hint', 'Порядок показан', 'Прочитайте пояснения к каждому шагу. Затем нажмите «Проверить», чтобы засчитать задание.'); } else { api.win(); draw(); } }
    else { draw(); api.fail(msg('wn', `На своих местах ${right} из ${cur.length}`, 'Шаги не на своих местах отмечены красным. Подумайте, что без чего невозможно сделать.')); }
  }
  draw();
  return api;
}

/* ======================= Числовой ответ ======================= */

export interface NumberCfg extends Base {
  answer: number;
  tol?: number;
  unit?: string;
  label: string;
  /** Типичные неверные ответы и объяснение, откуда они берутся. */
  wrong?: { v: number; msg: string; tol?: number }[];
  fallback?: string;
}

export function numberAnswer(el: HTMLElement, c: NumberCfg) {
  const id = `${c.lessonId}-${c.exId}`.replace(/\W/g, '-');
  const { api } = shell(el, c, `<p style="margin-top:14px;display:flex;flex-wrap:wrap;align-items:center;gap:10px"><label for="${id}">${c.label}</label><input type="number" id="${id}" inputmode="decimal">${c.unit ? `<span class="mute">${c.unit}</span>` : ''}</p>`);
  const inp = el.querySelector<HTMLInputElement>('input')!;
  inp.addEventListener('keydown', (e) => { if (e.key === 'Enter') { e.preventDefault(); check(); } });
  el.addEventListener('click', (e) => {
    const a = (e.target as HTMLElement).closest<HTMLElement>('[data-a]')?.dataset.a;
    if (a === 'check') check();
    if (a === 'reset') { inp.value = ''; api.reset(); }
    if (a === 'show') { inp.value = String(c.answer); api.out.innerHTML = msg('hint', 'Ответ показан', `${c.success} Нажмите «Проверить», чтобы засчитать задание.`); }
  });
  function check() {
    if (inp.value.trim() === '') { api.incomplete(msg('wn', 'Нет ответа', 'Введите число.')); return; }
    const v = +inp.value.replace(',', '.');
    const near = (x: number, t = c.tol ?? 0) => Math.abs(v - x) <= t;
    if (near(c.answer)) { api.win(); return; }
    const w = c.wrong?.find((x) => near(x.v, x.tol ?? 0));
    api.fail(msg('wn', 'Не сходится', w ? w.msg : c.fallback ?? 'Пересчитайте ещё раз по шагам.'));
  }
  return api;
}

/* ======================= Задание в мини-таблице ======================= */

export type GridVerdict = { ok: true } | { ok: false; title: string; body: string; kind?: 'wn' | 'bad' };
export interface GridTaskCfg extends Base {
  /** Проверка состояния таблицы: верно или объяснение конкретной ошибки. */
  check: () => GridVerdict;
  /** Вставить решение в таблицу (кнопка «Показать решение» после двух попыток). */
  solve: () => void;
  solveNote?: string;
}

export function gridTask(el: HTMLElement, c: GridTaskCfg) {
  const { api, sb } = shell(el, c, '');
  sb.textContent = 'Показать решение';
  el.addEventListener('click', (e) => {
    const a = (e.target as HTMLElement).closest<HTMLElement>('[data-a]')?.dataset.a;
    if (a === 'check') {
      const v = c.check();
      if (v.ok) api.win();
      else api.fail(msg(v.kind ?? 'wn', v.title, v.body));
    }
    if (a === 'show') {
      c.solve();
      api.out.innerHTML = msg('hint', 'Решение вставлено в таблицу', `${c.solveNote ?? 'Посмотрите формулы (включите их показ), затем нажмите «Проверить», чтобы засчитать задание.'}`);
    }
    if (a === 'reset') api.reset();
  });
  // «Сбросить» здесь сбрасывает только попытки и сообщения; таблицу возвращают Ctrl + Z
  el.querySelector<HTMLElement>('[data-a="reset"]')!.textContent = 'Очистить сообщения';
  return api;
}

/** Проверка столбца: значения по строкам против ожидаемых. Возвращает номера строк с ошибкой (0-индекс). */
export function wrongRows<T>(rows: number[], got: (r: number) => unknown, want: (r: number) => T, eq: (a: unknown, b: T) => boolean = (a, b) => a === b): number[] {
  return rows.filter((r) => !eq(got(r), want(r)));
}
