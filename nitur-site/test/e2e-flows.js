const { open, settle, build, Server, OUT } = require('./e2e-lib.js');
const { chromium } = require('playwright');
let pass = 0, fail = 0;
const ok = (c, m) => { if (c) pass++; else { fail++; console.log('  ✗ FAIL: ' + m); } };
const sec = t => console.log('\n— ' + t);
const txt = (p, sel) => p.evaluate(s => { const e = document.querySelector(s); return e ? e.innerText : ''; }, sel);
const toastText = p => p.evaluate(() => Array.from(document.querySelectorAll('.toast')).map(t => t.textContent).join(' | '));
async function pickOpt(p, btnAct, search, optText) {
  await p.click(`[data-act="${btnAct}"]`);
  await p.waitForSelector('.dlg .opts');
  if (search) await p.fill('.dlg .search input', search);
  await p.waitForTimeout(60);
  if (optText) await p.click(`.dlg .opt:has-text("${optText}")`);
  else await p.click('.dlg .opt');
  await p.waitForSelector('.dlg', { state: 'detached' });
}
/* בדיקת האיכות פותחת חלון לפני סיום; "סיים בכל זאת" ממשיך */
async function finishAnyway(p) {
  await p.waitForTimeout(120);
  if (await p.isVisible('.dlg [data-act="dlgClose"]') && /רגע לפני שמסיימים/.test(await p.innerText('.dlg'))) {
    await p.click('.dlg .df [data-act="dlgClose"]');
  }
  await p.waitForFunction(() => !document.querySelector('#busy.on'), null, { timeout: 15000 }); await p.waitForTimeout(120);
}
/* "ביטול" ← "שמור כטיוטה וצא" (הדרך לשמור טיוטה ולצאת, מגרסה 3.10) */
async function saveDraft(p, tap) {
  const act = s => tap ? p.tap(s) : p.click(s);
  await act('[data-act="fCancel"]');
  await p.waitForSelector('.dlg [data-act="fKeepExit"]');
  await act('.dlg [data-act="fKeepExit"]');
}
async function rateAll(p, vals) {
  for (let i = 0; i < vals.length; i++) await p.click(`.rub[data-rub="${i}"] .rate button[data-val="${vals[i]}"]`);
}

(async () => {
  const browser = await chromium.launch();
  const T = build();
  T.wb.props.W_TRACK = JSON.stringify({ n: Object.fromEntries(T.roster.slice(0, 30).map(r => [r.name, 1])), p: {} });
  T.wb.props.W_OPEN = '0'; // ההרשאות לפי תפקיד נבדקות במצב סגור; המצב הפתוח נבדק בסוף
  const S = new Server(T.wb, [OUT + 'gas/SheetCode.gs', OUT + 'gas/WebApp.gs']);
  const main = T.wb.getSheetByName('ניטור תצפיות');
  const allErrors = [];

  /* ================= מנהל, מחשב ================= */
  sec('מנהל: בית');
  let s = await open({ browser, T, S });
  let p = s.page;
  const srv = S.call('almogt@cyber.org.il', 'apiInit');
  ok(await p.isVisible('#app') && !(await p.isVisible('#gate')), 'האתר נטען');
  ok((await txt(p, '.ledger .cell:first-child .v')).trim() === String(srv.obs.filter(o => o.m && o.d).length), 'מספר התצפיות במסך הבית תואם לשרת');
  ok(await p.isVisible('.rail [data-nav="adm"]'), 'מנהל רואה "ניהול"');
  ok(/almogt/.test(await txt(p, '.rail .me')), 'המשתמש מוצג');
  ok((await txt(p, '.hero h1')).trim() === 'ניטור תצפיות' && /(בוקר טוב|צהריים טובים|ערב טוב|לילה טוב), almogt/.test(await txt(p, '.hero')), 'כותרת "ניטור תצפיות" וברכה');
  ok(await p.evaluate(() => { const i = document.querySelector('.rail .rail-logo'); return !!i && i.complete && i.naturalWidth > 100 && /^data:image\/webp/.test(i.src); }), 'לוגו גשרים בסרגל, מוטמע בקובץ');
  ok(await p.evaluate(() => { const i = document.querySelector('#gate .gate-logo'); return !!i && i.naturalWidth > 100; }), 'לוגו גשרים במסך הכניסה');
  ok(await p.locator('.acts .act').count() === 3, 'שלושה כרטיסי "מה דורש תשומת לב"');
  const critN = await p.evaluate(() => X.alerts.filter(a => a.sev === 1).length);
  ok((await txt(p, '.act[data-k="crit"] .an')).trim() === String(critN), 'מספר הקריטיים בכרטיס תואם');
  ok(await p.locator('.cols.c21 .chart svg').count() === 1, 'גרף מגמה אחד');
  ok(await p.locator('.cols.c21 .chart .hit[data-tip]').count() >= 3, 'לסימני התרשים יש רמזים');
  await p.hover('.cols.c21 .chart .hit >> nth=0');
  ok(await p.isVisible('.tip'), 'רמז מופיע בריחוף');
  await p.click('[data-act="homeChart"][data-val="n"]'); await settle(p);
  ok(await p.evaluate(() => ST.homeChart) === 'n' && await p.locator('.cols.c21 .chart svg').count() === 1, 'מעבר לגרף מספר התצפיות');
  await p.click('.act[data-k="crit"]'); await settle(p);
  ok(await p.evaluate(() => ST.view === 'care' && ST.tab.care === 'alerts'), 'כרטיס "קריטי" פותח את ההתראות');
  await p.evaluate(() => go('card', { n: X.valid[0].m })); await settle(p);
  await p.focus('.hb .tr >> nth=0');
  await p.waitForFunction(() => document.querySelector('.tip') && getComputedStyle(document.querySelector('.tip')).display !== 'none', null, { timeout: 3000 }).catch(() => {});
  ok(await p.isVisible('.tip'), 'רמז מופיע גם במיקוד מקלדת');
  await p.evaluate(() => go('home')); await settle(p);

  sec('פתיחה מהירה מהביקור הקודם');
  {
    const q = p;
    await q.addInitScript(() => { if (window.name === 'slow') window.__LAG = 4000; });
    await q.evaluate(() => { window.name = 'slow'; });   // שורד רענון גם בעומס, לא כמו sessionStorage
    await q.reload({ waitUntil: 'commit' });   // בלי לחכות לגופנים מהרשת: הם עלולים להתעכב מעבר ל-4 השניות של השרת
    await q.waitForFunction(() => { const a = document.getElementById('app'); return window.D && a && !a.hidden; }, null, { timeout: 3500 });
    const sn = await q.evaluate(() => ({ snap: D.fromSnap, stale: document.body.classList.contains('stale'), lag: window.__LAG  }));
    ok(sn.snap === true && sn.stale, 'בפתיחה חוזרת האתר מוצג מיד מהביקור הקודם, ומסומן שמתעדכן ' + JSON.stringify(sn));
    await q.waitForFunction(() => !document.body.classList.contains('stale'), null, { timeout: 15000 });
    ok(await q.evaluate(() => !D.fromSnap && D.user.isAdmin), 'אחרי שהשרת ענה — הנתונים העדכניים');
    await q.evaluate(() => { localStorage.setItem('niturTok', 'a'.repeat(48)); window.name = ''; });
    await q.reload();
    await q.waitForTimeout(600);
    ok(await q.evaluate(() => !D || !D.fromSnap), 'נתונים שמורים לא מוצגים לזהות אחרת (אסימון אחר)');
    await q.evaluate(() => { localStorage.removeItem('niturTok'); });
    await q.reload(); await q.waitForFunction(() => window.D && document.getElementById('gate').hidden, null, { timeout: 15000 }); await settle(q);
  }

  sec('תצפית חדשה מקצה לקצה');
  const before = srv.obs.length;
  await p.click('.rail [data-act="newObs"]'); await settle(p);
  ok(/תצפית חדשה/.test(await txt(p, '.ph h1')), 'הטופס נפתח');
  const ro = T.roster[20];
  await pickOpt(p, 'pkMash', ro.name.split(' ')[1], ro.name);
  ok((await txt(p, '[data-act="pkRashut"] .v')).trim() === ro.rashut, 'הרשות הושלמה לבד');
  const auto = await txt(p, '.auto');
  ok(auto.includes(ro.manhad) && auto.includes(ro.mef) && auto.includes(ro.plugah), 'לוח ההשלמה מציג מנה"ד, מפקדת ופלוגה');
  await p.click('[data-act="fSave"][data-fin="1"]'); await p.waitForTimeout(150);
  ok(/חסר/.test(await toastText(p)), 'סיום בלי שדות — הודעה מה חסר');
  ok(await p.locator('.form .in.err').count() >= 5 && await p.locator('.rub.miss').count() === 6, 'השדות החסרים מסומנים');
  await pickOpt(p, 'pkSchool', '', 'מקיף א');
  await p.fill('#fKlass', "ח'2");
  await p.selectOption('#fShift', 'Shift2Code'); await settle(p);
  await pickOpt(p, 'pkLesson', '3', 'מפגש 3');
  await pickOpt(p, 'pkRole', '', 'מנהד אזורי'); await settle(p);
  await pickOpt(p, 'pkObserver', '', ro.manhad);
  await rateAll(p, [5, 4, 3, 4, 5, 4]);
  const expect = Math.round((5 / 5 * .1 + 4 / 5 * .15 + 3 / 5 * .15 + 4 / 5 * .15 + 5 / 5 * .15 + 4 / 5 * .3) * 100);
  ok((await txt(p, '#fScore b')).trim() === String(expect), 'הציון המשוקלל מחושב תוך כדי מילוי: ' + expect);
  ok(await p.locator('.rub textarea[data-d]').count() === 6 && await p.locator('[data-act="fOpen"]').count() === 0, 'שדה הפירוט פתוח מראש בכל קריטריון, בלי כפתור "הוסף פירוט"');
  await p.fill('[data-d="0"]', 'שולטת בחומר, ענתה על כל שאלה');
  await p.fill('#fKeep', 'פתיחה חזקה\nשאלות פתוחות');
  await p.fill('#fImp', 'לסיים בזמן ולהשאיר דקה לסיכום');
  await p.click('.seg [data-k="feedback"][data-val="לא"]');
  ok(await p.locator('.form .in.err').count() === 0, 'סימוני החוסר נעלמו אחרי מילוי');
  await p.click('[data-act="fSave"][data-fin="1"]'); await settle(p);
  ok(await p.evaluate(() => ST.view) === 'obs', 'אחרי שמירה עוברים לתצפית');
  ok(/התצפית הוגשה/.test(await toastText(p)), 'הודעת הצלחה');
  const newRow = await p.evaluate(() => Number(ST.p.r));
  ok(newRow === T.lastData + 1, 'נכתב לשורה הבאה בגיליון: ' + newRow);
  const rowVals = main.getRange(newRow, 1, 1, 100).getValues()[0];
  ok(rowVals[2] === ro.name && rowVals[11] === ro.rashut && rowVals[12] === 'מקיף א' && rowVals[13] === "ח'2", 'מש"קית, רשות, בית ספר וכיתה בגיליון');
  ok(rowVals[7] === ro.manhad && rowVals[8] === ro.mef && String(rowVals[3]) === ro.pid && rowVals[6] === ro.plugah, 'שדות השיוך בגיליון');
  ok(rowVals[14] === 'Shift2Code' && /מפגש 3/.test(rowVals[15]) && rowVals[16] === 'מנהד אזורי' && rowVals[17] === ro.manhad, 'שיפט, שיעור, תפקיד ומתצפת');
  ok(rowVals[19] === 5 && rowVals[29] === 4 && rowVals[20] === 'שולטת בחומר, ענתה על כל שאלה' && rowVals[22] === '-', 'ציונים ופירוט (ריק = מקף)');
  ok(rowVals[31] === expect && rowVals[32] === 'פתיחה חזקה\nשאלות פתוחות' && rowVals[37] === 'לא' && rowVals[38] === true && rowVals[1] === true, 'ציון, משוב מילולי, משוב, סיום ותחילה');
  ok(rowVals[10] === 'אין' && rowVals[35] === 'אין מתגברת' && rowVals[99] === 'almogt@cyber.org.il', 'מתגברת "אין" ומי הזין');
  ok((await txt(p, '.sc.big')).trim() === String(expect), 'הציון מוצג בתצפית');
  ok((await txt(p, '.txt-b .txt')).includes('שאלות פתוחות'), 'המשוב המילולי מוצג בלי קריאה נוספת לשרת');
  ok(await p.evaluate(() => D.obs.length) === before + 1, 'הרשימה בדפדפן עודכנה בלי טעינה מחדש');

  sec('כפילות');
  await p.click('.rail [data-act="newObs"]'); await settle(p);
  await pickOpt(p, 'pkMash', '', ro.name);
  await pickOpt(p, 'pkSchool', '', 'מקיף א');
  await p.selectOption('#fShift', 'Shift2Code'); await settle(p);
  await pickOpt(p, 'pkLesson', '3', 'מפגש 3');
  await pickOpt(p, 'pkRole', '', 'מנהד אזורי'); await settle(p);
  await pickOpt(p, 'pkObserver', '', ro.manhad);
  await saveDraft(p); await settle(p);
  ok(await p.isVisible('.dlg') && /זהה כבר קיימת/.test(await txt(p, '.dlg')), 'חלון אזהרת כפילות');
  await p.click('.dlg [data-act="dlgClose"]'); await settle(p);
  ok(await p.evaluate(() => Number(ST.p.r)) === newRow && await p.evaluate(() => ST.view) === 'obs', '"פתח את הקיימת" מוביל לתצפית הקיימת');
  ok(await p.evaluate(() => D.obs.length) === before + 1, 'לא נוצרה כפילות');

  sec('טיוטה, המשך מילוי, משוב');
  await p.click('.rail [data-act="newObs"]'); await settle(p);
  const ro2 = T.roster[21];
  await pickOpt(p, 'pkMash', '', ro2.name);
  await saveDraft(p); await settle(p);
  const draftRow = await p.evaluate(() => Number(ST.p.r));
  ok(/הטיוטה נשמרה/.test(await toastText(p)) && /לא הסתיימה/.test(await txt(p, '.callout')), 'טיוטה נשמרה ומסומנת');
  ok(main.getRange(draftRow, 39).getValue() === false && main.getRange(draftRow, 2).getValue() === true, 'בגיליון: התחילה, לא הסתיימה');
  await p.click('.rail [data-nav="home"]'); await settle(p);
  ok((await txt(p, '.act[data-k="drafts"] .an')).trim() === '1', 'מסך הבית מזכיר את הטיוטה');
  await p.click('.act[data-k="drafts"]'); await settle(p);
  ok(/המשך טיוטה/.test(await txt(p, '.ph h1')) && (await txt(p, '[data-act="pkMash"] .v')).trim() === ro2.name, 'הטופס נפתח עם הנתונים');
  await pickOpt(p, 'pkSchool', 'בית ספר חדש לגמרי', 'בית ספר חדש לגמרי');
  ok((await txt(p, '[data-act="pkSchool"] .v')).trim() === 'בית ספר חדש לגמרי', 'ערך שאינו ברשימה מתקבל');
  await p.fill('#fKlass', "ז'1");
  await p.selectOption('#fShift', 'מדמח_א'); await settle(p);
  await pickOpt(p, 'pkLesson', '', 'מפגש 1');
  await pickOpt(p, 'pkRole', '', 'מפקדת'); await settle(p);
  await pickOpt(p, 'pkObserver', '', ro2.mef);
  await pickOpt(p, 'pkBoost', '', T.roster[30].name);
  ok(await p.isVisible('[data-k="boostFn"]'), 'נבחרה מתגברת — מופיע דירוג התפקוד');
  await p.click('[data-k="boostFn"][data-val="טוב"]');
  await rateAll(p, [2, 2, '-', 3, 2, 2]);
  ok(/חסר ציון/.test(await txt(p, '#fScore')), '"לא נצפה" — מוצג "חסר ציון"');
  await p.click('.rub[data-rub="2"] .rate button[data-val="3"]');
  await p.fill('#fKeep', 'קשר טוב'); await p.fill('#fImp', 'שליטה בחומר');
  await p.click('[data-act="fSave"][data-fin="1"]'); await finishAnyway(p);
  ok(main.getRange(draftRow, 39).getValue() === true && main.getRange(draftRow, 11).getValue() === T.roster[30].name && main.getRange(draftRow, 36).getValue() === 'טוב', 'הטיוטה הושלמה; המתגברת ותפקודה נכתבו');
  ok(await p.locator('.sc.big.low').count() === 1, 'ציון נמוך מסומן');
  ok(/המשוב עוד לא סומן/.test(await txt(p, '.callout')), 'בלי משוב — מוצגת בקשה לסמן');
  await p.click('[data-act="fbSet"][data-val="כן"]'); await settle(p);
  ok(main.getRange(draftRow, 38).getValue() === 'כן' && !(await p.isVisible('.callout')), 'סימון משוב בלחיצה אחת נכתב לגיליון');

  sec('טיוטה מקומית שלא נשמרה');
  await p.click('.rail [data-act="newObs"]'); await settle(p);
  await pickOpt(p, 'pkMash', '', T.roster[22].name);
  await p.fill('#fKeep', 'טקסט שלא נשמר');
  await p.waitForTimeout(650);
  await p.click('.rail [data-nav="list"]'); await settle(p);
  ok(await p.isVisible('.dlg') && /לצאת מהתצפית/.test(await txt(p, '.dlg')) && /נשמרת כטיוטה/.test(await txt(p, '.dlg')), 'יציאה באמצע — חלון: התצפית נשמרת כטיוטה');
  ok(/צא ושמור כטיוטה/.test(await txt(p, '.dlg [data-act="dlgOk"]')) && /הישאר בתצפית/.test(await txt(p, '.dlg .df [data-act="dlgClose"]')), 'שני כפתורים: צא ושמור כטיוטה / הישאר בתצפית');
  await p.click('.dlg .df [data-act="dlgClose"]'); await settle(p);
  ok(await p.evaluate(() => ST.view) === 'form' && (await p.inputValue('#fKeep')) === 'טקסט שלא נשמר', '"הישאר בתצפית" — נשארים בטופס, הטקסט במקומו');
  await p.click('.rail [data-nav="list"]'); await settle(p);
  await p.click('.dlg [data-act="dlgOk"]'); await settle(p);
  ok(await p.evaluate(() => ST.view) === 'list' && /נשמרת כטיוטה/.test(await toastText(p)), '"צא ושמור כטיוטה" — יוצאים, והודעה שהתצפית נשמרת');
  ok(await p.evaluate(() => !lsGet(HERE_KEY)), 'אחרי יציאה מסודרת — לא חוזרים לטופס ברענון');
  await p.click('.rail [data-act="newObs"]'); await settle(p);
  ok(/תצפית שלא הסתיימה/.test(await txt(p, '.callout')), 'בחזרה לטופס — מוצעת הטיוטה');
  await p.click('[data-act="draftUse"]'); await settle(p);
  ok((await p.inputValue('#fKeep')) === 'טקסט שלא נשמר' && (await txt(p, '[data-act="pkMash"] .v')).trim() === T.roster[22].name, 'הטיוטה שוחזרה');
  await p.evaluate(() => { FORM.dirty = false; lsDel(DRAFT_KEY); });

  sec('מש"קית שאינה בקובץ השיוך');
  await pickOpt(p, 'pkMash', 'שם חדש לגמרי', 'שם חדש לגמרי');
  ok(/לא נמצאה בקובץ השיוך/.test(await txt(p, '.auto.warn')), 'אזהרה ברורה');
  await p.evaluate(() => { FORM.dirty = false; FORM.saved = true; });

  sec('רשימה: חיפוש, סינון, מיון');
  await p.click('.rail [data-nav="list"]'); await settle(p);
  const total = await p.evaluate(() => X.valid.length + X.broken.length);
  ok((await txt(p, '.bar .cnt')).trim() === String(total), 'מונה הרשימה');
  await p.fill('[data-inp="listQ"]', ro.name); await p.waitForTimeout(350);
  const found = await p.locator('table.t tbody tr').count();
  ok(found >= 1 && (await txt(p, 'table.t tbody')).split(ro.name).length - 1 === found, 'חיפוש לפי שם: ' + found + ' תוצאות');
  ok(await p.evaluate(() => document.activeElement && document.activeElement.dataset.inp) === 'listQ', 'המיקוד נשאר בתיבת החיפוש');
  await p.click('[data-act="listClear"]'); await settle(p);
  await p.selectOption('[data-ch="listSt"]', 'low'); await settle(p);
  ok(await p.evaluate(() => listRows().every(o => o.s !== null && o.s < 70)), 'סינון ציון נמוך');
  await p.selectOption('[data-ch="listSt"]', 'madmach'); await settle(p);
  ok(await p.evaluate(() => listRows().length > 0 && listRows().every(o => /מדמח/.test(o.sh))), 'סינון מדמ"ח');
  await p.selectOption('[data-ch="listSt"]', ''); await settle(p);
  await p.click('th[data-k="s"]'); await settle(p);
  const sorted = await p.evaluate(() => Array.from(document.querySelectorAll('table.t tbody tr td:nth-child(7)')).map(td => parseFloat(td.innerText)).filter(x => !isNaN(x)));
  ok(sorted.length > 5 && sorted.every((v, i) => i === 0 || v <= sorted[i - 1]), 'מיון לפי ציון, מהגבוה לנמוך');
  ok(!(await p.isVisible('[data-act="csv"]')), 'אין כפתור ייצוא לאקסל');
  await p.focus('table.t tbody tr >> nth=0'); await p.keyboard.press('Enter'); await settle(p);
  ok(await p.evaluate(() => ST.view) === 'obs', 'Enter על שורה פותח את התצפית');

  sec('עריכה ויומן, מחיקה');
  await p.evaluate(r => go('obs', { r }), newRow); await settle(p);
  await p.click('[data-act="editObs"]'); await settle(p);
  ok((await p.inputValue('#fKeep')) === 'פתיחה חזקה\nשאלות פתוחות' && await p.locator('.rub[data-rub="0"] .rate .on').count() === 1, 'הטופס נטען עם הערכים הקיימים');
  ok(await p.isVisible('[data-d="0"]') && (await p.inputValue('[data-d="0"]')).includes('שולטת'), 'הפירוט הקיים נטען');
  ok(await p.locator('[data-act="fSave"]').count() === 1 && /שמור שינויים/.test(await txt(p, '.savebar')), 'תצפית שהסתיימה: כפתור אחד');
  await p.click('.rub[data-rub="1"] .rate button[data-val="5"]');
  await p.click('[data-act="fSave"]'); await settle(p);
  ok(main.getRange(newRow, 22).getValue() === 5, 'העריכה נכתבה');
  await p.click('.rail [data-nav="care"]'); await settle(p);
  await p.click('[data-act="tab"][data-t="log"]'); await settle(p);
  const logTxt = await txt(p, 'table.t tbody');
  ok(/חיבור מיומנויות/.test(logTxt) && /תצפית חדשה/.test(logTxt) && /הועבר משוב/.test(logTxt), 'יומן השינויים מציג עריכה, יצירה ומשוב');
  await p.evaluate(r => go('obs', { r }), draftRow); await settle(p);
  await p.click('[data-act="delObs"]');
  ok(/לשחזר אותה מסל המחזור/.test(await txt(p, '.dlg')), 'מחיקה מבקשת אישור');
  await p.click('.dlg [data-act="dlgClose"]');
  ok(main.getRange(draftRow, 3).getValue() === ro2.name, 'ביטול — לא נמחק');
  await p.click('[data-act="delObs"]'); await p.click('.dlg [data-act="dlgOk"]'); await settle(p);
  ok(main.getRange(draftRow, 3).getValue() === '' && await p.evaluate(() => ST.view) === 'list', 'אישור — נמחק, חזרה לרשימה');

  sec('מש"קיות, כרטיס, דוחות, טיפול');
  await p.click('.rail [data-nav="mash"]'); await settle(p);
  ok((await txt(p, '.bar .cnt')).trim() === String(await p.evaluate(() => X.universe.length)), 'כל המש"קיות מהשיוך');
  await p.click('table.t th[data-k="mc"]'); await settle(p);
  ok(await p.evaluate(() => {
    const i = [...document.querySelectorAll('table.t th')].findIndex(t => t.dataset.k === 'mc');
    const r = [...document.querySelectorAll('table.t tbody tr[data-n]')].map(t => [t.dataset.n, t.children[i].textContent.trim()]);
    const v = r.map(x => x[1]).filter(x => x !== '—');
    return r.length > 0 && r.every(x => x[1] === (person(x[0]).mc || '—')) && v.join() === v.slice().sort((a, b) => a.localeCompare(b, 'he')).join();
  }), 'עמודת מחזור: הערך מהשיוך, ואפשר למיין לפיו');
  await p.evaluate(() => { delete ST.sort.mash; render(); }); await settle(p);
  await p.selectOption('[data-ch="mashSt"]', 'never'); await settle(p);
  ok(await p.evaluate(() => mashRows().length > 0 && mashRows().every(s => s.total === 0)), 'סינון "טרם נצפו"');
  await p.selectOption('[data-ch="mashTr"]', 'מדמ"ח'); await settle(p);
  ok(await p.evaluate(() => mashRows().every(s => person(s.n).tr === 'מדמ"ח' && s.total === 0)), 'מסלול מדמ"ח + "טרם נצפו": רק מדמ"חיות שלא נצפו');
  ok(await p.evaluate(() => { ST.mash.st = ''; return mashRows().length === X.universe.filter(n => person(n).tr === 'מדמ"ח').length && mashRows().length > 0; }), 'מסלול מדמ"ח בלבד: כל המדמ"חיות');
  ok(await p.evaluate(() => fltValues('tr').sort().join(',') === ['גשרים', 'מדמ"ח'].sort().join(',')), 'מסלול גם בסינון הכללי');
  ok(await p.evaluate(() => withFilter({ tr: ['מדמ"ח'] }, function () { return X.valid.length > 0 && X.valid.every(o => person(o.m).tr === 'מדמ"ח'); })), 'סינון כללי לפי מסלול מסנן גם את התצפיות');
  // כיסוי מדמ"ח: נצפתה בשיעור מדמ"ח, ולא רק בקורס אחר
  await p.evaluate(() => ACT.mashClear()); await settle(p);
  await p.selectOption('[data-ch="mashSt"]', 'nomd'); await settle(p);
  const cov = await p.evaluate(() => {
    const md = X.universe.filter(n => person(n).tr === 'מדמ"ח'), has = n => D.obs.some(o => o.m === n && o.d && /מדמח/.test(o.sh));
    return { rows: mashRows().map(s => s.n).sort().join(), want: md.filter(n => !has(n)).sort().join(), md: md.length,
      other: md.filter(n => !has(n) && D.obs.some(o => o.m === n && o.d)).length, never: md.filter(n => !D.obs.some(o => o.m === n && o.d)).length, ok: md.filter(has).length };
  });
  ok(cov.rows === cov.want && cov.other > 0 && cov.ok > 0, 'מש"קיות: "לא נצפו בשיעור מדמ"ח" כולל גם מי שנצפתה רק בקורס אחר (' + JSON.stringify([cov.md, cov.ok, cov.other, cov.never]) + ')');
  await p.evaluate(() => { ACT.mashClear(); ST.tab.rep = 'mad'; go('rep'); }); await settle(p);
  const led = (await txt(p, '#main .ledger')).replace(/\s+/g, ' ');
  ok(led.indexOf(cov.ok + ' מתוך ' + cov.md) !== -1 && led.indexOf(cov.other + ' מתוך ' + cov.md) !== -1 && led.indexOf(cov.never + ' מתוך ' + cov.md) !== -1, 'דוח מדמ"ח: שלוש קבוצות הכיסוי (' + led + ')');
  ok(await p.evaluate(() => document.querySelectorAll('[data-act="go"][data-v="card"]').length) === cov.other + cov.never, 'ברירת המחדל: כל מי שחסרה לה תצפית במדמ"ח');
  await p.click('[data-act="madT"][data-val="other"]'); await settle(p);
  ok(await p.evaluate(() => document.querySelectorAll('[data-act="go"][data-v="card"]').length) === cov.other, 'רק מי שנצפו בקורסים אחרים');
  await p.evaluate(() => { ST.madT = ''; ST.tab.rep = 'nat'; });
  // סינון לפי שיפט
  await p.click('.rail [data-nav="mash"]'); await settle(p);
  await p.click('[data-act="fltOpen"]'); await p.click('.fdims [data-k="sh"]'); await settle(p);
  await p.click('.fopt[data-v="Shift2Ai"]'); await p.click('[data-act="fltApply"]'); await settle(p);
  ok(await p.evaluate(() => { const n = D.obs.filter(o => o.sh === 'Shift2Ai' && o.d && X.inUni[o.m]).length; return withFilter(fltOf('mash'), () => mashRows().reduce((a, s) => a + s.total, 0)) === n && n > 0; }), 'סינון שיפט במש"קיות: נספרות רק התצפיות בשיפט');
  ok((await txt(p, '.bar .cnt')).trim() === String(await p.evaluate(() => X.universe.length)) && /לא נצפתה בשיפט הזה/.test(await txt(p, '#main')), 'סינון שיפט לא מעלים מש"קיות, ומוסבר מה המשמעות');
  ok(await p.evaluate(() => withFilter(fltOf('mash'), () => mashRows().filter(s => madMissing(s.n)).length)) === cov.other + cov.never, 'כיסוי מדמ"ח לא משתנה כשמסננים שיפט אחר');
  await p.click('[data-act="fltClear"]'); await settle(p);
  await p.evaluate(() => go('home')); await settle(p);
  await p.click('[data-act="fltOpen"]');
  ok(!(await p.$('.fdims [data-k="sh"]')) && !!(await p.$('.fdims [data-k="ra"].on')), 'במסך הבית אין סינון שיפט');
  await p.click('.dlg .df [data-act="dlgClose"]');
  await p.click('.rail [data-nav="mash"]'); await settle(p);
  await p.evaluate(() => { ST.mash.st = 'never'; ST.mash.tr = ''; render(); }); await settle(p);
  await p.click('table.t tbody tr >> nth=0'); await settle(p);
  ok(/עוד לא נצפתה/.test(await txt(p, '#main')) && await p.isVisible('[data-v="form"][data-n]'), 'כרטיס למש"קית בלי תצפיות, עם קיצור להזנה');
  await p.click('.empty [data-v="form"]'); await settle(p);
  ok((await txt(p, '[data-act="pkMash"] .v')).trim().length > 2 && (await txt(p, '[data-act="pkRashut"] .v')).trim().length > 1, '"תצפית חדשה עליה" פותח טופס עם המש"קית והרשות');
  await p.click('.rail [data-nav="rep"]'); await settle(p);
  for (const t of ['nat', 'dim', 'resp', 'obsv', 'month', 'mad']) {
    if (await p.locator('.back[data-t="hub"]').count()) { await p.click('.back[data-t="hub"]'); await settle(p); }
    await p.click(`.hub-c[data-t="${t}"]`); await settle(p);
    ok(await p.locator('#main .sheet').count() >= 1 && !/המסך לא נטען/.test(await txt(p, '#main')), 'דוח "' + t + '" מוצג');
  }
  await p.click('.back[data-t="hub"]'); await settle(p); await p.click('.hub-c[data-t="nat"]'); await settle(p);
  const foot = parseFloat((await txt(p, 'table.t tfoot td:last-child')).trim()), avg = await p.evaluate(() => X.nat.avg);
  ok(Math.abs(foot - avg) < 1, 'סכום "תרומה לציון" צמוד לממוצע הכללי: ' + foot + ' מול ' + avg.toFixed(1));
  await p.click('.back[data-t="hub"]'); await settle(p); await p.click('.hub-c[data-t="dim"]'); await settle(p);
  for (const d of ['sc', 'sh', 'mz', 'pl', 'mc', 'm', 'ra']) { await p.selectOption('[data-ch="repDim"]', d); await settle(p); ok(await p.locator('table.t tbody tr').count() > 0, 'פילוח לפי ' + d); }
  const sumN = await p.evaluate(() => pivot(X.valid, o => o.ra).reduce((s, r) => s + r.n, 0) === X.valid.filter(o => o.ra).length);
  ok(sumN, 'סכום הפילוח שווה למספר התצפיות');
  await p.click('table.t tbody tr >> nth=0'); await settle(p);
  ok(await p.evaluate(() => ST.view === 'list' && ST.list.ra !== ''), 'לחיצה על שורת פילוח פותחת את התצפיות שלה');
  await p.click('.rail [data-nav="care"]'); await settle(p);
  for (const t of ['alerts', 'reco', 'risk', 'quality']) {
    await p.click(`[data-act="tab"][data-t="${t}"]`); await settle(p);
    ok(!/המסך לא נטען/.test(await txt(p, '#main')) && await p.locator('#main .sheet').count() >= 1, 'טיפול "' + t + '" מוצג');
  }
  const q = await p.evaluate(() => { const q = quality(); return { u: q.unknown.map(x => x.n + '>' + x.best), r: q.roster.length, o: q.obs.length }; });
  ok(q.u.some(x => /נטע חלפוןן/.test(x)) && q.r >= 2, 'בקרת נתונים מזהה שם לא מוכר ושורת שיוך משובשת');
  await p.click('[data-act="tab"][data-t="alerts"]'); await settle(p);
  const a0 = await p.evaluate(() => X.alerts.length);
  await p.click('table.t [data-act="fbSet"] >> nth=0'); await settle(p);
  ok(await p.evaluate(() => ST.view) === 'care' && await p.evaluate(() => X.alerts.length) === a0 - 1, 'סימון משוב מתוך טבלת ההתראות — ההתראה נסגרת ונשארים במסך');

  sec('ניהול משתמשים');
  await p.click('.rail [data-nav="adm"]'); await settle(p);
  ok(await p.locator('table.t tbody tr').count() === 1, 'המנהל הקבוע היחיד');
  await p.click('[data-act="userEdit"][data-email=""]');
  await p.fill('#uEmail', 'aviya@cyber.org.il'); await p.selectOption('#uRole', 'מנה"ד');
  await p.evaluate(() => document.querySelectorAll('.toast').forEach(t => t.remove()));
  await p.click('[data-act="userSave"]'); await p.waitForFunction(() => document.querySelector('.toast'), null, { timeout: 5000 }).catch(() => {});
  ok(/חובה לבחור שם/.test(await toastText(p)) && await p.isVisible('.dlg'), 'מנה"ד בלי שם — שגיאה והחלון נשאר');
  await p.fill('#uName', 'אביה בצלאל'); await p.click('[data-act="userSave"]'); await settle(p);
  ok(await p.locator('table.t tbody tr').count() === 2 && /אביה בצלאל/.test(await txt(p, 'table.t')), 'המשתמש נוסף');
  await p.click('[data-act="userEdit"][data-email=""]');
  await p.fill('#uEmail', 'boss@cyber.org.il'); await p.selectOption('#uRole', 'צופה'); await p.click('[data-act="userSave"]'); await settle(p);
  await p.click('[data-act="userEdit"][data-email=""]');
  await p.fill('#uEmail', 'noa@cyber.org.il'); await p.selectOption('#uRole', 'מנה"ד מחוזי');
  ok(await p.isVisible('#uScopeBox'), 'למחוזי מופיעה בחירת מחוז');
  await p.selectOption('#uScope', 'צפון'); await p.fill('#uName', 'נועה'); await p.click('[data-act="userSave"]'); await settle(p);
  await p.click('[data-act="tab"][data-t="sys"]'); await settle(p);
  await p.evaluate(() => document.querySelectorAll('.toast').forEach(t => t.remove()));
  await p.click('[data-act="sysPres"]'); await p.waitForFunction(() => document.querySelector('.toast'), null, { timeout: 5000 }).catch(() => {});
  ok(/מצגת/.test(await toastText(p)), 'מצגת בלי דשבורד — הודעת שגיאה מובנת');
  await p.click('[data-act="refresh"] >> nth=0'); await settle(p);
  ok(/עודכנו/.test(await toastText(p)), 'רענון נתונים');
  allErrors.push(...s.errors); await s.ctx.close();

  /* ================= תפקידים ================= */
  sec('מנה"ד');
  s = await open({ browser, T, S, email: 'aviya@cyber.org.il' }); p = s.page;
  ok(!(await p.isVisible('.rail [data-nav="adm"]')), 'אין "ניהול"');
  ok(!(await p.isVisible('.rail [data-nav="concl"]')), 'אין "מסקנות" (רק למנהל)');
  await p.evaluate(() => go('concl')); await settle(p);
  ok(/למנהל המערכת בלבד/.test(await txt(p, '#main')) && !(await p.locator('.clist').count()), 'מסך המסקנות חסום גם בגישה ישירה');
  await p.evaluate(() => go('home')); await settle(p);
  ok(/מש"קיות באחריותך/.test(await txt(p, '.hero .lead')), 'שורת ההיקף מסבירה מה מוצג');
  const scopeOk = await p.evaluate(() => D.obs.every(o => D.mine.indexOf(o.m) !== -1 || o.mn === 'אביה בצלאל' || o.ob === 'אביה בצלאל'));
  ok(scopeOk && await p.evaluate(() => D.obs.length) > 0, 'רואה רק את שבאחריותה');
  ok(await p.evaluate(() => D.roster.every(r => r.pid === undefined)), 'מספרים אישיים לא נשלחים לדפדפן');
  await p.click('.rail [data-act="newObs"]'); await settle(p);
  ok((await txt(p, '[data-act="pkRole"] .v')).trim() === 'מנהד אזורי' && (await txt(p, '[data-act="pkObserver"] .v')).trim() === 'אביה בצלאל', 'התפקיד והשם מולאו מראש');
  await p.click('[data-act="pkMash"]'); await p.waitForSelector('.dlg .grp');
  ok(/באחריותך/.test(await txt(p, '.dlg .grp')), 'בבחירת מש"קית, שלה מופיעות ראשונות');
  await p.click('.dlg [data-act="dlgClose"]');
  await p.evaluate(() => go('obs', { r: D.obs.filter(o => !o.e)[0].r })); await settle(p);
  ok(!(await p.isVisible('[data-act="editObs"]')) && !(await p.isVisible('[data-act="delObs"]')), 'תצפית של אחר: בלי עריכה ובלי מחיקה');
  await p.evaluate(() => go('adm')); await settle(p);
  ok(/מנהלי המערכת בלבד/.test(await txt(p, '#main')), 'ניסיון להגיע לניהול — חסום');
  await p.evaluate(() => go('care')); await settle(p);
  ok(!(await p.isVisible('[data-t="log"]')), 'אין יומן שינויים');
  allErrors.push(...s.errors); await s.ctx.close();

  sec('צופה');
  s = await open({ browser, T, S, email: 'boss@cyber.org.il' }); p = s.page;
  ok(!(await p.isVisible('.rail [data-act="newObs"]')), 'אין כפתור תצפית חדשה');
  ok(await p.evaluate(() => D.obs.length) === S.call('almogt@cyber.org.il', 'apiInit').obs.length, 'רואה הכל');
  await p.evaluate(() => go('form')); await settle(p);
  ok(/אין הרשאת הזנה/.test(await txt(p, '#main')), 'הטופס חסום');
  allErrors.push(...s.errors); await s.ctx.close();

  sec('מתצפת חדש, בנייד');
  s = await open({ browser, T, S, email: 'newbie@cyber.org.il', viewport: { width: 390, height: 844 }, dpr: 2, touch: true }); p = s.page;
  ok(/עוד אין כאן תצפיות/.test(await txt(p, '#main')) && await p.isVisible('.empty [data-act="newObs"]'), 'מצב ריק עם הזמנה לפעולה');
  ok(await p.isVisible('.tabbar') && !(await p.isVisible('.rail')), 'בנייד: סרגל תחתון');
  await p.tap('.tabbar .plus'); await settle(p);
  await pickOpt(p, 'pkMash', '', T.roster[25].name);
  await pickOpt(p, 'pkObserver', 'ישראל ישראלי', 'ישראל ישראלי');
  await saveDraft(p, true); await settle(p);
  ok(await p.evaluate(() => D.obs.length) === 1 && await p.evaluate(() => ST.view) === 'obs', 'טיוטה נשמרה מהנייד');
  const noScroll = await p.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 1);
  ok(noScroll, 'אין גלילה אופקית בנייד');
  await p.tap('.tabbar [data-nav="more"]');
  ok(await p.isVisible('.dlg') && !/ניהול/.test(await txt(p, '.dlg .opts')), 'תפריט "עוד" בלי ניהול');
  await p.tap('.dlg .opt[data-v="rep"]'); await settle(p);
  ok(await p.evaluate(() => ST.view) === 'rep' && !(await p.isVisible('.dlg')), 'ניווט מהתפריט סוגר אותו');
  await p.reload(); await p.waitForFunction(() => window.D && !document.querySelector('#busy.on')); await settle(p);
  await p.tap('.tabbar .plus'); await settle(p);
  ok((await txt(p, '[data-act="pkObserver"] .v')).trim() === 'ישראל ישראלי', 'השם נזכר לתצפית הבאה');
  for (const v of ['home', 'list', 'mash', 'rep', 'care']) {
    await p.evaluate(v => { if (window.FORM) { FORM.dirty = false; FORM.saved = true; } go(v); }, v); await settle(p);
    ok(await p.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 1), 'בלי גלילה אופקית: ' + v);
  }
  await p.evaluate(() => window.__histCb({ state: { v: 'list', p: {} } })); await settle(p);
  ok(await p.evaluate(() => ST.view) === 'list', 'כפתור "חזרה" של הדפדפן מנווט בתוך האתר');
  allErrors.push(...s.errors); await s.ctx.close();

  sec('כניסה חסומה');
  s = await open({ browser, T, S, email: 'x@gmail.com' }); p = s.page;
  ok(await p.isVisible('#gate') && /אין הרשאה/.test(await txt(p, '#gateMsg')) && !(await p.isVisible('#app')), 'חשבון חיצוני — מסך חסימה');
  allErrors.push(...s.errors); await s.ctx.close();
  s = await open({ browser, T, S, email: '' }); p = s.page;
  ok(await p.isVisible('#lgEmail') && !(await p.isVisible('#app')), 'בלי זהות — מסך כניסה');
  allErrors.push(...s.errors); await s.ctx.close();

  sec('כניסה בקוד במייל (כל מי ש-Google לא מזהה)');
  delete T.wb.props.W_OPEN;
  s = await open({ browser, T, S, email: '', viewport: { width: 390, height: 844 }, touch: true }); p = s.page;
  ok(await p.isVisible('#lgEmail') && !(await p.isVisible('#app')), 'בלי זהות מ-Google — מסך כניסה בקוד');
  ok(await p.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 1), 'מסך הכניסה בלי גלילה אופקית בנייד');
  await p.fill('#lgEmail', 'bad-email'); await p.click('[data-act="loginSend"]');
  ok(/לא תקינה/.test(await toastText(p)), 'כתובת לא תקינה — הודעה');
  const mail0 = T.wb.mail.length;
  await p.fill('#lgEmail', 'Guest.Two@Gmail.com'); await p.press('#lgEmail', 'Enter'); await settle(p);
  ok(T.wb.mail.length === mail0 + 1 && T.wb.mail[mail0].to === 'guest.two@gmail.com', 'Enter שולח קוד למייל');
  ok(await p.isVisible('#lgCode') && /guest.two@gmail.com/.test(await txt(p, '#gateMsg')), 'מסך הקלדת קוד מציג לאן נשלח');
  const gcode = /(\d{6})$/.exec(T.wb.mail[mail0].subject)[1];
  await p.fill('#lgCode', gcode === '000000' ? '111111' : '000000'); await p.click('[data-act="loginVerify"]'); await settle(p);
  ok(/שגוי/.test(await toastText(p)) && await p.isVisible('#lgCode'), 'קוד שגוי — הודעה, נשארים במסך');
  await p.fill('#lgCode', gcode); await p.press('#lgCode', 'Enter');
  await p.waitForFunction(() => document.getElementById('gate').hidden, null, { timeout: 15000 }); await settle(p);
  ok(await p.evaluate(() => D.user.email === 'guest.two@gmail.com' && D.user.role === 'משתמש' && D.user.via === 'code'), 'נכנס כ"משתמש" עם המייל שאומת');
  ok(/guest.two/.test(await txt(p, '.hero')), 'הברכה עם השם מהמייל');
  ok(await p.evaluate(() => /^[0-9a-f]{48}$/.test(localStorage.getItem('niturTok') || '')), 'האסימון נשמר בדפדפן');
  await p.reload(); await p.waitForFunction(() => window.D && document.getElementById('gate').hidden, null, { timeout: 15000 }); await settle(p);
  ok(await p.evaluate(() => D.user.email) === 'guest.two@gmail.com', 'אחרי רענון — עדיין מחובר');
  await p.tap('.tabbar [data-nav="more"]');
  ok(/יציאה/.test(await txt(p, '.dlg .opts')), 'בתפריט "עוד" יש יציאה');
  await p.tap('.dlg [data-act="logout"]'); await settle(p);
  ok(await p.isVisible('#lgEmail') && await p.evaluate(() => !localStorage.getItem('niturTok') && !localStorage.getItem('niturSnap')), 'יציאה מחזירה למסך הכניסה ומוחקת את האסימון ואת הנתונים השמורים');
  ok(Object.keys(T.wb.props).filter(k => k.indexOf('wtok_') === 0).length === 0, 'יציאה מוחקת את האסימון גם בשרת');
  allErrors.push(...s.errors); await s.ctx.close();

  sec('כניסה בקוד שפגה');
  s = await open({ browser, T, S, email: '' }); p = s.page;
  await p.evaluate(() => { localStorage.setItem('niturTok', 'f'.repeat(48)); });
  await p.reload(); await p.waitForSelector('#lgEmail'); await settle(p);
  ok(/פגה/.test(await txt(p, '#gateMsg')) && await p.evaluate(() => !localStorage.getItem('niturTok')), 'אסימון שפג — הודעה ומסך כניסה');
  allErrors.push(...s.errors); await s.ctx.close();

  sec('משתמש ארגוני לא רואה יציאה');
  s = await open({ browser, T, S }); p = s.page;
  ok(!(await p.isVisible('.rail [data-act="logout"]')), 'זהות Google — בלי כפתור יציאה');
  allErrors.push(...s.errors); await s.ctx.close();

  T.wb.props.W_OPEN = '0';

  sec('אתר פתוח: משתמש gmail, בנייד');
  delete T.wb.props.W_OPEN;
  s = await open({ browser, T, S, email: 'guest.m@gmail.com', viewport: { width: 390, height: 844 }, dpr: 2, touch: true }); p = s.page;
  ok(await p.evaluate(() => document.getElementById('gate').hidden && D.user.role === 'משתמש'), 'משתמש gmail נכנס כ"משתמש"');
  ok(/(בוקר טוב|צהריים טובים|ערב טוב|לילה טוב), guest.m/.test(await txt(p, '.hero')) && /כל התצפיות/.test(await txt(p, '#main')), 'ברכה עם השם, וכל התצפיות');
  ok(await p.evaluate(() => D.obs.length > 100), 'רואה את כל התצפיות');
  await p.tap('.tabbar [data-nav="more"]');
  ok(!/ניהול/.test(await txt(p, '.dlg .opts')) && /guest.m@gmail.com/.test(await txt(p, '.dlg')), 'בלי ניהול, ומוצג המייל');
  await p.tap('.dlg [data-act="dlgClose"]');
  const nObs = await p.evaluate(() => D.obs.length);
  await p.tap('.tabbar .plus'); await settle(p);
  await pickOpt(p, 'pkMash', '', T.roster[30].name);
  await pickOpt(p, 'pkObserver', 'ישראל ישראלי', 'ישראל ישראלי');
  await saveDraft(p, true); await settle(p);
  ok(await p.evaluate(() => D.obs.length) === nObs + 1, 'משתמש gmail שמר תצפית');
  await p.evaluate(() => { if (window.FORM) { FORM.dirty = false; FORM.saved = true; } go('home'); }); await settle(p);
  const my = await p.$$eval('.my3 .my b', b => b.map(x => x.innerText.trim()));
  ok(my[0] === '1' && my[1] === '1', 'האזור האישי: הזנתי 1, טיוטה פתוחה 1');
  await p.tap('.my3 .my[data-st="mydraft"]'); await settle(p);
  ok(await p.evaluate(() => ST.view === 'list' && document.querySelectorAll('#main .li').length === 1), '"טיוטות פתוחות" מציג רק את הטיוטה שלי');
  for (const v of ['home', 'list', 'mash', 'rep', 'care']) {
    await p.evaluate(v => { if (window.FORM) { FORM.dirty = false; FORM.saved = true; } go(v); }, v); await settle(p);
    ok(await p.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 1), 'בלי גלילה אופקית: ' + v);
  }
  await p.evaluate(() => go('list')); await settle(p);
  ok(await p.isVisible('[data-act="listFx"]') && !(await p.isVisible('[data-ch="listRa"]')), 'בנייד: הסינונים מוסתרים מאחורי "סינון"');
  await p.tap('[data-act="listFx"]'); await settle(p);
  await p.selectOption('[data-ch="listSt"]', 'low'); await settle(p);
  ok(/סינון · 1/.test(await txt(p, '[data-act="listFx"]')) && /מתוך/.test(await txt(p, '.bar .cnt')), 'סינון פעיל מסומן בכפתור, והמונה מתעדכן');
  await p.tap('[data-act="listClear"]'); await settle(p);
  ok(!/·/.test(await txt(p, '[data-act="listFx"]')), 'נקה סינון');
  await p.evaluate(() => { go('rep'); ST.tab.rep = 'dim'; render(); }); await settle(p);
  const tw = await p.evaluate(() => {
    const t = document.querySelector('.tw'), ths = [...t.querySelectorAll('th')];
    const before = ths[0].getBoundingClientRect().right;
    const first = { right: Math.round(before), vw: window.innerWidth, second: ths[1].innerText.trim(), more: t.parentNode.classList.contains('tw-more') };
    t.scrollLeft = -200;
    first.stuck = Math.abs(ths[0].getBoundingClientRect().right - before) < 2;
    return first;
  });
  ok(tw.right <= tw.vw && tw.second.indexOf('ממוצע') === 0, 'בדוחות בנייד: השם בצד ימין, והממוצע מיד אחריו');
  ok(tw.more, 'טבלה רחבה מסומנת שיש עוד עמודות');
  ok(tw.stuck, 'עמודת השם נשארת במקום בגלילה לצד');
  allErrors.push(...s.errors); await s.ctx.close();

  sec('שני אנשים עורכים את אותה תצפית');
  {
    T.wb.props.W_EDIT_ALL = '1';   // רלוונטי רק כשהמנהל פתח עריכה לכולם
    const s1 = await open({ browser, T, S, email: 'x1@gmail.com' }), s2 = await open({ browser, T, S, email: 'x2@gmail.com' });
    const r = await s1.page.evaluate(() => D.obs.filter(o => o.dn && o.fb !== 'כן')[0].r);
    for (const q of [s1.page, s2.page]) { await q.evaluate(r => go('form', { r }), r); await settle(q); await q.waitForFunction(() => FORM && !FORM.loading && FORM.v); }
    await s1.page.fill('#fKeep', 'נשמר ראשון'); await s1.page.click('[data-act="fSave"][data-fin="1"]'); await settle(s1.page);
    ok(await s1.page.evaluate(() => ST.view) === 'obs', 'הראשון שמר');
    await s2.page.fill('#fKeep', 'נשמר שני'); await s2.page.click('[data-act="fSave"][data-fin="1"]'); await settle(s2.page);
    ok(/מישהו אחר שמר/.test(await toastText(s2.page)) && await s2.page.evaluate(() => ST.view) === 'form', 'השני מקבל הודעה ונשאר בטופס');
    ok((await s2.page.inputValue('#fKeep')) === 'נשמר שני', 'מה שהשני כתב נשאר בטופס');
    const o2 = await s2.page.evaluate(r => D.obs.filter(o => o.r === r)[0], r);
    ok(S.call('almogt@cyber.org.il', 'apiObservation', [r, o2.m + '|' + o2.d]).x.keep === 'נשמר ראשון', 'השמירה של הראשון לא נדרסה');
    const fbBtns = await s1.page.locator('[data-act="fbSet"]').count();
    await s1.page.click('[data-act="fbSet"]'); await settle(s1.page);
    ok(fbBtns > 0 && /עודכן/.test(await toastText(s1.page)), 'סימון משוב מדף התצפית');
    await s1.page.evaluate(r => go('form', { r }), r); await settle(s1.page); await s1.page.waitForFunction(() => FORM && !FORM.loading && FORM.v);
    await s1.page.fill('#fKeep', 'אחרי סימון משוב'); await s1.page.click('[data-act="fSave"][data-fin="1"]'); await settle(s1.page);
    ok(await s1.page.evaluate(() => ST.view) === 'obs', 'אחרי שינוי משוב — עריכה נשמרת בלי התנגשות שווא');
    allErrors.push(...s1.errors, ...s2.errors); await s1.ctx.close(); await s2.ctx.close();
    delete T.wb.props.W_EDIT_ALL;
  }

  s = await open({ browser, T, S }); p = s.page;
  ok(await p.evaluate(() => D.user.isAdmin) && await p.isVisible('.rail [data-v="adm"]'), 'אלמוג עדיין מנהל, עם ניהול');
  allErrors.push(...s.errors); await s.ctx.close();
  T.wb.props.W_OPEN = '0';

  sec('מעקב מהתצפית הקודמת');
  {
    const T7 = build(), S7 = new Server(T7.wb, [OUT + 'gas/SheetCode.gs', OUT + 'gas/WebApp.gs']);
    const s7 = await open({ browser, T: T7, S: S7 }); const p = s7.page;
    const prev = await p.evaluate(() => { const o = X.valid.filter(o => o.dn && o.d)[0]; return { m: o.m, r: o.r, c0: o.c[0] }; });
    const prevImp = S7.call('almogt@cyber.org.il', 'apiObservation', [prev.r]).x.improve;
    await p.click('.rail [data-act="newObs"]'); await settle(p);
    ok(!(await p.isVisible('.sheet.follow')), 'בלי מש"קית — אין פאנל מעקב');
    await pickOpt(p, 'pkMash', prev.m, prev.m);
    await p.waitForSelector('.sheet.follow .txt', { timeout: 8000 });
    ok((await txt(p, '.sheet.follow')).indexOf(prevImp) !== -1, 'מוצגות הנקודות לשיפור מהתצפית הקודמת');
    ok(typeof prev.c0 !== 'number' || (await txt(p, '.rub[data-rub="0"] .prev-sc b')).trim() === String(prev.c0), 'ליד כל קריטריון — הציון הקודם');
    await p.click('.follow [data-act="fSeg"][data-val="השתפרה חלקית"]');
    await p.fill('#fFollowNote', 'שיפור בניהול הזמן');
    await p.fill('#fGoals', 'סיכום בסוף כל שיעור');
    await pickOpt(p, 'pkObserver', 'ישראל ישראלי', 'ישראל ישראלי');
    await saveDraft(p); await settle(p);
    const nr = await p.evaluate(() => ST.p.r);
    const saved = S7.call('almogt@cyber.org.il', 'apiObservation', [nr]);
    ok(saved.fo === 'השתפרה חלקית' && saved.x.followNote === 'שיפור בניהול הזמן' && saved.x.goals === 'סיכום בסוף כל שיעור', 'המעקב והיעדים נשמרו בגיליון');
    ok(/השתפרה חלקית/.test(await txt(p, '.sheet.follow')) && /סיכום בסוף כל שיעור/.test(await txt(p, '#main')), 'בדף התצפית מוצגים המעקב והיעדים');
    allErrors.push(...s7.errors); await s7.ctx.close();
  }

  sec('מחוון, שליחת משוב ותצפיות משותפות');
  {
    const T9 = build(), S9 = new Server(T9.wb, [OUT + 'gas/SheetCode.gs', OUT + 'gas/WebApp.gs']);
    const s9 = await open({ browser, T: T9, S: S9 }); const p = s9.page;
    await p.evaluate(() => go('form', {})); await settle(p);
    ok(!(await p.isVisible('.rub[data-rub="0"] .rb-now')), 'לפני בחירת ציון — אין הסבר');
    await p.click('.rub[data-rub="0"] .rate button[data-val="5"]');
    ok(/^5:/.test((await txt(p, '.rub[data-rub="0"] .rb-now')).trim()), 'אחרי בחירת 5 — מוצג מה אומר 5');
    await p.click('.rub[data-rub="0"] [data-act="fRub"]');
    ok(await p.locator('.rub[data-rub="0"] .rb dd').count() === 4 && await p.locator('.rub[data-rub="0"] .rb dd.on').count() === 1, 'המחוון המלא נפתח, והציון שנבחר מודגש');
    await p.evaluate(() => { FORM.dirty = false; FORM.saved = true; go('obs', { r: X.valid.filter(o => o.dn && o.fb !== 'כן')[0].r }); }); await settle(p);
    await p.click('[data-act="sendFb"]'); await settle(p);
    const mails0 = T9.wb.mail.length;
    await s9.ctx.route(/mail\.google\.com/, r => r.fulfill({ contentType: 'text/html', body: 'ok' }));
    await p.click('[data-act="fbOpen"][data-k="gmail"]');
    ok(/לא תקינה/.test(await toastText(p)) && await p.isVisible('#sfTo'), 'בלי כתובת לא נפתח מייל');
    await p.fill('#sfTo', 'mash.two@gmail.com');
    const [pop] = await Promise.all([s9.ctx.waitForEvent('page'), p.click('[data-act="fbOpen"][data-k="gmail"]')]);
    await pop.waitForURL(/mail\.google\.com/); const pu = new URL(pop.url()); await pop.close(); await settle(p);
    ok(pu.searchParams.get('to') === 'mash.two@gmail.com' && /משוב תצפית/.test(pu.searchParams.get('su')) && !!pu.searchParams.get('authuser'), 'נפתח מייל חדש בתיבה של המשתמש, עם הנמענת והנושא');
    ok(T9.wb.mail.length === mails0, 'השרת לא שלח כלום');
    ok(await p.evaluate(() => X.byRow[ST.p.r].fb !== 'כן'), 'לא מסומן כהועבר לפני שהמשתמש מאשר ששלח');
    await p.click('[data-act="fbSent"]'); await settle(p);
    ok(await p.evaluate(() => X.byRow[ST.p.r].fb === 'כן') && !(await p.isVisible('.dlg')), 'אחרי "שלחתי" המשוב מסומן והחלון נסגר');
    await p.click('[data-act="sendFb"]'); await settle(p);
    ok((await p.inputValue('#sfTo')) === 'mash.two@gmail.com', 'בפעם הבאה המייל כבר ממולא');
    await p.click('[data-act="dlgClose"]');
    await p.evaluate(() => { go('rep'); ST.tab.rep = 'obsv'; render(); }); await settle(p);
    const jointN = await p.evaluate(() => jointPairs().length);
    ok(/תצפיות משותפות לכיול/.test(await txt(p, '#main')) && (jointN === 0 || await p.locator('[data-tw] tbody tr, .tw table').count() > 0), 'דוח התצפיות המשותפות מוצג');
    allErrors.push(...s9.errors); await s9.ctx.close();
  }

  sec('אוטומציות במסך הניהול');
  {
    const T11 = build(), S11 = new Server(T11.wb, [OUT + 'gas/SheetCode.gs', OUT + 'gas/WebApp.gs']);
    const s11 = await open({ browser, T: T11, S: S11 }); const p = s11.page;
    await p.evaluate(() => { ST.tab.adm = 'sys'; go('adm'); }); await settle(p);
    await p.waitForSelector('[data-act="autoSet"]');
    ok(/כבוי/.test(await txt(p, '#main')) && (await txt(p, '[data-act="autoSet"]')).trim() === 'הפעל אוטומציות', 'האוטומציות מוצגות ככבויות');
    await p.click('[data-act="autoSet"]'); await settle(p);
    ok(T11.wb.triggers.filter(t => /^wJob/.test(t.fn)).length === 3 && (await p.locator('#auto .chip.green').count()) === 3, 'הפעלה בלחיצה — 3 הרצות פעילות');
    await p.click('[data-act="autoRun"][data-n="wJobWeekly"]'); await settle(p);
    await p.click('.dlg .btn.pri'); await settle(p);
    ok(/הסיכום נשלח והגיבוי נשמר/.test(await toastText(p)) && T11.wb.drive.copies.length === 1, '"שלח עכשיו" — סיכום וגיבוי');
    await p.waitForSelector('[data-act="autoSet"]');
    await p.click('[data-act="autoSet"]'); await settle(p);
    await p.click('.dlg .btn.pri'); await settle(p);
    ok(T11.wb.triggers.filter(t => /^wJob/.test(t.fn)).length === 0 && T11.wb.triggers.length === 2, 'כיבוי (עם אישור) — ההרצות של הגיליון נשארו');
    allErrors.push(...s11.errors); await s11.ctx.close();
  }

  sec('גרסה גלויה, ושחזור מהיומן');
  {
    const T14 = build(), S14 = new Server(T14.wb, [OUT + 'gas/SheetCode.gs', OUT + 'gas/WebApp.gs']);
    T14.wb.props.W_EDIT_ALL = '1';   // הבדיקה: מישהו אחר ערך בטעות, והמנהל משחזר
    const s14 = await open({ browser, T: T14, S: S14 }); const p = s14.page;
    await p.evaluate(() => { ST.tab.adm = 'sys'; go('adm'); }); await settle(p);
    ok(/גרסת הממשק\s*\d+\.\d+ · נבנה \d{4}-\d{2}-\d{2}/.test(await txt(p, '#main')) && !(await p.isVisible('.callout.bad')), 'גרסה ותאריך בנייה מוצגים, בלי אזהרה כשהגרסאות זהות');
    await p.evaluate(() => { D.cfg.version = '2.0'; render(); });
    ok(/לא מאותה גרסה/.test(await txt(p, '.callout.bad')), 'כשהשרת מגרסה אחרת — אזהרה עם הוראות');
    const o = S14.call('almogt@cyber.org.il', 'apiInit').obs.filter(x => x.dn)[0];
    const keep0 = S14.call('almogt@cyber.org.il', 'apiObservation', [o.r]).x.keep;
    S14.call('dana@cyber.org.il', 'apiSave', [{ row: o.r, fp: o.m + '|' + o.d, f: { mashakit: o.m, date: o.d, keep: 'טעות' } }]);
    await p.evaluate(() => { ST.log = null; ST.tab.care = 'log'; go('care'); }); await settle(p);
    await p.waitForSelector('[data-act="logUndo"]');
    await p.locator('tr', { hasText: 'טעות' }).locator('[data-act="logUndo"]').first().click(); await settle(p);
    await p.click('.dlg .btn.pri'); await settle(p);
    ok(/שוחזר/.test(await toastText(p)) && S14.call('almogt@cyber.org.il', 'apiObservation', [o.r]).x.keep === keep0, 'כפתור "שחזר" ביומן מחזיר את הערך הקודם');
    allErrors.push(...s14.errors); await s14.ctx.close();
  }

  sec('עדכון גרסה בלחיצה');
  {
    const fs = require('fs');
    const T16 = build(), S16 = new Server(T16.wb, [OUT + 'gas/SheetCode.gs', OUT + 'gas/WebApp.gs']);
    const GS = fs.readFileSync(OUT + 'gas/WebApp.gs', 'utf8');
    const HTML = fs.readFileSync(OUT + 'dist/WebAppUI.html', 'utf8').replace(/BUILD = '[^']*'/, "BUILD = '2099-01-01 (newer)'");
    const project = { files: [{ name: 'appsscript', type: 'JSON', source: '{}' }, { name: 'WebApp', type: 'SERVER_JS', source: 'old' }, { name: 'WebAppUI', type: 'HTML', source: 'old' }] };
    const dep = { deploymentId: 'DEP1', deploymentConfig: { versionNumber: 3 }, entryPoints: [{ entryPointType: 'WEB_APP', webApp: { url: 'https://script.google.com/macros/s/FAKE/exec' } }] };
    T16.wb.fetch = (url, opt) => {
      if (/raw\.githubusercontent\.com/.test(url)) return { code: 200, body: /WebApp\.gs/.test(url) ? GS : HTML };
      const m = url.match(/SCRIPT1(\/.*)$/), meth = (opt.method || 'get').toLowerCase(), body = opt.payload ? JSON.parse(opt.payload) : null;
      if (m[1] === '/content') { if (meth === 'put') project.files = body.files; return { code: 200, body: JSON.stringify(project) }; }
      if (m[1] === '/versions') return { code: 200, body: '{"versionNumber":4}' };
      if (m[1] === '/deployments') return { code: 200, body: JSON.stringify({ deployments: [dep] }) };
      if (/^\/deployments\//.test(m[1])) { dep.deploymentConfig.versionNumber = body.deploymentConfig.versionNumber; return { code: 200, body: '{}' }; }
      return { code: 500, body: '' };
    };
    const s16 = await open({ browser, T: T16, S: S16 }); const p = s16.page;
    await p.evaluate(() => { ST.tab.adm = 'sys'; go('adm'); }); await settle(p);
    await p.click('[data-act="updCheck"]'); await settle(p);
    ok(/2099-01-01/.test(await txt(p, '#main')) && await p.isVisible('[data-act="updApply"]'), 'בדיקת עדכון מציגה את הגרסה החדשה ב-GitHub');
    await p.click('[data-act="updApply"]'); await settle(p);
    await p.click('.dlg .btn.pri'); await settle(p);
    ok(dep.deploymentConfig.versionNumber === 4 && project.files.filter(f => f.name === 'WebAppUI')[0].source === HTML, 'עדכן עכשיו — הקבצים הוחלפו והפריסה עברה לגרסה 4');
    ok(/עודכן לגרסה 4/.test(await txt(p, '#main')) && /רענן את הדף/.test(await txt(p, '#main')), 'הודעה ברורה: רענן כדי לעבור לגרסה החדשה');
    allErrors.push(...s16.errors); await s16.ctx.close();
  }

  sec('בדיקת איכות לפני סיום תצפית');
  {
    const T17 = build(), S17 = new Server(T17.wb, [OUT + 'gas/SheetCode.gs', OUT + 'gas/WebApp.gs']);
    const s17 = await open({ browser, T: T17, S: S17 }); const p = s17.page;
    const n0 = await p.evaluate(() => D.obs.length);
    await p.evaluate(() => go('form', {})); await settle(p);
    const r = T17.roster[12];
    await pickOpt(p, 'pkMash', r.name.split(' ')[1], r.name);
    await pickOpt(p, 'pkSchool', '', 'מקיף א');
    await p.fill('#fKlass', 'ז1');
    await p.selectOption('#fShift', 'Shift2Code'); await settle(p);
    await pickOpt(p, 'pkLesson', '3', 'מפגש 3');
    await pickOpt(p, 'pkRole', '', 'מנהד אזורי'); await settle(p);
    await pickOpt(p, 'pkObserver', '', r.manhad);
    await rateAll(p, [2, 2, 2, 2, 2, 2]);
    await p.fill('#fKeep', 'טוב'); await p.fill('#fImp', 'לשפר');
    await p.click('[data-act="fSave"][data-fin="1"]'); await p.waitForTimeout(150);
    const msg = await txt(p, '.dlg');
    ok(/רגע לפני שמסיימים/.test(msg) && /נמוך/.test(msg) && /אותו ציון/.test(msg) && /בלי פירוט/.test(msg) && /לשימור קצרות/.test(msg), 'לפני סיום: אזהרות על ציון נמוך בלי פירוט, ציון אחיד ומשוב קצר');
    await p.click('.dlg [data-act="dlgOk"]'); await settle(p);
    ok(await p.evaluate(() => ST.view) === 'form' && await p.evaluate(() => D.obs.length) === n0, '"חזור ותקן" — נשארים בטופס, שום דבר לא נשמר');
    await p.click('[data-act="fSave"][data-fin="1"]'); await finishAnyway(p);
    ok(await p.evaluate(() => ST.view) === 'obs' && await p.evaluate(() => D.obs.length) === n0 + 1, '"סיים בכל זאת" — נשמר');
    await p.evaluate(() => go('form', { r: ST.p.r })); await settle(p); await p.waitForFunction(() => FORM && !FORM.loading);
    await p.click('[data-act="fSave"][data-fin="1"]'); await settle(p);
    ok(!(await p.isVisible('.dlg')) && await p.evaluate(() => ST.view) === 'obs', 'בעריכה של תצפית שכבר הסתיימה — בלי חלון האזהרה');
    allErrors.push(...s17.errors); await s17.ctx.close();
  }

  sec('מיילים של מנה"דים במסך הניהול');
  {
    const T19 = build(), S19 = new Server(T19.wb, [OUT + 'gas/SheetCode.gs', OUT + 'gas/WebApp.gs']);
    const s19 = await open({ browser, T: T19, S: S19 }); const p = s19.page;
    await p.evaluate(() => { ST.tab.adm = 'users'; go('adm'); }); await settle(p);
    await p.waitForSelector('[data-mn]');
    const first = await p.getAttribute('[data-mn] >> nth=0', 'data-mn');
    await p.fill('[data-mn] >> nth=0', 'mn.first@gmail.com');
    await p.click('[data-act="mnSave"]'); await settle(p);
    ok(/נשמרו/.test(await toastText(p)) && S19.call('almogt@cyber.org.il', 'apiManhadEmails').filter(x => x.name === first)[0].email === 'mn.first@gmail.com', 'מייל של מנה"ד נשמר מהמסך');
    ok(/1 מתוך/.test(await txt(p, '#main')), 'מוצג כמה מנה"דים כבר עם מייל');
    allErrors.push(...s19.errors); await s19.ctx.close();
  }

  sec('התראת תצפית קליטה');
  {
    const T21 = build(), S21 = new Server(T21.wb, [OUT + 'gas/SheetCode.gs', OUT + 'gas/WebApp.gs']);
    S21.call('almogt@cyber.org.il', 'apiInit');
    const map = T21.wb.getSheetByName('מיפוי');
    const hdr = map.cells[0][0] === 'מש"קית' ? 0 : 1;
    const row = map.cells[hdr + 1].slice(); row[0] = 'נועה חדשה'; row[1] = '8888888'; map.appendRow(row);
    S21.call('almogt@cyber.org.il', 'apiRefresh');
    const t = new Date(Date.now() - 25 * 86400000);
    T21.wb.getSheetByName('נתוני אתר').cells.filter(r => r[1] === 'נועה חדשה')[0][2] = new Date(t.getTime() - t.getTimezoneOffset() * 60000).toISOString().slice(0, 10);
    T21.wb.cache = {};
    S21.call('almogt@cyber.org.il', 'apiRefresh');
    const s21 = await open({ browser, T: T21, S: S21 }); const p = s21.page;
    const al = await p.evaluate(() => X.alerts.filter(a => a.kind === 'new').map(a => [a.m, a.sev]));
    ok(al.length === 1 && al[0][0] === 'נועה חדשה' && al[0][1] === 1, 'מש"קית חדשה שלא נצפתה 25 יום — התראה קריטית');
    await p.evaluate(() => { ST.tab.care = 'alerts'; go('care'); }); await settle(p);
    await p.locator('tr', { hasText: 'נועה חדשה' }).first().click(); await settle(p);
    ok(await p.evaluate(() => ST.view === 'card' && ST.p.n === 'נועה חדשה'), 'לחיצה על ההתראה פותחת את הכרטיס שלה');
    allErrors.push(...s21.errors); await s21.ctx.close();
  }

  sec('בנק המלצות');
  {
    const T22 = build(), S22 = new Server(T22.wb, [OUT + 'gas/SheetCode.gs', OUT + 'gas/WebApp.gs']);
    const s22 = await open({ browser, T: T22, S: S22 }); const p = s22.page;
    await p.evaluate(() => go('form', {})); await settle(p);
    await rateAll(p, [5, 5, 5, 5, 2, 5]);
    await p.fill('#fImp', 'משהו שכבר כתבתי');
    await p.click('[data-act="bankOpen"][data-f="improve"]'); await settle(p);
    ok(/ניהול קשב/.test(await p.innerText('.bank h3 >> nth=0')), 'הקריטריון עם הציון הנמוך מוצג ראשון');
    await p.click('.bank [data-act="bankAdd"] >> nth=0');
    const v = await p.inputValue('#fImp');
    ok(/^משהו שכבר כתבתי\n• /.test(v) && v.indexOf(await p.evaluate(() => D.cfg.criteria[4].bank[0])) !== -1, 'לחיצה על המלצה מוסיפה אותה לנקודות לשיפור, בלי למחוק את מה שנכתב');
    ok(await p.isDisabled('.bank [data-act="bankAdd"] >> nth=0'), 'המלצה שנוספה מסומנת ולא אפשר להוסיף אותה פעמיים');
    await (await p.$('.dlg')).screenshot({ path: OUT + 'shots/bank.png' }).catch(() => {});
    await p.click('.dlg [data-act="dlgClose"]'); await settle(p);
    await p.fill('#fKeep', '');
    await p.click('[data-act="bankOpen"][data-f="keep"]'); await settle(p);
    ok(/לשימור/.test(await txt(p, '.dlg')) && !/ניהול קשב/.test(await p.innerText('.bank h3 >> nth=0')), 'בנק ניסוחים לשימור: הקריטריונים החזקים קודם');
    await p.click('.bank [data-act="bankAdd"] >> nth=0');
    ok((await p.inputValue('#fKeep')).indexOf(await p.evaluate(() => D.cfg.criteria[0].bankKeep[0])) !== -1, 'לחיצה על ניסוח מוסיפה אותו לנקודות לשימור');
    ok((await p.inputValue('#fImp')).indexOf(await p.evaluate(() => D.cfg.criteria[0].bankKeep[0])) === -1, 'ולא לנקודות לשיפור');
    await p.waitForFunction(() => KEEPEX && KEEPEX !== 'loading', null, { timeout: 5000 });
    await p.waitForTimeout(200);
    ok(await p.locator('.bank .opt').count() >= 42 && /מתוך תצפיות מצטיינות/.test(await txt(p, '.dlg')), 'בנק לשימור: 7 ניסוחים לכל קריטריון, ודוגמאות מתצפיות אמיתיות');
    const exT = await p.locator('.bank .opt.ex >> nth=0').innerText();
    await p.click('.bank .opt.ex >> nth=0');
    ok((await p.inputValue('#fKeep')).indexOf(exT.split('\n')[0]) !== -1, 'לחיצה על דוגמה מתצפית מוסיפה אותה');
    await p.click('.dlg [data-act="dlgClose"]'); await settle(p);
    const saved = await p.evaluate(() => { const b = D.cfg.criteria.map(c => c.bankKeep); D.cfg.criteria.forEach(c => { c.bankKeep = []; }); KEEPEX = { crit: [], general: [] }; return b; });
    await p.click('[data-act="bankOpen"][data-f="keep"]'); await settle(p);
    ok(/הבנק עדיין ריק/.test(await txt(p, '.dlg')) && /WebApp/.test(await txt(p, '.dlg')), 'בנק ריק (שרת ישן): הודעה ברורה מה לעשות, ולא חלון ריק');
    await p.evaluate(b => { D.cfg.criteria.forEach((c, i) => { c.bankKeep = b[i]; }); }, saved);
    await p.click('.dlg [data-act="dlgClose"]'); await settle(p);
    // מניפת צבעים
    const cols = await p.evaluate(() => [1, 2, 3, 4, 5].map(k => getComputedStyle(document.querySelector('.rub[data-rub="1"] .rv' + k)).backgroundColor));
    ok(new Set(cols).size === 5, 'לכל מספר בסולם צבע משלו: ' + cols.join(' '));
    const r = await p.evaluate(() => { const b = document.querySelector('.rub[data-rub="0"] .rv5'); return { on: b.classList.contains('on'), bg: getComputedStyle(b).backgroundColor, fg: getComputedStyle(b).color }; });
    ok(r.on && r.fg === 'rgb(23, 37, 47)', 'הציון שנבחר מודגש, בטקסט כהה');
    allErrors.push(...s22.errors); await s22.ctx.close();
  }

  sec('ספריית שיטות מוצלחות בממשק');
  {
    const T24 = build(), S24 = new Server(T24.wb, [OUT + 'gas/SheetCode.gs', OUT + 'gas/WebApp.gs']);
    const s24 = await open({ browser, T: T24, S: S24, email: 'dana@cyber.org.il' }); const p = s24.page;
    await p.evaluate(() => go('obs', { r: X.valid.filter(o => o.dn)[0].r })); await settle(p);
    await p.waitForSelector('[data-act="bestNew"]');
    await p.click('[data-act="bestNew"]'); await settle(p);
    ok((await p.inputValue('#bnT')).length > 5, 'החלון נפתח עם הנקודות לשימור, לעריכה');
    await p.fill('#bnT', 'שאלת פתיחה שמחברת את הנושא לחיי התלמידים');
    await p.click('[data-act="bestSave"]'); await settle(p);
    ok(/נוסף לספריית/.test(await toastText(p)), 'נוסף לספרייה');
    await p.evaluate(() => { ST.tab.rep = 'best'; go('rep'); }); await settle(p);
    await p.waitForSelector('.best-i');
    ok(/שאלת פתיחה שמחברת/.test(await txt(p, '#main')), 'השיטה מופיעה בדוחות ← שיטות מוצלחות');
    ok(!(await p.isVisible('[data-act="bestDel"]')), 'משתמש רגיל לא רואה מחיקה');
    await p.fill('[data-inp="bestQ"]', 'משהו שלא קיים'); await p.waitForTimeout(400); await settle(p);
    ok(/אין שיטות שמתאימות/.test(await txt(p, '#main')), 'חיפוש בספרייה');
    allErrors.push(...s24.errors); await s24.ctx.close();
  }

  sec('תיק אישי בכרטיס המש"קית');
  {
    const s26 = await open({ browser, T, S }); const p = s26.page;
    await p.evaluate(() => { const n = Object.keys(X.byMash).sort((a, b) => X.byMash[b].length - X.byMash[a].length)[0]; go('card', { n }); }); await settle(p);
    await p.waitForSelector('.pf-time li');
    const n = await p.evaluate(() => X.byMash[ST.p.n].filter(o => o.dn).length);
    ok(await p.locator('.pf-time li').count() === n, 'ציר הזמן מציג את כל התצפיות שהסתיימו');
    ok(await p.locator('.pf-c').count() >= 5 && /←/.test(await txt(p, '.pf-trend')), 'מגמה לכל קריטריון');
    await p.click('.pf-time li .lnk >> nth=0'); await settle(p);
    ok(await p.evaluate(() => ST.view) === 'obs', 'לחיצה על תאריך פותחת את התצפית');
    allErrors.push(...s26.errors); await s26.ctx.close();
  }

  sec('נגישות: מקלדת והצהרה');
  {
    const s27 = await open({ browser, T, S }); const p = s27.page;
    await p.keyboard.press('Tab');
    ok(await p.evaluate(() => document.activeElement && document.activeElement.id === 'skipLink') && await p.isVisible('#skipLink'), 'Tab ראשון — "דלג לתוכן הראשי" גלוי');
    await p.keyboard.press('Enter');
    ok(await p.evaluate(() => document.activeElement && document.activeElement.id === 'main'), 'Enter מעביר את המיקוד לתוכן');
    await p.click('.rail [data-nav="list"]'); await settle(p);
    ok(await p.evaluate(() => document.activeElement && document.activeElement.id === 'main'), 'במעבר מסך המיקוד עובר לתוכן החדש');
    await p.click('.rail [data-v="a11y"]'); await settle(p);
    ok(/ת"י 5568/.test(await txt(p, '#main')) && /רכז הנגישות/.test(await txt(p, '#main')) && /almogt@cyber.org.il/.test(await txt(p, '#main')), 'הצהרת נגישות עם פרטי פנייה');
    allErrors.push(...s27.errors); await s27.ctx.close();
  }

  sec('התקנה כאפליקציה בטלפון');
  {
    const IOS = 'Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.0 Mobile/15E148 Safari/604.1';
    const s28 = await open({ browser, T, S, viewport: { width: 390, height: 844 }, touch: true, ua: IOS }); const p = s28.page;
    ok(await p.isVisible('.apptip'), 'באייפון — תזכורת חד-פעמית להוסיף למסך הבית');
    await p.tap('.apptip [data-act="appHow"]'); await settle(p);
    const t = await txt(p, '.dlg');
    ok(t.indexOf('באייפון') !== -1 && t.indexOf('באייפון') < t.indexOf('באנדרואיד') && /הוספה למסך הבית/.test(t), 'ההוראות לאייפון מוצגות ראשונות');
    await p.tap('.dlg [data-act="dlgClose"]'); await settle(p);
    ok(!(await p.isVisible('.apptip')), 'אחרי שראו את ההוראות — התזכורת לא חוזרת');
    await p.tap('.tabbar [data-nav="more"]');
    ok(/התקנה כאפליקציה/.test(await txt(p, '.dlg .opts')), 'ההוראות זמינות תמיד בתפריט "עוד"');
    allErrors.push(...s28.errors); await s28.ctx.close();
    const s29 = await open({ browser, T, S }); 
    ok(!(await s29.page.isVisible('.apptip')), 'במחשב — בלי התזכורת');
    allErrors.push(...s29.errors); await s29.ctx.close();
  }

  sec('דוחות: קריטריונים, חודש מסוים, מעקב שיפור');
  {
    const s30 = await open({ browser, T, S }); const p = s30.page;
    await p.evaluate(() => { ST.tab.rep = 'crit'; go('rep'); }); await settle(p);
    ok(/החוזקה/.test(await txt(p, '#main')) && /הכי צריך חיזוק/.test(await txt(p, '#main')), 'קריטריונים: חוזקה וחולשה');
    const raN = await p.evaluate(() => new Set(X.valid.map(o => o.ra).filter(Boolean)).size);
    ok(await p.locator('.sheet >> nth=0').locator('tbody tr').count() >= 1 && await p.locator('table.t tbody tr').count() === raN, 'מפת חום: שורה לכל רשות');
    await p.selectOption('[data-ch="repCdim"]', 'mn'); await settle(p);
    const mnN = await p.evaluate(() => new Set(X.valid.map(o => o.mn).filter(Boolean)).size);
    ok(await p.locator('table.t tbody tr').count() === mnN && /לפי מנה"ד/.test(await txt(p, '#main')), 'מעבר לפילוח לפי מנה"ד');
    ok(await p.locator('.stack-row').count() === 6, 'התפלגות 1–5 לכל אחד מששת הקריטריונים');
    await p.click('[data-act="repCper"][data-val="m"]'); await settle(p);
    const nm = await p.evaluate(() => X.valid.filter(o => o.d && o.d.slice(0, 7) === D.today.slice(0, 7)).length);
    ok((await txt(p, '.bar .cnt')).trim() === nm + ' תצפיות', 'סינון לתקופה "החודש"');
    await p.evaluate(() => { ST.tab.rep = 'month'; render(); }); await settle(p);
    const key = await p.evaluate(() => monthly(X.valid).slice(-1)[0].key);
    await p.selectOption('[data-ch="repMonth"]', key); await settle(p);
    const nk = await p.evaluate(k => X.valid.filter(o => o.d && o.d.slice(0, 7) === k).length, key);
    ok((await txt(p, '.ledger .cell:first-child .v')).trim() === String(nk) && /מול/.test(await txt(p, '.ledger')), 'חודש מסוים: מספר התצפיות שלו, והשוואה לחודש הקודם');
    ok(await p.locator('tr[data-v="obs"]').count() === nk, 'חודש מסוים: רשימת כל התצפיות שלו');
    await p.selectOption('[data-ch="repMonth"]', ''); await settle(p);
    ok(await p.locator('.minis').count() === 1, 'חזרה ל"כל החודשים"');
    await p.evaluate(() => { ST.tab.rep = 'follow'; render(); }); await settle(p);
    ok(/זוגות תצפיות רצופות/.test(await txt(p, '#main')) && await p.locator('table.t tbody tr').count() === 6, 'מעקב שיפור: שינוי לכל קריטריון בין תצפיות רצופות');
    allErrors.push(...s30.errors); await s30.ctx.close();
  }

  sec('דשבורד במסך הבית');
  {
    const s31 = await open({ browser, T, S }); const p = s31.page;
    ok(await p.locator('.dash .dw').count() === 6, 'שש קוביות בדשבורד');
    ok(/חוזקות וחולשות/.test(await txt(p, '.dash')) && /משוב הועבר/.test(await txt(p, '.dash')) && /פעילות החודש/.test(await txt(p, '.dash')), 'הקוביות העיקריות מוצגות');
    const nm = await p.evaluate(() => X.valid.filter(o => o.d && o.d.slice(0, 7) === D.today.slice(0, 7)).length);
    ok((await txt(p, '.dw:last-child .dw-big b')).trim() === String(nm), 'פעילות החודש — מספר התצפיות החודש');
    await p.click('.dash [data-act="repMonthGo"]'); await settle(p);
    ok(await p.evaluate(() => ST.view === 'rep' && ST.tab.rep === 'month' && ST.rep.month === D.today.slice(0, 7)), '"לפירוט החודש" פותח את החודש בדוחות');
    await p.evaluate(() => { ST.rep.month = ''; go('home'); }); await settle(p);
    await p.click('.dash [data-act="repTab"][data-t="crit"]'); await settle(p);
    ok(await p.evaluate(() => ST.tab.rep === 'crit'), '"לפירוט" בחוזקות וחולשות פותח את דוח הקריטריונים');
    allErrors.push(...s31.errors); await s31.ctx.close();
  }

  sec('טופס: סרגל שלבים וסטטוס חי');
  {
    const T32 = build(), S32 = new Server(T32.wb, [OUT + 'gas/SheetCode.gs', OUT + 'gas/WebApp.gs']);
    const s32 = await open({ browser, T: T32, S: S32 }); const p = s32.page;
    await p.evaluate(() => go('form', {})); await settle(p);
    ok(await p.locator('.stepper button').count() === 5, 'חמישה שלבים בסרגל');
    ok(/0 מתוך 5/.test(await txt(p, '#fMissing')), 'סרגל השמירה: 0 מתוך 5 שלבים');
    const r = T32.roster[14];
    await pickOpt(p, 'pkMash', r.name.split(' ')[1], r.name);
    await pickOpt(p, 'pkSchool', '', 'מקיף א');
    ok(await p.evaluate(() => document.getElementById('sp1').classList.contains('done')) && /הושלם/.test(await txt(p, '#ss1')), 'שלב 1 מסומן כהושלם, בסרגל ובכותרת');
    await p.fill('#fKlass', 'ז3');
    ok(/חסר: .*שיפט/.test(await txt(p, '#ss2')) && !/כיתה/.test(await txt(p, '#ss2')), 'בכותרת שלב 2 מוצג מה עוד חסר, ומתעדכן תוך כדי הקלדה');
    await rateAll(p, [4, 4, 4, 4, 4, 3]);
    ok(await p.evaluate(() => document.getElementById('sp4').classList.contains('done')), 'אחרי שכל הציונים מולאו — שלב 4 הושלם');
    await p.click('[data-act="fJump"][data-s="5"]'); await p.waitForTimeout(500);
    ok(await p.evaluate(() => { const r = document.getElementById('st5').getBoundingClientRect(); return r.top < innerHeight && r.bottom > 0; }), 'לחיצה על שלב בסרגל קופצת אליו');
    ok(await p.locator('.rub[data-rub="0"] .rate-ends').count() === 1 && /חלש/.test(await txt(p, '.rub[data-rub="0"] .rate-ends')), 'קצוות הסולם מסומנים: חלש / מצוין');
    allErrors.push(...s32.errors); await s32.ctx.close();
  }

  sec('דשבורד לפי תקופה, כותרת הדפסה וחיפוש');
  {
    const s33 = await open({ browser, T, S }); const p = s33.page;
    ok(await p.locator('.sec-row [data-act="dashP"]').count() === 3, 'בורר תקופה בדשבורד: הכל / החודש / 3 חודשים');
    const nAll = await p.evaluate(() => X.valid.length), nM = await p.evaluate(() => X.valid.filter(o => inPeriod(o, 'm')).length);
    await p.click('[data-act="dashP"][data-val="m"]'); await settle(p);
    ok(await p.evaluate(() => ST.dashP === 'm') && await p.locator('[data-act="dashP"][data-val="m"].on').count() === 1, 'בחירת "החודש" נשמרת ומסומנת');
    ok(nM === 0 ? /אין תצפיות בתקופה/.test(await txt(p, '#main'))
      // בתחילת חודש יש מעט תצפיות, וקובייה בלי מספיק נתונים לא מוצגת. לכן בודקים את התוכן ולא רק כמה קוביות יש
      : await p.evaluate(() => {
        const l = X.valid.filter(o => inPeriod(o, 'm')), t = $$('.dash .dw').map(e => e.querySelector('h2').textContent), act = $$('.dash .dw').pop();
        const late = l.some(o => o.dn && o.age > D.cfg.feedbackDays);
        return t[0] === 'חוזקות וחולשות' && t[1] === 'התפלגות הציונים' && t.includes('משוב הועבר') === late && +act.querySelector('.dw-big b').textContent === l.filter(o => o.d.slice(0, 7) === D.today.slice(0, 7)).length;
      }), 'הדשבורד מסונן לתקופה (' + nM + ' מתוך ' + nAll + ')');
    await p.click('[data-act="dashP"][data-val="all"]'); await settle(p);
    ok(/הופק/.test(await p.evaluate(() => document.getElementById('printHead').textContent)) && await p.locator('#printHead img').count() === 1, 'כותרת הדפסה עם לוגו ותאריך הפקה');
    ok(!(await p.locator('#printHead').isVisible()), 'כותרת ההדפסה מוסתרת על המסך');
    await p.evaluate(() => { ST.tab.rep = 'crit'; go('rep'); }); await settle(p);
    ok(/דוחות|קריטריון/.test(await p.evaluate(() => document.getElementById('printHead').textContent)), 'כותרת ההדפסה מתעדכנת לפי הדוח והלשונית');
    await p.emulateMedia({ media: 'print' });
    ok(await p.locator('#printHead').isVisible() && !(await p.locator('.rail').isVisible()), 'בהדפסה: הכותרת מופיעה והתפריט נעלם');
    await p.emulateMedia({ media: 'screen' });
    await p.evaluate(() => go('home')); await settle(p);
    await p.keyboard.press('/'); await p.waitForTimeout(200);
    ok(await p.locator('#gsQ').count() === 1, 'מקש / פותח חיפוש');
    const m = await p.evaluate(() => X.valid[0].m), sc = await p.evaluate(() => X.valid.find(o => o.sc).sc);
    await p.fill('#gsQ', m.split(' ')[0]); await p.waitForTimeout(150);
    ok(await p.locator('#gsRes [data-v="card"]').count() >= 1 && /מש"קיות/.test(await txt(p, '#gsRes')), 'חיפוש לפי שם מוצא מש"קית');
    await p.locator('#gsRes [data-v="card"]').first().click(); await settle(p);
    ok(await p.evaluate(() => ST.view === 'card'), 'לחיצה על תוצאה פותחת את הכרטיס');
    await p.click('.gsearch'); await p.waitForTimeout(200);
    await p.fill('#gsQ', sc); await p.waitForTimeout(150);
    ok(/בתי ספר/.test(await txt(p, '#gsRes')), 'חיפוש לפי בית ספר');
    await p.locator('#gsRes [data-act="gsList"]').first().click(); await settle(p);
    ok(await p.evaluate(s => ST.view === 'list' && ST.list.q === s, sc), 'בית ספר פותח את רשימת התצפיות מסוננת');
    await p.click('.gsearch'); await p.waitForTimeout(200);
    await p.fill('#gsQ', 'זזזזזז'); await p.waitForTimeout(150);
    ok(/לא נמצא/.test(await txt(p, '#gsRes')), 'אין תוצאות — הודעה');
    allErrors.push(...s33.errors); await s33.ctx.close();
  }

  sec('רדאר, בתי ספר, מתגברות, מחזורים, השוואת תקופות');
  {
    const s34 = await open({ browser, T, S }); const p = s34.page;
    await p.evaluate(() => { const n = Object.keys(X.byMash).sort((a, b) => X.byMash[b].length - X.byMash[a].length)[0]; go('card', { n }); }); await settle(p);
    ok(await p.locator('.radar polygon.rd-a').count() === 1 && await p.locator('.radar polygon.rd-b').count() === 1 && await p.locator('.radar text').count() === 6, 'כרטיס: רדאר עם שש צלעות, שלה מול הממוצע');
    const rep = async t => { await p.evaluate(t => { ST.tab.rep = t; go('rep'); }, t); await settle(p); };
    await rep('sc');
    const nSc = await p.evaluate(() => pivot(X.valid, o => o.sc ? { id: o.ra + '|' + norm(o.sc), t: o.sc, s: o.ra } : null).length);
    ok(await p.locator('table.t tbody tr').count() === nSc, 'בתי ספר: שורה לכל בית ספר (' + nSc + ')');
    const weakN = await p.evaluate(() => pivot(X.valid, o => o.sc ? { id: o.ra + '|' + norm(o.sc), t: o.sc, s: o.ra } : null).filter(r => r.n >= 3 && r.avg !== null && r.avg < D.cfg.low).length);
    ok(await p.locator('.chip.red').count() === weakN && (weakN ? /נמוכים בעקביות/ : /אין בית ספר נמוך/).test(await txt(p, '#main')), 'בתי ספר: סימון "נמוך בעקביות" (' + weakN + ')');
    const sc0 = await p.evaluate(() => document.querySelector('table.t tbody tr b').textContent);
    await p.locator('table.t tbody tr').first().click(); await settle(p);
    ok(await p.evaluate(s => ST.view === 'list' && ST.list.q === s, sc0), 'לחיצה על בית ספר פותחת את התצפיות שלו');
    await rep('boost');
    const nB = await p.evaluate(() => X.valid.filter(hasBooster).length);
    ok(nB > 0 && (await txt(p, '.ledger .cell:first-child .v')).trim() === String(nB), 'מתגברות: מספר התצפיות עם מתגברת (' + nB + ')');
    const nBn = await p.evaluate(() => new Set(X.valid.filter(hasBooster).map(o => o.bo)).size);
    ok(await p.locator('.sheet:nth-of-type(1) table.t, table.t').first().locator('tbody tr').count() === nBn, 'מתגברות: שורה לכל מתגברת');
    ok(await p.locator('.stack.big i').count() >= 1 && /מעולה/.test(await txt(p, '.stack-legend')), 'מתגברות: התפלגות התפקוד');
    await rep('cohort');
    const nC = await p.evaluate(() => new Set(X.valid.map(cohortOf).filter(Boolean)).size);
    ok(await p.locator('.minis > div').count() === nC && /מחזור ז'/.test(await txt(p, '#main')), 'מחזורים: גרף מגמה לכל מחזור (' + nC + ')');
    await rep('cmp');
    ok(await p.locator('[data-ch="cmpSel"]').count() === 4, 'השוואה: שתי תקופות, מ- ועד');
    const keys = await p.evaluate(() => monthly(X.valid).map(m => m.key));
    await p.selectOption('[data-k="af"]', keys[0]); await settle(p);
    await p.selectOption('[data-k="at"]', keys[0]); await settle(p);
    await p.selectOption('[data-k="bt"]', keys[keys.length - 1]); await settle(p);
    await p.selectOption('[data-k="bf"]', keys[keys.length - 1]); await settle(p);
    const nA = await p.evaluate(k => X.valid.filter(o => o.d && o.d.slice(0, 7) === k).length, keys[0]);
    const nBB = await p.evaluate(k => X.valid.filter(o => o.d && o.d.slice(0, 7) === k).length, keys[keys.length - 1]);
    ok((await txt(p, '.ledger .cell:first-child .v')).trim() === String(nBB) && (await txt(p, '.ledger .cell:first-child .f')).includes('א: ' + nA), 'השוואה: מספר התצפיות בכל תקופה');
    ok(await p.locator('table.t').first().locator('tbody tr').count() === 6, 'השוואה: טבלת קריטריונים');
    await p.selectOption('[data-k="af"]', keys[keys.length - 1]); await settle(p);
    ok(await p.evaluate(() => ST.rep.cmp.at >= ST.rep.cmp.af), 'השוואה: "מ-" אחרי "עד" מתוקן אוטומטית');
    allErrors.push(...s34.errors); await s34.ctx.close();
  }

  sec('מצב כהה, שיחת משוב, שמירה אוטומטית');
  {
    const T35 = build(), S35 = new Server(T35.wb, [OUT + 'gas/SheetCode.gs', OUT + 'gas/WebApp.gs']);
    const s35 = await open({ browser, T: T35, S: S35, init: () => { window.__AUTOSAVE_MS = 700; } }); const p = s35.page;
    const bg0 = await p.evaluate(() => getComputedStyle(document.querySelector('.sheet')).backgroundColor);
    await p.click('.rail [data-act="theme"]'); await settle(p);
    const bg1 = await p.evaluate(() => getComputedStyle(document.querySelector('.sheet')).backgroundColor);
    ok(await p.evaluate(() => isDark()) && bg0 !== bg1 && /מצב בהיר/.test(await txt(p, '.rail [data-act="theme"]')), 'מעבר למצב כהה: הרקע משתנה והכפתור מציע מצב בהיר');
    await p.reload(); await p.waitForFunction(() => window.D && document.querySelector('.sheet'));
    ok(await p.evaluate(() => isDark()), 'המצב הכהה נזכר אחרי טעינה מחדש');
    await p.click('.rail [data-act="theme"]'); await settle(p);
    ok(!(await p.evaluate(() => isDark())), 'חזרה למצב בהיר');
    // שיחת משוב
    const r = await p.evaluate(() => X.valid.find(o => o.dn && o.fb !== 'כן' && o.e && X.byMash[o.m].length >= 2).r);
    await p.evaluate(r => go('obs', { r }), r); await settle(p); await p.waitForTimeout(200);
    await p.click('[data-v="talk"]'); await settle(p); await p.waitForTimeout(300);
    ok(await p.locator('.tk-s').count() === 6 && /מה עבד/.test(await txt(p, '#main')) && /מוקד לשיפור/.test(await txt(p, '#main')), 'תבנית שיחה: שישה שלבים');
    ok(await p.locator('.tk-s').nth(1).locator('.tk-l li').count() === 2, 'שני הקריטריונים החזקים מוצגים ב"מה עבד"');
    await p.fill('#tkGoals', 'לפתוח כל שיעור במטרה כתובה');
    await p.click('[data-act="talkSave"]'); await settle(p);
    ok(await p.evaluate(r => ST.view === 'obs' && X.byRow[r].fb === 'כן' && DETAIL[r].goals === 'לפתוח כל שיעור במטרה כתובה', r), 'שמירה: היעדים נשמרים והמשוב מסומן כהועבר');
    ok(/לפתוח כל שיעור/.test(await txt(p, '#main')), 'היעדים מופיעים בתצפית');
    // שמירה אוטומטית
    const n0 = await p.evaluate(() => D.obs.length);
    await p.evaluate(() => go('form', {})); await settle(p);
    await p.waitForTimeout(1600);
    ok(await p.evaluate(n => D.obs.length === n, n0), 'בלי מש"קית — אין שמירה אוטומטית');
    const nm = T35.roster[5].name;
    await pickOpt(p, 'pkMash', nm.split(' ')[1], nm);
    await p.fill('#fKlass', 'ח2');
    await p.waitForFunction(() => FORM && FORM.row && FORM.autoAt, null, { timeout: 5000 }).catch(() => {});
    ok(await p.evaluate(n => D.obs.length === n + 1 && FORM.row && ST.view === 'form', n0), 'נשמרה טיוטה בגיליון בלי לצאת מהטופס');
    ok(/נשמר כטיוטה/.test(await txt(p, '#fAuto')), 'מוצג "נשמר כטיוטה"');
    const row = await p.evaluate(() => FORM.row);
    await p.fill('#fKlass', 'ח3');
    await p.waitForFunction(() => FORM && !FORM.dirty, null, { timeout: 5000 }).catch(() => {});
    ok(await p.evaluate(n => D.obs.length === n + 1, n0) && await p.evaluate(r => X.byRow[r].k === 'ח3', row), 'שמירה נוספת מעדכנת את אותה שורה, לא יוצרת חדשה');
    await rateAll(p, [4, 4, 4, 4, 4, 4]);
    await saveDraft(p); await settle(p);
    ok(await p.evaluate(n => D.obs.length === n + 1 && ST.view === 'obs', n0), 'שמירה ידנית אחרי שמירה אוטומטית — אין כפילות');
    allErrors.push(...s35.errors); await s35.ctx.close();
  }

  sec('שום דבר לא הולך לאיבוד: טיוטה מיידית, רענון, ביטול');
  {
    const T41 = build(), S41 = new Server(T41.wb, [OUT + 'gas/SheetCode.gs', OUT + 'gas/WebApp.gs']);
    const s41 = await open({ browser, T: T41, S: S41, viewport: { width: 390, height: 844 }, touch: true,
      init: () => { window.__SAVE_IDLE_MS = 300; window.__AUTOSAVE_MS = 5000; } });
    const p = s41.page;
    ok(await p.evaluate(() => getComputedStyle(document.documentElement).overscrollBehaviorY === 'contain' && getComputedStyle(document.body).overscrollBehaviorY === 'contain'), 'משיכה לרענון חסומה בתוך האתר');
    const n0 = await p.evaluate(() => D.obs.length);
    await p.tap('.tabbar .plus'); await settle(p);
    ok(/בחר מש"קית, ומאותו רגע/.test(await txt(p, '#fAuto')), 'לפני בחירת מש"קית: מוסבר מתי מתחילה השמירה');
    ok(await p.locator('.savebar [data-act="fCancel"]').count() === 1 && /הגש תצפית/.test(await txt(p, '.savebar')) && !(await p.locator('.savebar [data-fin="0"]').count()), 'בסוף הטופס: "ביטול" ו"הגש תצפית"');
    const nm = T41.roster[7].name;
    await pickOpt(p, 'pkMash', nm.split(' ')[1], nm);
    await p.waitForFunction(() => FORM && FORM.row && !FORM.dirty, null, { timeout: 5000 }).catch(() => {});
    const row = await p.evaluate(() => FORM.row);
    ok(row && await p.evaluate(n => D.obs.length === n + 1, n0), 'מיד אחרי בחירת מש"קית — יש טיוטה בגיליון');
    ok(/✓ נשמר כטיוטה/.test(await txt(p, '#fAuto')), 'סטטוס: "✓ נשמר כטיוטה"');
    await p.fill('#fKeep', 'פתיחה ברורה של השיעור');
    await p.waitForFunction(() => FORM && !FORM.dirty, null, { timeout: 5000 }).catch(() => {});
    ok(await p.evaluate(r => DETAIL[r] && DETAIL[r].keep === 'פתיחה ברורה של השיעור', row), 'טקסט נשמר בשרת שניות אחרי שמפסיקים להקליד');
    // הבאג של תומר: ציור מחדש של הטופס אחרי שמירה אוטומטית פתח טופס ריק
    const sh = await p.evaluate(() => (D.lists.shifts || [])[0]);
    await p.selectOption('#fShift', sh); await settle(p);
    await p.click('.rub[data-rub="0"] [data-act="fRub"]').catch(() => {}); await settle(p);
    ok(await p.evaluate(nm => FORM.f.mashakit === nm && FORM.f.keep === 'פתיחה ברורה של השיעור' && FORM.row, nm) && await p.inputValue('#fKeep') === 'פתיחה ברורה של השיעור', 'אחרי שמירה אוטומטית, בחירת שיפט ופתיחת המחוון — שום דבר לא נמחק');
    ok(await p.evaluate(r => D.obs.filter(o => o.r === r).length === 1, row) && await p.evaluate(n => D.obs.length === n + 1, n0), 'עדיין שורה אחת בלבד');
    // רענון באמצע הקלדה, לפני שהשרת הספיק לשמור
    await p.evaluate(() => { SAVE_IDLE = 6e6; });
    await p.fill('#fImp', 'לשתף יותר תלמידים');
    await p.evaluate(() => document.getElementById('fImp').scrollIntoView({ block: 'center' }));
    await p.waitForTimeout(700);
    const y0 = await p.evaluate(() => window.scrollY);
    ok(await p.evaluate(() => { const e = new Event('beforeunload', { cancelable: true }); window.dispatchEvent(e); return e.defaultPrevented; }), 'יש שינויים שלא נשמרו — הדפדפן מזהיר לפני רענון או סגירה');
    await p.reload(); await p.waitForFunction(() => window.D && window.X && document.querySelector('.sheet'));
    await p.waitForFunction(() => ST.view === 'form' && window.FORM && FORM.f.mashakit, null, { timeout: 8000 }).catch(() => {});
    await settle(p); await p.waitForTimeout(300);
    ok(await p.evaluate(r => ST.view === 'form' && FORM.row === r, row), 'אחרי רענון: חוזרים ישר לתצפית, בלי לעבור במסך הבית');
    ok(await p.inputValue('#fKeep') === 'פתיחה ברורה של השיעור' && await p.inputValue('#fImp') === 'לשתף יותר תלמידים', 'גם מה שנכתב רגע לפני הרענון חזר');
    const y1 = await p.evaluate(() => window.scrollY);
    ok(y0 > 300 && Math.abs(y1 - y0) < 80, 'ובאותו מקום בדף (' + y0 + ' → ' + y1 + ')');
    ok(/חזרת לתצפית/.test(await toastText(p)), 'הודעה: "חזרת לתצפית — מאותה נקודה"');
    await p.waitForFunction(() => FORM && !FORM.dirty && !FORM.autoBusy, null, { timeout: 8000 }).catch(() => {});
    ok(await p.evaluate(() => { const e = new Event('beforeunload', { cancelable: true }); window.dispatchEvent(e); return e.defaultPrevented; }), 'גם כשהכל כבר נשמר — רענון באמצע תצפית מזהיר');
    // יציאה בתוך האתר: חלון, ואחריו מסך הבית עם "המשך מאיפה שעצרת"
    await p.tap('.tabbar [data-nav="list"]'); await settle(p);
    ok(/לצאת מהתצפית/.test(await txt(p, '.dlg')) && /נשמרת כטיוטה/.test(await txt(p, '.dlg')), 'יציאה לתפריט — חלון "לצאת מהתצפית? התצפית נשמרת כטיוטה"');
    await p.tap('.dlg [data-act="dlgOk"]'); await settle(p);
    await p.evaluate(() => go('home')); await settle(p);
    ok(await p.isVisible('.resume') && (await txt(p, '.resume')).includes(nm), 'במסך הבית: "יש לך תצפית באמצע", עם שם המש"קית');
    await p.reload(); await p.waitForFunction(() => window.D && window.X && document.querySelector('.sheet')); await settle(p); await p.waitForTimeout(300);
    ok(await p.evaluate(() => ST.view === 'home'), 'רענון אחרי יציאה מסודרת — נשארים בבית');
    await p.tap('.resume [data-act="resumeDraft"]'); await settle(p); await p.waitForTimeout(300);
    ok(await p.evaluate(r => ST.view === 'form' && FORM.row === r, row) && await p.inputValue('#fImp') === 'לשתף יותר תלמידים', '"המשך מאיפה שעצרת" מחזיר את התצפית');
    // ביטול ← מחיקה (שני שלבים)
    await p.tap('.savebar [data-act="fCancel"]'); await settle(p);
    ok(await p.isVisible('.dlg [data-act="fKeepExit"]') && await p.isVisible('.dlg [data-act="fDiscard"]'), 'ביטול: אפשר לשמור כטיוטה ולצאת, או למחוק');
    await p.tap('.dlg [data-act="fDiscard"]'); await settle(p);
    ok(/יימחק/.test(await txt(p, '.dlg')), 'מחיקה מבקשת אישור נוסף');
    await p.tap('.dlg [data-act="dlgOk"]'); await settle(p); await p.waitForTimeout(200);
    ok(await p.evaluate(r => ST.view === 'home' && !X.byRow[r], row) && S41.call('almogt@cyber.org.il', 'apiInit').obs.every(o => o.r !== row), 'הטיוטה נמחקה מהמסך ומהגיליון');
    ok(!(await p.isVisible('.resume')) && await p.evaluate(() => !localStorage.getItem(DRAFT_KEY)), 'ואין יותר "תצפית באמצע"');
    // בלי מש"קית: נשמר במכשיר, ו"שמור כטיוטה וצא" חוזר לבית עם אפשרות להמשיך
    await p.tap('.tabbar .plus'); await settle(p);
    await p.fill('#fKlass', 'ט3');
    await p.waitForTimeout(400);
    ok(/נשמר במכשיר/.test(await txt(p, '#fAuto')), 'בלי מש"קית: "נשמר במכשיר"');
    await saveDraft(p, true); await settle(p);
    ok(await p.evaluate(() => ST.view === 'home') && /עוד לא נבחרה מש"קית/.test(await txt(p, '.resume')), 'יציאה בלי מש"קית — ההמשך מחכה בבית');
    await p.tap('.resume [data-act="resumeDraft"]'); await settle(p);
    ok(await p.inputValue('#fKlass') === 'ט3', 'וההמשך מחזיר את מה שנכתב');
    allErrors.push(...s41.errors); await s41.ctx.close();
  }

  sec('מפה, רשימות, שימוש באתר, מצגת חודשית');
  {
    const T36 = build(), S36 = new Server(T36.wb, [OUT + 'gas/SheetCode.gs', OUT + 'gas/WebApp.gs']);
    const s36 = await open({ browser, T: T36, S: S36 }); const p = s36.page;
    await p.evaluate(() => { ST.tab.rep = 'map'; go('rep'); }); await settle(p);
    const nRa = await p.evaluate(() => new Set(X.valid.map(o => o.ra).filter(Boolean)).size);
    const nPin = await p.locator('.ilmap .pin').count();
    ok(await p.locator('.ilmap .il').count() === 1 && nPin === nRa, 'מפה: נקודה לכל רשות (' + nPin + ' מתוך ' + nRa + ')');
    ok(await p.evaluate(() => { const c = [...document.querySelectorAll('.ilmap .pin')]; return c.every(x => +x.getAttribute('cx') >= 0 && +x.getAttribute('cx') <= 300 && +x.getAttribute('cy') >= 0); }), 'כל הנקודות בתוך גבולות המפה');
    const eilat = await p.evaluate(() => { const e = document.querySelector('.ilmap .pin[data-key="אילת"]'), n = document.querySelector('.ilmap .pin[data-key="נהריה"]'); return e && n ? +e.getAttribute('cy') > +n.getAttribute('cy') : null; });
    ok(eilat === true, 'אילת מתחת לנהריה');
    await p.click('[data-act="mapBy"][data-val="days"]'); await settle(p);
    ok(/יותר מחודש/.test(await txt(p, '.stack-legend')) && /הכי הרבה זמן/.test(await txt(p, '#main')), 'מפה: מעבר לצביעה לפי זמן מאז תצפית');
    await p.locator('.ilmap .pin[data-key="אילת"]').click(); await settle(p);
    const eN = await p.evaluate(() => X.valid.filter(o => o.ra === 'אילת').length), dlg = await txt(p, '.dlg');
    ok(/אילת/.test(dlg) && (await txt(p, '.dlg .ledger .cell:nth-child(2) .v')).trim() === String(eN) && await p.locator('.dlg .hb, .dlg .chart svg').count() > 0, 'לחיצה על נקודה פותחת סיכום של הרשות, עם ' + eN + ' תצפיות');
    await p.click('.dlg [data-act="raGo"]'); await settle(p);
    ok(await p.evaluate(n => ST.view === 'list' && ST.list.ra === 'אילת' && listRows().length === n, eN), 'מהסיכום עוברים לתצפיות של הרשות');
    // רשימות
    await p.evaluate(() => { ST.tab.adm = 'lists'; go('adm'); }); await settle(p);
    const n0 = await p.locator('.lst-i').count();
    await p.fill('#lstNew', 'Shift2Bio'); await p.click('[data-act="lstAdd"]'); await settle(p);
    ok(await p.locator('.lst-i').count() === n0 + 1 && await p.evaluate(() => D.lists.shifts.indexOf('Shift2Bio') >= 0), 'רשימות: שיפט נוסף');
    await p.selectOption('[data-ch="lstK"]', 'lessons'); await settle(p);
    await p.selectOption('[data-ch="lstKey"]', 'Shift2Bio'); await settle(p);
    ok(await p.locator('.lst-i').count() === 0, 'לשיפט החדש אין עדיין שיעורים');
    await p.fill('#lstNew', 'מפגש 1: תאים'); await p.click('[data-act="lstAdd"]'); await settle(p);
    ok(await p.evaluate(() => (D.lists.lessons['Shift2Bio'] || []).length === 1), 'שיעור נוסף לשיפט');
    await p.click('.lst-i button'); await p.click('.dlg .btn.danger'); await settle(p);
    ok(await p.evaluate(() => (D.lists.lessons['Shift2Bio'] || []).length === 0), 'הסרה עם אישור');
    // שימוש
    await p.evaluate(() => { ST.tab.adm = 'usage'; ST.usage = null; render(); }); await settle(p); await p.waitForTimeout(200);
    ok(Number((await txt(p, '.ledger .cell:first-child .v')).trim()) >= 1 && await p.locator('table.t tbody tr').count() >= 1, 'שימוש: הכניסה שלי נספרה ומוצגת');
    // מצגת
    await p.evaluate(() => { ST.tab.adm = 'sys'; render(); }); await settle(p);
    await p.click('[data-act="deckOpen"]'); await settle(p);
    ok(await p.locator('#dkM option').count() >= 2, 'מצגת: בחירת חודש');
    await p.click('[data-act="deckGo"]'); await settle(p); await p.waitForTimeout(300);
    ok(/שקפים/.test(await txt(p, '.dlg')) && await p.locator('.dlg a[href*="presentation"]').count() === 1, 'מצגת נוצרה, עם קישור');
    allErrors.push(...s36.errors); await s36.ctx.close();
  }

  sec('עריכה רק של מה שהזנת');
  {
    const T37 = build(), S37 = new Server(T37.wb, [OUT + 'gas/SheetCode.gs', OUT + 'gas/WebApp.gs']);
    const s37 = await open({ browser, T: T37, S: S37, email: 'someone@gmail.com' }); const p = s37.page;
    const r = await p.evaluate(() => X.valid.find(o => o.dn && !o.e).r);
    await p.evaluate(r => go('obs', { r }), r); await settle(p);
    ok(await p.locator('[data-act="editObs"]').count() === 0 && /רק מי שהזין/.test(await txt(p, '#main')), 'תצפית של אחר: אין כפתור עריכה, ומוסבר למה');
    ok(await p.locator('[data-act="fbSet"]').count() === 0, 'ואין סימון משוב');
    ok(await p.locator('[data-act="sendFb"]').count() === 0, 'ואין שליחת משוב בשם מי שצפה');
    await p.click('[data-v="talk"]'); await settle(p); await p.waitForTimeout(300);
    ok(await p.locator('.tk-s').count() === 6 && await p.locator('[data-act="talkSave"]').count() === 0 && await p.locator('#tkGoals[disabled]').count() === 1, 'הכנה לשיחה על תצפית של אחר: לקריאה בלבד, בלי כפתור שמירה');
    allErrors.push(...s37.errors); await s37.ctx.close();
    const sa = await open({ browser, T: T37, S: S37 }); const q = sa.page;
    await q.evaluate(() => { ST.tab.adm = 'sys'; go('adm'); }); await settle(q);
    ok(/רק תצפיות שהוא הזין/.test(await txt(q, '#main')), 'מסך מערכת: מוצג הכלל הנוכחי');
    await q.click('[data-act="editAllSet"]'); await q.click('.dlg .btn.pri'); await settle(q); await q.waitForTimeout(300);
    ok(await q.evaluate(() => D.cfg.editAll === true) && /כל משתמש יכול לערוך כל תצפית/.test(await txt(q, '#main')), 'המנהל פותח עריכה לכולם');
    await q.click('[data-act="editAllSet"]'); await q.click('.dlg .btn.pri'); await settle(q); await q.waitForTimeout(300);
    ok(await q.evaluate(() => D.cfg.editAll === false), 'ומחזיר');
    allErrors.push(...sa.errors); await sa.ctx.close();
  }

  sec('תקלות והצעות');
  {
    const T38 = build(), S38 = new Server(T38.wb, [OUT + 'gas/SheetCode.gs', OUT + 'gas/WebApp.gs']);
    const s38 = await open({ browser, T: T38, S: S38, email: 'user1@gmail.com' }); const p = s38.page;
    await p.evaluate(() => go('rep')); await settle(p);
    await p.click('.rail [data-act="reportOpen"]'); await settle(p);
    ok(/המסך שהיית בו \(דוחות\)/.test(await txt(p, '.dlg')), 'חלון דיווח: מציין מאיזה מסך');
    await p.click('[data-act="rpKind"][data-val="הצעה לשיפור"]'); await settle(p);
    await p.fill('#rpT', 'כדאי להוסיף ייצוא של הדוח');
    await p.click('[data-act="reportSend"]'); await settle(p);
    ok(/תודה/.test(await toastText(p)) && !(await p.isVisible('.dlg')), 'הצעה נשלחה, עם תודה');
    // שגיאה במסך — נרשמת אוטומטית
    await p.evaluate(() => { VIEWS.boom = function () { throw new Error('boom test'); }; go('boom'); }); await settle(p); await p.waitForTimeout(300);
    ok(/המסך לא נטען/.test(await txt(p, '#main')) && await p.locator('#main [data-act="reportOpen"]').count() === 1, 'מסך שנכשל: הודעה עם כפתור דיווח');
    s38.errors.length = 0;
    await s38.ctx.close();
    const sa = await open({ browser, T: T38, S: S38 }); const q = sa.page;
    await q.evaluate(() => { ST.tab.adm = 'reports'; go('adm'); }); await settle(q); await q.waitForTimeout(300);
    ok(/פניות\s*2/.test(await txt(q, '.tabs')), 'לשונית "פניות" עם מספר הפניות החדשות');
    ok(await q.locator('.rep-i').count() === 2 && /ייצוא של הדוח/.test(await txt(q, '.rep-list')) && /boom test/.test(await txt(q, '.rep-list')), 'המנהל רואה את ההצעה ואת השגיאה האוטומטית');
    await q.locator('.rep-i').filter({ hasText: 'ייצוא' }).locator('[data-ch="repSet"]').selectOption('טופל'); await settle(q); await q.waitForTimeout(200);
    ok(await q.locator('.rep-i').count() === 1, 'מה שטופל יורד מרשימת הפתוחות');
    await q.click('[data-act="repSt"][data-val="all"]'); await settle(q);
    ok(await q.locator('.rep-i').count() === 2, '"הכל" מציג גם את מה שטופל');
    allErrors.push(...sa.errors); await sa.ctx.close();
  }

  sec('מה לבדוק היום, ו-3 תובנות השבוע');
  {
    const T39 = build(), S39 = new Server(T39.wb, [OUT + 'gas/SheetCode.gs', OUT + 'gas/WebApp.gs']);
    const s39 = await open({ browser, T: T39, S: S39 }); const p = s39.page;
    // תובנות במסך הבית
    const ins = await p.locator('.insights .ins').count();
    ok(ins >= 1 && ins <= 3, 'מסך הבית: עד 3 תובנות (' + ins + ')');
    ok(await p.locator('.insights .ins .btn').count() === ins, 'לכל תובנה קישור לפירוט');
    const kinds = await p.evaluate(() => insights().map(x => x.kind));
    ok(new Set(kinds).size === kinds.length || kinds.length === 3, 'קודם תובנה אחת מכל סוג: ' + kinds.join(','));
    const lowNo = await p.evaluate(() => insights().filter(x => /לא נצפ/.test(x.t)).length);
    await p.locator('.insights .ins .btn').first().click(); await settle(p);
    ok(await p.evaluate(() => ['care', 'rep', 'card'].indexOf(ST.view) !== -1), 'לחיצה על תובנה פותחת את הפירוט');
    // מה לבדוק היום: יעדים מהתצפית הקודמת וקריטריונים חלשים
    const o = await p.evaluate(() => { const l = X.valid.filter(o => o.dn && o.d); return l.sort((a, b) => a.d < b.d ? 1 : -1).find(o => o.c.some(v => typeof v === 'number' && v <= 2)); });
    const sc = o.c.slice(); const wi = sc.findIndex(v => typeof v === 'number' && v <= 2);
    S39.call('almogt@cyber.org.il', 'apiSaveTalk', [o.r, o.m + '|' + o.d, '1. לפתוח במטרה כתובה\n2. לסכם עם התלמידים', false]);
    await p.evaluate(() => reloadData(true)); await settle(p);
    await p.evaluate(() => go('form', {})); await settle(p);
    await pickOpt(p, 'pkMash', o.m, o.m);
    await p.waitForSelector('.focus .fc-goals', { timeout: 8000 });
    ok(/מה לבדוק היום/.test(await txt(p, '.focus .hd')) && await p.locator('.fc-goals li').count() === 2 && /לפתוח במטרה כתובה/.test(await txt(p, '.fc-goals')), 'בראש הטופס: היעדים שסוכמו, כרשימה');
    ok(await p.locator('.fc-chip').count() >= 1 && await p.locator('.rub.in-focus .focus-tag').count() === await p.locator('.fc-chip').count(), 'הקריטריונים החלשים מוצגים, ומסומנים 🎯 גם בשלב הציונים');
    const expect = await p.evaluate(nm => {
      const l = X.valid.filter(o => o.m === nm && o.dn).sort((a, b) => a.d < b.d ? 1 : -1).slice(0, 3);
      return D.cfg.criteria.map((c, i) => { const v = l.map(o => o.c[i]).filter(x => typeof x === 'number'); if (!v.length) return null; const a = v.reduce((x, y) => x + y, 0) / v.length, last = l[0].c[i]; return (a <= 3 || (typeof last === 'number' && last <= 2)) ? { i, a } : null; })
        .filter(Boolean).sort((x, y) => x.a - y.a || x.i - y.i).slice(0, 2).map(x => x.i);
    }, o.m);
    ok(JSON.stringify(await p.evaluate(() => FORM.focus)) === JSON.stringify(expect) && expect.length >= 1, 'במעקב: עד 2 הקריטריונים החלשים בתצפיות האחרונות שלה (' + expect.join(',') + ')');
    await p.locator('.fc-chip').first().click(); await p.waitForTimeout(700);
    ok(await p.evaluate(() => { const i = FORM.focus[0], r = document.querySelector('.rub[data-rub="' + i + '"]').getBoundingClientRect(); return r.top < innerHeight && r.bottom > 0; }), 'לחיצה על קריטריון במעקב קופצת אליו');
    allErrors.push(...s39.errors); await s39.ctx.close();
  }

  sec('סינון לכל מסך, כמה מתגברות, ציטוטים, מסקנות');
  {
    const T40 = build(), S40 = new Server(T40.wb, [OUT + 'gas/SheetCode.gs', OUT + 'gas/WebApp.gs']);
    const s40 = await open({ browser, T: T40, S: S40 }); const p = s40.page;
    // --- סינון בדוחות: כמה רשויות ---
    await p.evaluate(() => { ST.tab.rep = 'nat'; go('rep'); }); await settle(p);
    ok(await p.locator('.fbar [data-act="fltOpen"]').count() === 1 && /כל הנתונים/.test(await txt(p, '.fbar')), 'בכל דוח יש פס סינון');
    const ras = await p.evaluate(() => [...new Set(X.valid.map(o => o.ra))].filter(Boolean).slice(0, 2));
    const nAll = await p.evaluate(() => X.valid.length);
    const nTwo = await p.evaluate(r => X.valid.filter(o => r.indexOf(o.ra) !== -1).length, ras);
    await p.click('[data-act="fltOpen"]'); await settle(p);
    for (const r of ras) await p.click('.fdlg [data-act="fltTog"][data-v="' + r + '"]');
    ok(/רשות \(2\)/.test(await txt(p, '.fdims')), 'בחירה מרובה: מספר הנבחרים מוצג');
    await p.click('[data-act="fltApply"]'); await settle(p);
    ok(/סינון \(1\)/.test(await txt(p, '.fbar')) && (await txt(p, '.fbar')).includes(ras[0]), 'הפס מראה מה מסונן');
    ok((await txt(p, '.ledger .cell:first-child .v')).trim().startsWith(String(nTwo)), 'הדוח מחושב רק על הרשויות שנבחרו (' + nTwo + ' מתוך ' + nAll + ')');
    ok(await p.evaluate(n => X.valid.length === n, nAll), 'אחרי הציור הנתונים המלאים חוזרים (אין דליפה למסכים אחרים)');
    await p.evaluate(() => { ST.tab.rep = 'crit'; go('rep'); }); await settle(p);
    ok(/כל הנתונים/.test(await txt(p, '.fbar')), 'לשונית אחרת — סינון נפרד, לא מושפעת');
    await p.evaluate(() => { ST.tab.rep = 'nat'; go('rep'); }); await settle(p);
    ok(/סינון \(1\)/.test(await txt(p, '.fbar')), 'חזרה ללשונית — הסינון שלה נשמר');
    await p.click('[data-act="fltClear"]'); await settle(p);
    ok(/כל הנתונים/.test(await txt(p, '.fbar')), '"נקה" מבטל את הסינון');
    // --- סינון מש"קיות ספציפיות ברשימת התצפיות ---
    await p.evaluate(() => go('list')); await settle(p);
    const two = await p.evaluate(() => Object.keys(X.byMash).slice(0, 2));
    await p.click('[data-act="fltOpen"]'); await settle(p);
    await p.click('.fdims [data-k="m"]'); await settle(p);
    await p.fill('#fltQ', two[0]); await p.waitForTimeout(150);
    ok(await p.locator('.fdlg [data-act="fltTog"]').count() >= 1, 'חיפוש בתוך רשימת הערכים');
    await p.click('.fdlg [data-act="fltTog"][data-v="' + two[0] + '"]');
    await p.fill('#fltQ', two[1]); await p.waitForTimeout(150);
    await p.click('.fdlg [data-act="fltTog"][data-v="' + two[1] + '"]');
    await p.click('[data-act="fltApply"]'); await settle(p);
    const shown = await p.evaluate(() => [...document.querySelectorAll('#main tr[data-v="obs"]')].length);
    const expect = await p.evaluate(t => X.valid.filter(o => t.indexOf(o.m) !== -1).length, two);
    ok(shown === Math.min(expect, 50), 'רשימת התצפיות: רק של שתי המש"קיות שנבחרו (' + shown + ')');
    await p.click('[data-act="fltClear"]'); await settle(p);
    // --- כמה מתגברות + ציטוטים בטופס ---
    await p.evaluate(() => go('form', {})); await settle(p);
    const ro = T40.roster[14];
    await pickOpt(p, 'pkMash', ro.name.split(' ')[1], ro.name);
    await pickOpt(p, 'pkBoost', T40.roster[15].name.split(' ')[1], T40.roster[15].name);
    await p.click('[data-act="fSeg"][data-k="boostFn"][data-val="מעולה"]');
    ok(await p.locator('[data-act="bxAdd"]').count() === 1, 'אחרי בחירת מתגברת — כפתור "הוסף מתגברת נוספת"');
    await pickOpt(p, 'bxAdd', T40.roster[16].name.split(' ')[1], T40.roster[16].name);
    await p.click('.bx [data-act="bxFn"][data-val="בינוני"]');
    await p.fill('[data-bxn="0"]', 'עבדה עם הקבוצה האחורית');
    ok(await p.locator('.bx').count() === 1 && await p.evaluate(() => FORM.f.boosts[0].f === 'בינוני' && FORM.f.boosts[0].note === 'עבדה עם הקבוצה האחורית'), 'מתגברת נוספת: תפקוד והערה משלה');
    await p.click('[data-act="qAdd"]'); await p.fill('#qt0', 'אפשר להציג את זה לכיתה?');
    await p.click('[data-act="qStar"][data-i="0"]');
    await p.click('[data-act="qAdd"]'); await p.fill('#qt1', 'סוף סוף הבנתי');
    ok(await p.evaluate(() => FORM.f.quotes.length === 2 && FORM.f.quotes[0].s === true && FORM.f.quotes[1].s === false), 'ציטוטים מהשיעור, עם סימון "להפצה"');
    await saveDraft(p); await settle(p); await p.waitForTimeout(300);
    const r40 = await p.evaluate(() => ST.p.r);
    ok(/מתגברת 2/.test(await txt(p, '#main')) && (await txt(p, '#main')).includes(T40.roster[16].name), 'דף התצפית: כל המתגברות');
    ok(/ציטוטים מהשיעור/.test(await txt(p, '#main')) && await p.locator('.quotes li.share').count() === 1, 'דף התצפית: הציטוטים, והמסומן להפצה מודגש');
    await p.click('[data-act="editObs"]'); await settle(p); await p.waitForTimeout(300);
    ok(await p.locator('.bx').count() === 1 && await p.inputValue('#qt1') === 'סוף סוף הבנתי', 'עריכה: המתגברות והציטוטים נטענים');
    await p.evaluate(() => { FORM.dirty = false; FORM.saved = true; ST.tab.rep = 'boost'; go('rep'); }); await settle(p);
    ok((await txt(p, '#main')).includes(T40.roster[16].name), 'דוח המתגברות כולל גם מתגברות נוספות');
    // --- מסקנות ---
    await p.click('.rail [data-nav="concl"]'); await settle(p);
    ok(await p.evaluate(() => ST.view === 'concl') && /דגלים אדומים/.test(await txt(p, '#main')) && /מסקנות/.test(await txt(p, '#main')) && /נושאים שחוזרים לשיפור/.test(await txt(p, '#main')), 'מסך מסקנות: דגלים, מסקנות, נושאים חוזרים');
    ok(await p.locator('.clist li').count() >= 1 && await p.locator('.cons li').count() >= 2, 'יש דגלים ומסקנות');
    ok((await txt(p, '.quotes')).includes('אפשר להציג את זה לכיתה?') && !(await txt(p, '.quotes')).includes('סוף סוף הבנתי'), 'להפצה: רק הציטוט שסומן');
    await p.click('[data-act="cPer"][data-val="all"]'); await settle(p);
    ok(await p.evaluate(() => ST.cper === 'all'), 'בורר תקופה');
    await p.click('[data-act="conclCopy"]'); await settle(p);
    const sum = await p.inputValue('#cTxt');
    ok(/מסקנות:/.test(sum) && sum.includes('אפשר להציג את זה לכיתה?'), 'סיכום להפצה: טקסט מוכן להעתקה');
    await p.click('.dlg [data-act="dlgClose"]'); await settle(p);
    const flag = p.locator('.clist .btn').first();
    if (await flag.count()) { await flag.click(); await settle(p); ok(await p.evaluate(() => ST.view !== 'concl'), 'דגל מוביל לפירוט'); }
    allErrors.push(...s40.errors); await s40.ctx.close();
  }

  sec('התאמה לרוחב המסך (3.15)');
  {
    const T42 = build(), s42 = await open({ browser, T: T42 }), p = s42.page;
    await settle(p);
    const screens = await p.evaluate(() => {
      const n = Object.keys(X.byMash).sort((a, b) => X.byMash[b].length - X.byMash[a].length)[0];
      const o = X.valid.filter(o => o.dn && o.s !== null)[0];
      return [['home'], ['list'], ['mash'], ['card', { n }], ['rep', {}, 'rep', 'hub'], ['obs', { r: o.r }], ['talk', { r: o.r }], ['concl'], ['a11y'], ['form', {}]]
        .concat(['nat', 'crit', 'dim', 'resp', 'obsv', 'month', 'cmp', 'follow', 'sc', 'boost', 'cohort', 'map', 'mad', 'best'].map(t => ['rep', {}, 'rep', t]))
        .concat(['alerts', 'reco', 'risk', 'quality', 'log'].map(t => ['care', {}, 'care', t]))
        .concat(['users', 'reports', 'lists', 'usage', 'sys'].map(t => ['adm', {}, 'adm', t]));
    });
    for (const [w, h] of [[390, 844], [820, 1100], [1024, 768], [1366, 768], [1920, 1080], [2560, 1300]]) {
      await p.setViewportSize({ width: w, height: h }); await p.waitForTimeout(200);
      const bad = [];
      for (const [v, prm, tk, t] of screens) {
        await p.evaluate(([v, prm, tk, t]) => { if (tk) ST.tab[tk] = t; if (FORM) FORM.saved = true; go(v, prm || {}, { force: true }); }, [v, prm, tk, t]);
        await settle(p);
        const r = await p.evaluate(() => {
          const m = $('#main'), cs = getComputedStyle(m), rail = $('.rail'), rw = rail && rail.offsetWidth || 0;
          const mr = m.getBoundingClientRect();
          const L = mr.left + parseFloat(cs.paddingLeft), R = mr.right - parseFloat(cs.paddingRight);
          let l = 1e9, r = 0;
          $$('#main .sheet, #main .hub-g, #main .ledger,#main .tw, #main .callout, #main .savebar').forEach(e => { const b = e.getBoundingClientRect(); if (b.width) { l = Math.min(l, b.left); r = Math.max(r, b.right); } });
          const ch = $$('#main .chart[data-cf]').some(e => { const s = e.querySelector('svg'), vb = s.viewBox.baseVal; return Math.abs(s.getBoundingClientRect().width / vb.width - 1) > .06; });
          return { over: document.documentElement.scrollWidth - innerWidth, gap: Math.max(l - L, R - r), out: innerWidth - rw - mr.width, ch };
        });
        const nm = v + (t ? '/' + t : '');
        if (r.over > 1) bad.push(nm + ' גלישה ' + r.over);
        if (r.gap > 3 || r.out > 20) bad.push(nm + ' שוליים ריקים ' + Math.round(Math.max(r.gap, r.out)));
        if (r.ch) bad.push(nm + ' תרשים מתוח');
      }
      ok(!bad.length, 'רוחב ' + w + ': כל ' + screens.length + ' המסכים ממלאים את הרוחב, בלי גלילה לצד ובלי תרשים מתוח' + (bad.length ? ' — ' + bad.slice(0, 6).join(', ') : ''));
    }
    await p.evaluate(() => go('concl', {}, { force: true })); await settle(p);
    ok(await p.locator('.rail [data-nav].on').count() === 1 && await p.locator('.rail [data-nav="concl"].on').count() === 1, 'התפריט מסמן את "מסקנות" כשנמצאים בו');

    sec('כותרת, טופס, לוגו מדמ"ח והעתקה (3.16)');
    await p.setViewportSize({ width: 1366, height: 768 });
    const goTo = async (v, prm) => { await p.evaluate(([v, prm]) => go(v, prm || {}, { force: true }), [v, prm]); await settle(p); };
    // הדבקה אמיתית מהלוח: טקסט לתיבת טקסט, וטבלה לשדה עשיר (כמו אקסל)
    const paste = async () => {
      await p.evaluate(() => { const d = document.createElement('div'); d.id = 'pz'; d.innerHTML = '<textarea id="pzT"></textarea><div id="pzH" contenteditable="true"></div>'; document.body.appendChild(d); });
      await p.focus('#pzT'); await p.keyboard.press('Control+V'); await p.focus('#pzH'); await p.keyboard.press('Control+V');
      return p.evaluate(() => { const r = { t: $('#pzT').value, rows: $$('#pzH tbody tr').length, head: $$('#pzH th').map(e => e.textContent.trim()), first: $$('#pzH tbody tr:first-child td').map(e => e.textContent.trim()) }; $('#pz').remove(); return r; });
    };
    const copy = async () => { await p.click('#main .fbar [data-act="copyTbl"]:visible, #thumb [data-act="copyTbl"]:visible'); await p.waitForTimeout(80); return paste(); };
    await goTo('home');
    ok(await p.evaluate(() => { const a = $('.hero h1').getBoundingClientRect(), b = $('.hero').getBoundingClientRect(); return Math.abs((a.left + a.right) - (b.left + b.right)) < 6 && !!$('.hero .hero-art'); }), 'הכותרת הראשית ממורכזת, על רקע הגשר');
    ok(await p.locator('.fbar [data-act="copyTbl"]').count() === 0, 'במסך הבית אין טבלה, ולכן אין כפתור העתקה');
    await goTo('mash');
    const ra = await p.evaluate(() => { const c = {}; X.universe.forEach(n => person(n).ra.forEach(r => { c[r] = (c[r] || 0) + 1; })); return Object.keys(c).sort((a, b) => c[b] - c[a])[0]; });
    await p.evaluate(r => { ST.mash.ra = r; render(); }, ra); await settle(p);
    const nM = await p.evaluate(() => mashRows().length); let c = await copy();
    ok(nM > 0 && c.rows === nM && c.t.includes(ra) && new RegExp(nM + '\\. ').test(c.t) && !c.t.includes((nM + 1) + '. '), 'מש"קיות: מועתק בדיוק מה שסונן (' + nM + '), עם שם הסינון');
    ok(c.head[0] === 'מש"קית' && c.head.includes('מחזור') && await p.evaluate(n => !!X.ms[n], c.first[0]), 'ההדבקה לאקסל היא טבלה: כותרות, ושם נקי בלי תגים');
    await p.evaluate(() => { ACT.mashClear(); ST.mash.limit = 5; render(); }); await settle(p); c = await copy();
    ok(c.rows === await p.evaluate(() => mashNames().length), 'מועתקות כל השורות, גם אלה שמאחורי "הצג עוד"');
    await goTo('list'); await p.evaluate(() => { ST.list.st = 'low'; render(); }); await settle(p); c = await copy();
    ok(c.rows === await p.evaluate(() => listRows().length) && /ציון נמוך/.test(c.t) && /הועתקו/.test(await txt(p, '.toasts')), 'תצפיות: הסינון נשמר בהעתקה, ויש אישור');
    await p.setViewportSize({ width: 390, height: 844 }); await p.evaluate(() => render()); await settle(p); const c2 = await copy();
    ok(c2.t === c.t, 'בנייד מועתקת אותה רשימה בדיוק'); await p.evaluate(() => ACT.listClear());
    await p.setViewportSize({ width: 1366, height: 768 });
    await p.evaluate(() => { ST.tab.rep = 'sc'; ST.flt['rep:sc'] = { ra: [X.valid[0].ra] }; go('rep', {}, { force: true }); }); await settle(p); c = await copy();
    const want = await p.evaluate(() => { const r = X.valid[0].ra; delete ST.flt['rep:sc']; return { ra: r, n: Object.keys(X.valid.filter(o => o.ra === r).reduce((a, o) => { a[o.sc] = 1; return a; }, {})).length }; });
    if (process.env.SHOW_COPY) console.log(c2.t.slice(0, 700) + '\n-----\n' + c.t.slice(0, 700));
    ok(c.rows === want.n && c.t.includes('רשות: ' + want.ra) && /דוחות — בתי ספר/.test(c.t), 'דוח בתי ספר מסונן לפי רשות: מועתקים רק בתי הספר שלה');
    await p.evaluate(() => { ST.tab.rep = 'mad'; go('rep', {}, { force: true }); }); await settle(p);
    ok(await p.evaluate(() => { const i = $('.mad-logo'); return !!i && i.naturalWidth > 200 && i.alt === 'גשרים מדעי המחשב'; }), 'לוגו גשרים מדמ"ח בראש דוח המדמ"ח');
    ok(await p.locator('#main .hd .cp').count() >= 2 && /העתק את הדוח/.test(await txt(p, '.fbar')), 'כמה טבלאות בדוח: העתקה של הכל, או של טבלה אחת');
    await p.evaluate(() => { ST.tab.rep = 'best'; render(); }); await settle(p);
    await p.evaluate(() => { TBLS =[{ id: 'x', cols: [{ k: 'a', t: 'א' }], data: [{ a: '=1+1' }] }]; });
    ok(await p.evaluate(() => cpBuild([0]).html.includes(">'=1+1<") || cpBuild([0]).html.includes('&#39;=1+1')), 'טקסט שנראה כמו נוסחה לא יופעל באקסל');
    await goTo('form');
    await p.click('.rub[data-rub="0"] .rv2'); await settle(p);
    ok(await p.locator('.rub[data-rub="0"].sv2').count() === 1 && await p.locator('#fBars .cb.sv2').count() === 1 && await p.locator('#fGauge .wait').count() === 1, 'דירוג צובע את הקריטריון ואת הפס שלו בפאנל הציון');
    await p.evaluate(() => D.cfg.criteria.forEach((_, i) => $('.rub[data-rub="' + i + '"] .rv5').click())); await settle(p);
    ok(await p.locator('#fGauge .high').count() === 1 && (await txt(p, '#fScore b')).trim() === '100' && await p.locator('#st4.ok').count() === 1, 'כל הציונים 5: המד ירוק ומלא, והשלב מסומן');
    await p.evaluate(() => { FORM.f.mashakit = X.universe[0]; updSteps(); });
    ok((await txt(p, '#fHead')).includes(await p.evaluate(() => X.universe[0])), 'ראש הטופס מראה על מי התצפית');
    ok(await p.evaluate(() => { scrollTo(0, document.body.scrollHeight); const b = $('.savebar .pri').getBoundingClientRect(); return b.top >= 0 && b.bottom <= innerHeight; }), 'כפתור ההגשה והציון נשארים במסך גם בסוף הטופס');
    await p.evaluate(() => { FORM.saved = true; });
    allErrors.push(...s42.errors); await s42.ctx.close();
  }

  sec('הזרקת קוד');
  const T2= build({ obs: 4, edge: false });
  T2.wb.getSheetByName('ניטור תצפיות').getRange(5, 3).setValue('<img src=x onerror="window.__xss=1">');
  T2.wb.getSheetByName('ניטור תצפיות').getRange(5, 13).setValue('"><script>window.__xss=1</scr' + 'ipt>');
  s = await open({ browser, T: T2 }); p = s.page;
  for (const v of ['home', 'list', 'mash', 'rep', 'care']) { await p.evaluate(v => go(v), v); await settle(p); }
  await p.evaluate(() => go('obs', { r: 5 })); await settle(p);
  await p.evaluate(() => go('card', { n: X.byRow[5].m })); await settle(p);
  ok(await p.evaluate(() => window.__xss === undefined) && await p.locator('#main img').count() === 0, 'תוכן מהגיליון מוצג כטקסט ולא כקוד');
  allErrors.push(...s.errors); await s.ctx.close();

  await browser.close();
  ok(allErrors.length === 0, 'אין שגיאות JavaScript: ' + allErrors.slice(0, 3).join(' || '));
  console.log('\n' + (fail ? '✗ ' : '✓ ') + pass + ' עברו, ' + fail + ' נכשלו');
  process.exit(fail ? 1 : 0);
})().catch(e => { console.error('E2E CRASHED:', e.message.split('\n').slice(0, 6).join('\n')); process.exit(1); });
