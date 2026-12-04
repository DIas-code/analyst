export const $ = <T extends HTMLElement = HTMLElement>(id: string) => document.getElementById(id) as T;
export const esc = (s: unknown) =>
  String(s).replace(/[&<>"']/g, (m) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[m]!);
export const nf = (n: number) => n.toLocaleString('ru-RU');
export const plural = (n: number, a: string, b: string, c: string) => {
  const m10 = n % 10, m100 = n % 100;
  return m10 === 1 && m100 !== 11 ? a : m10 >= 2 && m10 <= 4 && (m100 < 10 || m100 >= 20) ? b : c;
};
export const reduced = () => matchMedia('(prefers-reduced-motion: reduce)').matches;

/** Перезапуск CSS-анимации появления. */
export function replay(el: Element, cls = 'appear') {
  el.classList.remove(cls); void (el as HTMLElement).offsetWidth; el.classList.add(cls);
}

export type MsgKind = 'ok' | 'bad' | 'wn' | 'hint';
export const msg = (kind: MsgKind, title: string, body: string, extra = '') =>
  `<div class="msg m-${kind} appear" role="${kind === 'bad' || kind === 'wn' ? 'alert' : 'status'}"><h4>${title}</h4>${body.startsWith('<') ? body : `<p>${body}</p>`}${extra}</div>`;

/** Перемешивание с фиксированным зерном: порядок одинаков при каждом открытии. */
export function seededShuffle<T>(arr: T[], seed = 7): T[] {
  const a = arr.slice();
  let s = seed;
  for (let i = a.length - 1; i > 0; i--) {
    s = (s * 9301 + 49297) % 233280;
    const j = Math.floor((s / 233280) * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}
