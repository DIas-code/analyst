/**
 * Движок урока: панель шагов, цели шагов, сохранение прогресса, итог урока.
 * Разметку создаёт src/layouts/Lesson.astro и src/components/Step.astro.
 */
import { $, reduced, plural } from './dom';
import * as P from './progress';

export interface Lesson {
  id: string;
  /** Обновить цель шага n: выполнено cur из total. */
  goal(n: number, cur: number, total: number): void;
  isDone(n: number): boolean;
  /** Был ли шаг выполнен в прошлый визит (виджет при этом начинает с чистого листа). */
  wasDone(n: number): boolean;
}

export function createLesson(): Lesson {
  const root = $('lesson');
  const id = root.dataset.lesson!;
  const titles: string[] = JSON.parse(root.dataset.steps!);
  const N = titles.length;
  const saved = new Set(P.steps(id));
  const done = new Set<number>();

  function paint() {
    for (let i = 1; i <= N; i++) {
      const b = $('st' + i);
      b.classList.toggle('dn', done.has(i));
      b.querySelector('.n')!.textContent = done.has(i) ? '✓' : String(i);
      b.setAttribute('aria-label', `Шаг ${i}: ${titles[i - 1]}${done.has(i) ? ', выполнен' : ''}`);
    }
    $('progI').style.width = (done.size / N) * 100 + '%';
    $('pct').innerHTML = `<b>${done.size}</b><span> из ${N} ${plural(N, 'шага', 'шагов', 'шагов')}</span>`;
    paintFinish();
  }

  function paintFinish() {
    const f = $('finish');
    if (!f) return;
    const left = [...Array(N).keys()].map((i) => i + 1).filter((i) => !done.has(i));
    const passed = P.isPassed(id);
    f.classList.toggle('done', passed);
    const nextHref = f.dataset.nextHref, nextTitle = f.dataset.nextTitle, nextId = f.dataset.nextId;
    const nextReady = !!nextHref;
    const head = $('finishHead'), body = $('finishBody'), acts = $('finishActs');
    if (passed) {
      head.textContent = 'Урок пройден';
      body.innerHTML = left.length
        ? `Вы уже проходили этот урок. Шаги можно повторить в любом порядке — прогресс не сбросится.`
        : `Все шаги выполнены. Урок отмечен как пройденный на карте курса.`;
      acts.innerHTML = nextReady
        ? `<a class="btn" href="${nextHref}">Следующий урок: ${nextId} ${nextTitle} →</a><a class="ghost" href="/course/">Карта курса</a>`
        : `<a class="btn" href="/course/">Карта курса</a><span class="note" style="margin:0">Следующий урок ${nextId ?? ''} «${nextTitle ?? ''}» пока запланирован.</span>`;
    } else {
      head.textContent = 'Чтобы закрыть урок';
      body.innerHTML = `Осталось выполнить цели шагов: ${left.map((i) => `<button class="chip" type="button" data-go="s${i}">${i}. ${titles[i - 1]}</button>`).join(' ')}`;
      acts.innerHTML = '';
    }
  }

  function goal(n: number, cur: number, total: number) {
    const g = $('g' + n);
    const ok = cur >= total || done.has(n);
    if (g) {
      g.querySelector('.gc')!.textContent = total > 1 && !(saved.has(n) && cur === 0) ? `${Math.min(cur, total)} из ${total}` : '';
      g.querySelector('.gl')!.textContent = ok ? 'Готово:' : 'Задача:';
      g.classList.toggle('ok', ok);
    }
    $('n' + n)?.classList.toggle('ready', ok);
    if (ok && !done.has(n)) {
      done.add(n);
      P.markStep(id, n);
      if (done.size === N) P.markPassed(id);
    }
    paint();
  }

  // шаги, выполненные в прошлые визиты
  for (const n of saved) if (n <= N) { done.add(n); }
  for (let i = 1; i <= N; i++) {
    const g = $('g' + i);
    if (g && done.has(i)) {
      g.classList.add('ok');
      g.querySelector('.gl')!.textContent = 'Готово:';
      $('n' + i)?.classList.add('ready');
    }
  }
  if (done.size === N) P.markPassed(id);
  paint();
  if (saved.size) {
    const pn = $('prevNote');
    if (pn) { pn.hidden = false; pn.textContent = P.isPassed(id) ? 'Вы уже прошли этот урок. Можно повторить любой шаг — прогресс сохранится.' : `Вы начинали этот урок: выполнено ${saved.size} из ${N} шагов. Готовые шаги отмечены галочкой.`; }
  }

  // активный шаг и место, где остановились
  let lastSaved = 0;
  const io = new IntersectionObserver((es) => {
    es.forEach((e) => {
      if (!e.isIntersecting) return;
      const sid = (e.target as HTMLElement).id;
      document.querySelectorAll('.bar button').forEach((b) => {
        const on = (b as HTMLElement).dataset.go === sid;
        b.classList.toggle('on', on);
        if (on) b.setAttribute('aria-current', 'step'); else b.removeAttribute('aria-current');
      });
      const n = +sid.slice(1);
      if (n && n !== lastSaved) { lastSaved = n; P.setLast(id, n); }
    });
  }, { rootMargin: '-45% 0px -50% 0px' });
  for (let i = 1; i <= N; i++) io.observe($('s' + i));

  document.addEventListener('click', (e) => {
    const g = (e.target as HTMLElement).closest<HTMLElement>('[data-go]');
    if (!g) return;
    const t = $(g.dataset.go!);
    if (!t) return;
    t.scrollIntoView({ behavior: reduced() ? 'auto' : 'smooth' });
    const h = t.querySelector<HTMLElement>('h2');
    if (h) { h.tabIndex = -1; h.focus({ preventScroll: true }); }
  });

  return { id, goal, isDone: (n) => done.has(n), wasDone: (n) => saved.has(n) };
}
