/** Реестр банков практики: номер урока → банк. Новый банк — новый файл и одна строка здесь. */
import type { SqlBank, PyBank } from './types';
import { BANK as SQL_3_10 } from './sql-3-10';
import { BANK as PY_7_4 } from './py-7-4';

export const BANKS: (SqlBank | PyBank)[] = [SQL_3_10, PY_7_4];
export const bankByLesson = new Map(BANKS.map((b) => [b.lesson, b]));
export const practiceHref = (lesson: string) => `/practice/${lesson.replace('.', '-')}/`;
