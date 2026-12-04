// Минимальное описание sql.js — только то, что используют уроки.
declare module 'sql.js' {
  interface QueryExecResult { columns: string[]; values: (string | number | null)[][] }
  interface Statement { run(params?: unknown[]): void; getColumnNames(): string[]; free(): void }
  interface Database { run(sql: string): void; exec(sql: string): QueryExecResult[]; prepare(sql: string): Statement; create_function(name: string, fn: (...a: any[]) => unknown): void }
  interface SqlJsStatic { Database: new () => Database }
  export default function initSqlJs(cfg?: { locateFile?: (f: string) => string }): Promise<SqlJsStatic>;
}
