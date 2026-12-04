// Копирует учебные файлы из сборки (dist/files) в tools/py-files — их читают примеры при запуске tools/py-run.py.
import { cpSync, mkdirSync, readdirSync } from 'node:fs';
mkdirSync('tools/py-files', { recursive: true });
for (const f of readdirSync('dist/files')) cpSync(`dist/files/${f}`, `tools/py-files/${f}`);
console.log('скопировано:', readdirSync('tools/py-files').join(', '));
