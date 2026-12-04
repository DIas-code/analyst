#!/usr/bin/env bash
# Полная регрессия: все сохранённые автотесты уроков на опубликованном сайте.
# Запуск: bash tools/regress.sh  (BASE можно переопределить)
cd "$(dirname "$0")/.."
export BASE="${BASE:-https://data-analytics-course-theta.vercel.app}"
LOG=docs/regress-last.txt
: > "$LOG"
PY=$(node -e "const s=require('fs').readFileSync('tools/test-py-spec.mjs','utf8');console.log([...s.matchAll(/^  '(\d+\.\d+)':/gm)].map(m=>m[1]).join(' '))")
SQ=$(node -e "const s=require('fs').readFileSync('tools/test-sql-lessons.mjs','utf8');console.log([...s.matchAll(/^  '(\d+\.\d+)':/gm)].map(m=>m[1]).join(' '))")
node tools/test-py.mjs $PY >> "$LOG" 2>&1
node tools/test-sql-lessons.mjs $SQ >> "$LOG" 2>&1
for t in tools/test-[0-9]*.mjs tools/kbd-*.mjs tools/e2e.mjs; do echo "## $t" >> "$LOG"; node "$t" >> "$LOG" 2>&1; done
echo "OK: $(grep -c '^OK' "$LOG") · FAIL: $(grep -c '^FAIL' "$LOG")"
grep '^FAIL' "$LOG" | head -30
