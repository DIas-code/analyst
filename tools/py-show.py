"""Показать настоящие выводы примеров: python tools/py-show.py 6.2"""
import json, sys
from pathlib import Path
sys.stdout.reconfigure(encoding='utf-8')
d = json.loads((Path(__file__).resolve().parent.parent / 'src/data/py.json').read_text(encoding='utf-8'))
for k, v in d.items():
    if k.startswith(sys.argv[1] if len(sys.argv) > 1 else ''):
        print(f'--- {k}{" (ошибка)" if v.get("error") else ""}\n{v["out"]}')
