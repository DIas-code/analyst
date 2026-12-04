// Хук загрузчика Node: разрешает импорты без расширения ('../lib/stats') как .ts-файлы,
// чтобы скрипты в tools/ могли импортировать данные сайта (src/data/*.ts).
// Запуск: node --experimental-strip-types --import ./tools/ts-hook.mjs script.mjs
import { register } from 'node:module';
register('data:text/javascript,' + encodeURIComponent(`
import { existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
export async function resolve(spec, ctx, next) {
  if ((spec.startsWith('.') || spec.startsWith('/')) && !/\\.[cm]?[jt]s$/.test(spec) && ctx.parentURL) {
    const url = new URL(spec + '.ts', ctx.parentURL);
    if (existsSync(fileURLToPath(url))) return next(url.href, ctx);
  }
  return next(spec, ctx);
}`));
