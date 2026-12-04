"""
Выполняет задачи pandas из банков практики по-настоящему (вызывается из tools/practice-check.mjs).

Для каждой задачи: заготовка подключения данных (как у ученика, но файлы — локальные копии сайта из tools/py-files),
затем код решения; ответ — переменная result, напечатанная функцией show() — той же, что ученик вставляет у себя.
Возвращает JSON: ожидаемый вывод show(), совпадение альтернативы, выводы типичных ошибок.
"""
import contextlib, io, json, os, shutil, sys, tempfile, warnings
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
FILES = ROOT / 'tools' / 'py-files'
SHOW = (ROOT / 'src' / 'data' / 'practice' / 'show.py').read_text(encoding='utf-8')
warnings.filterwarnings('ignore')


def run(data, code):
    """Выполнить код задачи; вернуть (вывод show(result), ошибка)."""
    ns = {}
    setup = 'import pandas as pd\nBASE = ""\n' + SHOW + '\n' + '\n'.join(f'{v} = pd.read_csv(BASE + "{f}")' for v, f in data)
    buf = io.StringIO()
    try:
        with contextlib.redirect_stdout(buf):
            exec(setup, ns)
            exec(code, ns)
            if 'result' not in ns:
                return None, 'нет переменной result'
            ns['show'](ns['result'])
    except Exception as e:  # noqa: BLE001
        return None, f'{type(e).__name__}: {e}'
    return buf.getvalue().strip(), None


def main():
    jobs = json.loads(Path(sys.argv[1]).read_text(encoding='utf-8'))
    work = Path(tempfile.mkdtemp())
    for f in FILES.iterdir():
        shutil.copy(f, work / f.name)
    old = os.getcwd(); os.chdir(work)
    out = {}
    try:
        for j in jobs:
            res, err = run(j['data'], j['solution'])
            r = {'error': err, 'out': res}
            if j.get('alt'):
                a, aerr = run(j['data'], j['alt'])
                r['alt_out'], r['alt_error'] = a, aerr
            r['mistakes'] = []
            for m in j.get('mistakes', []):
                mo, merr = run(j['data'], m)
                r['mistakes'].append({'out': mo, 'error': merr})
            if j.get('start'):
                so, serr = run(j['data'], j['start'])
                r['start_out'], r['start_error'] = so, serr
            out[j['key']] = r
    finally:
        os.chdir(old); shutil.rmtree(work, ignore_errors=True)
    sys.stdout.write(json.dumps(out, ensure_ascii=False))


if __name__ == '__main__':
    main()
