import type { PyBank } from './types';

const PRICES = 'prices = [39900, 9000, 3100, 4500, 9500, 119000, 4000, 14900]';
const CITIES = 'cities = ["Алматы", "Астана", "Алматы", "Шымкент", "Алматы", "Караганда", "Астана"]';
const ORDER = 'order = {"order_id": 1001, "city": "Алматы", "amount": 48900, "status": "Доставлен"}';
const STOCK = 'stock = {"Алматы": 12, "Астана": 7, "Шымкент": 5, "Караганда": 9}';

export const BANK: PyBank = {
  lesson: '6.4',
  kind: 'py',
  topic: 'Списки и словари',
  intro: 'Данные даны прямо в коде задачи («Дано») — кнопка копирует их вместе с заготовкой. Циклы появятся в уроке 6.6, а здесь хватает встроенных функций: len, sum, max, min, sorted, set, срезы и доступ по ключу. Ответ — в переменной result.',
  tasks: [
    { id: 'w-len', tier: 'warm', answer: 'number', title: 'Сколько цен в списке', brief: 'Посчитайте число элементов списка — <code>len</code>.', data: [], given: PRICES, need: 'Число.',
      hints: ['result = len(prices).'], solution: 'result = len(prices)', explain: 'len работает со списками, строками, словарями.', skills: ['list'] },
    { id: 'w-sum', tier: 'warm', answer: 'number', title: 'Сумма всех цен', brief: 'Сумма элементов списка — <code>sum</code>.', data: [], given: PRICES, need: 'Число.',
      hints: ['sum(prices).'], solution: 'result = sum(prices)', explain: 'sum складывает все числа списка.', skills: ['list'] },
    { id: 'w-get', tier: 'warm', answer: 'number', title: 'Сумма заказа из словаря', brief: 'Достаньте сумму заказа по ключу <code>"amount"</code>.', data: [], given: ORDER, need: 'Число.',
      hints: ['order["amount"].'], solution: 'result = order["amount"]', explain: 'Словарь — пары «ключ — значение»; значение достают по ключу в квадратных скобках.', skills: ['dict'] },
    { id: 'w-index', tier: 'warm', answer: 'text', title: 'Четвёртый город', brief: 'Выведите четвёртый по счёту город списка. Нумерация в Python начинается с 0.', data: [], given: CITIES, need: 'Название города.',
      hints: ['Четвёртый элемент — индекс 3.'], solution: 'result = cities[3]', explain: 'cities[0] — первый, cities[3] — четвёртый.', mistakes: [{ code: 'result = cities[4]', msg: 'Индекс 4 — это пятый элемент: счёт с нуля.' }], skills: ['list'] },
    { id: 'f-top3', tier: 'fix', answer: 'table', ordered: true, title: 'Три самые высокие цены', brief: 'Три самые высокие цены, от большей к меньшей.', data: [], given: PRICES, need: 'Список из трёх чисел по убыванию.',
      hints: ['sorted(…, reverse=True) и срез [:3].'], solution: 'result = sorted(prices, reverse=True)[:3]', explain: 'sorted не меняет исходный список — возвращает новый.', skills: ['list', 'sort'] },
    { id: 'f-avg', tier: 'fix', answer: 'number', title: 'Средняя цена', brief: 'Средняя цена по списку, округлённая до тенге.', data: [], given: PRICES, need: 'Число.',
      hints: ['sum / len, затем round(…).'], solution: 'result = round(sum(prices) / len(prices))', explain: 'Деление / в Python всегда дробное — в отличие от SQL.', skills: ['list'] },
    { id: 'f-unique', tier: 'fix', answer: 'number', title: 'Сколько разных городов', brief: 'Сколько разных городов в списке заказов?', data: [], given: CITIES, need: 'Число.',
      hints: ['set убирает повторы.'], solution: 'result = len(set(cities))', explain: 'Множество хранит каждое значение один раз — как DISTINCT в SQL.', skills: ['set'] },
    { id: 'f-count', tier: 'fix', answer: 'number', title: 'Сколько раз встречается Алматы', brief: 'Сколько заказов из Алматы в списке городов?', data: [], given: CITIES, need: 'Число.',
      hints: ['У списка есть метод count.'], solution: 'result = cities.count("Алматы")', explain: 'count считает вхождения значения.', skills: ['list'] },
    { id: 'f-last', tier: 'fix', answer: 'table', ordered: true, title: 'Последние три цены', brief: 'Три последние цены списка в исходном порядке.', data: [], given: PRICES, need: 'Список из трёх чисел.',
      hints: ['Отрицательный срез: [-3:].'], solution: 'result = prices[-3:]', explain: 'Отрицательные индексы считаются с конца.', skills: ['list'] },
    { id: 'f-stock', tier: 'fix', answer: 'number', title: 'Всего товара на складах', brief: 'Сложите остатки всех складов.', data: [], given: STOCK, need: 'Число.',
      hints: ['stock.values() — все значения словаря.'], solution: 'result = sum(stock.values())', explain: 'keys() — ключи, values() — значения, items() — пары.', skills: ['dict'] },
    { id: 'a-maxcity', tier: 'apply', answer: 'text', title: 'Где больше всего товара', brief: 'Логистика: «На каком складе больше всего товара?»', data: [], given: STOCK, need: 'Название города.',
      hints: ['max умеет искать ключ с наибольшим значением: аргумент key.', 'max(stock, key=stock.get).'], solution: 'result = max(stock, key=stock.get)', explain: 'max по словарю перебирает ключи; key=stock.get сравнивает их по значениям.', alt: { code: 'result = sorted(stock.items(), key=lambda kv: kv[1])[-1][0]', note: 'Через сортировку пар.' }, skills: ['dict'] },
    { id: 'a-discount', tier: 'apply', answer: 'number', title: 'Сумма заказа со скидкой', brief: 'Маркетинг: «Сколько заплатит клиент за заказ из словаря при скидке 10%?» До тенге.', data: [], given: ORDER, need: 'Число.',
      hints: ['Возьмите сумму по ключу и умножьте на 0.9.'], solution: 'result = round(order["amount"] * 0.9)', explain: 'Значение словаря — обычное число, с ним работает любая арифметика.', skills: ['dict'] },
    { id: 'a-range', tier: 'apply', answer: 'number', title: 'Разброс цен', brief: 'Закупки: «Насколько самая дорогая позиция дороже самой дешёвой?»', data: [], given: PRICES, need: 'Число — разница.',
      hints: ['max − min.'], solution: 'result = max(prices) - min(prices)', explain: 'Размах — простейшая мера разброса (урок 5.3).', skills: ['list'] },
    { id: 'a-bug', tier: 'apply', answer: 'number', title: 'Найдите ошибку: «KeyError: астана»', brief: 'Нужен остаток склада в Астане, но код коллеги падает с ошибкой KeyError. Исправьте.', data: [], given: STOCK, need: 'Остаток — число.',
      start: 'result = stock["астана"]', hints: ['Сравните написание ключа в словаре и в коде.'], solution: 'result = stock["Астана"]', explain: 'Ключи словаря различают заглавные и строчные буквы. KeyError — «такого ключа нет».', skills: ['dict', 'debug'] },
    { id: 'm-newcity', tier: 'mix', answer: 'number', title: 'Добавить склад и пересчитать', brief: 'Открылся склад в Павлодаре с остатком 6. Добавьте его в словарь и посчитайте общий остаток.', data: [], given: STOCK, need: 'Число.',
      hints: ['Новый ключ добавляется присваиванием: stock["Павлодар"] = 6.'], solution: 'stock["Павлодар"] = 6\nresult = sum(stock.values())', explain: 'Присваивание по новому ключу добавляет пару, по существующему — заменяет значение.', skills: ['dict'] },
    { id: 'm-share', tier: 'mix', answer: 'number', title: 'Доля Алматы в заказах', brief: 'Какая доля заказов списка — из Алматы, в процентах с одним знаком?', data: [], given: CITIES, need: 'Число.',
      hints: ['count и len, затем × 100 и round(…, 1).'], solution: 'result = round(cities.count("Алматы") / len(cities) * 100, 1)', explain: '3 из 7 — 42,9%.', skills: ['list'] },
  ],
};
