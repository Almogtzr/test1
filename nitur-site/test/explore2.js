/* סבב ניסיון: מסעות של אנשים אמיתיים, גם כשדברים משתבשים. לא חלק מ-npm test.
   node test/explore2.js <שם מסע> */
const { open, settle, build, Server, OUT } = require('./e2e-lib.js');
const { chromium } = require('playwright');
const F = [OUT + 'gas/SheetCode.gs', OUT + 'gas/WebApp.gs'], PH = { viewport: { width: 390, height: 844 }, touch: true };
const U1 = 'worker.a@gmail.com', U2 = 'worker.b@gmail.com';
const say = (c, m) => console.log((c === null ? '  · ' : c ? '  ✓ ' : '  ✗ ') + m);
const fast = () => { window.__SAVE_IDLE_MS = 400; window.__SAVE_MAX_MS = 1500; window.__AUTOSAVE_MS = 1200; };
const world = o => { const T = build(o); return { T, S: new Server(T.wb, F) }; };
const rows = T => T.wb.getSheetByName('ניטור תצפיות').cells.slice(4).filter(r => r[2]);
const count = (T, n) => rows(T).filter(r => r[2] === n).length;
const J = {};
/* עובד בשטח: תצפית שלמה, רק עם אצבע */
J.field = async b => {
  const { T, S } = world(), s = await open({ browser: b, T, S, email: U1, ...PH, init: fast }), p = s.page; await settle(p); let taps = 0;
  const tap = async q => { taps++; await p.locator(q).first().scrollIntoViewIfNeeded(); await p.waitForTimeout(40); await p.locator(q).first().tap({ timeout: 6000 }); await settle(p); };
  await tap('.tabbar .plus'); const n = await p.evaluate(() => X.universe.find(n => X.ms[n].total >= 2 && person(n).ra.length === 1 && (D.schools[person(n).ra[0]] || []).length)), before = count(T, n);
  await tap('[data-act="pkMash"]'); await p.fill('.dlg input[type=search]', n); await p.waitForTimeout(300); await tap('.dlg .opts .opt');
  await tap('[data-act="pkSchool"]'); await tap('.dlg .opts .opt'); await p.fill('#fKlass', "ח'4"); taps++; await p.selectOption('#fShift', { index: 1 }); taps++; await settle(p); await tap('[data-act="pkLesson"]'); await tap('.dlg .opts .opt');
  await tap('[data-act="pkRole"]'); await tap('.dlg .opts .opt:not([data-new])'); await tap('[data-act="pkObserver"]'); await tap('.dlg .opts .opt:not([data-new])');
  for (let i = 0; i < 6; i++) await tap(`.rub[data-rub="${i}"] .rv${[4, 5, 3, 4, 2, 5][i]}`);
  const K = 'פתחה בסיפור 😀 "ציטוט" ושורה\nשנייה', I = '=1+1 לתרגל <b>מעבר</b> & קצב\'';
  await p.fill('#fKeep', K); await p.fill('#fImp', I); await p.fill('#fDet0', '7/2'); taps += 3;
  const cov = await p.evaluate(() => { const o = $('.savebar').getBoundingClientRect(); return Math.round(o.height / innerHeight * 100); });
  await tap('.savebar .pri'); if (await p.locator('.dlg').count()) { say(null, 'שאלה לפני הגשה: ' + (await p.innerText('.dlg .txt')).replace(/\n/g, ' ')); await tap('.dlg [data-act="dlgClose"].btn'); }
  await p.waitForFunction(() => ST.view === 'obs', null, { timeout: 8000 }); const r = rows(T).filter(r => r[2] === n).pop();
  say(count(T, n) === before + 1, 'נוספה בדיוק שורה אחת'); const saved = rows(T).find(x => String(x[32]).includes('סיפור'));
  say(saved && saved[32] === K && String(saved[33]).replace(/^'/, '') === I && String(saved[20]).replace(/^'/, '') === '7/2', 'הטקסט נשמר בדיוק כפי שהוקלד: ' + JSON.stringify([saved && saved[33], saved && saved[20]]));
  say(saved && [0, 1, 2, 3, 4, 5].map(i => saved[19 + 2 * i]).join() === '4,5,3,4,2,5', 'הציונים נשמרו'); say(await p.locator('.done').count() === 1, 'מסך סיום'); say(null, taps + ' נגיעות מתחילת התצפית ועד ההגשה; סרגל ההגשה תופס ' + cov + '% מהמסך');
  say(!s.errors.length, 'בלי שגיאות ' + s.errors.slice(0, 2)); await p.screenshot({ path: OUT + 'shots/x-done.png' }); await s.ctx.close();
};
const fill = (p, n) => p.evaluate(n => { const o = X.valid.find(o => o.dn && o.sc && o.le); Object.assign(FORM.f, { mashakit: n, rashut: person(n).ra[0], school: o.sc, shift: o.sh, lesson: o.le, klass: "ז'1", role: o.ro, observer: 'דנה', keep: 'חיבור יפה מאוד לתלמידים לאורך כל השיעור', improve: 'לתת יותר זמן לתרגול עצמאי ולסכם בסוף', scores: [4, 4, 4, 5, 4, 3], details: Array(6).fill('פירוט') }); render(); formTouch(); }, n);
/* רשת גרועה: השרת נופל בהגשה, לחיצה כפולה, ניתוק ממושך */
J.network = async b => {
  const { T, S } = world(), real = S.call.bind(S); let down = false, calls = 0; S.call = (e, f, a) => { if (/apiSave$/.test(f)) { calls++; if (down) throw new Error('NetworkError: Connection failure due to HTTP 0'); } return real(e, f, a); };
  const s = await open({ browser: b, T, S, email: U1, ...PH, init: fast }), p = s.page; await settle(p); await p.evaluate(() => go('form')); await settle(p);
  const n = await p.evaluate(() => X.universe.find(n => !X.ms[n].total && person(n).ra.length)); down = true; await fill(p, n); await p.waitForTimeout(1600);
  say(true, 'שורת סטטוס בניתוק: "' + (await p.innerText('#fAuto')) + '"'); await p.locator('.savebar .pri').tap(); await p.waitForTimeout(900);
  say(await p.evaluate(() => ST.view === 'form' && FORM.f.keep.length > 10), 'הגשה שנכשלה: נשארים בטופס, הנתונים במקום'); say(null, 'הודעה: "' + (await p.evaluate(() => ($('.toasts') || {}).innerText)) + '"');
  say(await p.evaluate(() => !$('.savebar .pri').disabled), 'אפשר לנסות שוב'); down = false; await p.waitForTimeout(300);
  await p.evaluate(() => { const b = $('.savebar .pri'); b.click(); b.click(); b.click(); }); await p.waitForFunction(() => ST.view === 'obs', null, { timeout: 9000 }); await p.waitForTimeout(500);
  say(count(T, n) === 1, 'שלוש לחיצות מהירות על "הגש": ' + count(T, n) + ' שורות'); say(!s.errors.length, 'בלי שגיאות ' + s.errors.slice(0, 2)); await s.ctx.close();
};
/* רענון, סגירה וסיבוב המסך באמצע */
J.interrupt = async b => {
  const { T, S } = world(), s = await open({ browser: b, T, S, email: U1, ...PH, init: fast }), p = s.page; await settle(p); await p.evaluate(() => go('form')); await settle(p);
  const n = await p.evaluate(() => X.universe.find(n => !X.ms[n].total && person(n).ra.length)); await fill(p, n); await p.fill('#fPers', 'נכתב רגע לפני הרענון'); await p.waitForTimeout(350); await p.reload(); await p.waitForFunction(() => document.getElementById('gate').hidden); await settle(p); await p.waitForTimeout(600);
  say(await p.evaluate(n => ST.view === 'form' && FORM.f.mashakit === n && FORM.f.personal === 'נכתב רגע לפני הרענון' && FORM.f.scores.join() === '4,4,4,5,4,3', n), 'רענון באמצע: הכל חזר, גם מה שנכתב שנייה קודם');
  await p.focus('#fGoals'); await p.keyboard.type('יעד ראשון'); await p.setViewportSize({ width: 844, height: 390 }); await p.waitForTimeout(300); say(await p.evaluate(() => $('#fGoals').value === 'יעד ראשון' && document.activeElement.id === 'fGoals'), 'סיבוב הטלפון בזמן הקלדה: הטקסט והסמן נשארו'); const h = await p.evaluate(() => ({ bar: Math.round($('.savebar').getBoundingClientRect().height), top: Math.round(($('.topbar') || $('header') || { getBoundingClientRect: () => ({ height: 0 }) }).getBoundingClientRect().height), step: Math.round(($('.stepper') || { offsetHeight: 0 }).offsetHeight) })); say(null, 'לרוחב (גובה 390): סרגל הגשה ' + h.bar + ', כותרת ' + h.top + ', שלבים ' + h.step); await p.screenshot({ path: OUT + 'shots/x-land.png' });
  await p.waitForTimeout(1500); say(count(T, n) === 1, 'בגיליון טיוטה אחת בלבד (' + count(T, n) + ')'); say(!s.errors.length, 'בלי שגיאות ' + s.errors.slice(0, 2)); await s.ctx.close();
};
/* שני אנשים, אותה תצפית, ושניים שמגישים באותו רגע */
J.two = async b => {
  const { T, S } = world(); T.wb.props.W_EDIT_ALL = '1'; const a = await open({ browser: b, T, S, email: U1, init: fast }), c = await open({ browser: b, T, S, email: U2, init: fast }); await settle(a.page); await settle(c.page);
  const r = await a.page.evaluate(() => X.valid.find(o => o.dn && o.s !== null).r); for (const x of [a, c]) { await x.page.evaluate(r => go('form', { r }), r); await settle(x.page); }
  await a.page.fill('#fPers', 'של הראשון'); await a.page.click('.savebar .pri'); await a.page.waitForTimeout(1200); say(null, 'הראשון: ' + (await a.page.evaluate(() => ST.view + ' ' + (($('.dlg') || $('.toasts') || {}).innerText || ''))).replace(/\n/g, ' ').slice(0, 200)); await c.page.fill('#fPers', 'של השני'); await c.page.click('.savebar .pri'); await c.page.waitForTimeout(900);
  say(true, 'השני שומר אחרי הראשון: "' + (await c.page.evaluate(() => ($('.dlg') || $('.toasts') || {}).innerText || ST.view)).replace(/\n/g, ' ').slice(0, 200) + '"'); say(await c.page.evaluate(() => ST.view === 'form' ? $('#fPers').value === 'של השני' : true), 'מה שהשני כתב לא נמחק לו');
  await c.page.evaluate(() => { if (_dlg) closeDlg(null); FORM.saved = true; go('home'); });
  const N = await a.page.evaluate(() => X.universe.filter(n => !X.ms[n].total && person(n).ra.length).slice(0, 2)); for (const [x, n] of [[a, N[0]], [c, N[1]]]) { await x.page.evaluate(() => go('form')); await settle(x.page); await fill(x.page, n); }
  await Promise.all([a, c].map(x => x.page.click('.savebar .pri'))); await Promise.all([a, c].map(x => x.page.waitForFunction(() => ST.view === 'obs', null, { timeout: 9000 }))); say(count(T, N[0]) === 1 && count(T, N[1]) === 1, 'שניים מגישים באותו רגע: כל תצפית בשורה משלה');
  say(![...a.errors, ...c.errors].length, 'בלי שגיאות'); await a.ctx.close(); await c.ctx.close();
};
/* תצפית שהטקסטים שלה לא נטענו: האם שמירה מוחקת אותם? */
J.loaderr = async b => {
  const { T, S } = world(), real = S.call.bind(S); let bad = true; S.call = (e, f, a) => { if (f === 'apiObservation' && bad) throw new Error('תקלה זמנית בקריאה.'); return real(e, f, a); };
  const s = await open({ browser: b, T, S, init: fast }), p = s.page; await settle(p); const r = await p.evaluate(() => X.valid.find(o => o.dn && o.s !== null).r), was = T.wb.getSheetByName('ניטור תצפיות').cells[r - 1][32];
  await p.evaluate(r => go('form', { r }), r); await settle(p); await p.waitForTimeout(300); await p.screenshot({ path: OUT + 'shots/x-loaderr.png' });
  const can = await p.evaluate(() => { const b = $('.savebar .pri'); return !!b && !b.disabled; }); if (can) { await p.click('.savebar .pri'); await p.waitForTimeout(700); if (await p.locator('.dlg').count()) await p.click('.dlg .btn >> nth=-1'); await p.waitForTimeout(700); }
  say(T.wb.getSheetByName('ניטור תצפיות').cells[r - 1][32] === was, 'הנקודות לשימור בגיליון אחרי שמירה כשהטעינה נכשלה: "' + T.wb.getSheetByName('ניטור תצפיות').cells[r - 1][32] + '" (היה "' + was + '")');
  const d = T.wb.getSheetByName('ניטור תצפיות').cells.findIndex((x, i) => i > 4 && x[2] && x[38] === false) + 1; T.wb.getSheetByName('ניטור תצפיות').cells[d - 1][32] = 'טקסט קיים בטיוטה'; await p.evaluate(d => { if (_dlg) closeDlg(null); if (FORM) FORM.saved = true; go('form', { r: d }, { force: true }); }, d); await settle(p); await p.waitForTimeout(200); await p.evaluate(() => { FORM.f.klass = "ז'9"; formTouch(); }); await p.waitForTimeout(1800);
  say(T.wb.getSheetByName('ניטור תצפיות').cells[d - 1][32] === 'טקסט קיים בטיוטה', 'טיוטה, שמירה אוטומטית אחרי טעינה שנכשלה: "' + T.wb.getSheetByName('ניטור תצפיות').cells[d - 1][32] + '"'); await s.ctx.close();
};
/* צופה: אין דרך לכתוב, גם לא בעקיפין. משתמש רגיל: רק שלו */
J.perms = async b => {
  const { Sheet } = require('./gas-sim.js'), { T, S } = world(); T.wb.add(new Sheet('משתמשי האתר', [['אימייל', 'שם', 'תפקיד', 'היקף', 'עודכן'], [U2, 'ורד', 'צופה', '', '']], 50, 5));
  const s = await open({ browser: b, T, S, email: U2, ...PH }), p = s.page; await settle(p); const snap = JSON.stringify(rows(T)); say(await p.locator('[data-act="newObs"],.tabbar .plus,[data-act="editObs"],[data-act="delObs"]').evaluateAll(l => l.filter(e => e.getClientRects().length).length) === 0, 'צופה לא רואה כפתורי הזנה');
  const own = await p.evaluate(() => X.valid.find(o => o.dn)); await p.evaluate(r => go('obs', { r }), own.r); await settle(p); await p.screenshot({ path: OUT + 'shots/x-viewer.png' }); await p.evaluate(() => { go('home'); }); await settle(p); await p.screenshot({ path: OUT + 'shots/x-viewer-home.png' });
  const pay = { row: own.r, fp: own.m + '|' + own.d, finish: true, f: { mashakit: own.m, date: own.d, scores: [1, 1, 1, 1, 1, 1], details: [] } }, tryc = (e, f, a) => { try { S.call(e, f, a); return 'הותר!'; } catch (x) { return x.message.slice(0, 60); } };
  for (const [who, e] of [['צופה', U2], ['משתמש', U1]]) for (const [f, a] of [['apiSave', [pay]], ['apiDelete', [own.r, pay.fp]], ['apiSetFeedback', [own.r, pay.fp, 'כן']], ['apiUserSave', [{ email: e, role: 'מנהל' }]], ['apiUsers', []], ['apiUsage', []], ['apiListEdit', [{ list: 'shifts', add: 'x' }]], ['apiReports', []], ['apiSendFeedback', [own.r, pay.fp, 'a@b.co']]]) { const q = tryc(e, f, a); say(q !== 'הותר!', who + ' ' + f + ': ' + q); }
  say(JSON.stringify(rows(T)) === snap, 'הגיליון לא השתנה'); say(!s.errors.length, 'בלי שגיאות'); await s.ctx.close();
};
/* לחיצות מהירות ושרת איטי: האם מוצגת התצפית הנכונה? חזרה לרשימה: האם חוזרים לאותו מקום? */
J.nav = async b => {
  const { T, S } = world(), s = await open({ browser: b, T, S, ...PH }), p = s.page; await settle(p); await p.evaluate(() => { window.__LAG = 700; go('list'); });
  const q = await p.evaluate(() => { const l = listRows(); go('obs', { r: l[3].r }); setTimeout(() => go('obs', { r: l[8].r }), 60); return [l[3].m, l[8].m]; }); await p.waitForTimeout(2200); say((await p.innerText('.ohero h1')).trim() === q[1], 'שתי תצפיות מהר: מוצגת האחרונה');
  await p.evaluate(() => { window.__LAG = 20; ACT.listClear && ACT.listClear(); ST.list.st = 'low'; go('list'); }); await settle(p); await p.evaluate(() => { scrollTo(0, 1500); }); await p.waitForTimeout(100); const y0 = await p.evaluate(() => scrollY), nm = await p.evaluate(() => { const e = [...document.querySelectorAll('#main .li')].find(e => e.getBoundingClientRect().top > 200); e.click(); return e.innerText.split('\n')[0]; }); await settle(p); await p.tap('.back'); await settle(p); await p.waitForTimeout(150);
  say(await p.evaluate(() => ST.list.st === 'low'), 'חזרה לרשימה שומרת את הסינון'); const y1 = await p.evaluate(() => scrollY); say(Math.abs(y1 - y0) < 200, 'חזרה לרשימה באותו מקום: היה ' + y0 + ', חזר ל-' + y1);
  const v = await p.evaluate(() => { const l = window.__hist.slice(-3); return l.length; }); say(v === 3, 'היסטוריה נרשמת'); await p.evaluate(() => { const h = window.__hist; window.__histCb({ state: h[h.length - 2] }); }); await settle(p); say(await p.evaluate(() => ST.view) === 'obs', 'כפתור "חזרה" של הטלפון'); say(!s.errors.length, 'בלי שגיאות ' + s.errors.slice(0, 2)); await s.ctx.close();
};
/* אתר ריק, ואתר בסוף השנה */
J.sizes = async b => {
  for (const [nm, o] of [['ריק', { obs: 0, edge: false }], ['תצפית אחת', { obs: 1, edge: false }], ['3,000 תצפיות', { obs: 3000, pool: 3400 }]]) {
    const { T, S } = world(o), s = await open({ browser: b, T, S }), p = s.page; await settle(p); const slow = [], bad = [];
    for (const [v, t] of [['home'], ['list'], ['mash'], ['concl']].concat('hub nat crit dim resp obsv month cmp follow sc boost cohort map mad best'.split(' ').map(t => ['rep', t]), 'alerts reco risk quality'.split(' ').map(t => ['care', t]))) { const ms = await p.evaluate(([v, t]) => { if (t) ST.tab[v] = t; const a = performance.now(); go(v); void document.body.offsetHeight; return performance.now() - a; }, [v, t]); await settle(p); if (ms > 250) slow.push(v + '/' + (t || '') + ' ' + Math.round(ms) + 'ms'); const x = await p.evaluate(() => (document.querySelector('#main').innerText.match(/.{0,25}(undefined|NaN|\bnull\b|Infinity|המסך לא נטען).{0,25}/) || [])[0]); if (x) bad.push(v + '/' + t + ': ' + x); }
    const f = Date.now(); if (o.obs) { await p.evaluate(() => { go('list'); }); await settle(p); } say(!bad.length && !s.errors.length, nm + ': כל המסכים תקינים ' + bad.join(' | ') + s.errors.slice(0, 2)); say(!slow.length, nm + ': זמני ציור ' + (slow.join(', ') || 'מתחת לרבע שנייה')); if (o.obs === 1) { await p.evaluate(() => { ST.tab.rep = 'hub'; go('rep'); }); await p.screenshot({ path: OUT + 'shots/x-one.png' }); } if (!o.obs) { await p.evaluate(() => go('home')); await p.screenshot({ path: OUT + 'shots/x-empty.png' }); } await s.ctx.close();
  }
};
/* סינונים אקראיים: האם כל דוח שורד ומסכים מסכימים ביניהם */
J.filters = async b => {
  const { T, S } = world(); const s = await open({ browser: b, T, S }), p = s.page; await settle(p); const r = await p.evaluate(async () => {
    const out = [], R = (() => { let s = 7; return () => (s = (s * 16807) % 2147483647) / 2147483647; })(), views = [['home'], ['list'], ['mash'], ['concl']].concat('nat crit dim resp obsv month cmp follow sc boost cohort map mad'.split(' ').map(t => ['rep', t]), 'alerts reco risk quality'.split(' ').map(t => ['care', t])); let n = 0;
    for (let i = 0; i < 25; i++) { const F = {}; FDIMS.forEach(d => { if (R() < .3) { const vals = d[0] === 'm' ? X.universe : [...new Set(D.obs.map(o => d[0] === 'tr' ? person(o.m).tr : o[d[0]]).filter(Boolean))]; if (vals.length) F[d[0]] = [vals[Math.floor(R() * vals.length)], vals[Math.floor(R() * vals.length)]]; } });
      for (const [v, t] of views) { if (t) ST.tab[v] = t; ST.view = v; const k = fltKey(); ST.flt = {}; if (k) ST.flt[k] = F; go(v); n++; const x = $('#main').innerText.match(/.{0,25}(undefined|NaN|\bnull\b|Infinity|המסך לא נטען).{0,25}/); if (x) out.push(v + '/' + t + ' ' + JSON.stringify(F) + ': ' + x[0]); }
      ST.flt = {}; const want = D.obs.filter(o => o.m && o.d && fltObs(F, o)).length, got = withFilter(F, () => X.valid.length); if (want !== got) out.push('ספירה ' + want + '/' + got); }
    ST.flt = {}; return { n, out }; });
  say(!r.out.length, r.n + ' צירופי סינון ומסך: ' + (r.out.slice(0, 8).join(' || ') || 'הכל תקין')); say(!s.errors.length, 'בלי שגיאות ' + s.errors.slice(0, 2)); await s.ctx.close();
};
(async () => { const b = await chromium.launch(); for (const k of process.argv.slice(2)) { console.log('— ' + k); try { await J[k](b); } catch (e) { console.log('  ✗ נעצר: ' + e.message.split('\n').slice(0, 5).join(' ')); } } await b.close(); })();
