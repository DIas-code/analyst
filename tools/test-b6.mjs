// Урок B6: ROMI, диагноз по группам, насыщение (предельная отдача), рекомендация с самопроверкой, урок пройден, Tab, телефон.
import { chromium } from 'playwright-core';
const BASE = process.env.BASE || 'https://data-analytics-course-theta.vercel.app';
const b = await chromium.launch({ executablePath: 'C:/Program Files/Google/Chrome/Application/chrome.exe' });
const p = await b.newPage({ viewport: { width: 1280, height: 900 } });
const errs = []; p.on('pageerror', (e) => errs.push(e.message));
const K = async (k, n = 1) => { for (let i = 0; i < n; i++) await p.keyboard.press(k); };
const txt = (s) => p.innerText(s).catch(() => '');
const log = []; const ok = (n, c, x = '') => log.push(`${c ? 'OK  ' : 'FAIL'} ${n}${x && !c ? ' — ' + String(x).replace(/\s+/g, ' ').slice(0, 260) : ''}`);
const check = async (ex) => { await p.click(`#${ex} [data-a=check]`); await p.waitForTimeout(60); return txt(`#${ex} .out`); };
const classifyAll = async (ex, vals) => { const s = await p.$$(`#${ex} select`); for (let i = 0; i < s.length; i++) await s[i].selectOption(vals[i]); };

await p.goto(BASE + '/learn/b6/');
await p.evaluate(() => localStorage.clear()); await p.reload();

await p.fill('#n1 input', '-19.2'); ok('ш1: ROMI по выручке → разбор', (await check('n1')).includes('по выручке'), await txt('#n1 .out'));
await p.fill('#n1 input', '-67.7'); ok('ш1: −67,7% верно', (await check('n1')).includes('Верно'), await txt('#n1 .out'));

await classifyAll('dx', ['limit', 'incr', 'trim', 'trim']); ok('ш2: новая аудитория «сократить» → разбор', (await check('dx')).includes('Верно 3 из 4'), await txt('#dx .out'));
await classifyAll('dx', ['limit', 'incr', 'test', 'trim']); ok('ш2: верно', (await check('dx')).includes('Верно'));

const at = async (v) => { await p.$eval('#bud', (e, v) => { e.value = v; e.dispatchEvent(new Event('input')); }, String(v)); return txt('#sat'); };
const s250 = await at(250000), s300 = await at(300000), s600 = await at(600000);
log.push('     250k: ' + s250.replace(/\s+/g, ' ').slice(0, 160));
ok('ш3: 250k последний шаг в плюс, 300k в минус', /дали\s*покупок: [\d,]+, \+/.test(s250) && /дали\s*покупок: [\d,]+, −/.test(s300), s300);
ok('ш3: при 600k средний ROMI ещё положителен', /ROMI всего бюджета\s*\+/.test(s600), s600);
await p.fill('#n3 input', '300000'); ok('ш3: 300 000 → разбор', (await check('n3')).includes('последний шаг уже убыточен'), await txt('#n3 .out'));
await p.fill('#n3 input', '250000'); ok('ш3: 250 000 верно', (await check('n3')).includes('Верно'), await txt('#n3 .out'));

await p.fill('#txt', 'Отключить всё убыточное.'); ok('ш4: неполная рекомендация', (await p.$$eval('#chk li.ok', (x) => x.length)) < 5);
await p.fill('#txt', 'Брендовый поиск поднять до 250 тыс., дальше насыщение. Общий поиск сократить, почистить запросы. Новую аудиторию не отключать — тест по городам и LTV. Ретаргетинг: проверить прирост на контрольной группе.');
ok('ш4: все признаки', (await p.$$eval('#chk li.ok', (x) => x.length)) === 5, await txt('#chk'));
await p.click('#showEx'); ok('ш4: эталон открыт', (await txt('#exText')).includes('250'), await txt('#exText'));

for (const a of [1, 1, 1, 1]) { await p.focus('#quiz .opt[tabindex="0"]'); await K('ArrowDown', a); await K('Tab'); await K('Enter'); await K('Enter'); }
ok('урок пройден', (await txt('#finishHead')) === 'Урок пройден', `целей ${await p.$$eval('.goal.ok', (x) => x.length)}`);

await p.goto(BASE + '/learn/b6/');
const seen = new Set();
for (let i = 0; i < 140; i++) { await K('Tab'); seen.add(await p.evaluate(() => { const a = document.activeElement; const g = a?.closest('[id]'); return (a?.id || '') + '|' + (g?.id || ''); })); }
const all = [...seen].join(' ');
const need = ['n1', 'dx', 'bud', 'n3', 'txt', 'showEx', 'quiz'];
const miss = need.filter((x) => !all.includes(x));
ok(`Tab: достижимы ${need.length - miss.length}/${need.length}`, !miss.length, miss.join(', '));

const mp = await b.newPage({ viewport: { width: 375, height: 800 } });
await mp.goto(BASE + '/learn/b6/');
const over = await mp.evaluate(() => document.documentElement.scrollWidth - innerWidth);
ok('телефон: нет горизонтальной прокрутки', over <= 1, `лишние ${over}px`);
console.log(log.join('\n')); console.log(errs.length ? 'ОШИБКИ: ' + errs.join(' | ') : 'ошибок на странице нет');
await b.close();
