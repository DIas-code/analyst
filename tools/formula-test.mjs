// Быстрая проверка вычислителя формул на краевых случаях.
import { evaluate, shiftFormula, cycleRef, inferFmt } from '../src/lib/formula.ts';
const cells = { 'A5': 'P02', 'A6': 'P05', 'A7': 'P01', 'B5': 'Чехол', 'B6': 'Худи', 'B7': 'Наушники', 'C5': 9000, 'C6': 9500, 'C7': 39900, 'A8': 'P05 ', 'F1': 'Алматы', 'F2': 'Астана', 'F3': 'Алматы', 'F4': 'астана', 'G1': 100, 'G2': 200, 'G3': 300, 'G4': 400, 'H1': 'Доставлен', 'H2': 'Отменён', 'H3': 'Доставлен', 'H4': 'Доставлен', 'I1': 250, 'A1': 10, 'A2': 20, 'A3': 'текст', 'B1': 0, 'C1': null, 'D1': '  алматы  ', 'D2': 'ELEC-0042-KZ', 'D3': 'olga.n@example.com', 'E1': 46328, 'E2': 46356, 'D4': '+7 701 555 01 12' };
const ctx = { rows: 10, cols: 10, hidden: (r) => r === 1, cell: (r, c) => cells[String.fromCharCode(65 + c) + (r + 1)] ?? null };
const T = [
  ['A1+A2*2', 50], ['(A1+A2)*2', 60], ['SUM(A1:A3)', 30], ['СУММ(A1:A3)', 30], ['A1/B1', '#DIV/0!'], ['A3+1', '#VALUE!'],
  ['FOO(A1)', '#NAME?'], ['SUBTOTAL(9;A1:A3)', 10], ['SUBTOTAL(109,A1:A3)', 10], ['AVERAGE(A1:A2)', 15], ['ROUND(10/3;2)', 3.33],
  ['A1+', '#ERROR!'], ['10%*A1', 1], ['-A1^2', 100], ['COUNTA(A1:A5)', 4], ['A1&" шт."', '10 шт.'], ['Z99', '#REF!'], ['привет', '#NAME?'],
  ['IF(A1>5;"да";"нет")', 'да'], ['IF(A1>50;"да";"нет")', 'нет'], ['IF(A1>50;"да")', false], ['IF(A1>5;1/B1;0)', '#DIV/0!'], ['IF(A1>50;1/B1;0)', 0],
  ['AND(A1>5;A2>15)', true], ['AND(A1>5;A2>25)', false], ['OR(A1>50;A2>15)', true], ['NOT(A1>5)', false],
  ['IFS(A1<5;"мало";A1<15;"средне";TRUE;"много")', 'средне'], ['IFS(A1>100;"x")', '#N/A'], ['ЕСЛИ(И(A1>5;A2>5);"оба";"нет")', 'оба'],
  ['A3="ТЕКСТ"', true],
  ['PROPER(TRIM(D1))', 'Алматы'], ['LEFT(D2;4)', 'ELEC'], ['VALUE(MID(D2;6;4))', 42], ['MID(D3;FIND("@";D3)+1;100)', 'example.com'], ['MID(D4;4;3)', '701'],
  ['LEN(TRIM(D1))', 6], ['FIND("x";D2)', '#VALUE!'], ['UPPER(D1)', '  АЛМАТЫ  '], ['SUBSTITUTE(D4;" ";"")', '+77015550112'],
  ['YEAR(E1)', 2026], ['MONTH(E1)', 11], ['DAY(E1)', 2], ['WEEKDAY(E1;2)', 1], ['EOMONTH(E1;0)-E1', 28], ['TEXT(E1;"yyyy-mm")', '2026-11'], ['TEXT(E1;"dddd")', 'понедельник'],
  ['TEXT(E1;"mmmm")', 'ноябрь'], ['DATE(2026;11;30)=EOMONTH(E1;0)', true], ['E2-E1', 28], ['TEXT(1234,5;"0,00")', '#ERROR!'], ['ГОД(E1)', 2026],
  ['XLOOKUP("P05";A5:A7;B5:B7)', 'Худи'], ['XLOOKUP("p01";A5:A7;C5:C7)', 39900], ['XLOOKUP("P99";A5:A7;B5:B7)', '#N/A'], ['XLOOKUP("P99";A5:A7;B5:B7;"нет")', 'нет'],
  ['VLOOKUP("P05";A5:C7;2;FALSE)', 'Худи'], ['VLOOKUP("P05";A5:C7;4;FALSE)', '#REF!'], ['VLOOKUP("P02";A5:C7;3;FALSE)', 9000], ['VLOOKUP(A8;A5:C7;2;FALSE)', '#N/A'],
  ['INDEX(B5:B7;MATCH("P01";A5:A7;0))', 'Наушники'], ['IFERROR(VLOOKUP("P99";A5:C7;2;FALSE);"—")', '—'], ['ВПР("P02";A5:C7;2;ЛОЖЬ)', 'Чехол'], ['XLOOKUP("P05";A5:A7;B5:B6)', '#VALUE!'],
  ['COUNTIF(F1:F4;"Астана")', 2], ['COUNTIF(G1:G4;">150")', 3], ['COUNTIF(G1:G4;">"&I1)', 2], ['COUNTIF(F1:F4;"Ал*")', 2], ['SUMIF(F1:F4;"Алматы";G1:G4)', 400],
  ['SUMIFS(G1:G4;F1:F4;"Астана";H1:H4;"<>Отменён")', 400], ['COUNTIFS(F1:F4;"Алматы";H1:H4;"Доставлен")', 2], ['AVERAGEIFS(G1:G4;F1:F4;"Алматы")', 200],
  ['AVERAGEIF(F1:F4;"Шымкент";G1:G4)', '#DIV/0!'], ['SUMIFS(G1:G4;F1:F3;"Астана")', '#VALUE!'], ['СУММЕСЛИМН(G1:G4;F1:F4;"астана")', 600], ['SUMIFS(G1:G4;"Астана";F1:F4)', '#VALUE!'], ['YEAR(A3)', '#VALUE!'], ['A1="10"', false], ['IF(A3;1;0)', '#VALUE!'], ['C1=""', true],
];
let bad = 0;
for (const [f, exp] of T) { const v = evaluate(f, ctx); const got = v && typeof v === 'object' ? v.err : v; if (got !== exp) { bad++; console.log('FAIL', f, got, 'expected', exp); } }
const sh = [['D2*$G$1', 1, 0, 'D3*$G$1'], ['E2/E12', 1, 0, 'E3/E13'], ['E2/E$12', 2, 0, 'E4/E$12'], ['SUM(B2:B5)', 1, 0, 'SUM(B3:B6)'], ['$A1+B$1', 3, 0, '$A4+B$1']];
for (const [f, dr, dc, exp] of sh) { const g = shiftFormula(f, dr, dc); if (g !== exp) { bad++; console.log('SHIFT FAIL', f, g, exp); } }
const c1 = cycleRef('=D2*G1', 6); if (c1.text !== '=D2*$G$1') { bad++; console.log('F4 FAIL', c1); }
const F = (f) => inferFmt(f, (a) => ({ B2: 'cur', C2: 'auto', E1: 'date', E2: 'date', C12: 'cur' })[a.replace(/\$/g, '')] ?? 'auto');
for (const [f, exp] of [['B2*C2', 'cur'], ['C12/C12', 'auto'], ['B2/C12', 'auto'], ['E2-E1', 'auto'], ['EOMONTH(E1;0)', 'date'], ['E1+7', 'date'], ['SUM(B2:B9)', 'cur'], ['YEAR(E1)', 'auto'], ['IF(B2>1;B2;0)', 'cur']]) { if (F(f) !== exp) { bad++; console.log('FMT FAIL', f, F(f), exp); } }
console.log(bad ? `${bad} failures` : `all ${T.length + sh.length + 1} passed`);
