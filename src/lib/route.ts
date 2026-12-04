/** Клиентская часть карты курса: соединяет программу (из сборки) с личным прогрессом (из браузера). */
import * as P from './progress';

export interface Idx { id: string; s: string; t: string; st: 'ready' | 'wip' | 'planned'; h: string | null; p: string[] }

export function readIndex(): Idx[] {
  return JSON.parse(document.getElementById('route-index')!.textContent!);
}

export type View = 'done' | 'ready' | 'wip' | 'planned';
export const view = (l: Idx): View => (l.st === 'ready' && P.isPassed(l.id) ? 'done' : l.st);

export const BADGE: Record<View, string> = {
  done: '<span class="st st-done">✓ пройден</span>',
  ready: '<span class="st st-ready">готов</span>',
  wip: '<span class="st st-wip">в разработке</span>',
  planned: '<span class="st st-planned">запланирован</span>',
};

/** Первый готовый и ещё не пройденный урок по маршруту. */
export const nextUp = (idx: Idx[]) => idx.find((l) => l.st === 'ready' && !P.isPassed(l.id));

export function sectionState(idx: Idx[], sid: string) {
  const ls = idx.filter((l) => l.s === sid);
  const done = ls.filter((l) => P.isPassed(l.id)).length;
  const started = done > 0 || ls.some((l) => P.steps(l.id).length > 0);
  const ready = ls.filter((l) => l.st === 'ready').length;
  return {
    total: ls.length, done, ready,
    state: done === ls.length ? 'завершён' : started ? 'начат' : 'не начат',
  } as const;
}

/** Обновить на странице все строки уроков и сводки разделов по прогрессу. */
export function paintRoute(idx: Idx[]) {
  const nx = nextUp(idx);
  document.querySelectorAll<HTMLElement>('[data-row]').forEach((row) => {
    const l = idx.find((x) => x.id === row.dataset.row)!;
    const v = view(l);
    row.dataset.view = v;
    const b = row.querySelector('.badge');
    if (b) b.innerHTML = nx && nx.id === l.id ? '<span class="st st-next">следующий</span>' : BADGE[v];
    row.classList.toggle('nextup', !!nx && nx.id === l.id);
  });
  document.querySelectorAll<HTMLElement>('[data-sec]').forEach((el) => {
    const s = sectionState(idx, el.dataset.sec!);
    const st = el.querySelector('.sstate');
    if (st) st.innerHTML = `<span class="st ${s.state === 'завершён' ? 'st-done' : s.state === 'начат' ? 'st-ready' : 'st-planned'}">${s.state === 'завершён' ? '✓ раздел завершён' : 'раздел ' + s.state}</span>`;
    const c = el.querySelector('.scount');
    if (c) c.textContent = `пройдено ${s.done} из ${s.total}`;
    const bar = el.querySelector<HTMLElement>('.sbar i');
    if (bar) bar.style.width = (s.done / s.total) * 100 + '%';
  });
}
