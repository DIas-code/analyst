"""
Проверка Python-примеров на файлах опубликованного сайта (как у ученика в Colab).

Скачивает все учебные файлы с BASE/files/ в пустую временную папку, заново выполняет каждый пример
из src/data/py-snippets.txt и сравнивает вывод с тем, что показывает сайт (src/data/py.json).
Отчёт: docs/py-check.md.

Запуск: python tools/py-verify-live.py [BASE]
"""
import json, os, shutil, sys, tempfile, urllib.request, datetime, platform
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(ROOT / 'tools'))
import importlib.util
spec = importlib.util.spec_from_file_location('pyrun', ROOT / 'tools' / 'py-run.py')
pyrun = importlib.util.module_from_spec(spec); spec.loader.exec_module(pyrun)

BASE = (sys.argv[1] if len(sys.argv) > 1 else 'https://data-analytics-course-theta.vercel.app').rstrip('/')
LABEL = {"ok": "совпал", "time": "замер времени — другое число, ожидаемо", "diff": "**различается**"}
NAMES = sorted(p.name for p in (ROOT / 'tools' / 'py-files').iterdir())


def main():
    import pandas
    shown = json.loads((ROOT / 'src' / 'data' / 'py.json').read_text(encoding='utf-8'))
    work = Path(tempfile.mkdtemp())
    for n in NAMES:
        urllib.request.urlretrieve(f'{BASE}/files/{n}', work / n)
    old = os.getcwd(); os.chdir(work)
    rows, same = [], 0
    try:
        for b in pyrun.parse():
            out, err = pyrun.run(b['code'], b['display'])
            ref = shown.get(b['id'], {})
            ok = out == ref.get('out') and bool(err) == bool(ref.get('error'))
            timing = 'timing' in b['id']   # замер времени: число меняется от запуска к запуску — это ожидаемо
            same += ok or timing
            rows.append((b['id'], 'ok' if ok else 'time' if timing else 'diff', '' if ok else (out.splitlines() or [''])[0][:120]))
    finally:
        os.chdir(old); shutil.rmtree(work, ignore_errors=True)
    lines = [
        '# Проверка Python-примеров на файлах опубликованного сайта', '',
        f'*Сгенерировано `tools/py-verify-live.py` {datetime.date.today().isoformat()}. Python {platform.python_version()}, pandas {pandas.__version__}.*', '',
        f'Файлы скачаны с `{BASE}/files/` ({len(NAMES)} шт.) в пустую папку; каждый пример выполнен заново и сравнён с выводом, который показывает сайт.', '',
        f'Примеров: **{len(rows)}** · вывод совпал: **{same}** · различается: **{len(rows) - same}**; замеры времени, которые меняются от запуска: {sum(1 for r in rows if r[1] == "time")}.', '',
        'Ограничение: это проверка на локальном Python, а не в самом Colab — версии библиотек в Colab могут отличаться.', '',
        '| Пример | Результат | Первая строка нового вывода |', '|---|---|---|',
        *[f'| {i} | {LABEL[st]} | {d.replace("|", "/")} |' for i, st, d in rows],
    ]
    (ROOT / 'docs' / 'py-check.md').write_text('\n'.join(lines) + '\n', encoding='utf-8')
    print(lines[6])
    for i, st, d in rows:
        if st != 'ok': print(st.upper(), i, d)


if __name__ == '__main__':
    main()
