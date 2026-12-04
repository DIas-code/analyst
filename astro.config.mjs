import { defineConfig } from 'astro/config';

export default defineConfig({
  trailingSlash: 'always',
  // не сжимать пробелы в разметке: в эталонном уроке WHERE переносы строк в блоке кода значимы
  compressHTML: false,
  build: { format: 'directory' },
  devToolbar: { enabled: false },
});
