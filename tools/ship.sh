#!/usr/bin/env bash
# Проверка типов → сборка → публикация. Публикует только если сборка прошла.
cd "$(dirname "$0")/.."
LOG="${TMPDIR:-/tmp}/astro-build.log"
python tools/escape-braces.py src/pages/learn/*.astro
if ! npx astro check 2>&1 | grep -q "^- 0 errors"; then npx astro check 2>&1 | grep -B2 -A4 "error" | head -30; echo "ОШИБКИ ТИПОВ — не публикую"; exit 1; fi
if ! npx astro build > "$LOG" 2>&1; then grep -vE "WARN|eval|Help:|│" "$LOG" | tail -15; echo "СБОРКА НЕ ПРОШЛА — не публикую"; exit 1; fi
grep -E "page\(s\) built" "$LOG"
timeout 400 npx vercel deploy --prod --yes 2>&1 | grep -E "^\s+Production" | head -1
