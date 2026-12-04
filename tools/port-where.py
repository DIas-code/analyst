# Перенос эталонного урока where-lesson.html в сайт как урок 3.2.
# Разметка, стили и логика берутся из оригинала без упрощений; меняются только точки интеграции,
# каждая — через проверяемую замену (assert), чтобы при изменении оригинала скрипт не сработал молча.
# Запуск: python tools/port-where.py
import re, pathlib

root = pathlib.Path(__file__).resolve().parent.parent
src = (root / 'where-lesson.html').read_text(encoding='utf-8')
style = re.search(r'<style>(.*?)</style>', src, re.S).group(1)
body = re.search(r'<body>(.*?)<script>', src, re.S).group(1)
script = re.search(r'<script>\n\{(.*)\n\}\n</script>', src, re.S).group(1)

def rep(text, old, new, count=1):
    assert old in text, f'не найдено: {old[:70]}'
    return text.replace(old, new, count)

# --- разметка ---
body = rep(body, '<p class="ctx">Аналитика данных с нуля · Основы SQL</p>',
           '<p class="ctx"><a href="/course/">Карта курса</a> · <a href="/section/3/">Раздел 3. Основы SQL</a> · Урок 3.2</p>')
body = rep(body, '<p class="intro">Ошибка — это нормально: место ошибки подчеркнётся, а под редактором появится объяснение.</p>',
           '<p class="intro">Ошибка — это нормально: место ошибки подчеркнётся, а под редактором появится объяснение.</p>\n'
           '  <p class="note" id="dbState" aria-live="polite">Запросы выполняет настоящая база данных SQLite прямо в браузере. Загружается…</p>')
body += '''
<section class="band zone" id="end32">
 <div class="wrap">
  <p class="kick">Дальше по маршруту</p>
  <p class="intro" style="margin-top:0">Следующий урок 3.3 «Несколько условий: AND, OR, NOT и скобки» пока запланирован. <a href="/course/">Карта курса</a> · <a href="/progress/">Прогресс</a></p>
 </div>
</section>'''

# --- логика ---
js = script
# 1. прогресс: цели сохраняются, выполненные ранее шаги остаются выполненными
js = rep(js, "function goal(n,cur,total){\n const g=$('g'+n),ok=cur>=total;",
         "function goal(n,cur,total){\n const g=$('g'+n),ok=cur>=total||SAVED.has(n);\n if(ok){P.markStep('3.2',n);SAVED.add(n)}")
js = rep(js, " $('pct').innerHTML=`<b>${done.size}</b><span> из 5 шагов</span>`;\n}",
         " $('pct').innerHTML=`<b>${done.size}</b><span> из 5 шагов</span>`;\n if(done.size===5)P.markPassed('3.2');\n}")
js = rep(js, 'const done=new Set();', "const done=new Set();\nconst SAVED=new Set(P.steps('3.2'));")
# место, где остановились
js = rep(js, "const io=new IntersectionObserver(es=>{es.forEach(e=>{if(e.isIntersecting){",
         "const io=new IntersectionObserver(es=>{es.forEach(e=>{if(e.isIntersecting){P.setLast('3.2',+e.target.id.slice(1));")
# 2. выполнение настоящей базой: учебный разборщик остаётся для понятных ошибок
js = rep(js, "function exec(){\n const t=TASKS[cur],s=TS[cur],src=$('code').value;s.code=src;\n let r;\n try{r=run(src)}catch(err){if(!err.sqlErr)throw err;s.tries++;s.at=err.at;paintCode();\n  show(`<div class=\"msg m-bad appear\"><h4>Ошибка: ${err.t}</h4><p>${err.m}</p></div>`,'e-bad');drawAtt();return}\n s.at=null;paintCode();",
         """async function exec(){
 const t=TASKS[cur],s=TS[cur],src=$('code').value;s.code=src;
 let r,perr=null;
 try{r=run(src)}catch(err){if(!err.sqlErr)throw err;perr=err}
 const real=await runSql(src,'where');
 const dbErr='message' in real;
 if(perr&&!dbErr){ // запрос корректен для базы, но выходит за рамки урока (ORDER BY, IN, LIMIT…)
  const want=await runSql(t.sol,'where');
  const cmp=sameResult(real,want);
  s.at=null;paintCode();
  const n=real.rows.length,tbl=`<div class="tw"><div class="tcap"><span class="mono">Результат</span><span class="c"><b>${n}</b> ${rowsWord(n)} × ${real.columns.length}</span></div><div class="scroll">${table(real.rows.map(v=>Object.fromEntries(real.columns.map((c,i)=>[c,v[i]]))),{cols:real.columns.filter(c=>CT[c])})}</div></div>`;
  if(cmp.ok){s.ok=true;drawTabs();goal(4,TS.filter(x=>x.ok).length,2);
   const other=TS.findIndex(x=>!x.ok);
   const nx=other>=0?`<button class="next" data-task="${other}">Следующее задание →</button>`:`<button class="next ready" data-go="s5">Перейти к проверке →</button>`;
   show(`<div class="msg m-ok appear"><h4>Верно</h4><p>Запрос использует конструкции из следующих уроков, и база выполнила его правильно. ${t.ok}</p><div class="mbtns">${nx}<button class="ghost" data-retry="1">Решить заново</button></div></div>${tbl}`,'e-ok');drawAtt();return}
  s.tries++;
  show(`<div class="msg m-wn appear"><h4>Запрос сработал, но результат не тот</h4><p>Запрос выходит за рамки этого урока, база его выполнила. Сравните результат с заданием: ${t.need.toLowerCase()}.</p></div>${tbl}`,'e-wn');drawAtt();return}
 if(perr){s.tries++;s.at=perr.at;paintCode();
  show(`<div class="msg m-bad appear"><h4>Ошибка: ${perr.t}</h4><p>${perr.m}</p>${dbErr&&real.original?`<p class="dbmsg">Сообщение базы данных: <code>${esc(real.original)}</code></p>`:''}</div>`,'e-bad');drawAtt();return}
 if(dbErr){s.tries++;show(`<div class="msg m-bad appear"><h4>Ошибка базы данных</h4><p>${real.message}</p><p class="dbmsg"><code>${esc(real.original)}</code></p></div>`,'e-bad');drawAtt();return}
 if(real.rows.length!==r.rows.length)console.warn('Расхождение учебного разборщика и базы:',real.rows.length,r.rows.length);
 s.at=null;paintCode();""")
# 3. запуск с клавиатуры и кнопки — асинхронный exec
js = rep(js, "$('run').addEventListener('click',exec);", "$('run').addEventListener('click',()=>{exec()});")
js = rep(js, "if((e.ctrlKey||e.metaKey)&&e.key==='Enter'){e.preventDefault();exec()}", "if((e.ctrlKey||e.metaKey)&&e.key==='Enter'){e.preventDefault();exec()}")
# 4. сброс урока не стирает сохранённый прогресс — только состояние виджетов
# 5. загрузка базы в фоне
js += """
loadDb('where').then(()=>{$('dbState').textContent='Запросы выполняет настоящая база данных SQLite прямо в браузере — та же таблица orders. База готова.'}).catch(()=>{$('dbState').textContent='Базу данных загрузить не удалось. Проверка запросов работает учебным разборщиком — он понимает SELECT, FROM, WHERE, AND и OR.'});
for(const n of SAVED)goal(n,1,1);
"""

page = f'''---
// Урок 3.2 «Отбор строк: WHERE» — перенос эталонного урока where-lesson.html.
// Файл собирается скриптом tools/port-where.py; правьте оригинал или скрипт, а не этот файл.
import Site from '../../layouts/Site.astro';
---
<Site title="3.2 Отбор строк: WHERE — Аналитика данных с нуля" compact>
<div class="w32">
{body}
</div>
</Site>

<style is:global>
{style}
.w32 .ctx a{{color:#fff}}
.dbmsg{{font-size:13px;opacity:.85}}
</style>

<script>
// @ts-nocheck — логика перенесена из where-lesson.html без изменений, кроме точек интеграции
import * as P from '../../lib/progress';
import {{ loadDb, runSql, sameResult }} from '../../lib/sql';
{js}
</script>
'''
(root / 'src/pages/learn/3-2.astro').write_text(page, encoding='utf-8')
print('src/pages/learn/3-2.astro записан:', len(page), 'символов')
