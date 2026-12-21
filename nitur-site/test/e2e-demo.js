/* בדיקת קובץ הדמו העצמאי (test/demo.js): נפתח מהדיסק בלי שום שרת, הקוד האמיתי רץ בדפדפן,
   החלפת משתמש עובדת, ומה שהוזן נשמר עד שמרעננים את הדף. */
const { chromium } = require('playwright');
const path = require('path');
const { build } = require('./demo.js');
let pass = 0, fail = 0;
const ok = (c, m) => { if (c) pass++; else { fail++; console.log('  ✗ FAIL: ' + m); } };
const sec = t => console.log('\n— ' + t);
const txt = (p, sel) => p.evaluate(s => { const e = document.querySelector(s); return e ? e.innerText : ''; }, sel);
const settle = p => p.waitForFunction(() => !document.querySelector('#busy.on'), null, { timeout: 20000 }).then(() => p.waitForTimeout(150));
const ready = p => p.waitForFunction(() => { const g = document.getElementById('gate'); return g.hidden || /אין הרשאה|לא זוהה|נסה שוב|כניסה לאתר|קוד בן 6/.test(document.getElementById('gateMsg').textContent); }, null, { timeout: 20000 });
async function pickFirst(p, act, search, optText) {
  await p.click(`[data-act="${act}"]`);
  await p.waitForSelector('.dlg .opts');
  if (search) await p.fill('.dlg .search input', search);
  await p.waitForTimeout(60);
  await p.click(optText ? `.dlg .opt:has-text("${optText}")` : '.dlg .opt');
  await p.waitForSelector('.dlg', { state: 'detached' });
}
async function who(p, email) { await p.selectOption('#demoWho', email); await ready(p); await settle(p); }

(async () => {
  const file = build(path.join(__dirname, '..', 'demo', 'nitur-demo.html'));
  const browser = await chromium.launch();
  const errors = [];

  for (const vp of [{ name: 'מחשב', w: 1366, h: 900 }, { name: 'נייד', w: 390, h: 844 }]) {
    const ctx = await browser.newContext({ viewport: { width: vp.w, height: vp.h }, locale: 'he-IL', timezoneId: 'Asia/Jerusalem', hasTouch: vp.w < 500 });
    const p = await ctx.newPage();
    p.on('pageerror', e => errors.push(vp.name + ' PAGEERROR ' + e.message));
    p.on('console', m => { if (m.type() === 'error' && !/fonts\.g|net::ERR/.test(m.text())) errors.push(vp.name + ' CONSOLE ' + m.text()); });
    await p.route('**fonts.googleapis.com/**', r => r.fulfill({ contentType: 'text/css', body: '' }));
    await p.route('**fonts.gstatic.com/**', r => r.abort());
    await p.goto('file://' + file);
    await ready(p); await settle(p);

    sec('דמו, ' + vp.name + ': טעינה');
    ok(await p.evaluate(() => document.getElementById('gate').hidden), 'האתר נטען מקובץ מקומי בלי שרת');
    ok(await p.evaluate(() => D.user.isAdmin && D.obs.length > 100), 'מחובר כמנהל, עם נתונים מדומים');
    ok(await p.isVisible('.demobar'), 'פס "דמו" מוצג');
    ok(await p.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 1), 'בלי גלילה אופקית');
    for (const v of ['list', 'mash', 'rep', 'care', 'adm', 'home']) { await p.evaluate(v => go(v), v); await settle(p); }
    ok(await p.evaluate(() => ST.view) === 'home', 'כל המסכים נפתחים');

    if (vp.w < 500) { await ctx.close(); continue; }

    sec('דמו: כתיבה נשמרת בזיכרון');
    const before = await p.evaluate(() => D.obs.length);
    await p.click('[data-act="newObs"]'); await settle(p);
    await pickFirst(p, 'pkMash');
    await pickFirst(p, 'pkObserver', 'ישראל ישראלי', 'ישראל ישראלי');
    await p.click('[data-act="fCancel"]'); await p.waitForSelector('.dlg [data-act="fKeepExit"]');
    await p.click('.dlg [data-act="fKeepExit"]'); await settle(p);
    ok(await p.evaluate(() => D.obs.length) === before + 1, 'טיוטה נשמרה');
    await p.evaluate(() => { window.__n = D.obs.length; });

    sec('דמו: החלפת משתמש');
    await who(p, 'dana@cyber.org.il');
    ok(await p.evaluate(() => !D.user.isAdmin && D.user.role === 'משתמש' && D.obs.length === window.__n), 'משתמש רגיל: "משתמש", רואה הכל');
    ok(!(await p.isVisible('[data-nav="adm"]')), 'בלי ניהול למשתמש רגיל');
    await who(p, 'someone@gmail.com');
    ok(await p.evaluate(() => D.user.email === 'someone@gmail.com' && D.user.role === 'משתמש'), 'חשבון gmail נכנס כ"משתמש"');
    await who(p, 'almogt@cyber.org.il');
    ok(await p.evaluate(() => D.user.isAdmin && document.getElementById('gate').hidden), 'חזרה למנהל');
    ok(await p.evaluate(() => D.obs.length) === before + 1, 'מה שהוזן נשמר גם אחרי החלפת משתמש');

    sec('דמו: רענון מאפס');
    await p.reload(); await ready(p); await settle(p);
    ok(await p.evaluate(() => D.obs.length) === before, 'רענון הדף מחזיר את הנתונים להתחלה');
    await ctx.close();
  }

  await browser.close();
  ok(errors.length === 0, 'אין שגיאות JavaScript: ' + errors.slice(0, 3).join(' || '));
  console.log('\n' + (fail ? '✗ ' : '✓ ') + pass + ' עברו, ' + fail + ' נכשלו');
  process.exit(fail ? 1 : 0);
})().catch(e => { console.error('DEMO E2E CRASHED:', e.message.split('\n').slice(0, 6).join('\n')); process.exit(1); });
