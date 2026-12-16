// Урок D6: допущения, модель трёх сценариев с разборами, безубыточность, чувствительность, урок пройден, Tab, телефон.
import { lesson } from './lt.mjs';
const t = await lesson('d6');
const { p } = t;

await t.cls('cls', ['in', 'in', 'calc', 'in', 'calc', 'calc', 'calc'], ['in', 'in', 'calc', 'in', 'calc', 'calc', 'in'], 'ш1 допущения');

const at = (r, c) => `#grid td[data-r="${r}"][data-c="${c}"]`;
const put = async (r, c, f) => { await p.click(at(r, c)); await t.K('Delete'); await t.type(f); await t.K('Enter'); };
const fill = async () => { await p.click(at(1, 6)); await p.keyboard.down('Shift'); await t.K('ArrowDown', 2); await t.K('ArrowRight', 2); await p.keyboard.up('Shift'); await p.click('#fill'); };
await put(1, 6, '=B2*25000'); await put(1, 7, '=G2*D2'); await put(1, 8, '=H2-F2');
t.ok('ш2: вбитая константа → разбор', (await t.check('ex2')).includes('вбито число'), await t.txt('#ex2 .out'));
await put(1, 6, '=B2*C2'); await fill();
t.ok('ш2: валовая маржа → разбор', (await t.check('ex2')).includes('валовая маржа'), await t.txt('#ex2 .out'));
await put(1, 7, '=G2*D2-E2'); await fill();
t.ok('ш2: расходы не на заказ → разбор', (await t.check('ex2')).includes('на один заказ'), await t.txt('#ex2 .out'));
await put(1, 7, '=G2*D2-B2*E2'); await fill();
const o = await t.check('ex2'); t.ok('ш2: верно, базовый 130 000', o.includes('Верно') && t.num(o.match(/базовый ([\d\s ]+) ₸/)?.[1] ?? '') === 130000, o);

t.ok('ш3: валовая → разбор', (await t.answer('n3', 112)).includes('10 800'));
t.ok('ш3: вниз → разбор', (await t.answer('n3', 171)).includes('вверх'));
t.ok('ш3: 172 верно', (await t.answer('n3', 172)).includes('Верно'));
t.ok('ш4: прибыль ×1,05 → разбор', (await t.answer('n41', 136500)).includes('пересчитайте'));
t.ok('ш4: чек +5% совпало', (await t.answer('n41', 232600)).includes('совпало'));
t.ok('ш4: заказы +5% совпало', (await t.answer('n42', 196500)).includes('совпало'));
t.ok('ш4: вывод про чек', (await t.txt('#after4')).includes('Чек важнее'));
await t.quiz();
await t.tab(['cls', 'fill', 'showF', 'grid', 'ex2', 'n3', 'n41', 'n42', 'quiz']);
await t.done();
