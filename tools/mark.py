"""Отметить урок готовым в curriculum.md: python tools/mark.py 6.1 "описание практики" """
import sys
from pathlib import Path
p = Path(__file__).resolve().parent.parent / 'curriculum.md'
lid, practice = sys.argv[1], sys.argv[2].replace('|', '/')  # «|» разрезал бы строку таблицы
s = p.read_text(encoding='utf-8')
i = s.index(f'| {lid} |'); j = s.index('\n', i)
cells = [c.strip() for c in s[i:j].strip('|').split('|')]
cells[4] = practice; cells[6] = 'готов'
p.write_text(s[:i] + '| ' + ' | '.join(cells) + ' |' + s[j:], encoding='utf-8')
print('готов:', lid)
