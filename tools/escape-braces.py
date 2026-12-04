"""Экранирует { } внутри <code class="i">…</code> в разметке уроков (Astro читает скобки как выражения).
Скрипт трогает только текст до <script>. Запуск: python tools/escape-braces.py src/pages/learn/7-9.astro"""
import re, sys
for p in sys.argv[1:]:
    s = open(p, encoding='utf-8').read()
    i = s.index('<script>')
    fm_end = s.index('---', 3) + 3
    head, body, tail = s[:fm_end], s[fm_end:i], s[i:]
    fixed = re.sub(r'<code class="i">[^<]*</code>', lambda m: m.group(0).replace('{', '&#123;').replace('}', '&#125;'), body)
    if fixed != body:
        open(p, 'w', encoding='utf-8').write(head + fixed + tail)
        print('исправлено:', p)
