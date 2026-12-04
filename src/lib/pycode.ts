/**
 * Python в уроках раздела 6. Код в браузере не выполняется (решение — docs/practice-approach.md):
 * вывод каждого примера заранее получен настоящим Python скриптом tools/py-run.py
 * и хранится в src/data/py.json. Практика — в Google Colab, сайт сверяет только число.
 */
import { esc, msg } from './dom';
import { numberAnswer, type NumberCfg } from './exercises';
import PY from '../data/py.json';

export interface Snip { code: string; out: string; error?: boolean }
export const SNIPS = PY as Record<string, Snip>;

const KW = /\b(def|return|if|elif|else|for|in|while|continue|break|pass|import|from|as|True|False|None|and|or|not|print|len|range|sum|round|int|float|str|bool|list|dict|type|with|open|try|except|lambda|is|max|min|sorted|enumerate|append)\b/;
/** Подсветка Python: строки, комментарии, ключевые слова, числа. */
export function pyHi(code: string) {
  return code.split('\n').map((line) => {
    let out = '', rest = line;
    const re = /(#.*$)|(f?"[^"]*"|f?'[^']*')|(\b\d+(?:\.\d+)?\b)|([A-Za-z_]\w*)/;
    while (rest.length) {
      const m = rest.match(re);
      if (!m || m.index === undefined) { out += esc(rest); break; }
      out += esc(rest.slice(0, m.index));
      const t = m[0];
      if (m[1]) out += `<span class="cm">${esc(t)}</span>`;
      else if (m[2]) out += `<span class="str">${esc(t)}</span>`;
      else if (m[3]) out += `<span class="num">${t}</span>`;
      else out += KW.test(t) && new RegExp(`^${KW.source}$`).test(t) ? `<span class="kw">${t}</span>` : esc(t);
      rest = rest.slice(m.index + t.length);
    }
    return out;
  }).join('\n');
}

/** Код и его настоящий вывод. */
export function pyShow(id: string, opts: { hideOut?: boolean; label?: string } = {}) {
  const s = SNIPS[id];
  if (!s) throw new Error(`py.json: нет примера ${id}`);
  const out = opts.hideOut ? '' : `<div class="pyout${s.error ? ' err' : ''}"><span class="pyl">${s.error ? 'Ошибка' : 'Вывод'}</span><pre>${esc(s.out) || '<span class="mute">(ничего не выведено)</span>'}</pre></div>`;
  return `<div class="pyblk">${opts.label ? `<p class="pycap">${esc(opts.label)}</p>` : ''}<pre class="sql py">${pyHi(s.code)}</pre>${out}</div>`;
}

export interface PyVariant { k: string; l: string; id: string; say: string }
/** Переключатель примеров с выводом — как demo() в SQL-уроках. */
export function pyDemo(host: HTMLElement, variants: PyVariant[], onSeen: (n: number) => void) {
  let cur = -1; const seen = new Set<number>();
  const draw = (focus = false) => {
    host.innerHTML = `<div class="chips" role="radiogroup" aria-label="Пример">${variants.map((v, i) => `<button type="button" class="chip" role="radio" aria-checked="${i === cur}" tabindex="${i === Math.max(cur, 0) ? 0 : -1}" data-i="${i}">${esc(v.l)}</button>`).join('')}</div>
      <div class="pydemo">${cur < 0 ? '<p class="mute">Выберите пример.</p>' : pyShow(variants[cur].id) + `<p class="say">${variants[cur].say}</p>`}</div>`;
    if (focus) host.querySelector<HTMLElement>(`[data-i="${cur}"]`)?.focus();
  };
  const pick = (i: number, f = false) => { cur = i; seen.add(i); draw(f); onSeen(seen.size); };
  host.addEventListener('click', (e) => { const b = (e.target as HTMLElement).closest<HTMLElement>('[data-i]'); if (b) pick(+b.dataset.i!); });
  host.addEventListener('keydown', (e) => {
    const n = variants.length;
    if (e.key === 'ArrowRight' || e.key === 'ArrowDown') { e.preventDefault(); pick((Math.max(cur, 0) + 1) % n, true); }
    if (e.key === 'ArrowLeft' || e.key === 'ArrowUp') { e.preventDefault(); pick((Math.max(cur, 0) + n - 1) % n, true); }
  });
  draw();
}

export const SITE = 'https://data-analytics-course-theta.vercel.app';
const COLAB = 'https://colab.research.google.com/#create=true';

export interface ColabCfg extends Omit<NumberCfg, 'label'> { label?: string; starter: string; title: string }
/** Задание в Colab: код-заготовка, ссылка на Colab, сверка одного числа. */
export function colabTask(host: HTMLElement, c: ColabCfg) {
  host.innerHTML = `<div class="panel colab">
    <p class="ph">${esc(c.title)}</p>
    <ol class="colab-steps"><li>Откройте <a href="${COLAB}" target="_blank" rel="noopener">новый ноутбук Google Colab</a> (нужен Google-аккаунт) или Jupyter на компьютере.</li><li>Скопируйте заготовку в ячейку, допишите код на месте <code class="i">...</code> и запустите: <kbd>Shift</kbd> + <kbd>Enter</kbd>.</li><li>Введите полученное число ниже.</li></ol>
    <div class="colab-code"><div class="colab-bar"><span>Заготовка</span><button class="ghost" type="button" data-copy>Скопировать</button></div><pre class="sql py">${pyHi(c.starter)}</pre></div>
    <div class="colab-num"></div>
    <div class="extool"><h4>Что проверяет сайт</h4><ul><li><span class="yes">Проверяется:</span> введённое число совпадает с правильным результатом.</li><li><span class="no">Не проверяется:</span> ваш код — сайт его не видит и не запускает. Совпавшее число говорит, что расчёт, скорее всего, верен; читаемость кода оцените сами по разбору.</li></ul></div>
  </div>`;
  host.querySelector('[data-copy]')!.addEventListener('click', async (e) => {
    const b = e.currentTarget as HTMLButtonElement;
    try { await navigator.clipboard.writeText(c.starter); b.textContent = 'Скопировано'; } catch { b.textContent = 'Выделите текст и нажмите Ctrl+C'; }
    setTimeout(() => (b.textContent = 'Скопировать'), 2500);
  });
  return numberAnswer(host.querySelector<HTMLElement>('.colab-num')!, { checkLabel: 'Сверить число', winTitle: 'Число совпало', label: c.label ?? 'Результат:', ...c });
}

export const noteNotRun = () => msg('hint', 'Как получены выводы', 'Код на этой странице не выполняется в браузере. Каждый вывод заранее получен запуском этого же кода в Python 3 — он такой же, какой вы увидите в Colab.');

/** 10 заказов урока WHERE в виде списка словарей — для заготовок Colab. */
export const ORDERS10_PY = `orders = [
    {"order_id": 1001, "city": "Алматы", "amount": 48900, "status": "Доставлен"},
    {"order_id": 1002, "city": "Астана", "amount": 6200, "status": "Доставлен"},
    {"order_id": 1003, "city": "Шымкент", "amount": 18500, "status": "В пути"},
    {"order_id": 1004, "city": "Астана", "amount": 132000, "status": "Отменён"},
    {"order_id": 1005, "city": "Алматы", "amount": 24700, "status": "Доставлен"},
    {"order_id": 1006, "city": "Караганда", "amount": 9800, "status": "В пути"},
    {"order_id": 1007, "city": "Астана", "amount": 31400, "status": "Доставлен"},
    {"order_id": 1008, "city": "Алматы", "amount": 12300, "status": "Отменён"},
    {"order_id": 1009, "city": "Шымкент", "amount": 76500, "status": "Доставлен"},
    {"order_id": 1010, "city": "Астана", "amount": 15900, "status": "В пути"},
]`;

/** Только код, без вывода — для графиков: картинку рисует сайт по тем же данным и прямо об этом пишет. */
export const pyCodeBlock = (code: string) => `<pre class="sql py">${pyHi(code)}</pre>`;
