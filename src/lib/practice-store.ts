/**
 * Прогресс и черновики практики. Отдельный ключ localStorage — существующий прогресс уроков (da-progress-v1) не меняется.
 * Статус задачи: не начато → начато → решено самостоятельно / с подсказкой / решение просмотрено.
 */
const KEY = 'da-practice-v1';

export type Best = 'solo' | 'hint' | 'seen';
export interface TaskState {
  code?: string;        // черновик кода (SQL или Python)
  sub?: string;         // присланный результат (pandas)
  tries?: number;       // попыток в текущем подходе
  hints?: number;       // открытых подсказок в текущем подходе
  viewed?: boolean;     // эталон открыт в текущем подходе
  best?: Best;          // лучший результат за все подходы
  solvedAt?: string;
  rounds?: number;      // сколько раз решено
}
interface Store { v: 1; t: Record<string, TaskState> }

let cache: Store | null = null;
let ok = true;
export function load(): Store {
  if (cache) return cache;
  try { const raw = localStorage.getItem(KEY); const s = raw ? JSON.parse(raw) : null; cache = s && s.v === 1 && s.t ? s : { v: 1, t: {} }; }
  catch { ok = false; cache = { v: 1, t: {} }; }
  return cache!;
}
export const canPersist = () => { load(); return ok; };
function save() { try { localStorage.setItem(KEY, JSON.stringify(cache)); ok = true; } catch { ok = false; } }

export const get = (key: string): TaskState => load().t[key] ?? {};
/** Изменить одну задачу. Хранилище перечитывается перед записью — вторая вкладка с практикой не затрёт чужие задачи. */
export function patch(key: string, p: Partial<TaskState>) { cache = null; const s = load(); s.t[key] = { ...(s.t[key] ?? {}), ...p }; save(); }

const RANK: Record<Best, number> = { solo: 3, hint: 2, seen: 1 };
/** Засчитать решение: статус зависит от подсказок и просмотра эталона в этом подходе; хранится лучший. */
export function solved(key: string): Best {
  const s = get(key);
  const now: Best = s.viewed ? 'seen' : s.hints ? 'hint' : 'solo';
  const best = !s.best || RANK[now] > RANK[s.best] ? now : s.best;
  patch(key, { best, solvedAt: new Date().toISOString(), rounds: (s.rounds ?? 0) + 1 });
  return now;
}
/** Решить ещё раз: новый подход с пустым редактором; лучший статус сохраняется. */
export function restart(key: string, start = '') { patch(key, { code: start, sub: '', tries: 0, hints: 0, viewed: false }); }

export type Status = 'none' | 'started' | Best;
export function status(key: string): Status {
  const s = get(key);
  if (s.best) return s.best;
  if (s.viewed) return 'seen';
  return s.tries || s.hints || s.viewed || (s.code ?? '').trim() || (s.sub ?? '').trim() ? 'started' : 'none';
}
export const STATUS: Record<Status, { t: string; i: string }> = {
  none: { t: 'Не начато', i: '○' },
  started: { t: 'Начато', i: '◐' },
  solo: { t: 'Решено самостоятельно', i: '●' },
  hint: { t: 'Решено с подсказкой', i: '◆' },
  seen: { t: 'Решение просмотрено', i: '◇' },
};
