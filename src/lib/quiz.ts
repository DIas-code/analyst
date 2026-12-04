/** Проверка знаний: вопрос → выбор → «Проверить» → разбор. Как в эталонном уроке WHERE, плюс навигация стрелками. */
import { esc } from './dom';
import * as P from './progress';

export interface Q { q: string; o: string[]; a: number; e: string; code?: boolean }

interface Opts {
  lessonId: string;
  onProgress: (answered: number, total: number) => void;
  /** HTML карточек «что вы узнали» под итогом. */
  learn?: string;
}

export function mountQuiz(el: HTMLElement, Q: Q[], o: Opts) {
  let qi = 0, pick: number | null = null, checked = false, focusOpt = false;
  const ans: boolean[] = [];

  function draw() {
    o.onProgress(ans.length, Q.length);
    const bar = `<div class="qn" aria-hidden="true">${Q.map((_, i) => `<i class="${ans[i] === undefined ? (i === qi ? 'cur' : '') : ans[i] ? 'r' : 'w'}"></i>`).join('')}</div>`;
    if (qi >= Q.length) {
      const sc = ans.filter(Boolean).length;
      P.setQuiz(o.lessonId, sc, Q.length);
      el.innerHTML = bar + `<div class="fin appear" role="status"><p class="kick">Проверка завершена</p><p class="score">${sc} из ${Q.length} верно</p>
        ${sc < Q.length ? `<p class="note">Неверные ответы — повод вернуться к шагу с этой темой. Проверку можно пройти ещё раз.</p>` : ''}
        ${o.learn ? `<div class="learn">${o.learn}</div>` : ''}
        <div class="acts" style="margin-top:22px"><button class="ghost" type="button" data-q="again">Пройти проверку ещё раз</button></div></div>`;
      return;
    }
    const q = Q[qi];
    el.innerHTML = bar + `<div class="appear"><p class="note" style="margin:0 0 6px">Вопрос ${qi + 1} из ${Q.length}</p><p class="qq" id="qq${qi}">${q.q}</p>
      <div class="opts" role="radiogroup" aria-labelledby="qq${qi}">${q.o.map((t, i) => {
        let c = '';
        if (checked) { if (i === q.a) c = 'r'; else if (i === pick) c = 'w'; } else if (i === pick) c = 'sel';
        const tab = (pick === null ? i === 0 : i === pick) ? 0 : -1;
        return `<button type="button" class="opt ${c}" data-o="${i}" role="radio" aria-checked="${i === pick}" tabindex="${tab}"${checked ? ' disabled' : ''}><span class="b" aria-hidden="true">${checked && i === q.a ? '✓' : checked && i === pick ? '✕' : ''}</span><span>${q.code ? `<code>${esc(t)}</code>` : t}</span></button>`;
      }).join('')}</div>
      ${checked ? `<div class="msg ${pick === q.a ? 'm-ok' : 'm-bad'} appear" role="status" style="margin-top:16px"><h4>${pick === q.a ? 'Верно' : 'Не совсем'}</h4><p>${q.e}</p></div>` : ''}
      <div class="acts" style="margin-top:16px">${checked
        ? `<button class="btn" type="button" data-q="next">${qi < Q.length - 1 ? 'Следующий вопрос' : 'Посмотреть итог'}</button>`
        : `<button class="btn" type="button" data-q="check"${pick === null ? ' disabled' : ''}>Проверить ответ</button>`}</div></div>`;
    if (focusOpt) { el.querySelector<HTMLElement>('.opt[tabindex="0"]')?.focus(); focusOpt = false; }
  }

  el.addEventListener('click', (e) => {
    const t = e.target as HTMLElement;
    const op = t.closest<HTMLElement>('[data-o]');
    if (op && !checked) { pick = +op.dataset.o!; focusOpt = true; draw(); return; }
    const a = t.closest<HTMLElement>('[data-q]')?.dataset.q;
    if (a === 'check' && pick !== null) { checked = true; ans[qi] = pick === Q[qi].a; draw(); el.querySelector<HTMLElement>('[data-q="next"]')?.focus(); }
    if (a === 'next') { qi++; pick = null; checked = false; draw(); el.querySelector<HTMLElement>('.opt')?.focus(); }
    if (a === 'again') { qi = 0; pick = null; checked = false; ans.length = 0; draw(); el.querySelector<HTMLElement>('.opt')?.focus(); }
  });
  el.addEventListener('keydown', (e) => {
    const op = (e.target as HTMLElement).closest<HTMLElement>('[data-o]');
    if (!op || checked) return;
    const n = Q[qi].o.length, i = +op.dataset.o!;
    let j = -1;
    if (e.key === 'ArrowDown' || e.key === 'ArrowRight') j = (i + 1) % n;
    if (e.key === 'ArrowUp' || e.key === 'ArrowLeft') j = (i - 1 + n) % n;
    if (j >= 0) { e.preventDefault(); pick = j; focusOpt = true; draw(); }
  });
  draw();
}
