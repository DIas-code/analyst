import type { PyBank } from './types';

const EV = { name: 'events.csv', var: 'events', cols: 'user_id, event_date, event, amount — сумма есть только у покупок, у остальных событий NaN' };
const RAW = 'raw = pd.read_csv(BASE + "orders_dirty.csv", sep=";")';
const RATINGS = 'import numpy as np\nratings = pd.DataFrame({\n    "order_id": [3001, 3002, 3003, 3004, 3005, 3006, 3007, 3008],\n    "city": ["Алматы", "Астана", "Шымкент", "Алматы", "Караганда", "Астана", "Алматы", "Шымкент"],\n    "rating": [5, np.nan, np.nan, 4, 3, np.nan, np.nan, 5],\n})';

export const BANK: PyBank = {
  lesson: '7.8',
  kind: 'py',
  topic: 'Пропуски: isna, fillna, dropna',
  intro: 'NaN — «значение неизвестно». Агрегаты pandas (sum, mean, count) пропускают NaN сами. Главное решение — что пропуск значит по смыслу: «нет покупки» можно заменить нулём, а «нет оценки» нулём заменять нельзя — это исказит среднюю.',
  tasks: [
    { id: 'w-count', tier: 'warm', answer: 'number', title: 'Сколько пустых статусов', brief: 'Сколько строк выгрузки без статуса? <code>isna().sum()</code>.', data: [], given: RAW, need: 'Число.',
      hints: ['raw["status"].isna().sum().'], solution: 'result = int(raw["status"].isna().sum())', explain: 'isna даёт маску пропусков, сумма — их число.', skills: ['isna'] },
    { id: 'w-cols', tier: 'warm', answer: 'table', title: 'Пропуски по всем столбцам', brief: 'Число пропусков в каждом столбце событий.', data: [EV], need: 'Таблица: столбец и число пропусков; 4 строки.',
      hints: ['events.isna().sum().'], solution: 'result = events.isna().sum()', explain: 'Первая проверка любой новой таблицы (урок 7.1).', skills: ['isna'] },
    { id: 'w-dropna', tier: 'warm', answer: 'number', title: 'Строк без пропусков', brief: 'Сколько строк выгрузки останется, если удалить строки с любым пропуском? <code>dropna()</code>.', data: [], given: RAW, need: 'Число.',
      hints: ['len(raw.dropna()).'], solution: 'result = len(raw.dropna())', explain: '125 − 2 = 123: пропуски только в статусе.', skills: ['dropna'] },
    { id: 'w-fill', tier: 'warm', answer: 'table', title: 'Пустой статус как отдельная категория', brief: 'Замените пустой статус на «не указан» и посчитайте строки по статусам.', data: [], given: RAW, need: 'Таблица: статус и число; 4 строки.',
      hints: ['raw["status"].fillna("не указан").value_counts().'], solution: 'result = raw["status"].fillna("не указан").value_counts()', explain: 'Явная категория «не указан» лучше молчаливого пропуска: её видно в отчёте.', skills: ['fillna'] },
    { id: 'f-mean', tier: 'fix', answer: 'number', title: 'Средняя покупка', brief: 'Средняя сумма покупки по событиям — до тенге. Пропуски у не-покупок учитывать не нужно.', data: [EV], need: 'Число.',
      hints: ['mean пропускает NaN сам.'], solution: 'result = round(events["amount"].mean())', explain: 'mean по столбцу с NaN = среднее по заполненным значениям, то есть по покупкам.', mistakes: [{ code: 'result = round(events["amount"].fillna(0).mean())', msg: 'Нули вместо пропусков превратили каждое событие в «покупку на 0» — средняя упала в 17 раз.' }], skills: ['na-agg'] },
    { id: 'f-count', tier: 'fix', answer: 'number', title: 'Сколько событий с суммой', brief: 'Сколько событий имеют сумму? <code>count()</code> считает только заполненные значения.', data: [EV], need: 'Число.',
      hints: ['events["amount"].count().'], solution: 'result = int(events["amount"].count())', explain: '436 — ровно число покупок. len(events) дал бы 7 459 — все строки.', skills: ['na-agg'] },
    { id: 'f-byevent', tier: 'fix', answer: 'table', title: 'Доля пропусков суммы по типу события', brief: 'Для каждого типа события — доля строк без суммы, % (без округления до знаков — целые проценты).', data: [EV], need: 'Таблица: event и доля пропусков; 4 строки.',
      hints: ['groupby("event")["amount"] и apply/agg с isna().mean().', 'Удобно: events["amount"].isna().groupby(events["event"]).mean() * 100.'], solution: 'result = (events["amount"].isna().groupby(events["event"]).mean() * 100).round()', explain: 'Проверка данных: у покупок 0% пропусков, у остальных — 100%. Если бы у покупок были пропуски — это ошибка выгрузки.', skills: ['isna', 'gb'] },
    { id: 'f-rating', tier: 'fix', answer: 'number', title: 'Средняя оценка с пропусками', brief: 'Средняя оценка декабрьских заказов (2 знака). Заказы без оценки не считаются.', data: [], given: RATINGS, need: 'Число.',
      hints: ['ratings["rating"].mean().'], solution: 'result = round(ratings["rating"].mean(), 2)', explain: '4,25 — как в SQL (урок 3.9).', mistakes: [{ code: 'result = round(ratings["rating"].fillna(0).mean(), 2)', msg: 'Ноль вместо пропуска — это «худшая оценка», а не «нет оценки». Средняя занижена вдвое.' }], skills: ['na-agg'] },
    { id: 'a-rated-share', tier: 'apply', answer: 'table', title: 'Доля оценённых заказов по городам', brief: 'Служба качества: «В каком городе клиенты чаще оставляют оценку?» Доля оценённых заказов по городам, % с одним знаком.', data: [], given: RATINGS, need: 'Таблица: city и доля.',
      hints: ['notna() — маска «оценка есть»; среднее маски по городу × 100.'], solution: 'result = (ratings["rating"].notna().groupby(ratings["city"]).mean() * 100).round(1)', explain: 'Пропуск сам по себе — информация: в Астане не оценили ни одного заказа.', skills: ['isna', 'gb'] },
    { id: 'a-revenue', tier: 'apply', answer: 'number', title: 'Сколько денег в строках без статуса', brief: 'Финансы: «Сколько денег приходится на строки без статуса? Нужно решить, включать ли их в выручку». Суммы — числом.', data: [], given: RAW, need: 'Число.',
      hints: ['Суммы — из текста в число (урок 7.9).', 'Маска status.isna().'], solution: 'amount = raw["amount"].str.replace(" ₸", "").astype(int)\nresult = int(amount[raw["status"].isna()].sum())', explain: 'Решение о пропусках принимают, зная их вес. Здесь их мало — исключение почти не меняет выручку, но об этом пишут в оговорках.', skills: ['isna'] },
    { id: 'a-bug-dropna', tier: 'apply', answer: 'number', title: 'Найдите ошибку: посетителей всего 286', brief: 'Нужно число разных пользователей с любым событием. Коллега сначала «почистил» таблицу dropna() — и получил только покупателей. Исправьте.', data: [EV], need: 'Число.',
      start: 'clean = events.dropna()\nresult = clean["user_id"].nunique()', hints: ['Какие строки удаляет dropna() без аргументов?'],
      solution: 'result = events["user_id"].nunique()', explain: 'dropna() удалил все строки, где пустая сумма, — то есть все не-покупки. Удалять пропуски нужно осознанно и только в нужном столбце: dropna(subset=[…]).', alt: { code: 'result = events.dropna(subset=["user_id"])["user_id"].nunique()', note: 'Удалить пропуски только в ключевом столбце.' }, skills: ['dropna', 'debug'] },
    { id: 'm-fill-gb', tier: 'mix', answer: 'table', title: 'Выручка по статусам, включая неизвестный', brief: 'Выручка (суммы числом, с дублями как есть) по статусам; пустой статус — «не указан».', data: [], given: RAW, need: 'Таблица: статус и сумма; 4 строки.',
      hints: ['groupby по умолчанию выбрасывает NaN — сначала fillna.'], solution: 'amount = raw["amount"].str.replace(" ₸", "").astype(int)\nstatus = raw["status"].fillna("не указан")\nresult = amount.groupby(status).sum()', explain: 'Без fillna строки без статуса молча выпали бы из группировки — контрольная сумма бы не сошлась.', alt: { code: 'amount = raw["amount"].str.replace(" ₸", "").astype(int)\nresult = amount.groupby(raw["status"], dropna=False).sum().rename(index={float("nan"): "не указан"})', note: 'groupby(dropna=False) сохраняет группу NaN.' }, skills: ['fillna', 'gb'] },
    { id: 'r-merge', tier: 'review', answer: 'number', title: 'Покупатели без пропусков в сумме', brief: 'Повторение уроков 7.2 и 7.5: сколько разных пользователей купили на сумму от 30 000 ₸ хотя бы раз?', data: [EV], need: 'Число.',
      hints: ['Маска по сумме — NaN не пройдёт сравнение.'], solution: 'result = events.loc[events["amount"] >= 30000, "user_id"].nunique()', explain: 'Сравнение с NaN даёт False — строки без суммы отсеиваются сами.', skills: ['mask'] },
  ],
};
