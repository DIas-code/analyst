/** Прогресс ученика. Хранится только в этом браузере (localStorage); есть экспорт и импорт в JSON. */

const KEY = 'da-progress-v1';

export interface LessonState { steps: number[]; passed?: string; quiz?: { score: number; total: number } }
export interface ExState { solved: boolean; attempts: number; hints?: number }
export interface State {
  v: 1;
  lessons: Record<string, LessonState>;
  ex: Record<string, ExState>;
  last?: { id: string; step: number; at: string };
}

const empty = (): State => ({ v: 1, lessons: {}, ex: {} });
let cache: State | null = null;
let storageOk = true;

export function load(): State {
  if (cache) return cache;
  try {
    const raw = localStorage.getItem(KEY);
    const s = raw ? JSON.parse(raw) : null;
    cache = s && s.v === 1 && s.lessons && s.ex ? s : empty();
  } catch {
    storageOk = false;
    cache = empty();
  }
  return cache!;
}

function save() {
  try { localStorage.setItem(KEY, JSON.stringify(cache)); storageOk = true; } catch { storageOk = false; }
  window.dispatchEvent(new CustomEvent('da-progress'));
}

export const canPersist = () => { load(); return storageOk; };

const lesson = (id: string) => (load().lessons[id] ??= { steps: [] });

export function steps(id: string): number[] { return load().lessons[id]?.steps ?? []; }

export function markStep(id: string, n: number) {
  const l = lesson(id);
  if (!l.steps.includes(n)) { l.steps.push(n); l.steps.sort((a, b) => a - b); save(); }
}

export function markPassed(id: string) {
  const l = lesson(id);
  if (!l.passed) { l.passed = new Date().toISOString(); save(); }
}

export function setQuiz(id: string, score: number, total: number) {
  lesson(id).quiz = { score, total }; save();
}

export const isPassed = (id: string) => !!load().lessons[id]?.passed;
export const passedIds = () => Object.entries(load().lessons).filter(([, l]) => l.passed).map(([id]) => id);

export function setLast(id: string, step: number) {
  const s = load();
  if (s.last && s.last.id === id && s.last.step === step) return;
  s.last = { id, step, at: new Date().toISOString() };
  save();
}

export function ex(lessonId: string, exId: string): ExState {
  return load().ex[`${lessonId}/${exId}`] ?? { solved: false, attempts: 0 };
}

export function setEx(lessonId: string, exId: string, patch: Partial<ExState>) {
  const s = load();
  const k = `${lessonId}/${exId}`;
  s.ex[k] = { ...(s.ex[k] ?? { solved: false, attempts: 0 }), ...patch };
  save();
}

export function exportJSON(): string {
  let practice: unknown = undefined;   // черновики и статусы практики (da-practice-v1) — отдельный ключ, едут в том же файле
  try { const raw = localStorage.getItem('da-practice-v1'); practice = raw ? JSON.parse(raw) : undefined; } catch { /* нет доступа */ }
  return JSON.stringify({ ...load(), practice, exportedAt: new Date().toISOString() }, null, 2);
}

export function importJSON(text: string): { ok: true; lessons: number } | { ok: false; error: string } {
  let s: any;
  try { s = JSON.parse(text); } catch { return { ok: false, error: 'Файл не похож на JSON. Выберите файл, сохранённый на этой странице.' }; }
  if (!s || s.v !== 1 || typeof s.lessons !== 'object' || typeof s.ex !== 'object') {
    return { ok: false, error: 'В файле нет прогресса этого курса или он от другой версии.' };
  }
  cache = { v: 1, lessons: s.lessons, ex: s.ex, last: s.last };
  save();
  if (s.practice && s.practice.v === 1 && typeof s.practice.t === 'object') { try { localStorage.setItem('da-practice-v1', JSON.stringify(s.practice)); } catch { /* нет доступа */ } }
  return { ok: true, lessons: Object.values(cache.lessons).filter((l) => l.passed).length };
}

export function resetAll() { cache = empty(); save(); }

export function resetLesson(id: string) {
  const s = load();
  delete s.lessons[id];
  for (const k of Object.keys(s.ex)) if (k.startsWith(id + '/')) delete s.ex[k];
  save();
}
