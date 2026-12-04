/**
 * Банк задач на самостоятельное написание кода.
 * Один банк — одна тема урока. Интерфейс один на все банки (src/lib/practice.ts, страница /practice/<урок>/),
 * новые задачи добавляются только данными.
 */

/** Уровни: разминка → закрепление → применение → смешанные → повторение. */
export type Tier = 'warm' | 'fix' | 'apply' | 'mix' | 'review';

export const TIERS: { k: Tier; t: string; d: string }[] = [
  { k: 'warm', t: 'Разминка', d: 'Короткие задачи на новый синтаксис — команда названа.' },
  { k: 'fix', t: 'Закрепление', d: 'Разные таблицы и условия — тот же приём.' },
  { k: 'apply', t: 'Применение', d: 'Формулировки заказчика: метод выбираете сами.' },
  { k: 'mix', t: 'Смешанные', d: 'Новый навык вместе с прошлыми темами.' },
  { k: 'review', t: 'Повторение', d: 'Навыки прошлых уроков возвращаются.' },
];

/** Таблица или файл, нужные для задачи, — с описанием столбцов. */
export interface DataRef { name: string; cols: string; /** для Python: имя переменной, в которую заготовка загружает файл */ var?: string; /** 'records' — список словарей (для уроков Python без pandas) */ as?: 'records' }

/** Типичная ошибка: если запрос/код похож на неё — показать объяснение. */
export interface Mistake { code: string; msg: string }

interface TaskBase {
  id: string;            // уникален в банке; ключ прогресса
  tier: Tier;
  title: string;         // формулировка без подсказки о команде (кроме разминки)
  brief: string;         // HTML: постановка
  data: DataRef[];
  need: string;          // что получить: столбцы, строки, ответ
  hints: string[];       // постепенные, без готового решения
  solution: string;
  explain: string;       // HTML: разбор эталона
  alt?: { code: string; note: string };  // альтернативное верное решение
  start?: string;        // только для задач «найдите ошибку»: код с ошибкой
  given?: string;        // Python: исходные данные прямо в коде (показываются как «Дано» и копируются в заготовку)
  mistakes?: Mistake[];  // типичные неверные решения (проверяются скриптом и дают точный разбор)
  skills?: string[];     // какие навыки задача тренирует (для подсчёта)
}

export interface SqlPTask extends TaskBase { ordered?: boolean }

export interface PyPTask extends TaskBase {
  answer: 'table' | 'number' | 'text';
  ordered?: boolean;
  /** Точность сравнения чисел (абсолютная). */
  tol?: number;
}

export interface Bank<T> {
  lesson: string;        // номер урока
  kind: 'sql' | 'py';
  topic: string;         // навык, который закрепляется
  intro: string;         // HTML
  tasks: T[];
}
export type SqlBank = Bank<SqlPTask>;
export type PyBank = Bank<PyPTask>;
