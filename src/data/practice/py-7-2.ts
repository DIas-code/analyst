import type { PyBank } from './types';

const ORD = { name: 'orders_month.csv', var: 'orders', cols: 'order_id, order_date, customer_id, city, category, amount, status — 120 заказов ноября' };
const EV = { name: 'events.csv', var: 'events', cols: 'user_id, event_date, event, amount — 7 459 событий' };
const USERS = { name: 'users.csv', var: 'users', cols: 'user_id, signup_date, channel, city — 519 пользователей' };
const AB = { name: 'ab_test.csv', var: 'ab', cols: 'user_id, group, day, converted, revenue — 16 000 пользователей теста' };

export const BANK: PyBank = {
  lesson: '7.2',
  kind: 'py',
  topic: 'Отбор строк и столбцов: условия, loc, isin',
  intro: 'Условие на столбец даёт маску из True/False, df[маска] оставляет строки с True. Несколько условий соединяют & (и) и | (или), каждое — в скобках. df.loc[маска, [столбцы]] отбирает строки и столбцы сразу. Ответ — в result, проверка — по выводу show(result).',
  tasks: [
    { id: 'w-big', tier: 'warm', answer: 'table', title: 'Заказы дороже 50 000 ₸', brief: 'Номер и сумма заказов дороже 50 000 ₸ — через маску.', data: [ORD], need: 'Таблица: order_id, amount.',
      hints: ['orders[orders["amount"] > 50000], затем выбор двух столбцов.'], solution: 'result = orders[orders["amount"] > 50000][["order_id", "amount"]]', explain: 'Двойные скобки [[…]] — список столбцов.', alt: { code: 'result = orders.loc[orders["amount"] > 50000, ["order_id", "amount"]]', note: 'То же через loc.' }, skills: ['mask'] },
    { id: 'w-and', tier: 'warm', answer: 'table', title: 'Доставленные заказы Шымкента', brief: 'Номера и суммы доставленных заказов из Шымкента — два условия через &.', data: [ORD], need: 'Таблица: order_id, amount.',
      hints: ['(условие1) & (условие2) — скобки обязательны.'], solution: 'mask = (orders["city"] == "Шымкент") & (orders["status"] == "Доставлен")\nresult = orders.loc[mask, ["order_id", "amount"]]', explain: 'Без скобок & выполнится раньше == и код упадёт.', skills: ['mask'] },
    { id: 'w-isin', tier: 'warm', answer: 'number', title: 'Заказы книг и одежды', brief: 'Сколько заказов в категориях «Книги» и «Одежда»? Через <code>isin</code>.', data: [ORD], need: 'Число.',
      hints: ['orders["category"].isin([...]), затем len или sum маски.'], solution: 'result = int(orders["category"].isin(["Книги", "Одежда"]).sum())', explain: 'Сумма маски — число True: удобный счётчик строк по условию.', alt: { code: 'result = len(orders[orders["category"].isin(["Книги", "Одежда"])])', note: 'Через длину отфильтрованной таблицы.' }, skills: ['isin'] },
    { id: 'w-cancel', tier: 'warm', answer: 'number', title: 'Сколько отмен', brief: 'Сколько заказов со статусом «Отменён»?', data: [ORD], need: 'Число.',
      hints: ['(orders["status"] == "Отменён").sum().'], solution: 'result = int((orders["status"] == "Отменён").sum())', explain: 'True считается как 1, False — как 0.', skills: ['mask'] },
    { id: 'f-between', tier: 'fix', answer: 'number', title: 'Заказы средней суммы', brief: 'Сколько заказов на сумму от 10 000 до 30 000 ₸ включительно? Через <code>between</code>.', data: [ORD], need: 'Число.',
      hints: ['orders["amount"].between(10000, 30000) — границы включены.'], solution: 'result = int(orders["amount"].between(10000, 30000).sum())', explain: 'between — короткая запись (x >= a) & (x <= b).', skills: ['between'] },
    { id: 'f-buys', tier: 'fix', answer: 'number', title: 'Крупные покупки в приложении', brief: 'Сколько покупок (event == "purchase") на сумму от 40 000 ₸?', data: [EV], need: 'Число.',
      hints: ['Два условия через &.'], solution: 'result = int(((events["event"] == "purchase") & (events["amount"] >= 40000)).sum())', explain: 'У непокупок amount = NaN, и сравнение с NaN даёт False — второе условие их и так отсекает, но первое делает намерение явным.', skills: ['mask'] },
    { id: 'f-oct', tier: 'fix', answer: 'number', title: 'Регистрации октября', brief: 'Сколько пользователей зарегистрировалось в октябре 2026? Даты — текст ГГГГ-ММ-ДД, их можно сравнивать как строки.', data: [USERS], need: 'Число.',
      hints: ['(users["signup_date"] >= "2026-10-01") & (users["signup_date"] <= "2026-10-31").'], solution: 'mask = (users["signup_date"] >= "2026-10-01") & (users["signup_date"] <= "2026-10-31")\nresult = int(mask.sum())', explain: '287 — как в SQL (урок 9.8).', alt: { code: 'result = int(users["signup_date"].str.startswith("2026-10").sum())', note: 'Через начало строки.' }, skills: ['mask'] },
    { id: 'f-top5', tier: 'fix', answer: 'table', ordered: true, title: 'Пять самых крупных заказов', brief: 'Пять самых крупных заказов ноября: номер, город, сумма — по убыванию.', data: [ORD], need: 'Таблица из 5 строк по убыванию amount.',
      hints: ['sort_values("amount", ascending=False).head(5) или nlargest(5, "amount").'], solution: 'result = orders.nlargest(5, "amount")[["order_id", "city", "amount"]]', explain: 'nlargest — короткий путь к топ-N.', alt: { code: 'result = orders.sort_values("amount", ascending=False).head(5)[["order_id", "city", "amount"]]', note: 'Через сортировку.' }, skills: ['sort'] },
    { id: 'f-not', tier: 'fix', answer: 'number', title: 'Всё, кроме Алматы и Астаны', brief: 'Сколько заказов не из Алматы и не из Астаны? Через отрицание маски <code>~</code>.', data: [ORD], need: 'Число.',
      hints: ['~orders["city"].isin([...]).'], solution: 'result = int((~orders["city"].isin(["Алматы", "Астана"])).sum())', explain: '~ меняет True на False и наоборот — как NOT.', skills: ['isin'] },
    { id: 'a-almaty', tier: 'apply', answer: 'table', title: 'Крупная электроника Алматы', brief: 'Категорийный менеджер: «Покажи доставленные заказы электроники из Алматы дороже 30 000 ₸: номер, дата, сумма».', data: [ORD], need: 'Таблица: order_id, order_date, amount.',
      hints: ['Четыре условия через &, затем loc со списком столбцов.'], solution: 'mask = (orders["city"] == "Алматы") & (orders["category"] == "Электроника") & (orders["status"] == "Доставлен") & (orders["amount"] > 30000)\nresult = orders.loc[mask, ["order_id", "order_date", "amount"]]', explain: 'Длинную маску удобно вынести в переменную.', skills: ['mask'] },
    { id: 'a-abbig', tier: 'apply', answer: 'number', title: 'Крупные покупки в группе B', brief: 'Аналитик эксперимента: «Сколько пользователей группы B купили на сумму больше 30 000 ₸?»', data: [AB], need: 'Число.',
      hints: ['Условия на group и revenue.'], solution: 'result = int(((ab["group"] == "B") & (ab["revenue"] > 30000)).sum())', explain: 'Одна строка — один пользователь, поэтому число строк = число людей.', skills: ['mask'] },
    { id: 'a-bug-and', tier: 'apply', answer: 'number', title: 'Найдите ошибку: «The truth value of a Series is ambiguous»', brief: 'Нужно число доставленных заказов дороже 20 000 ₸. Код коллеги падает с ValueError. Исправьте.', data: [ORD], need: 'Число.',
      start: 'result = int((orders["status"] == "Доставлен" and orders["amount"] > 20000).sum())', hints: ['and работает с одним значением True/False, а здесь целые столбцы.'],
      solution: 'result = int(((orders["status"] == "Доставлен") & (orders["amount"] > 20000)).sum())', explain: 'Для масок — & и |, а не and и or. И каждое условие — в скобках.', skills: ['mask', 'debug'] },
    { id: 'a-bug-paren', tier: 'apply', answer: 'number', title: 'Найдите ошибку: условие без скобок', brief: 'Нужно число отменённых заказов из Астаны. Код коллеги падает с ошибкой. Исправьте.', data: [ORD], need: 'Число.',
      start: 'result = int((orders["city"] == "Астана" & orders["status"] == "Отменён").sum())', hints: ['Что выполняется раньше — & или ==?'],
      solution: 'result = int(((orders["city"] == "Астана") & (orders["status"] == "Отменён")).sum())', explain: '& связывает сильнее, чем ==, и Python пытается сделать "Астана" & orders["status"]. Скобки вокруг каждого условия решают это.', skills: ['mask', 'debug'] },
    { id: 'm-share', tier: 'mix', answer: 'number', title: 'Доля отмен в Астане', brief: 'Какая доля заказов Астаны отменена, % с одним знаком?', data: [ORD], need: 'Число.',
      hints: ['Сначала заказы Астаны, затем среднее маски «отменён» × 100.'], solution: 'ast = orders[orders["city"] == "Астана"]\nresult = round((ast["status"] == "Отменён").mean() * 100, 1)', explain: 'Среднее маски — доля True. Знаменатель — заказы Астаны, а не все.', skills: ['mask', 'share'] },
    { id: 'm-cheap', tier: 'mix', answer: 'table', ordered: true, title: 'Три самых мелких неотменённых заказа книг', brief: 'Три самых мелких неотменённых заказа книг: номер и сумма, по возрастанию.', data: [ORD], need: 'Таблица из 3 строк.',
      hints: ['Фильтр, потом nsmallest(3, "amount").'], solution: 'books = orders[(orders["category"] == "Книги") & (orders["status"] != "Отменён")]\nresult = books.nsmallest(3, "amount")[["order_id", "amount"]]', explain: 'Фильтр + топ-N — частая связка.', skills: ['mask', 'sort'] },
    { id: 'r-vc', tier: 'review', answer: 'text', title: 'Город с наибольшим числом заказов', brief: 'Повторение урока 7.1: какой город встречается в заказах чаще всего?', data: [ORD], need: 'Название города.',
      hints: ['value_counts() сортирует по убыванию — первый индекс и есть ответ.'], solution: 'result = orders["city"].value_counts().index[0]', explain: 'value_counts — быстрый ответ на «кто чаще всего».', alt: { code: 'result = orders["city"].value_counts().idxmax()', note: 'Через idxmax.' }, skills: ['vc'] },
  ],
};
