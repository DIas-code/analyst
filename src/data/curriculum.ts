/**
 * Учебная программа сайта. Единственный источник — curriculum.md в корне проекта:
 * здесь его таблицы разбираются при сборке и проверяются.
 *
 * Сборка падает с понятной ошибкой, если:
 *  - урок помечен «готов», а страницы src/pages/learn/<id>.astro нет;
 *  - есть страница урока, но урок не помечен «готов»;
 *  - в «Нужно знать» стоит урок, который идёт позже по маршруту или не существует.
 */
import md from '../../curriculum.md?raw';

export type Status = 'ready' | 'wip' | 'planned';
export type Level = 'основа' | 'обзор' | 'спец.';

export interface Lesson {
  id: string;          // «1.3», «A2»
  slug: string;        // «1-3», «a2»
  sectionId: string;   // «1», «A»
  order: number;       // позиция в общем маршруте
  title: string;
  outcome: string;     // HTML
  prereqs: string[];
  prereqText: string;  // как в таблице: «1.3, 1.4»
  practice: string;    // HTML
  level: Level;
  portfolio: boolean;   // законченная работа для портфолио
  status: Status;
  href: string | null; // только у готовых уроков
}

export interface Section {
  id: string;
  title: string;
  kind: 'core' | 'spec';
  lessons: Lesson[];
  dependsOn: string[]; // разделы, на уроки которых опираются уроки раздела
}

const esc = (s: string) => s.replace(/[&<>"]/g, (m) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[m]!);
export const inline = (s: string) =>
  esc(s)
    .replace(/`([^`]+)`/g, '<code>$1</code>')
    .replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>');

const STATUS: Record<string, Status> = { 'готов': 'ready', 'в разработке': 'wip', 'запланирован': 'planned' };

function cells(line: string) {
  return line.trim().replace(/^\||\|$/g, '').split('|').map((c) => c.trim());
}

function expandPrereqs(raw: string): string[] {
  if (!raw || raw === '—') return [];
  const out: string[] = [];
  for (const part of raw.split(',').map((p) => p.trim()).filter(Boolean)) {
    const m = part.match(/^(\w+)\.(\d+)–(\w+)\.(\d+)$/);
    if (m) {
      if (m[1] !== m[3]) throw new Error(`curriculum.md: диапазон через разделы не поддерживается: «${part}»`);
      for (let i = +m[2]; i <= +m[4]; i++) out.push(`${m[1]}.${i}`);
    } else out.push(part);
  }
  return out;
}

const pages = import.meta.glob('../pages/learn/*.astro');
const pageSlugs = new Set(Object.keys(pages).map((p) => p.split('/').pop()!.replace('.astro', '')));

function parse(): Section[] {
  const lines = md.split(/\r?\n/);
  const sections: Section[] = [];
  let cur: Section | null = null;
  let header: string[] | null = null;
  let order = 0;

  for (const line of lines) {
    const core = line.match(/^## (\d+)\. (.+?) · основа\s*$/);
    const spec = line.match(/^### ([A-Z])\. (.+?)\s*$/);
    if (core || spec) {
      const [, id, title] = (core || spec)!;
      cur = { id, title, kind: core ? 'core' : 'spec', lessons: [], dependsOn: [] };
      sections.push(cur);
      header = null;
      continue;
    }
    if (/^#{2,3} /.test(line)) { cur = null; header = null; continue; }
    if (!cur || !line.startsWith('|')) { header = line.startsWith('|') ? header : null; continue; }

    const c = cells(line);
    if (c[0] === '№') { header = c; continue; }
    if (/^-+$/.test(c[0].replace(/:/g, ''))) continue;
    if (!header) continue;

    const col = (name: string) => c[header!.indexOf(name)] ?? '';
    const id = col('№');
    const statusRaw = col('Статус');
    const statusWord = statusRaw.replace(/\s*\(.*\)\s*$/, '');
    const status = STATUS[statusWord];
    if (!status) throw new Error(`curriculum.md: у урока ${id} неизвестный статус «${statusRaw}»`);
    const levelRaw = col('Уровень');
    const level: Level = cur.kind === 'spec'
      ? (statusRaw.includes('обзор') ? 'обзор' : 'спец.')
      : (levelRaw.split('·')[0].trim() as Level);
    if (!['основа', 'обзор', 'спец.'].includes(level)) throw new Error(`curriculum.md: у урока ${id} неизвестный уровень «${levelRaw}»`);
    const slug = id.toLowerCase().replace('.', '-');
    const prereqText = col('Нужно знать');

    cur.lessons.push({
      id, slug, sectionId: cur.id, order: order++,
      title: col('Урок'),
      outcome: inline(col('Чему научусь')),
      prereqs: expandPrereqs(prereqText),
      prereqText,
      practice: inline(col('Практика')),
      level, portfolio: /портфолио/.test(levelRaw), status,
      href: status === 'ready' ? `/learn/${slug}/` : null,
    });
  }
  return sections;
}

export const sections = parse();
export const lessons = sections.flatMap((s) => s.lessons);
export const byId = new Map(lessons.map((l) => [l.id, l]));
export const coreSections = sections.filter((s) => s.kind === 'core');
export const specSections = sections.filter((s) => s.kind === 'spec');

/* ---------- проверки целостности ---------- */
for (const l of lessons) {
  for (const p of l.prereqs) {
    const dep = byId.get(p);
    if (!dep) throw new Error(`curriculum.md: урок ${l.id} ссылается на несуществующий урок ${p}`);
    if (dep.order >= l.order) throw new Error(`curriculum.md: урок ${l.id} опирается на ${p}, который идёт позже по маршруту`);
  }
  const hasPage = pageSlugs.has(l.slug);
  if (l.status === 'ready' && !hasPage) throw new Error(`Урок ${l.id} помечен «готов», но страницы src/pages/learn/${l.slug}.astro нет`);
  if (l.status !== 'ready' && hasPage) throw new Error(`Есть страница урока ${l.id}, но в curriculum.md он не помечен «готов»`);
}
for (const s of sections) {
  const deps = new Set<string>();
  for (const l of s.lessons) for (const p of l.prereqs) { const d = byId.get(p)!.sectionId; if (d !== s.id) deps.add(d); }
  s.dependsOn = [...deps].sort((a, b) => sections.findIndex((x) => x.id === a) - sections.findIndex((x) => x.id === b));
}
if (coreSections.length !== 12) throw new Error(`curriculum.md: ожидалось 12 разделов основы, найдено ${coreSections.length}`);

export const sectionHref = (id: string) => `/section/${id.toLowerCase()}/`;
export const sectionById = new Map(sections.map((s) => [s.id, s]));

/** Следующий урок по маршруту (любого статуса). */
export function nextLesson(id: string): Lesson | undefined {
  const l = byId.get(id);
  return l ? lessons[l.order + 1] : undefined;
}

/** Компактные данные для клиентских скриптов (карта, главная, прогресс). */
export const clientIndex = lessons.map((l) => ({
  id: l.id, s: l.sectionId, t: l.title, st: l.status, h: l.href, p: l.prereqs,
}));

/** Краткий итог раздела для страниц раздела и карты. */
export const sectionGoals: Record<string, string> = {
  '1': 'Понимать, чем занимается аналитик, как превращать просьбу в проверяемый вопрос и как устроены данные: строки, типы, гранулярность, ключи, путь данных, их качество и правила работы с персональными данными.',
  '2': 'Уверенно работать с данными в Google Sheets и Excel: формулы, фильтры, условные итоги, поиск значений, сводные таблицы и простые графики.',
  '3': 'Писать запросы к одной таблице (на сайте — учебная SQLite с синтаксисом, близким к PostgreSQL): отбор, сортировка, вычисления, пропуски, агрегаты, группировка и даты.',
  '4': 'Соединять таблицы без двойного счёта, писать запросы по шагам и пользоваться оконными функциями для аналитических задач.',
  '5': 'Описывать данные и делать выводы с учётом случайности: распределения, разброс, выборки, доверительные интервалы, гипотезы.',
  '6': 'Писать простой и понятный код на Python: типы, коллекции, условия, циклы, функции, файлы.',
  '7': 'Загружать, чистить и исследовать данные в pandas и оформлять разведочный анализ.',
  '8': 'Выбирать честные и понятные графики и собирать дашборд в Power BI.',
  '9': 'Определять и считать бизнес- и продуктовые метрики, строить воронки и когорты, объяснять изменения.',
  '10': 'Проектировать, анализировать и правильно интерпретировать A/B-тесты.',
  '11': 'Работать как аналитик в команде: принимать задачи, проверять результат, документировать и рассказывать выводы.',
  '12': 'Собрать портфолио из четырёх проектов и подготовиться к собеседованиям и тестовым заданиям.',
  A: 'Глубже работать с продуктовыми экспериментами и поведением пользователей.',
  B: 'Оценивать каналы привлечения и окупаемость маркетинга.',
  C: 'Строить сложные и быстрые BI-отчёты.',
  D: 'Анализировать финансовые показатели, план-факт и прогнозы.',
  E: 'Понимать, как устроены хранилище и загрузка данных, и работать рядом с инженерами данных.',
};
