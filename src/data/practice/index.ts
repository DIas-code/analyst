/** Реестр банков практики: номер урока → банк. Новый банк — новый файл и одна строка здесь. */
import type { SqlBank, PyBank } from './types';
import { BANK as SQL_3_1 } from './sql-3-1';
import { BANK as SQL_3_3 } from './sql-3-3';
import { BANK as SQL_3_4 } from './sql-3-4';
import { BANK as SQL_3_5 } from './sql-3-5';
import { BANK as SQL_3_6 } from './sql-3-6';
import { BANK as SQL_3_7 } from './sql-3-7';
import { BANK as SQL_3_8 } from './sql-3-8';
import { BANK as SQL_3_9 } from './sql-3-9';
import { BANK as SQL_3_10 } from './sql-3-10';
import { BANK as SQL_3_11 } from './sql-3-11';
import { BANK as SQL_3_12 } from './sql-3-12';
import { BANK as SQL_4_1 } from './sql-4-1';
import { BANK as SQL_4_2 } from './sql-4-2';
import { BANK as SQL_4_3 } from './sql-4-3';
import { BANK as SQL_4_4 } from './sql-4-4';
import { BANK as SQL_4_5 } from './sql-4-5';
import { BANK as SQL_4_6 } from './sql-4-6';
import { BANK as SQL_4_7 } from './sql-4-7';
import { BANK as SQL_4_8 } from './sql-4-8';
import { BANK as SQL_4_9 } from './sql-4-9';
import { BANK as PY_6_4 } from './py-6-4';
import { BANK as PY_6_6 } from './py-6-6';
import { BANK as PY_7_4 } from './py-7-4';

export const BANKS: (SqlBank | PyBank)[] = [SQL_3_1, SQL_3_3, SQL_3_4, SQL_3_5, SQL_3_6, SQL_3_7, SQL_3_8, SQL_3_9, SQL_3_10, SQL_3_11, SQL_3_12, SQL_4_1, SQL_4_2, SQL_4_3, SQL_4_4, SQL_4_5, SQL_4_6, SQL_4_7, SQL_4_8, SQL_4_9, PY_6_4, PY_6_6, PY_7_4];
export const bankByLesson = new Map(BANKS.map((b) => [b.lesson, b]));
export const practiceHref = (lesson: string) => `/practice/${lesson.replace('.', '-')}/`;
