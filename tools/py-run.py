"""
Выполняет примеры Python из src/data/py-snippets.txt и записывает их НАСТОЯЩИЙ вывод
в src/data/py.json. Сайт показывает только то, что сюда записал этот скрипт.

Формат файла примеров:
    ### id: 6.1-hello
    print("Привет")
    ### id: 6.1-last | display        <- как в Jupyter: показать значение последнего выражения
    2 + 3

Запуск: python tools/py-run.py   (перед сборкой, если примеры менялись)
"""
import ast, contextlib, io, json, linecache, os, shutil, sys, tempfile, traceback
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
SRC = ROOT / 'src' / 'data' / 'py-snippets.txt'
OUT = ROOT / 'src' / 'data' / 'py.json'
FILES = ROOT / 'tools' / 'py-files'   # файлы, которые примеры читают (CSV, JSON)


def parse():
    blocks, cur = [], None
    for line in SRC.read_text(encoding='utf-8').splitlines():
        if line.startswith('### id:'):
            head = line[len('### id:'):].strip()
            sid, _, flags = head.partition('|')
            cur = {'id': sid.strip(), 'display': 'display' in flags, 'lines': []}
            blocks.append(cur)
        elif cur is not None:
            cur['lines'].append(line)
    for b in blocks:
        while b['lines'] and not b['lines'][-1].strip():
            b['lines'].pop()
        b['code'] = '\n'.join(b['lines'])
    return blocks


def run(code, display):
    name = '<ячейка>'
    linecache.cache[name] = (len(code), None, [l + '\n' for l in code.split('\n')], name)
    buf, err = io.StringIO(), False
    ns = {'__name__': '__main__'}
    if 'pandas' in code:
        # широкий вывод таблиц, как в Colab: столбцы не переносятся на новые строки
        exec('import pandas as _pd; _pd.set_option("display.width", 120); _pd.set_option("display.max_columns", 20)', ns)
    with contextlib.redirect_stdout(buf):
        try:
            tree = ast.parse(code, name)
            last = None
            if display and tree.body and isinstance(tree.body[-1], ast.Expr):
                last = ast.Expression(tree.body.pop().value)
            exec(compile(tree, name, 'exec'), ns)
            if last is not None:
                v = eval(compile(last, name, 'eval'), ns)
                if v is not None:
                    print(repr(v))
        except Exception as e:  # noqa: BLE001 — показываем ошибку так, как её увидит ученик
            err = True
            tb = traceback.TracebackException.from_exception(e)
            tb.stack = traceback.StackSummary.from_list([f for f in tb.stack if f.filename == name])
            print(''.join(tb.format()).rstrip())
    return buf.getvalue().rstrip('\n'), err


def main():
    work = Path(tempfile.mkdtemp())
    if FILES.exists():
        for f in FILES.iterdir():
            shutil.copy(f, work / f.name)
    old = os.getcwd(); os.chdir(work)
    res = {}
    try:
        for b in parse():
            out, err = run(b['code'], b['display'])
            res[b['id']] = {'code': b['code'], 'out': out, **({'error': True} if err else {})}
    finally:
        os.chdir(old); shutil.rmtree(work, ignore_errors=True)
    OUT.write_text(json.dumps(res, ensure_ascii=False, indent=1), encoding='utf-8')
    print(f'{len(res)} примеров, ошибок намеренно: {sum(1 for r in res.values() if r.get("error"))}')


if __name__ == '__main__':
    main()
