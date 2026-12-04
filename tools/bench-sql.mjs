// Замер загрузки PGlite на опубликованном сайте: компьютер, телефон, медленная сеть, повторный запуск из кеша.
import { chromium } from 'playwright-core';
const URL = (process.env.BASE || 'https://data-analytics-course-theta.vercel.app') + '/lab/sql-bench/';
const b = await chromium.launch({ executablePath: 'C:/Program Files/Google/Chrome/Application/chrome.exe' });
async function run(name, { mobile = false, net = null, which = 'go', key = '__bench' } = {}) {
  const ctx = await b.newContext(mobile ? { viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, deviceScaleFactor: 3 } : { viewport: { width: 1280, height: 900 } });
  const p = await ctx.newPage();
  const cdp = await ctx.newCDPSession(p);
  if (net) await cdp.send('Network.emulateNetworkConditions', { offline: false, latency: net.lat, downloadThroughput: net.down * 1024 / 8, uploadThroughput: net.up * 1024 / 8 });
  if (mobile) await cdp.send('Emulation.setCPUThrottlingRate', { rate: 4 });
  const res = [];
  for (const pass of ['первый', 'повторный (кеш)']) {
    const t0 = Date.now();
    await p.goto(URL, { waitUntil: 'load' });
    const pageLoad = Date.now() - t0;
    await p.click('#' + which);
    await p.waitForFunction((k) => (window)[k], key, { timeout: 180000 });
    const r = await p.evaluate((k) => (window)[k], key);
    res.push(`${name}, ${pass}: страница ${pageLoad} мс; до первого результата SQL ${r.total} мс (запуск базы ${r.boot} мс, запрос ${r.q} мс); передано ${Math.round(r.transfer / 1024)} КБ`);
    if (pass === 'первый') console.log('   ошибка-пример:', r.err);
  }
  await ctx.close();
  return res;
}
const out = [];
const W = process.env.WHICH === 'sqljs' ? { which: 'go2', key: '__bench2' } : {};
out.push(...await run('Компьютер', W));
out.push(...await run('Телефон (CPU ×4), 4G ~10 Мбит/с', { mobile: true, net: { lat: 60, down: 10000, up: 3000 }, ...W }));
out.push(...await run('Телефон (CPU ×4), медленный 3G ~1,6 Мбит/с', { mobile: true, net: { lat: 300, down: 1600, up: 750 }, ...W }));
console.log(out.join('\n'));
await b.close();
