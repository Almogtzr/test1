const { Server } = require('./gas-sim.js');
const { build } = require('./workbook.js');
const path = require('path');
const OUT = path.join(__dirname, '..') + '/';
const MAIN = OUT + 'gas/SheetCode.gs';
const WEBGS = OUT + 'gas/WebApp.gs';

let pass = 0, fail = 0;
function ok(cond, msg) { if (cond) { pass++; } else { fail++; console.log('  ✗ FAIL: ' + msg); } }
function throws(fn, re, msg) {
  try { fn(); fail++; console.log('  ✗ FAIL (לא נזרקה שגיאה): ' + msg); }
  catch (e) { if (re.test(e.message)) pass++; else { fail++; console.log('  ✗ FAIL: ' + msg + ' — התקבל: ' + e.message); } }
}
function section(t) { console.log('\n— ' + t); }

const T = build();
// הבדיקות הראשיות בודקות את ההרשאות לפי תפקיד, ולכן רצות במצב "סגור". המצב הפתוח נבדק בסוף.
T.wb.props.W_OPEN = '0';
const S = new Server(T.wb, [MAIN, WEBGS]);
const ADMIN = 'almogt@cyber.org.il', OBS = 'dana@cyber.org.il', OTHER = 'yossi@cyber.org.il';
const main = T.wb.getSheetByName('ניטור תצפיות');

section('טעינה כמנהל');
let a = S.call(ADMIN, 'apiInit');
ok(a.ok && a.user.isAdmin && a.user.role === 'מנהל', 'מנהל מזוהה');
ok(a.obs.length === T.lastData - 4, 'כל התצפיות נטענו: ' + a.obs.length + ' מול ' + (T.lastData - 4));
ok(a.cfg.criteria.length === 6 && a.cfg.criteria[0].title.indexOf('מפגינה שליטה') > 0, 'כותרות הקריטריונים המלאות');
ok(a.lists.shifts.length === 6 && a.lists.lessons['מדמח_א'].length === 27, 'שיפטים ושיעורים');
ok(a.lists.roles.length === 7 && a.lists.observers['מנה"ד מחוזי'] && a.lists.observers['מ"מ'], 'מתצפתים לפי תפקיד (התאמת גרשיים)');
ok(a.roster.length === 67 && a.roster.filter(r => r.sus).length === 1, 'שיוך, כולל שורה חשודה אחת');
ok(a.roster[0].pid, 'מנהל מקבל מספר אישי');
ok(Object.keys(a.schools).length >= 14, 'בתי ספר לפי רשות');
ok(a.cfg.sheetUrl, 'קישור לגיליון למנהל');
const dash = a.obs.filter(o => o.sm)[0];
ok(dash && dash.s === null && dash.c.indexOf('-') !== -1, 'מקף בקריטריון = חסר ציון');
ok(a.obs.filter(o => !o.d).length === 1, 'שורה בלי תאריך נטענת ומסומנת');
ok(a.obs.every(o => o.e === true), 'מנהל יכול לערוך הכל');
const part = a.obs.filter(o => !o.dn && o.c.indexOf(null) !== -1)[0];
ok(part && part.s === null, 'תצפית שמולאה בחלקה אינה מקבלת ציון (נוסחת הגיליון הייתה נותנת לה ציון נמוך מדי)');
const sizes = S.calls[S.calls.length - 1];
console.log('  גודל תשובת הטעינה: ' + Math.round(sizes.bytes / 1024) + 'KB');

section('מטמון');
const obsKeys = () => Object.keys(T.wb.cache).filter(k => /^W2_(OBS|ROSTER|LISTS)/.test(k)).sort().join();
const keys0 = obsKeys();
ok(keys0.length > 0, 'נכתב מטמון');
ok(Object.keys(T.wb.cache).every(k => T.wb.cache[k].length <= 100000), 'אף ערך לא חורג מ-100KB');
a = S.call(ADMIN, 'apiInit');
ok(obsKeys() === keys0, 'טעינה שנייה משתמשת במטמון');

section('זהות והרשאות');
let r = S.call('', 'apiInit');
ok(r.ok === false && r.why === 'noid', 'בלי זהות — אין כניסה (ולא נפילה לזהות הבעלים)');
r = S.call('stranger@gmail.com', 'apiInit');
ok(r.ok === false && r.why === 'domain', 'מחוץ לארגון — נחסם');
throws(() => S.call('stranger@gmail.com', 'apiSave', [{ f: { mashakit: 'x', date: '2026-11-01' } }]), /אין הרשאה/, 'זר לא יכול לשמור');
throws(() => S.call('', 'apiObservation', [5]), /לא זוהה/, 'בלי זהות לא קוראים תצפית');
let o1 = S.call(OBS, 'apiInit');
ok(o1.ok && o1.user.role === 'מתצפת' && o1.obs.length === 0, 'משתמש ארגוני לא רשום = מתצפת, לא רואה תצפיות של אחרים');
ok(!o1.roster[0].pid && o1.roster[0].x === undefined, 'מתצפת לא מקבל מספרים אישיים');
ok(!o1.cfg.sheetUrl, 'מתצפת לא מקבל קישור לגיליון');
throws(() => S.call(OBS, 'apiObservation', [5]), /אין לך הרשאה/, 'מתצפת לא קורא תצפית זרה');
throws(() => S.call(OBS, 'apiUsers'), /מנהלי המערכת/, 'מתצפת לא מנהל משתמשים');
throws(() => S.call(OBS, 'apiDelete', [5]), /מנהלי המערכת/, 'מתצפת לא מוחק');
throws(() => S.call(OBS, 'apiLog'), /מנהלי המערכת/, 'מתצפת לא רואה יומן');

section('שמירת טיוטה');
const ro = T.roster[3];
const lastBefore = T.lastData;
let sv = S.call(OBS, 'apiSave', [{ f: { mashakit: ro.name, date: a.today, rashut: '' } }]);
ok(sv.ok && sv.isNew && sv.obs.r === lastBefore + 1, 'נכתב לשורה הפנויה הבאה: ' + sv.obs.r);
ok(sv.obs.ra === ro.rashut && sv.obs.mn === ro.manhad && sv.obs.mf === ro.mef && sv.obs.pl === ro.plugah, 'שיוך הושלם אוטומטית');
ok(sv.obs.mz === ro.mahoz, 'מחוז נגזר מהפלוגה');
ok(sv.obs.st === true && sv.obs.dn === false, 'טיוטה: התחילה, לא הסתיימה');
ok(sv.obs.by === OBS, 'נרשם מי הזין');
const hdr = main.getRange(4, 1, 1, main.getLastColumn()).getValues()[0];
ok(hdr[99] === 'הוזן באתר' && hdr[100] === 'אתר: מעקב שיפור' && hdr[103] === 'אתר: יעדים למש"קית' && hdr[104] === 'אתר: מתגברות נוספות' && hdr[105] === 'אתר: ציטוטים מהשיעור' && hdr[106] === 'אתר: מזהה תצפית' && main.getMaxColumns() === 107, 'עמודות האתר נוספו בסוף, בסדר קבוע');
ok(main.getRange(4, 1, 1, 99).getValues()[0].every((h, i) => h === hdr[i]), 'הכותרות הקיימות לא זזו');
ok(main.formulas[sv.obs.r + ',32'] === '=SCORE', 'נוסחת הציון לא נדרסה');
ok(String(main.getRange(sv.obs.r, 4).getValue()) === ro.pid, 'מספר אישי נכתב לגיליון');
const row1 = sv.obs.r, fp1 = sv.obs.m + '|' + sv.obs.d;

o1 = S.call(OBS, 'apiInit');
ok(o1.obs.length === 1 && o1.obs[0].r === row1 && o1.obs[0].e, 'המתצפת רואה את הטיוטה שלו ויכול לערוך');
r = S.call(OTHER, 'apiInit');
ok(r.obs.length === 0, 'מתצפת אחר לא רואה אותה');
throws(() => S.call(OTHER, 'apiSave', [{ row: row1, fp: fp1, f: { mashakit: ro.name, date: a.today } }]), /אין לך הרשאה לערוך/, 'מתצפת אחר לא עורך');

section('סיום תצפית');
throws(() => S.call(OBS, 'apiSave', [{ row: row1, fp: fp1, finish: true, f: { mashakit: ro.name, date: a.today, rashut: ro.rashut } }]), /חסר: .*בית ספר.*ציונים/, 'סיום בלי שדות חובה נדחה, עם פירוט מה חסר');
const full = { mashakit: ro.name, date: a.today, rashut: ro.rashut, school: 'מקיף א', klass: "ז'1", shift: 'Shift2Tech',
  lesson: 'מפגש 2: Shift2Tech', role: 'מנהד אזורי', observer: 'דנה בדיקה', scores: [5, 4, 4, 3, 4, 5],
  details: ['שולטת היטב', '', '', '', '', ''], keep: 'פתיחה מצוינת', improve: 'ניהול זמן', personal: '', feedback: 'לא' };
sv = S.call(OBS, 'apiSave', [{ row: row1, fp: fp1, finish: true, f: full }]);
ok(sv.ok && !sv.isNew && sv.obs.dn === true, 'הסתיימה');
ok(sv.obs.s === Math.round((5 / 5 * .10 + 4 / 5 * .15 + 4 / 5 * .15 + 3 / 5 * .15 + 4 / 5 * .15 + 5 / 5 * .30) * 100), 'הציון חושב על ידי נוסחת הגיליון: ' + sv.obs.s);
ok(sv.obs.bo === 'אין' && sv.obs.bf === 'אין מתגברת', 'בלי מתגברת — מולא "אין"');
ok(sv.obs.x.details[0] === 'שולטת היטב' && sv.obs.x.details[1] === '-' && sv.obs.x.personal === '-', 'שדות רשות ריקים קיבלו מקף בסיום');
ok(main.getRange(row1, 19).getValue() instanceof Date, 'התאריך נכתב כתאריך אמיתי');
ok(typeof main.getRange(row1, 20).getValue() === 'number', 'הציונים נכתבו כמספרים');

section('תצפית חדשה מלאה, כפילות, מקף');
sv = S.call(OBS, 'apiSave', [{ finish: true, f: full }]);
ok(sv.ok === false && sv.dup === row1, 'כפילות מזוהה ולא נכתבת');
sv = S.call(OBS, 'apiSave', [{ finish: true, force: true, f: Object.assign({}, full, { scores: [5, 4, '-', 3, 4, 5], lesson: 'מפגש 3: Shift2Tech' }) }]);
ok(sv.ok && sv.obs.r === row1 + 1 && sv.obs.sm === true && sv.obs.s === null, 'מקף = "חסר ציון", כמו בגיליון');
const row2 = sv.obs.r, fp2 = sv.obs.m + '|' + sv.obs.d;
throws(() => S.call(OBS, 'apiSave', [{ f: { mashakit: '', date: a.today } }]), /מש"קית/, 'בלי מש"קית');
throws(() => S.call(OBS, 'apiSave', [{ f: { mashakit: ro.name, date: '32/13' } }]), /תאריך/, 'תאריך לא תקין');

section('מש"קית בשתי רשויות, ומש"קית לא מוכרת');
const multi = T.roster[0];
sv = S.call(ADMIN, 'apiSave', [{ f: { mashakit: multi.name, date: a.today, rashut: 'כרמיאל' } }]);
ok(sv.obs.ra === 'כרמיאל' && sv.obs.mn === 'דוד אלפיא' && sv.obs.pl === 'צפון א', 'הרשות שנבחרה קובעת מנה"ד ופלוגה');
const row3 = sv.obs.r;
sv = S.call(ADMIN, 'apiSave', [{ f: { mashakit: multi.name, date: '2026-10-02', rashut: '' } }]);
ok(sv.obs.ra === '' && sv.obs.mf === multi.mef, 'בלי רשות ועם שתי אפשרויות: רשות ריקה, מפקדת כן');
sv = S.call(ADMIN, 'apiSave', [{ f: { mashakit: 'שם שלא קיים', date: a.today, rashut: 'שלומי' } }]);
ok(sv.ok && sv.obs.mn === '' && sv.obs.pl === 'צפון א' && sv.obs.mz === 'צפון', 'לא מוכרת: נשמרת, פלוגה ומחוז לפי הרשות');

section('עריכה, טביעת אצבע ויומן');
const logSh = T.wb.getSheetByName('יומן שינויים');
const logBefore = logSh.getLastRow();
throws(() => S.call(ADMIN, 'apiSave', [{ row: row1, fp: 'מישהי אחרת|2026-01-01', f: full }]), /השורה השתנתה/, 'טביעת אצבע שגויה נדחית');
sv = S.call(ADMIN, 'apiSave', [{ row: row1, fp: fp1, f: Object.assign({}, full, { scores: [5, 5, 4, 3, 4, 5], keep: 'פתיחה מצוינת מאוד', details: ['שולטת היטב', '-', '-', '-', '-', '-'], personal: '-', boost: 'אין', boostFn: 'אין מתגברת' }) }]);
ok(sv.ok && sv.obs.dn === true, 'עריכת מנהל לא מבטלת סיום');
const added = logSh.getLastRow() - logBefore;
ok(added === 2, 'נרשמו ביומן בדיוק שני השדות שהשתנו (התקבל ' + added + ')');
const lg = S.call(ADMIN, 'apiLog');
ok(lg.length >= 2 && lg[0].who.indexOf(ADMIN) === 0 && /אתר/.test(lg[0].who), 'היומן מוצג, החדש ראשון, עם ציון המקור');
ok(lg.some(x => x.field === 'תצפית חדשה'), 'תצפית חדשה נרשמת ביומן');

section('משוב');
r = S.call(OBS, 'apiSetFeedback', [row1, fp1, 'כן']);
ok(r.ok && main.getRange(row1, 38).getValue() === 'כן', 'סימון משוב נכתב');
throws(() => S.call(OBS, 'apiSetFeedback', [row1, fp1, 'אולי']), /לא תקין/, 'ערך משוב לא חוקי');
throws(() => S.call(OTHER, 'apiSetFeedback', [row1, fp1, 'כן']), /אין לך הרשאה/, 'זר לא מסמן משוב');
{
  r = S.call(OBS, 'apiSaveTalk', [row1, fp1, 'יעד: פתיחה עם מטרה', false]);
  ok(r.ok && r.goals === 'יעד: פתיחה עם מטרה' && S.call(OBS, 'apiObservation', [row1, fp1]).x.goals === 'יעד: פתיחה עם מטרה', 'שיחת משוב: היעדים נשמרים בגיליון');
  main.getRange(row1, 38).setValue('בהמשך');
  r = S.call(OBS, 'apiSaveTalk', [row1, fp1, 'יעד: פתיחה עם מטרה', true]);
  ok(r.fb === 'כן' && main.getRange(row1, 38).getValue() === 'כן', 'שיחת משוב: סימון שהמשוב הועבר');
  throws(() => S.call(OTHER, 'apiSaveTalk', [row1, fp1, 'x', true]), /אין לך הרשאה/, 'זר לא שומר יעדים');
  throws(() => S.call(OBS, 'apiSaveTalk', [row1, 'אחרת|2026-01-01', 'x', false]), /השתנתה/, 'שיחת משוב: טביעת אצבע שגויה נדחית');
}

section('שימוש באתר');
{
  T.wb.props['W_USE_2020-01-01'] = JSON.stringify({ n: 5, u: {}, m: 0, w: 5 });
  ok(S.call(OBS, 'apiPing', ['m']).ok && S.call(OBS, 'apiPing', ['m']).ok && S.call(ADMIN, 'apiPing', ['w']).ok, 'כניסות נרשמות');
  ok(S.call('stranger@example.com', 'apiPing', ['w']).ok === false, 'מי שאין לו גישה לא נספר');
  const us = S.call(ADMIN, 'apiUsage');
  const d = us.days[us.days.length - 1];
  ok(d.n === 3 && d.m === 2 && d.w === 1 && d.u[OBS] === 2 && d.u[ADMIN] === 1, 'ספירה ליום, למשתמש ולמכשיר');
  ok(!us.days.some(x => x.d === '2020-01-01'), 'ימים ישנים (מעל 60) נמחקים');
  throws(() => S.call(OBS, 'apiUsage'), /מנהל|הרשאה/, 'רק מנהל רואה את נתוני השימוש');
}

section('כמה מתגברות וציטוטים מהשיעור');
{
  const ro = T.roster[6];
  const extra = [{ n: T.roster[7].name, f: 'טוב', note: 'עזרה בקבוצה האחורית' }, { n: T.roster[8].name, f: 'בינוני', note: '' }];
  const quotes = [{ t: 'עכשיו אני מבין למה צריך תכנון', s: true }, { t: 'אפשר לנסות שוב?', s: false }];
  const sv2 = S.call(ADMIN, 'apiSave', [{ f: { mashakit: ro.name, date: a.today, boost: T.roster[9].name, boostFn: 'מעולה', boosts: extra, quotes: quotes } }]);
  ok(sv2.ok && sv2.obs.bx.length === 2 && sv2.obs.bx[0].n === T.roster[7].name && sv2.obs.bx[1].f === 'בינוני', 'מתגברות נוספות נשמרות, עם תפקוד לכל אחת');
  ok(sv2.obs.bo === T.roster[9].name && sv2.obs.bf === 'מעולה', 'המתגברת הראשונה נשארת בעמודות הקיימות');
  const x2 = S.call(ADMIN, 'apiObservation', [sv2.obs.r, sv2.obs.m + '|' + sv2.obs.d]).x;
  ok(x2.boosts[0].note === 'עזרה בקבוצה האחורית' && x2.boosts[1].note === '', 'הערה נפרדת לכל מתגברת');
  ok(x2.quotes.length === 2 && x2.quotes[0].s === true && x2.quotes[1].s === false && x2.quotes[0].t === 'עכשיו אני מבין למה צריך תכנון', 'ציטוטים נשמרים, עם סימון "להפצה"');
  ok(sv2.obs.qn === 2, 'מספר הציטוטים מגיע ברשימת התצפיות');
  throws(() => S.call(ADMIN, 'apiSave', [{ row: sv2.obs.r, fp: sv2.obs.m + '|' + sv2.obs.d, f: { mashakit: ro.name, date: a.today, boosts: [{ n: 'x', f: 'מצוין מאוד' }] } }]), /תפקוד מתגברת לא תקין/, 'תפקוד לא מוכר נדחה');
  const sv3 = S.call(ADMIN, 'apiSave', [{ row: sv2.obs.r, fp: sv2.obs.m + '|' + sv2.obs.d, f: { mashakit: ro.name, date: a.today, keep: 'שינוי אחר' } }]);
  ok(sv3.obs.bx.length === 2 && sv3.obs.qn === 2, 'שמירה בלי השדות האלה לא מוחקת אותם');
  const sv4 = S.call(ADMIN, 'apiSave', [{ row: sv2.obs.r, fp: sv2.obs.m + '|' + sv2.obs.d, f: { mashakit: ro.name, date: a.today, boosts: [], quotes: [] } }]);
  ok(sv4.obs.bx.length === 0 && sv4.obs.qn === 0, 'אפשר להסיר את כולן');
}

section('תקלות והצעות');
{
  r = S.call(OBS, 'apiReport', ['תקלה', 'הכפתור שמור לא עובד בטלפון', 'טופס', 'שורה 5', 'iOS · Safari']);
  ok(r.ok, 'משתמש מדווח על תקלה');
  ok(S.call(OBS, 'apiReport', ['הצעה לשיפור', 'כדאי להוסיף מיון לפי תאריך', 'תצפיות', '', 'Windows']).ok, 'ומציע שיפור');
  throws(() => S.call(OBS, 'apiReport', ['תקלה', 'אה', '', '', '']), /כמה מילים/, 'פנייה ריקה נדחית');
  throws(() => S.call(OBS, 'apiReport', ['משהו', 'טקסט ארוך מספיק', '', '', '']), /סוג/, 'סוג לא מוכר נדחה');
  ok(S.call(OBS, 'apiReport', ['שגיאה אוטומטית', 'TypeError: x is undefined', 'בית', 'stack', 'Chrome']).ok, 'שגיאה אוטומטית נרשמת');
  ok(S.call(OBS, 'apiReport', ['שגיאה אוטומטית', 'TypeError: x is undefined', 'בית', 'stack', 'Chrome']).dup, 'אותה שגיאה שוב — לא נרשמת פעמיים');
  const rs = S.call(ADMIN, 'apiReports');
  ok(rs.items.length === 3 && rs.items[0].kind === 'שגיאה אוטומטית' && rs.items[2].who === OBS && rs.items[2].view === 'טופס' && rs.items.every(x => x.st === 'חדש'), 'המנהל רואה את כל הפניות, החדשה ראשונה, עם מי ומאיזה מסך');
  throws(() => S.call(OBS, 'apiReports'), /מנהלי המערכת/, 'רק מנהל רואה פניות');
  const up = S.call(ADMIN, 'apiReportSet', [rs.items[2].row, 'טופל', 'תוקן בגרסה 3.4']);
  ok(up.items[2].st === 'טופל' && up.items[2].note === 'תוקן בגרסה 3.4', 'סטטוס והערה נשמרים');
  throws(() => S.call(ADMIN, 'apiReportSet', [rs.items[2].row, 'סגור', '']), /סטטוס/, 'סטטוס לא מוכר נדחה');
  for (let i = 0; i < 8; i++) S.call(OBS, 'apiReport', ['הצעה לשיפור', 'הצעה מספר ' + i, '', '', '']);
  throws(() => S.call(OBS, 'apiReport', ['הצעה לשיפור', 'עוד הצעה אחת', '', '', '']), /הרבה פניות/, 'הגבלה: עד 10 פניות בשעה');
  const m0 = T.wb.mail.length;
  S.call(ADMIN, 'wRunDaily_');
  const dig = T.wb.mail.slice(m0).filter(m => /פניות חדשות/.test(m.subject))[0];
  ok(dig && dig.to === ADMIN && /הכפתור שמור/.test(dig.htmlBody), 'מייל יומי למנהל עם הפניות החדשות');
}

section('ניהול רשימות');
{
  const data = T.wb.getSheetByName('נתונים');
  let L = S.call(ADMIN, 'apiListEdit', ['shifts', '', 'add', 'Shift2Test']).lists;
  ok(L.shifts.indexOf('Shift2Test') >= 0 && data.getRange(1, 1, 1, data.getLastColumn()).getValues()[0].indexOf('Shift2Test') >= 0, 'שיפט חדש נוסף, עם עמודה לשיעורים שלו');
  L = S.call(ADMIN, 'apiListEdit', ['lessons', 'Shift2Test', 'add', 'מפגש 1: בדיקה']).lists;
  ok(L.lessons['Shift2Test'] && L.lessons['Shift2Test'][0] === 'מפגש 1: בדיקה', 'שיעור נוסף לשיפט החדש');
  ok(S.call(ADMIN, 'apiInit').lists.shifts.indexOf('Shift2Test') >= 0, 'השינוי נראה מיד בטעינה (המטמון התרענן)');
  throws(() => S.call(ADMIN, 'apiListEdit', ['shifts', '', 'add', 'Shift2Test']), /כבר ברשימה/, 'כפילות נדחית');
  const roles0 = L.roles.length;
  L = S.call(ADMIN, 'apiListEdit', ['observers', L.roles[0], 'add', 'מתצפת חדש']).lists;
  ok(L.observers[L.roles[0]].indexOf('מתצפת חדש') >= 0, 'מתצפת נוסף לתפקיד');
  L = S.call(ADMIN, 'apiListEdit', ['machzorim', '', 'del', "ה'"]).lists;
  ok(L.machzorim.indexOf("ה'") === -1 && L.machzorim.indexOf("ו'") >= 0, 'הסרת מחזור, והשאר נשארים בסדר');
  L = S.call(ADMIN, 'apiListEdit', ['shifts', '', 'del', 'Shift2Test']).lists;
  ok(L.shifts.indexOf('Shift2Test') === -1 && L.roles.length === roles0, 'הסרת שיפט');
  throws(() => S.call(ADMIN, 'apiListEdit', ['shifts', '', 'del', 'לא קיים']), /לא נמצא/, 'הסרה של משהו שלא קיים');
  throws(() => S.call(OBS, 'apiListEdit', ['shifts', '', 'add', 'x']), /מנהל|הרשאה/, 'רק מנהל עורך רשימות');
}

section('מצגת חודשית מהאתר');
{
  const r = S.call(ADMIN, 'apiMonthDeck', ['']);
  const deck = T.wb.decks[T.wb.decks.length - 1];
  ok(r.ok && /presentation/.test(r.url) && r.slides >= 5, 'נוצרה מצגת עם ' + r.slides + ' שקפים');
  ok(deck.slides[0].texts.indexOf('ניטור תצפיות') >= 0 && deck.slides[1].texts.some(t => /תצפיות/.test(t)), 'שער ומדדים');
  ok(deck.slides[2].texts.indexOf('שליטה בחומרים') >= 0, 'שקף קריטריונים עם שמות הקריטריונים');
  ok(deck.slides.some(s => s.texts.some(t => /ציונים נמוכים החודש/.test(t))), 'שקף ציונים נמוכים');
  throws(() => S.call(ADMIN, 'apiMonthDeck', ['2019-01']), /אין תצפיות/, 'חודש בלי תצפיות');
  throws(() => S.call(OBS, 'apiMonthDeck', ['']), /מנהל|הרשאה/, 'רק מנהל מפיק מצגת');
}

section('משתמשים ותפקידים');
let us = S.call(ADMIN, 'apiUsers');
ok(us.users.length === 1 && us.users[0].email === ADMIN && us.users[0].fixed, 'המנהל הקבוע היחיד (אלמוג) מוצג');
ok(us.names.indexOf('אביה בצלאל') !== -1, 'רשימת שמות לבחירה');
throws(() => S.call(ADMIN, 'apiUserSave', [{ email: 'bad', role: 'מנה"ד' }]), /אימייל/, 'אימייל לא תקין');
throws(() => S.call(ADMIN, 'apiUserSave', [{ email: 'a@cyber.org.il', role: 'מנה"ד' }]), /חובה לבחור שם/, 'מנה"ד בלי שם');
throws(() => S.call(ADMIN, 'apiUserSave', [{ email: 'a@cyber.org.il', role: 'קוסם' }]), /תפקיד/, 'תפקיד לא קיים');
us = S.call(ADMIN, 'apiUserSave', [{ email: 'Aviya@cyber.org.il', name: 'אביה בצלאל', role: 'מנה"ד' }]);
ok(us.users.some(u => u.email === 'aviya@cyber.org.il'), 'משתמש נשמר (אותיות קטנות)');
S.call(ADMIN, 'apiUserSave', [{ email: 'yaara@cyber.org.il', name: 'יערה פרסקו', role: 'מפקדת' }]);
S.call(ADMIN, 'apiUserSave', [{ email: 'noa@cyber.org.il', name: 'נועה', role: 'מנה"ד מחוזי', scope: 'צפון' }]);
S.call(ADMIN, 'apiUserSave', [{ email: 'boss@cyber.org.il', name: '', role: 'צופה' }]);
S.call(ADMIN, 'apiUserSave', [{ email: 'guest@partner.org', name: 'אורח', role: 'מתצפת' }]);

const all = S.call(ADMIN, 'apiInit').obs;
const mh = S.call('aviya@cyber.org.il', 'apiInit');
const hers = T.roster.filter(x => x.manhad === 'אביה בצלאל').map(x => x.name);
ok(mh.user.role === 'מנה"ד' && mh.mine.length === new Set(hers).size, 'מנה"ד: רשימת המש"קיות שלה');
const expect = all.filter(o => hers.indexOf(o.m) !== -1 || o.mn === 'אביה בצלאל' || o.ob === 'אביה בצלאל').length;
ok(mh.obs.length === expect && expect > 0 && expect < all.length, 'מנה"ד רואה רק את שלה: ' + mh.obs.length + ' מתוך ' + all.length);
ok(mh.obs.some(o => o.e) && mh.obs.some(o => !o.e), 'מנה"ד עורכת רק תצפיות שהיא עצמה ביצעה');
const mf = S.call('yaara@cyber.org.il', 'apiInit');
ok(mf.obs.length > 0 && mf.obs.every(o => o.mf === 'יערה פרסקו' || o.ob === 'יערה פרסקו' || mf.mine.indexOf(o.m) !== -1), 'מפקדת רואה רק את שלה');
const mz = S.call('noa@cyber.org.il', 'apiInit');
ok(mz.obs.length > 0 && mz.obs.every(o => o.mz === 'צפון' || o.ob === 'נועה' || mz.mine.indexOf(o.m) !== -1), 'מחוזי רואה את המחוז');
const vw = S.call('boss@cyber.org.il', 'apiInit');
ok(vw.obs.length === all.length && vw.obs.every(o => !o.e) && !vw.user.canWrite, 'צופה רואה הכל ולא עורך');
throws(() => S.call('boss@cyber.org.il', 'apiSave', [{ f: full }]), /אין הרשאת הזנה/, 'צופה לא מזין');
ok(S.call('guest@partner.org', 'apiInit').ok, 'משתמש חיצוני שנרשם במפורש — נכנס');
us = S.call(ADMIN, 'apiUserDelete', ['guest@partner.org']);
ok(!S.call('guest@partner.org', 'apiInit').ok, 'אחרי מחיקה — נחסם');
r = S.call('aviya@cyber.org.il', 'apiObservation', [mh.obs[0].r]);
ok(r.x && Array.isArray(r.x.details) && r.x.details.length === 6, 'פרטי תצפית מלאים');
const foreign = all.filter(o => mh.obs.every(x => x.r !== o.r))[0];
throws(() => S.call('aviya@cyber.org.il', 'apiObservation', [foreign.r]), /אין לך הרשאה/, 'מנה"ד לא קוראת תצפית מחוץ לאחריותה');
const inScope = mh.obs.filter(o => !o.e)[0];
r = S.call('aviya@cyber.org.il', 'apiSetFeedback', [inScope.r, inScope.m + '|' + inScope.d, 'כן']);
ok(r.ok, 'מנה"ד יכולה לסמן משוב לתצפית שבאחריותה');

section('מחיקה');
const lookupRow = 400;
const before400 = main.formulas['400,5'];
r = S.call(ADMIN, 'apiDelete', [row2, fp2]);
ok(r.ok && main.getRange(row2, 3).getValue() === '' && main.getRange(row2, 2).getValue() === false, 'השורה התרוקנה וחזרה למאגר');
ok(main.formulas[row2 + ',32'] === '=SCORE', 'נוסחת הציון נשארה אחרי מחיקה');
ok(before400 === '=LOOKUP', 'נוסחאות השליפה בשורות המאגר לא נגעו');
throws(() => S.call(ADMIN, 'apiDelete', [row1, 'x|y']), /השורה השתנתה/, 'מחיקה עם טביעת אצבע שגויה נדחית');
const afterDel = S.call(ADMIN, 'apiInit');
ok(afterDel.obs.every(o => o.r !== row2), 'התצפית שנמחקה לא חוזרת');
sv = S.call(ADMIN, 'apiSave', [{ f: { mashakit: ro.name, date: '2026-09-09' } }]);
ok(sv.obs.r > row3, 'תצפית חדשה נכתבת בסוף ולא לתוך החור');

section('כתיבה לשורה עם נוסחאות שליפה');
const T2 = build({ obs: 362, edge: false });
const S2 = new Server(T2.wb, [MAIN, WEBGS]);
const m2 = T2.wb.getSheetByName('ניטור תצפיות');
sv = S2.call(ADMIN, 'apiSave', [{ f: { mashakit: T2.roster[2].name, date: '2026-11-10', rashut: T2.roster[2].rashut } }]);
ok(sv.obs.r === 367 && sv.obs.mn === T2.roster[2].manhad, 'שורה 367 (אחרי תחילת נוסחאות השליפה) נכתבת עם ערכי שיוך');

section('מאגר שורות מלא');
const T3 = build({ obs: 30, edge: false, pool: 34 });
const S3 = new Server(T3.wb, [MAIN, WEBGS]);
const m3 = T3.wb.getSheetByName('ניטור תצפיות');
sv = S3.call(ADMIN, 'apiSave', [{ f: { mashakit: T3.roster[2].name, date: '2026-11-10' } }]);
ok(sv.ok && sv.obs.r === 35 && m3.getMaxRows() >= 35, 'כשהמאגר נגמר — הוא מורחב והשמירה מצליחה (שורה ' + sv.obs.r + ')');

section('גיליון ריק לחלוטין');
const T4 = build({ obs: 0, edge: false });
const S4 = new Server(T4.wb, [MAIN, WEBGS]);
r = S4.call(ADMIN, 'apiInit');
ok(r.ok && r.obs.length === 0, 'בלי תצפיות — האתר נטען');
sv = S4.call(ADMIN, 'apiSave', [{ f: { mashakit: T4.roster[1].name, date: '2026-11-10' } }]);
ok(sv.ok && sv.obs.r === 5, 'תצפית ראשונה נכתבת לשורה 5');

section('טקסט שנראה כמו נוסחה או תאריך');
const TX = build({ obs: 3, edge: false });
const SX = new Server(TX.wb, [MAIN, WEBGS]);
const mx = TX.wb.getSheetByName('ניטור תצפיות');
sv = SX.call(ADMIN, 'apiSave', [{ f: { mashakit: TX.roster[1].name, date: '2026-11-10', klass: '7/2', school: '=IMPORTXML("http://x","//a")', lesson: '+972 שיעור', keep: '-מינוס בהתחלה', improve: '@everyone', personal: "'גרש", scores: [3, 3, 3, 3, 3, 3] } }]);
const rx = sv.obs.r;
ok(mx.getRange(rx, 14).getValue() === '7/2', 'כיתה "7/2" נשמרת כטקסט ולא הופכת לתאריך');
ok(!mx.formulas[rx + ',13'] && mx.getRange(rx, 13).getValue() === '=IMPORTXML("http://x","//a")', 'טקסט שמתחיל ב-"=" נשמר כטקסט ולא כנוסחה');
ok(mx.getRange(rx, 16).getValue() === '+972 שיעור' && mx.getRange(rx, 33).getValue() === '-מינוס בהתחלה' && mx.getRange(rx, 34).getValue() === '@everyone' && mx.getRange(rx, 35).getValue() === "'גרש", 'גם +, -, @ וגרש בתחילת טקסט');
ok(sv.obs.k === '7/2' && sv.obs.sc.charAt(0) === '=', 'הערכים חוזרים לאתר כמו שהוקלדו');
sv = SX.call(ADMIN, 'apiSave', [{ row: rx, fp: sv.obs.m + '|' + sv.obs.d, f: { mashakit: TX.roster[1].name, date: '2026-11-10', klass: '7/2', school: '=IMPORTXML("http://x","//a")', lesson: '+972 שיעור', keep: '-מינוס בהתחלה', improve: '@everyone', personal: "'גרש", scores: [3, 3, 3, 3, 3, 3] } }]);
ok(TX.wb.getSheetByName('יומן שינויים').getLastRow() === 2, 'שמירה חוזרת בלי שינוי לא כותבת כלום ליומן');
SX.call(ADMIN, 'apiUserSave', [{ email: 'q@cyber.org.il', name: '=HYPERLINK("x")', role: 'מתצפת' }]);
ok(Object.keys(TX.wb.getSheetByName('משתמשי האתר').formulas).length === 0, 'גם בגיליון המשתמשים אין נוסחה');

section('אזור זמן של הגיליון שונה משל הסקריפט');
const TZ = build({ obs: 3, edge: false });
TZ.wb.tz = 'America/Los_Angeles';
const SZ = new Server(TZ.wb, [MAIN, WEBGS]);
sv = SZ.call(ADMIN, 'apiSave', [{ f: { mashakit: TZ.roster[1].name, date: '2026-11-10' } }]);
ok(sv.obs.d === '2026-11-10', 'התאריך נשמר ונקרא כאותו יום גם כשהגיליון באזור זמן אחר (התקבל ' + sv.obs.d + ')');
const cellD = TZ.wb.getSheetByName('ניטור תצפיות').getRange(sv.obs.r, 19).getValue();
ok(new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Los_Angeles' }).format(cellD) === '2026-11-10', 'בתא עצמו: 10/11 בשעון הגיליון');
ok(SZ.call(ADMIN, 'apiInit').obs.filter(o => o.r === sv.obs.r)[0].d === '2026-11-10', 'וגם בטעינה מחדש');
throws(() => SZ.call(ADMIN, 'apiSave', [{ f: { mashakit: 'x', date: '2026-13-40' } }]), /תאריך/, 'חודש 13 נדחה');

section('גיזום יומן');
const big = build({ obs: 5, edge: false });
const lsh = big.wb.getSheetByName('יומן שינויים');
for (let i = 0; i < 2260; i++) lsh.cells.push([new Date(), 'x', 'ניטור תצפיות', 'A1', 5, 'שדה', 'a', 'b']);
const SB = new Server(big.wb, [MAIN, WEBGS]);
SB.call(ADMIN, 'apiSave', [{ f: { mashakit: big.roster[1].name, date: '2026-11-10' } }]);
ok(lsh.getLastRow() - 1 === 2000, 'היומן נגזם ל-2000 אחרי חריגה מהמרווח (התקבל ' + (lsh.getLastRow() - 1) + ')');

section('סנכרון ומצגת (נתיבי שגיאה)');
r = S.call(ADMIN, 'apiSyncRoster');
ok(r.ok && r.mashakiot > 0, 'כשל בפתיחת קובץ השיוך לא מפיל: מוחזר המצב הקיים');
throws(() => S.call(ADMIN, 'apiPresentation'), /המצגת לא נוצרה|נכשלה/, 'מצגת בלי גיליון דשבורד — הודעה ברורה');
r = S.call(OBS, 'apiRefresh');
ok(r.ok, 'רענון ביוזמת משתמש');

section('מסלול מדמ"ח מקובץ "כא גשרים"');
{
  const { Sheet } = require('./gas-sim.js');
  ok(!('tr' in S.call(ADMIN, 'apiInit').roster[0]), 'בלי גישה לקובץ השיוך — אין שדה מסלול, והטעינה לא נופלת');
  const R0 = T.roster[0], R1 = T.roster[1], R2 = T.roster[2];
  const bk = { getSheetByName: n => n === 'משקיות' ? new Sheet('משקיות', [
    ['מס"ד', 'שם מלא', 'מספר אישי', 'רשות', 'מסלול'],
    [1, R0.name, R0.pid, 'x', 'גשרים מדמח'],
    [2, R1.name + ' ', '', 'x', 'גשרים מדמ"ח'],
    [3, 'שם אחר', R2.pid, 'x', 'גשרים מדמח'],
    [4, 'מישהי', '1', 'x', 'גשרים']]) : null };
  T.wb.books = { '1DjKCO0gbsplARuqtQE6L8dHw1rF_NklHdtKoG6BQBbc': bk };
  ok(S.call(ADMIN, 'apiSyncRoster').ok, 'סנכרון שיוך עם קובץ זמין');
  const t = JSON.parse(T.wb.props.W_TRACK);
  ok(t.n[R0.name] && t.n[R1.name] && !t.n['מישהי'], 'נשמרו רק מש"קיות מדמ"ח (גם בכתיב עם גרשיים)');
  const ro = S.call(OBS, 'apiInit').roster;
  const tr = n => (ro.find(r => r.n === n) || {}).tr;
  ok(tr(R0.name) === 'מדמ"ח' && tr(R1.name) === 'מדמ"ח', 'מסלול מדמ"ח לפי שם');
  ok(tr(R2.name) === 'מדמ"ח', 'מסלול מדמ"ח לפי מספר אישי, גם כשהשם שונה');
  ok(tr(T.roster[3].name) === 'גשרים', 'כל השאר: גשרים');
  delete T.wb.books;
  ok(S.call(ADMIN, 'apiSyncRoster').ok && JSON.parse(T.wb.props.W_TRACK).n[R0.name], 'כשל בקריאת הקובץ לא מוחק את המסלול הקודם');
}


section('אתר פתוח: מנהל אחד, כל השאר "משתמש"');
{
  const T4 = build({ obs: 30, edge: false });
  const S4 = new Server(T4.wb, [MAIN, WEBGS]);
  const m4 = T4.wb.getSheetByName('ניטור תצפיות');
  const GU = 'guest.user@gmail.com';
  const ad = S4.call(ADMIN, 'apiInit');
  const anon = S4.call('', 'apiInit');
  ok(anon.ok === false && anon.why === 'noid', 'בלי מייל אין כניסה, גם באתר הפתוח');
  throws(() => S4.call('', 'apiSave', [{ f: { mashakit: 'x', date: '2026-11-01' } }]), /לא זוהה/, 'בלי מייל אי אפשר להזין');
  ok(ad.ok && ad.user.isAdmin, 'אלמוג — מנהל');
  for (const who of [GU, 'stranger@gmail.com', OBS]) {
    const g = S4.call(who, 'apiInit');
    ok(g.ok && g.user.role === 'משתמש' && !g.user.isAdmin && g.user.canWrite, 'נכנס כ"משתמש": ' + (who || 'בלי זיהוי'));
    ok(g.obs.length === ad.obs.length, 'רואה את כל התצפיות: ' + (who || 'בלי זיהוי'));
    ok(!g.roster[0].pid && !g.cfg.sheetUrl, 'בלי מספרים אישיים ובלי קישור לגיליון: ' + (who || 'בלי זיהוי'));
  }
  const g = S4.call(GU, 'apiInit');
  ok(g.obs.filter(o => o.doc).length === ad.obs.filter(o => o.doc).length && g.obs.some(o => o.doc), 'משתמש מקבל את הקישורים לדוחות המשוב, כמו המנהל');
  const ro4 = T4.roster[4];
  const s4 = S4.call(GU, 'apiSave', [{ f: { mashakit: ro4.name, date: g.today } }]);
  ok(s4.ok && s4.isNew && s4.obs.e, 'משתמש gmail מזין תצפית ויכול להמשיך לערוך אותה');
  ok(s4.obs.by === GU && m4.getRange(s4.obs.r, 100).getValue() === GU, 'המייל נרשם בעמודת "הוזן באתר"');
  const log4 = T4.wb.getSheetByName('יומן שינויים');
  ok(log4 && JSON.stringify(log4.cells).indexOf(GU + ' (אתר)') !== -1, 'ביומן נרשם המייל של מי שהזין');
  const other = ad.obs.filter(o => o.r !== s4.obs.r && o.dn)[0];
  // ברירת המחדל: כל אחד עורך רק את מה שהזין
  ok(S4.call(GU, 'apiInit').obs.filter(o => o.e).every(o => o.by === GU) && ad.cfg.editAll === false, 'ברירת מחדל: "משתמש" עורך רק את מה שהזין');
  throws(() => S4.call('stranger@gmail.com', 'apiSave', [{ row: other.r, fp: other.m + '|' + other.d, f: { mashakit: other.m, date: other.d, keep: 'x' } }]), /הרשאה/, 'עריכה של תצפית של אחר נחסמת');
  throws(() => S4.call('stranger@gmail.com', 'apiSetFeedback', [other.r, other.m + '|' + other.d, 'כן']), /הרשאה/, 'גם סימון משוב בתצפית של אחר');
  throws(() => S4.call(GU, 'apiEditAllSet', [true]), /מנהלי המערכת/, 'רק מנהל משנה את כלל העריכה');
  ok(S4.call(ADMIN, 'apiEditAllSet', [true]).editAll === true && S4.call(ADMIN, 'apiInit').cfg.editAll === true, 'מנהל פותח עריכה לכולם');
  const e4 = S4.call('stranger@gmail.com', 'apiSave', [{ row: other.r, fp: other.m + '|' + other.d, f: { mashakit: other.m, date: other.d, keep: 'נקודה טובה' } }]);
  ok(e4.ok, 'כשהעריכה פתוחה — "משתמש" יכול לערוך כל תצפית');
  throws(() => S4.call(GU, 'apiDelete', [other.r, other.m + '|' + other.d]), /מנהלי המערכת/, '"משתמש" לא מוחק');
  // ביטול טיוטה מהטופס ("ביטול" ← "מחק את התצפית")
  const d4 = S4.call(GU, 'apiSave', [{ f: { mashakit: T4.roster[6].name, date: g.today, keep: 'טיוטה לביטול', goals: 'יעד לבדיקה', quotes: [{ t: 'ציטוט לבדיקה', s: true }] } }]);
  const fpd = d4.obs.m + '|' + d4.obs.d;
  throws(() => S4.call('stranger@gmail.com', 'apiDiscard', [d4.obs.r, fpd]), /רק טיוטה שהזנת/, 'אי אפשר לבטל טיוטה של מישהו אחר, גם כשהעריכה פתוחה לכולם');
  throws(() => S4.call(GU, 'apiDiscard', [other.r, other.m + '|' + other.d]), /כבר הוגשה/, 'אי אפשר לבטל תצפית שהוגשה');
  throws(() => S4.call(GU, 'apiDiscard', [d4.obs.r, 'x|y']), /השורה השתנתה/, 'ביטול עם טביעת אצבע שגויה נדחה');
  const siteCol = name => { for (let c = 1; c <= 120; c++) if (m4.getRange(4, c).getValue() === name) return c; return -1; };
  ok(m4.getRange(d4.obs.r, siteCol('אתר: ציטוטים מהשיעור')).getValue() !== '', 'לפני הביטול: הציטוט שמור בגיליון');
  const dd = S4.call(GU, 'apiDiscard', [d4.obs.r, fpd]);
  ok(dd.ok && S4.call(ADMIN, 'apiInit').obs.every(o => o.r !== d4.obs.r), 'מי שהזין מבטל את הטיוטה שלו, והיא נעלמת');
  ok(['אתר: ציטוטים מהשיעור', 'אתר: יעדים למש"קית', 'הוזן באתר'].every(n => m4.getRange(d4.obs.r, siteCol(n)).getValue() === ''), 'גם עמודות האתר מתרוקנות, כדי שהשורה תחזור נקייה למאגר');
  ok(JSON.stringify(log4.cells).indexOf('טיוטה בוטלה') !== -1, 'הביטול נרשם ביומן השינויים');
  // שני אנשים עורכים את אותה תצפית
  const fp4 = other.m + '|' + other.d;
  const vA = S4.call(GU, 'apiObservation', [other.r, fp4]).x.v;
  const vB = S4.call('stranger@gmail.com', 'apiObservation', [other.r, fp4]).x.v;
  ok(vA && vA === vB, 'שני העורכים מקבלים אותה גרסה');
  const sA = S4.call(GU, 'apiSave', [{ row: other.r, fp: fp4, v: vA, f: { mashakit: other.m, date: other.d, keep: 'שינוי של א' } }]);
  ok(sA.ok && sA.obs.x.v && sA.obs.x.v !== vA, 'שמירה ראשונה עוברת ומחזירה גרסה חדשה');
  throws(() => S4.call('stranger@gmail.com', 'apiSave', [{ row: other.r, fp: fp4, v: vB, f: { mashakit: other.m, date: other.d, keep: 'שינוי של ב' } }]),
    /מישהו אחר שמר/, 'שמירה שנייה על גרסה ישנה נעצרת');
  ok(S4.call(ADMIN, 'apiObservation', [other.r, fp4]).x.keep === 'שינוי של א', 'השינוי של הראשון לא נדרס');
  ok(S4.call(GU, 'apiSave', [{ row: other.r, fp: fp4, v: sA.obs.x.v, f: { mashakit: other.m, date: other.d, keep: 'שינוי נוסף של א' } }]).ok, 'עם הגרסה העדכנית — נשמר');
  const vF = S4.call(GU, 'apiObservation', [other.r, fp4]).x.v;
  S4.call(ADMIN, 'apiInit');
  ok(S4.call(GU, 'apiObservation', [other.r, fp4]).x.v === vF, 'קריאה חוזרת בלי שינוי — אותה גרסה (אין התנגשות שווא)');
  throws(() => S4.call(GU, 'apiUsers'), /מנהלי המערכת/, '"משתמש" לא מנהל משתמשים');
  throws(() => S4.call(GU, 'apiSyncRoster'), /מנהלי המערכת/, '"משתמש" לא מסנכרן');
  S4.call(ADMIN, 'apiUserSave', [{ email: 'boss@cyber.org.il', role: 'צופה' }]);
  ok(S4.call('boss@cyber.org.il', 'apiInit').user.role === 'צופה', 'מי שנרשם בניהול מקבל את התפקיד שנקבע לו');
  throws(() => S4.call(ADMIN, 'apiUserSave', [{ email: 'x@y.com', role: 'אין כזה' }]), /תפקיד לא תקין/, 'תפקיד לא קיים נדחה');
  ok(S4.call(ADMIN, 'apiUserSave', [{ email: 'u1@gmail.com', role: 'משתמש' }]).users.some(u => u.role === 'משתמש'), 'אפשר לבחור "משתמש" בניהול');
  ok(S4.call('ShiriKle@cyber.org.il'.toLowerCase(), 'apiInit').user.role === 'משתמש', 'רק אלמוג מנהל באתר (גם מי שב-CFG.ADMIN_EMAILS לא)');
  throws(() => S4.call(ADMIN, 'apiUserSave', [{ email: 'boss2@cyber.org.il', role: 'מנהל' }]), /WEB.ADMINS/, 'אי אפשר למנות מנהל ממסך הניהול');
  T4.wb.getSheetByName('משתמשי האתר').appendRow(['hack@cyber.org.il', '', 'מנהל', '', '']);
  S4.call(ADMIN, 'apiRefresh');
  ok(!S4.call('hack@cyber.org.il', 'apiInit').user.isAdmin, '"מנהל" שהוקלד ידנית בגיליון המשתמשים — לא מנהל');
  ok(ad.cfg.userRoles.indexOf('מנהל') === -1, '"מנהל" לא מוצע בבחירת תפקיד');
  T4.wb.props.W_OPEN = '0';
  ok(S4.call('', 'apiInit').why === 'noid' && S4.call('stranger@gmail.com', 'apiInit').why === 'domain', 'W_OPEN=0 סוגר את האתר בחזרה');
  ok(S4.call(OBS, 'apiInit').user.role === 'מתצפת', 'במצב סגור — משתמש ארגוני חוזר להיות מתצפת');
  T4.wb.props.W_OPEN = '1';
  ok(S4.call(GU, 'apiInit').ok, 'W_OPEN=1 פותח');
}

section('כניסה בקוד חד-פעמי (כל מי ש-Google לא מזהה)');
{
  const T3 = build({ obs: 20, edge: false });
  const S3 = new Server(T3.wb, [MAIN, WEBGS]);
  const wb = T3.wb;
  const lastCode = () => { const m = wb.mail[wb.mail.length - 1]; return (/(\d{6})$/.exec(m.subject) || [])[1]; };
  const ageOtp = e => { const k = 'wotp_' + e; if (!wb.cache[k]) return; const v = JSON.parse(wb.cache[k]); v.t -= 61000; wb.cache[k] = JSON.stringify(v); };
  const OUT = 'out@gmail.com';

  r = S3.call('', 'apiLoginStart', ['  Out@Gmail.com ']);
  ok(r.ok && r.email === OUT && wb.mail.length === 1 && wb.mail[0].to === OUT, 'קוד נשלח למייל (מנורמל)');
  const code1 = lastCode();
  ok(/^\d{6}$/.test(code1) && wb.mail[0].htmlBody.indexOf(code1) !== -1, 'הקוד בן 6 ספרות ומופיע בגוף המייל');
  throws(() => S3.call('', 'apiLoginStart', [OUT]), /חכה דקה/, 'אין שליחה חוזרת תוך דקה');
  throws(() => S3.call('', 'apiLoginStart', ['not-an-email']), /לא תקינה/, 'כתובת לא תקינה נדחית');
  const wrong = code1 === '000000' ? '111111' : '000000';
  throws(() => S3.call('', 'apiLoginVerify', [OUT, wrong]), /שגוי.*4/, 'קוד שגוי — נשארו 4 ניסיונות');
  r = S3.call('', 'apiLoginVerify', [OUT, code1]);
  ok(r.ok && /^[0-9a-f]{48}$/.test(r.token), 'קוד נכון — מתקבל אסימון כניסה');
  const tok = r.token;
  throws(() => S3.call('', 'apiLoginVerify', [OUT, code1]), /פג או לא נשלח/, 'אי אפשר להשתמש באותו קוד פעמיים');

  let me = S3.call('', 'apiAs', [tok, 'apiInit', []]);
  ok(me.ok && me.user.email === OUT && me.user.role === 'משתמש' && me.user.via === 'code', 'נכנס עם האסימון, כ"משתמש" עם המייל שאומת');
  ok(me.obs.length > 0 && !me.user.isAdmin && !me.cfg.sheetUrl && !me.roster[0].pid, 'רואה את כל התצפיות, בלי מספרים אישיים ובלי קישור לגיליון');
  const tokRec = JSON.parse(wb.props['wtok_' + tok]);
  ok(Math.abs(tokRec.x - Date.now() - 30 * 86400000) < 60000, 'הכניסה נשמרת ל-30 יום');
  const ro3 = T3.roster[2];
  const sv3 = S3.call('', 'apiAs', [tok, 'apiSave', [{ f: { mashakit: ro3.name, date: me.today } }]]);
  ok(sv3.ok && sv3.obs.by === OUT, 'מבחוץ יכול להזין, ונרשם מי הזין');
  me = S3.call('', 'apiAs', [tok, 'apiInit', []]);
  ok(me.obs.some(o => o.by === OUT && o.e), 'רואה ועורך את מה שהזין');
  throws(() => S3.call('', 'apiAs', [tok, 'apiUsers', []]), /מנהלי המערכת/, 'מבחוץ לא מנהל משתמשים');
  throws(() => S3.call('', 'apiAs', [tok, 'apiLoginStart', [OUT]]), /לא מוכרת/, 'apiAs מריץ רק פונקציות מהרשימה');
  throws(() => S3.call('', 'apiAs', [tok, 'wBump_', []]), /לא מוכרת/, 'apiAs לא מריץ פונקציות פנימיות');

  r = S3.call('', 'apiAs', ['f'.repeat(48), 'apiInit', []]);
  ok(r.ok === false && r.why === 'noid', 'אסימון מזויף — אין זהות');
  r = S3.call('', 'apiAs', ['<script>', 'apiInit', []]);
  ok(r.ok === false && r.why === 'noid', 'אסימון בפורמט שגוי — אין זהות');
  throws(() => S3.call('', 'apiAs', ['f'.repeat(48), 'apiSave', [{ f: { mashakit: ro3.name, date: me.today } }]]), /לא זוהה/, 'בלי אסימון תקף אי אפשר לשמור');
  r = S3.call(OBS, 'apiAs', [tok, 'apiInit', []]);
  ok(r.ok && r.user.email === OBS && r.user.via === 'google', 'זהות Google גוברת על אסימון');
  r = S3.call(ADMIN, 'apiAs', [tok, 'apiInit', []]);
  ok(r.user.isAdmin, 'מנהל נשאר מנהל');

  // ניסיונות שגויים
  ageOtp(OUT);
  S3.call('', 'apiLoginStart', [OUT]);
  for (let i = 0; i < 4; i++) { try { S3.call('', 'apiLoginVerify', [OUT, lastCode() === '000000' ? '111111' : '000000']); } catch (e) {} }
  throws(() => S3.call('', 'apiLoginVerify', [OUT, '999999' === lastCode() ? '888888' : '999999']), /יותר מדי ניסיונות/, 'אחרי 5 ניסיונות שגויים הקוד נחסם');
  throws(() => S3.call('', 'apiLoginVerify', [OUT, lastCode()]), /פג או לא נשלח/, 'גם הקוד הנכון כבר לא עובד');

  // מגבלת שליחה לשעה
  const E2 = 'many@gmail.com';
  for (let i = 0; i < 5; i++) { S3.call('', 'apiLoginStart', [E2]); ageOtp(E2); }
  throws(() => S3.call('', 'apiLoginStart', [E2]), /יותר מדי קודים/, 'עד 5 קודים בשעה לכתובת');

  // קוד שפג
  const E3 = 'late@gmail.com';
  S3.call('', 'apiLoginStart', [E3]);
  const c3 = lastCode();
  const k3 = JSON.parse(wb.cache['wotp_' + E3]); k3.t -= 11 * 60000; wb.cache['wotp_' + E3] = JSON.stringify(k3);
  throws(() => S3.call('', 'apiLoginVerify', [E3, c3]), /פג/, 'קוד מעל 10 דקות לא תקף');

  // תקלת מייל
  wb.mailFails = 'Service invoked too many times';
  throws(() => S3.call('', 'apiLoginStart', ['fail@gmail.com']), /too many/, 'שליחה שנכשלה מדווחת');
  ok(!wb.cache['wotp_fail@gmail.com'], 'כשהשליחה נכשלה לא נשמר קוד');
  wb.mailFails = '';
  wb.mailQuota = 0;
  throws(() => S3.call('', 'apiLoginStart', ['quota@gmail.com']), /מכסת/, 'מכסת מיילים — הודעה ברורה');
  wb.mailQuota = 100;

  // תוקף ויציאה
  const pk = 'wtok_' + tok;
  const saved = wb.props[pk];
  const v = JSON.parse(saved); v.x = Date.now() - 1; wb.props[pk] = JSON.stringify(v);
  ok(S3.call('', 'apiAs', [tok, 'apiInit', []]).why === 'noid', 'כניסה שפג תוקפה — אין זהות');
  wb.props[pk] = saved;
  ok(S3.call('', 'apiAs', [tok, 'apiInit', []]).ok, 'כניסה בתוקף');
  S3.call('', 'apiLogout', [tok]);
  ok(!wb.props[pk] && S3.call('', 'apiAs', [tok, 'apiInit', []]).why === 'noid', 'יציאה מוחקת את האסימון בשרת');
  wb.props['wtok_' + 'a'.repeat(48)] = JSON.stringify({ e: 'old@gmail.com', x: 1 });
  ageOtp(OUT); wb.cache['wotpn_' + OUT] = '[]';
  S3.call('', 'apiLoginStart', [OUT]);
  const tok2 = S3.call('', 'apiLoginVerify', [OUT, lastCode()]).token;
  ok(!wb.props['wtok_' + 'a'.repeat(48)] && wb.props['wtok_' + tok2], 'כניסות שפגו נמחקות בכניסה הבאה');

  // מצב סגור
  wb.props.W_OPEN = '0';
  r = S3.call('', 'apiAs', [tok2, 'apiInit', []]);
  ok(r.ok === false && r.why === 'domain', 'מצב סגור: אסימון של לא-רשום — אין הרשאה');
  throws(() => S3.call('', 'apiLoginStart', ['nobody@gmail.com']), /אין הרשאה/, 'מצב סגור: לא נשלח קוד לכתובת לא רשומה');
  S3.call(ADMIN, 'apiUserSave', [{ email: OUT, role: 'צופה' }]);
  r = S3.call('', 'apiAs', [tok2, 'apiInit', []]);
  ok(r.ok && r.user.role === 'צופה', 'מצב סגור: מי שנוסף בניהול נכנס בתפקיד שנקבע לו');
  S3.call('', 'apiLoginStart', ['dana2@cyber.org.il']);
  ok(wb.mail[wb.mail.length - 1].to === 'dana2@cyber.org.il', 'משתמש ארגוני יכול להיכנס בקוד גם במצב סגור');
  delete wb.props.W_OPEN;
  ok(S3.call('', 'apiAs', [tok2, 'apiInit', []]).user.role === 'צופה', 'גם באתר הפתוח, תפקיד שנקבע בניהול גובר');
}

section('מעקב מהתצפית הקודמת, שיחת משוב ויעדים');
{
  const T6 = build({ obs: 30, edge: false });
  const S6 = new Server(T6.wb, [MAIN, WEBGS]);
  const m6 = T6.wb.getSheetByName('ניטור תצפיות');
  const a6 = S6.call(ADMIN, 'apiInit');
  ok(a6.cfg.follow.join('|') === 'השתפרה|השתפרה חלקית|לא השתפרה|לא רלוונטי', 'אפשרויות המעקב מגיעות מהשרת');
  const ro6 = T6.roster[7];
  const sv6 = S6.call(OBS, 'apiSave', [{ f: { mashakit: ro6.name, date: a6.today, follow: 'השתפרה חלקית', followNote: 'שיפור בפתיחה, עדיין חסר סיכום', goals: '=1. סיכום בכל שיעור', fbDate: a6.today } }]);
  ok(sv6.ok && sv6.obs.fo === 'השתפרה חלקית' && sv6.obs.fd === a6.today, 'מעקב ותאריך שיחה נשמרו');
  ok(sv6.obs.x.followNote === 'שיפור בפתיחה, עדיין חסר סיכום' && sv6.obs.x.goals === '=1. סיכום בכל שיעור', 'הערת מעקב ויעדים חוזרים בפרטים');
  const hdr6 = m6.getRange(4, 1, 1, m6.getLastColumn()).getValues()[0];
  const gcol = hdr6.indexOf('אתר: יעדים למש"קית') + 1;
  ok(gcol > 0 && !m6.formulas[sv6.obs.r + ',' + gcol] && m6.getRange(sv6.obs.r, gcol).getValue() === '=1. סיכום בכל שיעור', 'יעד שמתחיל ב-= נשמר כטקסט ולא כנוסחה');
  throws(() => S6.call(OBS, 'apiSave', [{ row: sv6.obs.r, fp: sv6.obs.m + '|' + sv6.obs.d, f: { mashakit: ro6.name, date: a6.today, follow: 'מצוין' } }]), /מעקב לא תקין/, 'ערך מעקב לא מהרשימה נדחה');
  throws(() => S6.call(OBS, 'apiSave', [{ row: sv6.obs.r, fp: sv6.obs.m + '|' + sv6.obs.d, f: { mashakit: ro6.name, date: a6.today, fbDate: '31/12' } }]), /שיחת המשוב לא תקין/, 'תאריך שיחה לא תקין נדחה');
  const keepOnly = S6.call(OBS, 'apiSave', [{ row: sv6.obs.r, fp: sv6.obs.m + '|' + sv6.obs.d, f: { mashakit: ro6.name, date: a6.today, keep: 'רק שימור' } }]);
  ok(keepOnly.obs.fo === 'השתפרה חלקית' && keepOnly.obs.x.goals === '=1. סיכום בכל שיעור', 'שמירה בלי שדות המעקב לא מוחקת אותם');
  const done6 = a6.obs.filter(o => o.dn && o.fb !== 'כן')[0];
  const f6 = S6.call(ADMIN, 'apiSetFeedback', [done6.r, done6.m + '|' + done6.d, 'כן']);
  ok(f6.ok && f6.fd === a6.today && S6.call(ADMIN, 'apiObservation', [done6.r, done6.m + '|' + done6.d]).fd === a6.today, '"המשוב הועבר" רושם את תאריך השיחה של היום');
  const old = '2026-10-01';
  S6.call(ADMIN, 'apiSave', [{ row: done6.r, fp: done6.m + '|' + done6.d, f: { mashakit: done6.m, date: done6.d, fbDate: old } }]);
  S6.call(ADMIN, 'apiSetFeedback', [done6.r, done6.m + '|' + done6.d, 'כן']);
  ok(S6.call(ADMIN, 'apiObservation', [done6.r, done6.m + '|' + done6.d]).fd === old, 'תאריך שיחה קיים לא נדרס');
}

section('מחוון, ושליחת משוב למש"קית');
{
  const T8 = build({ obs: 30, edge: false });
  const S8 = new Server(T8.wb, [MAIN, WEBGS]);
  const a8 = S8.call(ADMIN, 'apiInit');
  ok(a8.cfg.criteria.every(c => Array.isArray(c.rubric) && c.rubric.length === 3 && c.rubric.every(t => t.length > 10)), 'לכל קריטריון מחוון של 1, 3 ו-5');
  ok(a8.cfg.criteria.every(c => c.bank.length >= 3 && c.bankKeep.length >= 7 && c.bankKeep.every(t => c.bank.indexOf(t) === -1)), 'לכל קריטריון בנק המלצות לשיפור ובנק של 7 ניסוחים לשימור, נפרדים');
  {
    const hi = a8.obs.filter(o => o.dn && o.c[0] >= 4)[0], lo = a8.obs.filter(o => o.dn && o.r !== hi.r && typeof o.c[1] === 'number')[0];
    const loSc = lo.c.slice(); loSc[1] = 2;
    S8.call(ADMIN, 'apiSave', [{ row: lo.r, fp: lo.m + '|' + lo.d, f: { mashakit: lo.m, date: lo.d, scores: loSc } }]);
    const det = (o, i, t) => { const d = S8.call(ADMIN, 'apiObservation', [o.r, o.m + '|' + o.d]).x.details.slice(); d[i] = t; return d; };
    S8.call(ADMIN, 'apiSave', [{ row: hi.r, fp: hi.m + '|' + hi.d, f: { mashakit: hi.m, date: hi.d, scores: hi.c, details: det(hi, 0, 'הסבירה את מושג הסייבר בעזרת סיפור מהחדשות') } }]);
    S8.call(ADMIN, 'apiSave', [{ row: lo.r, fp: lo.m + '|' + lo.d, f: { mashakit: lo.m, date: lo.d, scores: loSc, details: det(lo, 1, 'לא חיברה בכלל בין התוכן למיומנות') } }]);
    const ex = S8.call(OBS, 'apiKeepExamples');
    ok(ex.crit[0].indexOf('הסבירה את מושג הסייבר בעזרת סיפור מהחדשות') !== -1, 'דוגמאות לשימור: פירוט של קריטריון שקיבל 4–5 נכנס');
    ok(!ex.crit.some(l => l.indexOf('לא חיברה בכלל בין התוכן למיומנות') !== -1), 'פירוט של ציון נמוך לא נכנס');
    ok(ex.crit.every(l => l.every(t => !/^הערה על /.test(t) && t.length >= 12)) && ex.general.length > 0, 'בלי טקסטים קצרים או גנריים, ויש גם נקודות לשימור מתצפיות מצטיינות');
    ok(new Set(ex.general).size === ex.general.length, 'בלי כפילויות');
  }
  const d8 = a8.obs.filter(o => o.dn && o.fb !== 'כן')[0];
  const fp8 = d8.m + '|' + d8.d;
  const m8 = T8.wb.mail.length;
  throws(() => S8.call(OBS, 'apiFbDraft', [d8.r, fp8]), /רק מי שהזין/, 'מי שלא הזין את התצפית לא מקבל את המשוב לשליחה');
  throws(() => S8.call(OBS, 'apiFbOpened', [d8.r, fp8, 'x@gmail.com']), /רק מי שהזין/, 'וגם לא שומר כתובת');
  T8.wb.props.W_EDIT_ALL = '1';
  const q8 = S8.call(OBS, 'apiFbDraft', [d8.r, fp8]);
  ok(q8.to === '' && q8.subject.indexOf(d8.m) !== -1 && q8.html.indexOf(d8.m) !== -1 && q8.text.indexOf(d8.m) !== -1, 'המשוב מוכן: נושא, תוכן מעוצב וטקסט');
  const x8 = S8.call(ADMIN, 'apiObservation', [d8.r, fp8]).x;
  ok(a8.cfg.criteria.every(c => q8.text.indexOf('• ' + c.label + ': ') !== -1) && ['keep', 'improve'].every(f => !x8[f] || x8[f] === '-' || q8.text.indexOf(x8[f]) !== -1), 'בטקסט יש את כל הקריטריונים, השימור והשיפור');
  S8.call(OBS, 'apiFbOpened', [d8.r, fp8, ' Mash.One@Gmail.com ']);
  ok(S8.call(OBS, 'apiFbDraft', [d8.r, fp8]).to === 'mash.one@gmail.com', 'הכתובת נשמרת לפעם הבאה');
  ok(S8.call(ADMIN, 'apiFbDraft', [d8.r, fp8]).to === '', 'כתובת שמשתמש הזין לא מוצעת לאחרים');
  S8.call(ADMIN, 'apiFbOpened', [d8.r, fp8, 'mash.real@gmail.com']);
  ok(S8.call('third@cyber.org.il', 'apiFbDraft', [d8.r, fp8]).to === 'mash.real@gmail.com', 'כתובת שהמנהל הזין מוצעת לכולם');
  ok(T8.wb.mail.length === m8, 'השרת לא שולח את המשוב בעצמו');
  ['apiSendFeedback', 'apiFbDecide', 'apiFbPending', 'apiMashEmail'].forEach(f => throws(() => S8.call(OBS, f, [d8.r, fp8, 'a@b.co', false]), /./, f + ' הוסרה'));
  delete T8.wb.props.W_EDIT_ALL;
  ok(JSON.stringify([S8.call(OBS, 'apiInit'), S8.call(ADMIN, 'apiRefresh')]).indexOf('mash.one') === -1, 'הכתובות של המש"קיות לא נשלחות בפתיחת האתר');
  ok(JSON.stringify(T8.wb.getSheetByName('יומן שינויים').cells).indexOf('משוב נפתח לשליחה במייל') !== -1, 'נרשם ביומן');
  throws(() => S8.call(ADMIN, 'apiFbOpened', [d8.r, fp8, 'not-email']), /לא תקינה/, 'מייל לא תקין נדחה');
  const draft8 = S8.call(OBS, 'apiSave', [{ f: { mashakit: T8.roster[2].name, date: a8.today } }]).obs;
  throws(() => S8.call(OBS, 'apiFbDraft', [draft8.r, draft8.m + '|' + draft8.d]), /שהסתיימה/, 'אין משוב לשליחה על טיוטה');
  throws(() => S8.call('', 'apiFbDraft', [d8.r, fp8]), /לא זוהה/, 'בלי זהות אין משוב');
  S8.call(ADMIN, 'apiSave', [{ row: d8.r, fp: fp8, f: { mashakit: d8.m, date: d8.d, keep: '<img src=x onerror=alert(1)>' } }]);
  ok(S8.call(ADMIN, 'apiFbDraft', [d8.r, fp8]).html.indexOf('<img src=x') === -1, 'תוכן מהגיליון מוצג במייל כטקסט ולא כקוד');
}

/** קובע לשרת המדומה את היום בשבוע (0 ראשון). */
function dow(S, d) { S.scripts = S.scripts.filter(x => !x.isDow); const s = new (require('vm').Script)('function wDow_() { return ' + d + '; }'); s.isDow = true; S.scripts.push(s); }
section('אוטומציות: הפעלה, סיכום שבועי וגיבוי');
{
  const T10 = build({ obs: 20, edge: false });
  const S10 = new Server(T10.wb, [MAIN, WEBGS]);
  const wb = T10.wb;
  const a10 = S10.call(ADMIN, 'apiInit');
  const back = n => { const t = a10.today.split('-').map(Number); return new Date(Date.UTC(t[0], t[1] - 1, t[2] - n)).toISOString().slice(0, 10); };
  throws(() => S10.call(OBS, 'apiAutoStatus'), /מנהלי המערכת/, 'רק מנהל רואה את האוטומציות');
  throws(() => S10.call(OBS, 'apiAutoSet', [true]), /מנהלי המערכת/, 'רק מנהל מפעיל אוטומציות');
  let st = S10.call(ADMIN, 'apiAutoStatus');
  ok(st.jobs.length === 3 && st.jobs.every(j => !j.on), 'בהתחלה — כל האוטומציות כבויות');
  st = S10.call(ADMIN, 'apiAutoSet', [true]);
  ok(st.jobs.every(j => j.on) && wb.triggers.length === 5, 'הפעלה יוצרת 3 הרצות');
  ok(wb.triggers.some(t => t.fn === 'dailyMaintenance') && wb.triggers.some(t => t.fn === 'onEditInstalled'), 'ההרצות הקיימות של הגיליון לא נגעו');
  S10.call(ADMIN, 'apiAutoSet', [true]);
  ok(wb.triggers.length === 5, 'הפעלה חוזרת לא יוצרת כפילויות');
  const wk = wb.triggers.filter(t => t.fn === 'wJobWeekly')[0], dl = wb.triggers.filter(t => t.fn === 'wJobDaily')[0];
  ok(wk.spec.day === 'SUNDAY' && wk.spec.hour === 7 && dl.spec.hour === 7 && dl.spec.tz, 'גיבוי שבועי בראשון, והרצה יומית ב-07:00 לפי שעון הגיליון');
  st = S10.call(ADMIN, 'apiAutoSet', [false]);
  ok(st.jobs.every(j => !j.on) && wb.triggers.length === 2 && wb.triggers.every(t => /^OWN/.test(t.id)), 'כיבוי מוחק רק את הרצות האתר');

  // 3.35: מייל אחד בשבוע, בחמישי
  const ro = T10.roster, A1 = 'rem.a@gmail.com', B1 = 'rem.b@gmail.com', C1 = 'rem.c@gmail.com';
  const mk = (who, n, i) => S10.call(who, 'apiSave', [{ f: { mashakit: ro[i].name, date: back(n), observer: 'x' + i } }]).obs;
  mk(A1, 3, 1); mk(A1, 30, 2); mk(A1, 0, 3); mk(B1, 0, 4);
  const done = S10.call(C1, 'apiSave', [{ finish: true, force: true, f: { mashakit: ro[5].name, rashut: ro[5].rashut, school: 'בית ספר', klass: 'ז1', shift: a10.lists.shifts[0], lesson: 'שיעור 1', role: a10.lists.roles[0], observer: 'צופה', date: back(3), scores: [3, 3, 3, 3, 3, 3], keep: 'א', improve: 'ב' } }]);
  S10.call(ADMIN, 'apiManhadEmailsSave', [[{ name: ro[1].manhad, email: A1 }]]);
  S10.call(ADMIN, 'apiAutoSet', [true]);
  const users = n => wb.mail.slice(n).filter(m => m.to !== ADMIN);
  for (const d of [0, 1, 2, 3, 5, 6]) { dow(S10, d); const n = wb.mail.length; S10.trigger('wJobDaily'); S10.trigger('wJobWeekly'); ok(!users(n).length, 'יום ' + 'אבגדהוש'[d] + ': אף משתמש לא מקבל מייל'); }
  dow(S10, 4);
  const mail0 = wb.mail.length; S10.trigger('wJobDaily');
  const sent = wb.mail.slice(mail0), toA = sent.filter(m => m.to === A1);
  ok(done.ok && toA.length === 1 && sent.every(m => sent.filter(x => x.to === m.to).length === 1), 'חמישי: מייל אחד בלבד לכל נמען, גם למי שהוא גם מתצפת וגם מנה"ד');
  ok(toA.length && [ro[1].name, ro[2].name, 'לא הגשת (2)', 'המש"קיות באחריותך'].every(x => toA[0].htmlBody.indexOf(x) !== -1), 'כל הפערים יחד: טיוטות, גם ישנות, והמש"קיות שלו');
  ok(!sent.some(m => m.to === B1), 'מי שאין לו פערים לא מקבל מייל');
  ok(/משובים שעוד לא סומנו/.test((sent.filter(m => m.to === C1)[0] || {}).htmlBody || ''), 'משוב שלא סומן כהועבר נמצא בסיכום');
  ok(!users(mail0).some(m => /תקינות המערכת|המתצפתים הפעילים|הגיבוי/.test(m.htmlBody)), 'נתוני הניהול רק אצל המנהל');
  const again = wb.mail.length; S10.trigger('wJobDaily'); ok(wb.mail.length === again, 'הרצה חוזרת באותו יום לא שולחת שוב');
  ok(/נמענים/.test(S10.call(ADMIN, 'apiAutoStatus').digest.info), 'המנהל רואה מתי נשלח ולכמה');
  for (const d of [5, 6]) {
    dow(S10, d); const n = wb.mail.length;
    S10.call(ADMIN, 'apiInit'); S10.scripts.push(new (require('vm').Script)('function mailProbe__(to) { return wMail_({ to: to, subject: "s", htmlBody: "h" }); }'));
    ok(S10.call(ADMIN, 'mailProbe__', [A1]) === false && wb.mail.length === n, 'גם שליחה ישירה למשתמש נחסמת ביום ' + 'אבגדהוש'[d]); S10.scripts.pop();
  }
  S10.call('', 'apiLoginStart', [B1]); ok(wb.mail[wb.mail.length - 1].to === B1, 'קוד כניסה נשלח בכל יום, כי המשתמש ביקש אותו עכשיו');
  dow(S10, 4);

  // סיכום שבועי וגיבוי
  const m1 = wb.mail.length;
  const w1 = S10.call(ADMIN, 'apiAutoRun', ['digest']).result;
  ok(wb.mail.slice(m1).every(m => m.to === ADMIN), 'שליחה ידנית מגיעה רק למנהל');
  const dig = wb.mail.slice(m1).filter(m => m.to === ADMIN)[0];
  ok(w1.backup && wb.drive.folders.length === 1 && wb.drive.copies.length === 1 && wb.drive.copies[0].folder === 'גיבויים — ניטור תצפיות', 'גיבוי נשמר בתיקייה ייעודית בדרייב');
  ok(dig && /הסיכום השבועי/.test(dig.subject) && dig.htmlBody.indexOf('הגיבוי נשמר ונבדק') !== -1 && dig.htmlBody.indexOf('טיוטות פתוחות') !== -1, 'הסיכום השבועי נשלח למנהל, עם קישור לגיבוי');
  S10.call(ADMIN, 'apiAutoRun', ['digest']);
  ok(wb.drive.folders.length === 1 && wb.drive.copies.length === 1, 'גיבוי אחד ביום: הסיכום השבועי משתמש בגיבוי היומי');
  { const b = JSON.parse(wb.props.W_BK); b.d = back(8); wb.props.W_BK = JSON.stringify(b); }
  wb.driveFails = 'Drive quota';
  const m2 = wb.mail.length;
  const w3 = S10.call(ADMIN, 'apiAutoRun', ['digest']).result;
  ok(!w3.backup && /Drive quota/.test(w3.backupError) && /הגיבוי נכשל/.test(wb.mail[m2].htmlBody), 'כשהגיבוי נכשל — הסיכום עדיין נשלח, עם הודעה');
  wb.driveFails = '';
  throws(() => S10.call(ADMIN, 'apiAutoRun', ['wBump_']), /לא מוכרת/, 'אי אפשר להריץ פונקציה אחרת');
  const before = wb.mail.length;
  S10.call(ADMIN, 'apiInit'); S10.call(ADMIN, 'apiInit');
  ok(wb.mail.length === before, 'פתיחת האתר לא שולחת מיילים');
}

section('טבלת השיוך נקראת לפי שמות הכותרות');
{
  const T12 = build({ obs: 10, edge: false });
  const S12 = new Server(T12.wb, [MAIN, WEBGS]);
  const key = r => r.n + '|' + r.ra + '|' + r.mn + '|' + r.mf + '|' + r.pid;
  const before = S12.call(ADMIN, 'apiInit').roster.map(key).sort();
  const map = T12.wb.getSheetByName('מיפוי');
  map.cells.forEach(row => { const t = row[5]; row[5] = row[8]; row[8] = t; const u = row[1]; row[1] = row[6]; row[6] = u; });
  T12.wb.cache = {};
  S12.call(ADMIN, 'apiRefresh');
  const after = S12.call(ADMIN, 'apiInit').roster.map(key).sort();
  ok(before.length > 10 && JSON.stringify(before) === JSON.stringify(after), 'אחרי החלפת מקומות של עמודות בגיליון "מיפוי" — אותו שיוך בדיוק');
}

section('שחזור מיומן השינויים');
{
  const T13 = build({ obs: 20, edge: false });
  T13.wb.props.W_EDIT_ALL = '1';   // הבדיקה: מישהו אחר ערך בטעות, והמנהל משחזר
  const S13 = new Server(T13.wb, [MAIN, WEBGS]);
  const m13 = T13.wb.getSheetByName('ניטור תצפיות');
  const a13 = S13.call(ADMIN, 'apiInit');
  const o = a13.obs.filter(x => x.dn && typeof x.c[0] === 'number')[0];
  const fp = o.m + '|' + o.d;
  const keepBefore = S13.call(ADMIN, 'apiObservation', [o.r, fp]).x.keep;
  const newScore = o.c[0] === 5 ? 1 : 5;
  const sc = o.c.slice(); sc[0] = newScore;
  S13.call(OBS, 'apiSave', [{ row: o.r, fp: fp, f: { mashakit: o.m, date: o.d, keep: 'נכתב בטעות', scores: sc } }]);
  let lg = S13.call(ADMIN, 'apiLog');
  const eKeep = lg.filter(e => e.field === 'נקודות לשימור' && e.newV === 'נכתב בטעות')[0];
  const eSc = lg.filter(e => e.row === String(o.r) && e.newV === String(newScore))[0];
  ok(eKeep && eKeep.undo && eSc && eSc.undo, 'שינויי תאים ביומן מסומנים כניתנים לשחזור');
  throws(() => S13.call(OBS, 'apiRestore', [eKeep.lr]), /מנהלי המערכת/, 'רק מנהל משחזר');
  S13.call(ADMIN, 'apiRestore', [eKeep.lr]);
  S13.call(ADMIN, 'apiRestore', [eSc.lr]);
  const after = S13.call(ADMIN, 'apiObservation', [o.r, fp]);
  ok(after.x.keep === keepBefore && after.c[0] === o.c[0] && typeof after.c[0] === 'number', 'הטקסט והציון חזרו לערכים הקודמים (הציון נשאר מספר)');
  ok(m13.formulas[o.r + ',32'] === '=SCORE', 'נוסחת הציון לא נפגעה');
  throws(() => S13.call(ADMIN, 'apiRestore', [eKeep.lr]), /השתנה מאז/, 'שחזור כפול נעצר — התא כבר לא מכיל את הערך שביומן');
  lg = S13.call(ADMIN, 'apiLog');
  ok(lg.some(e => /^שחזור:/.test(e.field)), 'השחזור עצמו נרשם ביומן');
  const nw = S13.call(ADMIN, 'apiSave', [{ f: { mashakit: T13.roster[1].name, date: a13.today } }]);
  lg = S13.call(ADMIN, 'apiLog');
  const eNew = lg.filter(e => e.field === 'תצפית חדשה')[0];
  ok(eNew && !eNew.undo, 'רשומה של תצפית חדשה לא מוצעת לשחזור');
  throws(() => S13.call(ADMIN, 'apiRestore', [eNew.lr]), /אי אפשר לשחזר/, 'ניסיון לשחזר אותה נדחה');
  throws(() => S13.call(ADMIN, 'apiRestore', [99999]), /לא נמצאה/, 'רשומה שלא קיימת');
}

section('עדכון גרסה בלחיצה');
{
  const fs = require('fs');
  const T15 = build({ obs: 10, edge: false });
  const S15 = new Server(T15.wb, [MAIN, WEBGS]);
  const wb = T15.wb;
  const GS = fs.readFileSync(WEBGS, 'utf8'), HTML = fs.readFileSync(OUT + 'dist/WebAppUI.html', 'utf8');
  // מאגר מדומה ב-GitHub ופרויקט מדומה ב-Apps Script
  const gh = { 'nitur-site/gas/WebApp.gs': GS, 'nitur-site/dist/WebAppUI.html': HTML };
  const project = { files: [
    { name: 'appsscript', type: 'JSON', source: '{"timeZone":"Asia/Jerusalem"}' },
    { name: 'nitur', type: 'SERVER_JS', source: '// main sheet code' },
    { name: 'importByMatch', type: 'SERVER_JS', source: '// ibm' },
    { name: 'WebApp', type: 'SERVER_JS', source: '// old webapp' },
    { name: 'WebAppUI', type: 'HTML', source: '<!-- old ui -->' }
  ] };
  let versions = 7, gasDown = 0, ghDown = 0;
  const deps = [
    { deploymentId: '@HEAD', deploymentConfig: {}, entryPoints: [{ entryPointType: 'WEB_APP', webApp: { url: 'https://x/dev' } }] },
    { deploymentId: 'DEP1', deploymentConfig: { versionNumber: 7 }, entryPoints: [{ entryPointType: 'WEB_APP', webApp: { url: 'https://script.google.com/macros/s/FAKE/exec' } }] }
  ];
  wb.fetch = (url, opt) => {
    // מאגר ציבורי: הורדה ישירה; מאגר פרטי: ה-API עם מפתח
    let m = url.match(/^https:\/\/raw\.githubusercontent\.com\/Almogtzr\/test1\/refs\/heads\/claude\/affectionate-maxwell-lyf33a\/(.+)\?t=\d+$/) ||
      url.match(/^https:\/\/raw\.githubusercontent\.com\/Almogtzr\/test1\/refs\/heads\/main\/(.+)\?t=\d+$/) ||
      url.match(/^https:\/\/api\.github\.com\/repos\/Almogtzr\/test1\/contents\/(.+)\?ref=(.+)$/);
    if (m) {
      if (ghDown) return { code: ghDown, body: '' };
      if (/api\.github\.com/.test(url) && (opt.headers || {}).Authorization !== 'Bearer gh-token') return { code: 403, body: '' };
      const path = decodeURIComponent(m[1]); return path in gh ? { code: 200, body: gh[path] } : { code: 404, body: '' };
    }
    m = url.match(/^https:\/\/script\.googleapis\.com\/v1\/projects\/SCRIPT1(\/.*)$/);
    if (m) {
      if (gasDown) return { code: gasDown, body: '{"error":{"message":"denied"}}' };
      const meth = (opt.method || 'get').toLowerCase(), body = opt.payload ? JSON.parse(opt.payload) : null;
      if (m[1] === '/content' && meth === 'get') return { code: 200, body: JSON.stringify(project) };
      if (m[1] === '/content' && meth === 'put') { project.files = body.files; return { code: 200, body: '{}' }; }
      if (m[1] === '/versions' && meth === 'post') { versions++; return { code: 200, body: JSON.stringify({ versionNumber: versions }) }; }
      if (m[1] === '/deployments' && meth === 'get') return { code: 200, body: JSON.stringify({ deployments: deps }) };
      const dm = m[1].match(/^\/deployments\/(.+)$/);
      if (dm && meth === 'put') { deps.filter(d => d.deploymentId === dm[1])[0].deploymentConfig.versionNumber = body.deploymentConfig.versionNumber; return { code: 200, body: '{}' }; }
    }
    return { code: 500, body: '' };
  };
  throws(() => S15.call(OBS, 'apiUpdateCheck'), /מנהלי המערכת/, 'רק מנהל מעדכן גרסה');
  const ck = S15.call(ADMIN, 'apiUpdateCheck');
  ok(ck.ok && ck.available === (GS.match(/VERSION: '([^']+)'/) || [])[1] &&/^\d{4}-\d{2}-\d{2}/.test(ck.build) && ck.ref === 'claude/affectionate-maxwell-lyf33a', 'בדיקה: הגרסה הזמינה ב-GitHub ותאריך הבנייה');
  const before = JSON.stringify(project.files.filter(f => !/^WebApp/.test(f.name)));
  const ap = S15.call(ADMIN, 'apiUpdateApply');
  const byName = n => project.files.filter(f => f.name === n)[0];
  ok(ap.ok && byName('WebApp').source === GS && byName('WebAppUI').source === HTML, 'שני הקבצים הוחלפו בפרויקט');
  ok(JSON.stringify(project.files.filter(f => !/^WebApp/.test(f.name))) === before, 'קוד הגיליון, importByMatch וההגדרות לא השתנו');
  ok(ap.version === 8 && ap.prev === 7 && deps[1].deploymentConfig.versionNumber === 8 && !deps[0].deploymentConfig.versionNumber, 'נוצרה גרסה 8, והפריסה של האתר הועברה אליה');
  ok(JSON.stringify(wb.getSheetByName('יומן שינויים').cells).indexOf('עדכון גרסת האתר') !== -1, 'העדכון נרשם ביומן');
  ok(S15.call(ADMIN, 'apiUpdateCheck').last.version === 8, 'מוצג מתי ולאיזו גרסה עודכן לאחרונה');
  const rb = S15.call(ADMIN, 'apiUpdateRollback');
  ok(rb.ok && deps[1].deploymentConfig.versionNumber === 7, 'חזרה לגרסה הקודמת מעבירה את הפריסה חזרה');

  // מקרים שבהם אסור לגעת בפרויקט
  const putCount = () => wb.fetchLog.filter(x => /\/content$/.test(x.url) && (x.opt.method || '').toLowerCase() === 'put').length;
  let n0 = putCount();
  gh['nitur-site/dist/WebAppUI.html'] = HTML.replace(/UI_VERSION = '[^']+'/, "UI_VERSION = '9.9'");
  throws(() => S15.call(ADMIN, 'apiUpdateApply'), /לא מאותה גרסה/, 'קבצים מגרסאות שונות — העדכון מבוטל');
  gh['nitur-site/dist/WebAppUI.html'] = HTML.replace('<!DOCTYPE html>', '<' + '?= x ?><!DOCTYPE html>');
  throws(() => S15.call(ADMIN, 'apiUpdateApply'), /לא נראה תקין/, 'ממשק פגום — העדכון מבוטל');
  gh['nitur-site/dist/WebAppUI.html'] = HTML;
  delete gh['nitur-site/gas/WebApp.gs'];
  throws(() => S15.call(ADMIN, 'apiUpdateApply'), /לא נמצא ב-GitHub/, 'קובץ חסר ב-GitHub — הודעה ברורה');
  gh['nitur-site/gas/WebApp.gs'] = GS;
  ok(putCount() === n0, 'באף אחד מהמקרים האלה הפרויקט לא נכתב');
  gasDown = 403;
  throws(() => S15.call(ADMIN, 'apiUpdateApply'), /Google Apps Script API/, 'בלי הפעלת ה-API — הסבר מה לעשות');
  gasDown = 0;
  const ghUrls = () => wb.fetchLog.filter(x => /github/.test(x.url)).map(x => x.url);
  ok(ghUrls().length && ghUrls().every(u => /^https:\/\/raw\.githubusercontent\.com\//.test(u)), 'מאגר ציבורי: הקבצים נמשכים בהורדה ישירה, לא דרך ה-API המוגבל');
  ghDown = 403;
  throws(() => S15.call(ADMIN, 'apiUpdateCheck'), /חסם זמנית.*נסה שוב/, 'חסימה זמנית של GitHub — הודעה ברורה');
  ghDown = 0;
  wb.props.W_GH_TOKEN = 'gh-token';
  const nLog = wb.fetchLog.length;
  ok(S15.call(ADMIN, 'apiUpdateCheck').ok && wb.fetchLog.slice(nLog).some(x => /api\.github\.com/.test(x.url) && x.opt.headers.Authorization === 'Bearer gh-token'), 'עם מפתח גישה (מאגר פרטי): דרך ה-API, עם המפתח');
  delete wb.props.W_GH_TOKEN;
  wb.props.W_UPD_REF = 'main';
  ok(S15.call(ADMIN, 'apiUpdateCheck').ref === 'main' && wb.fetchLog[wb.fetchLog.length - 1].url.indexOf('/refs/heads/main/') !== -1, 'אפשר לבחור ענף אחר במאפיין W_UPD_REF');
}

section('מנה"דים: מיילים, התראה על ציון נמוך פעמיים, סיכום שבועי אישי');
{
  const T18 = build({ obs: 10, edge: false });
  const S18 = new Server(T18.wb, [MAIN, WEBGS]);
  const wb = T18.wb;
  const a18 = S18.call(ADMIN, 'apiInit');
  throws(() => S18.call(OBS, 'apiManhadEmails'), /מנהלי המערכת/, 'רק מנהל רואה את מיילי המנה"דים');
  let mns = S18.call(ADMIN, 'apiManhadEmails');
  ok(mns.length > 3 && mns.every(m => m.name && m.n > 0 && m.email === ''), 'רשימת המנה"דים מקובץ השיוך, עם מספר המש"קיות של כל אחד');
  throws(() => S18.call(ADMIN, 'apiManhadEmailsSave', [[{ name: mns[0].name, email: 'לא מייל' }]]), /לא תקין/, 'מייל לא תקין נדחה');
  const target = T18.roster.filter(r => r.manhad === mns[0].name)[0];
  mns = S18.call(ADMIN, 'apiManhadEmailsSave', [[{ name: mns[0].name, email: 'Manhad.One@Gmail.com' }]]);
  ok(mns[0].email === 'manhad.one@gmail.com', 'מייל המנה"ד נשמר');

  const back = n => { const t = a18.today.split('-').map(Number); return new Date(Date.UTC(t[0], t[1] - 1, t[2] - n)).toISOString().slice(0, 10); };
  const full = (date, sc) => ({ finish: true, force: true, f: { mashakit: target.name, rashut: target.rashut, school: 'בית ספר', klass: 'ז1', shift: a18.lists.shifts[0], lesson: 'שיעור 1',
    role: a18.lists.roles[0], observer: 'מתצפת בדיקה', date: date, scores: [sc, sc, sc, sc, sc, sc], keep: 'שימור מפורט מספיק ארוך', improve: 'שיפור מפורט מספיק ארוך' } });
  const m0 = wb.mail.length;
  S18.call(OBS, 'apiSave', [full(back(20), 2)]);
  ok(!wb.mail.slice(m0).some(m => /פעמיים ברצף/.test(m.subject)), 'ציון נמוך ראשון — בלי התראה');
  S18.call(OBS, 'apiSave', [full(back(10), 5)]);
  const r3 = S18.call(OBS, 'apiSave', [full(back(5), 2)]);
  ok(!wb.mail.slice(m0).some(m => /פעמיים ברצף/.test(m.subject)), 'נמוך אחרי תצפית טובה — לא "פעמיים ברצף"');
  const r4 = S18.call(OBS, 'apiSave', [full(back(1), 1)]);
  const al = wb.mail.slice(m0).filter(m => /פעמיים ברצף/.test(m.subject));
  ok(al.length === 1 && al[0].to === ADMIN, 'נמוך פעמיים ברצף: מייל מיד רק למנהל');
  ok(al[0].htmlBody.indexOf(target.name) !== -1 && al[0].htmlBody.indexOf(String(r3.obs.s)) !== -1 && al[0].htmlBody.indexOf(String(r4.obs.s)) !== -1, 'במייל שני הציונים');
  S18.call(OBS, 'apiSave', [{ row: r4.obs.r, fp: r4.obs.m + '|' + r4.obs.d, f: Object.assign(full(r4.obs.d, 1).f, { keep: 'שימור מעודכן ארוך דיו' }) }]);
  ok(wb.mail.slice(m0).filter(m => /פעמיים ברצף/.test(m.subject)).length === 1, 'עריכה של אותה תצפית לא שולחת שוב');

  const m1 = wb.mail.length;
  S18.call(ADMIN, 'apiAutoSet', [true]); dow(S18, 4); S18.trigger('wJobDaily');
  const dg = wb.mail.slice(m1).filter(m => m.to === 'manhad.one@gmail.com')[0];
  ok(dg && dg.htmlBody.indexOf('ציון נמוך בשתי התצפיות האחרונות') !== -1 && /הסיכום השבועי שלך/.test(dg.subject) && dg.htmlBody.indexOf(target.name) !== -1, 'סיכום שבועי אישי נשלח למנה"ד שיש לו מייל');
  const other = T18.roster.filter(r => r.manhad && r.manhad !== target.manhad)[0];
  ok(dg && dg.htmlBody.indexOf('מש"קיות באחריותך') !== -1 && (!other || dg.htmlBody.indexOf(other.name) === -1 || other.name === target.name), 'הסיכום מכיל רק את המש"קיות שלו');
}

const kvOf = (T, k) => T.wb.getSheetByName('נתוני אתר').cells.filter(r => r[1] === k)[0];
section('תצפית קליטה: מש"קיות חדשות בקובץ השיוך');
{
  const T20 = build({ obs: 10, edge: false });
  const S20 = new Server(T20.wb, [MAIN, WEBGS]);
  let r20 = S20.call(ADMIN, 'apiInit');
  ok(Object.keys(r20.newMash).length === 0 && kvOf(T20, T20.roster[0].name)[2] === 'base', 'בפעם הראשונה כל הקיימות מסומנות כוותיקות — בלי הצפה של התראות');
  const map = T20.wb.getSheetByName('מיפוי');
  const hdr = map.cells[0][0] === 'מש"קית' ? 0 : 1;
  const row = map.cells[hdr + 1].slice(); row[0] = 'מש"קית חדשה לגמרי'; row[1] = '9999999';
  map.appendRow(row);
  S20.call(ADMIN, 'apiRefresh');
  r20 = S20.call(ADMIN, 'apiInit');
  ok(r20.newMash['מש"קית חדשה לגמרי'] === r20.today, 'שם חדש בקובץ השיוך נרשם עם תאריך ההופעה');
  ok(r20.cfg.onboardDays === 21 && r20.cfg.onboardWarn === 7, 'ספי ההתראה מגיעים מהשרת');
  kvOf(T20, 'מש"קית חדשה לגמרי')[2] = '2020-01-01'; T20.wb.cache = {};
  ok(!S20.call(ADMIN, 'apiInit').newMash['מש"קית חדשה לגמרי'], 'אחרי 90 יום כבר לא נחשבת חדשה');
}

section('3.22: מי שירדה מקובץ השיוך, ושמות לפי תפקיד');
{
  const T22 = build({ obs: 40, edge: false }), S22 = new Server(T22.wb, [MAIN, WEBGS]);
  const map = T22.wb.getSheetByName('מיפוי'), hdr = map.cells[0][0] === 'מש"קית' ? 0 : 1;
  const row = map.cells[hdr + 1].slice(); row[0] = 'ירדה מהקובץ'; row[9] = 'לא מופיעה בקובץ השיוך'; map.appendRow(row);
  const D22 = T22.wb.getSheetByName('נתונים'), hd = D22.cells[0];
  D22.cells.slice(1).find(r => !r[hd.indexOf('תפקיד מתצפת')])[hd.indexOf('תפקיד מתצפת')] = 'משהד';
  const r22 = S22.call(ADMIN, 'apiInit');
  ok(r22.roster.filter(r => r.n === 'ירדה מהקובץ').every(r => r.g === 1) && !r22.roster.find(r => r.n === T22.roster[0].name).g, 'מי שלא בקובץ השיוך מסומנת, והשאר לא');
  ok(r22.lists.extra['משהד'].includes('ליאור גאון') && !r22.lists.observers['משהד'], 'שמות של משהד נלקחים מעמודת "ממשבות מהצבא", בנפרד מהרשימה שעורכים');
  const mn = S22.call(ADMIN, 'apiManhadEmails').find(x => x.name === row[8]);
  ok(mn.n === r22.roster.filter(r => r.mn === row[8] && !r.g && !r.sus).length, 'לא נספרת אצל המנה"ד');
}

section('3.23: הרשאות להרצות');
{
  const T24 = build({ obs: 20, edge: false }), wb = T24.wb, S24 = new Server(wb, [MAIN, WEBGS]);
  S24.call(ADMIN, 'apiInit'); S24.call(ADMIN, 'apiAutoSet', [true]);
  const src = [MAIN, WEBGS].map(f => require('fs').readFileSync(f, 'utf8')).join('\n');
  const names = (src.match(/^function \w+(?=\()/gm) || []).map(x => x.slice(9)).filter(n => !/_$/.test(n) && !/^(api|doGet$)/.test(n));
  const snap = () => JSON.stringify([wb.getSheets().map(s => [s.getName(), s.cells]), wb.mail.length, wb.triggers.map(t => t.id), wb.drive, wb.decks,
    Object.keys(wb.props).filter(k => !/STAMP|^WEB_/.test(k)).map(k => [k, wb.props[k]])]);
  const s0 = snap(), changed = [];
  // כל הפונקציות הציבוריות, בלי זהות ועם אירוע מזויף: שום דבר לא משתנה
  for (const n of names) for (const a of [[], [{ triggerUid: 'FAKE', changeType: 'INSERT_ROW', range: { a: 1 } }], [true]]) {
    try { S24.call('', n, a); } catch (e) {}
    if (snap() !== s0) { changed.push(n); break; }
  }
  ok(names.length > 60 && !changed.length, names.length + ' פונקציות ציבוריות: קריאה מהדפדפן לא משנה כלום ' + changed.join(','));
  // כל פונקציה ציבורית בקוד הגיליון פותחת בבדיקה, גם אם הסימולציה לא מכירה את כל מה שהיא עושה
  const main = require('fs').readFileSync(MAIN, 'utf8');
  const open24 = (main.match(/^function \w+\([^)]*\) \{\n(?:  .*\n){0,4}/gm) || []).filter(b => !/^function \w+_\(/.test(b))
    .filter(b => !/guard_\(|hasUi_\(|typeof e\.range\.getSheet|const ui = SpreadsheetApp\.getUi\(\);/.test(b)).map(b => /function (\w+)/.exec(b)[1]);
  ok(!open24.length, 'אין בקוד הגיליון פונקציה ציבורית בלי בדיקת הרשאה ' + open24.join(','));
  for (const j of ['wJobWarm','wJobDaily', 'wJobWeekly']) throws(() => S24.call('', j, [{ triggerUid: {} }]), /באופן אוטומטי/, j + ' לא רצה מהדפדפן');
  throws(() => S24.call(ADMIN, 'wJobWeekly', [{ triggerUid: wb.triggers.filter(t => t.fn === 'wJobDaily')[0].id }]), /באופן אוטומטי/, 'מזהה של טריגר אחר לא מספיק');
  const m24 = wb.mail.length;
  S24.trigger('wJobWeekly');
  ok(wb.mail.length === m24 && wb.drive.copies.length === 1, 'טריגר אמיתי: הגיבוי רץ, בלי מיילים');

  // קוד הגיליון: טריגר ותפריט ממשיכים לעבוד
  const sh = wb.getSheetByName('ניטור תצפיות');
  const probe = (email, args, ui) => { S24.scripts.push(new (require('vm').Script)('function probe__(e) { return guard_(e); }')); try { return S24.call(email, 'probe__', args, ui); } finally { S24.scripts.pop(); } };
  ok(probe('', []) === false && probe(ADMIN, []) === false && probe('', [{ triggerUid: 'FAKE' }]) === false, 'guard_: בלי ממשק ובלי מזהה אמיתי — חסום, גם כשהמנהל מחובר');
  ok(probe('', [{ triggerUid: 'OWN1' }]) === true, 'guard_: טריגר אמיתי עובר');
  ok(probe(ADMIN, [], true) === true && probe(OBS, [], true) === false, 'guard_: מהתפריט בגיליון, מנהל עובר ואחר לא');
  ok(S24.call(ADMIN, 'apiSyncRoster').ok, 'סנכרון השיוך מהאתר עדיין עובד');
}

section('3.24: כניסות, ניתוק, עריכה לפי מייל ותפקידים מוגבלים');
{
  const T26 = build({ obs: 40, edge: false }), wb = T26.wb, S = new Server(wb, [MAIN, WEBGS]);
  const login = (e, shared, dev) => { S.call('', 'apiLoginStart', [e]); const c = /(\d{6})$/.exec(wb.mail[wb.mail.length - 1].subject)[1]; delete wb.cache['wotp_x']; const t = S.call('', 'apiLoginVerify', [e, c, shared, dev]).token; delete wb.cache['wotp_' + e]; return t; };
  const t1 = login('dev@gmail.com', true, 'אנדרואיד'), t2 = login('dev@gmail.com', false, 'אייפון');
  const rec = t => JSON.parse(wb.props['wtok_' + t]);
  ok(Math.abs(rec(t1).x - Date.now() - 12 * 3600000) < 60000, 'מחשב משותף: הכניסה ל-12 שעות');
  const old = rec(t2); old.x = Date.now() + 80 * 86400000; wb.props['wtok_' + t2] = JSON.stringify(old);
  ok(S.call('', 'apiAs', [t2, 'apiInit', []]).ok && rec(t2).x < Date.now() + 31 * 86400000, 'כניסה ישנה של 90 יום מתקצרת ל-30, ולא נמחקת');
  const dv = S.call(ADMIN, 'apiDevices');
  ok(dv.length === 1 && dv[0].n === 2 && /אנדרואיד/.test(dv[0].dev) && JSON.stringify(dv).indexOf(t1) === -1, 'המנהל רואה כמה מכשירים, בלי האסימונים');
  throws(() => S.call(OBS, 'apiDevices'), /מנהלי המערכת/, 'רק מנהל רואה מכשירים');
  throws(() => S.call(OBS, 'apiDevicesOff', ['dev@gmail.com']), /מנהלי המערכת/, 'רק מנהל מנתק');
  const other = login('stay@gmail.com', false, 'מק');
  S.call(ADMIN, 'apiDevicesOff', ['dev@gmail.com']);
  ok([t1, t2].every(t => S.call('', 'apiAs', [t, 'apiInit', []]).why === 'noid') && S.call('', 'apiAs', [other, 'apiInit', []]).ok, 'הניתוק תופס את כל המכשירים של הכתובת, ורק אותה');
  ok(S.call(OBS, 'apiWho').email === OBS && S.call('', 'apiWho').email === '', 'apiWho מחזיר רק את הזהות של מי ששואל');

  // שם זהה לשם המתצפת
  const day = S.call(ADMIN, 'apiInit').today, name = 'רותם זהה';
  const mk = () => S.call(OBS, 'apiSave', [{ f: { mashakit: T26.roster[3].name, date: day, observer: name } }]).obs;
  const o1 = mk(), fp = o1.m + '|' + o1.d, TW = 'twin@cyber.org.il';
  S.call(ADMIN, 'apiUserSave', [{ email: TW, name: name, role: 'משתמש' }]);
  ok(!S.call(TW, 'apiInit').obs.find(o => o.r === o1.r).e, 'מי ששמו כשם המתצפת לא מקבל עריכה');
  throws(() => S.call(TW, 'apiSave', [{ row: o1.r, fp, f: { mashakit: o1.m, date: o1.d, keep: 'x' } }]), /הרשאה|לערוך|הזנת/, 'וגם השרת חוסם את השמירה');
  throws(() => S.call(TW, 'apiDiscard', [o1.r, fp]), /שהזנת/, 'וגם את ביטול הטיוטה');
  ok(S.call(OBS, 'apiInit').obs.find(o => o.r === o1.r).e, 'מי שהזין ממשיך לערוך');
  const hd = wb.getSheetByName('ניטור תצפיות'), by = hd.cells[3].indexOf('הוזן באתר');
  hd.cells[o1.r - 1][by] = ''; S.call(ADMIN, 'apiRefresh');
  ok(S.call(TW, 'apiInit').obs.find(o => o.r === o1.r).e, 'בתצפית ישנה בלי מייל, השם עדיין קובע');

  // תפקיד מוגבל: מתצפת רואה רק את שלו
  const LIM = 'limited@cyber.org.il';
  S.call(ADMIN, 'apiUserSave', [{ email: LIM, name: 'אף אחד', role: 'מתצפת' }]);
  const src = S.call(ADMIN, 'apiInit').obs.filter(o => o.dn)[0], sf = src.m + '|' + src.d;
  S.call(ADMIN, 'apiBestAdd', [src.r, sf, 'פתיחה עם סיפור קצר מהחדשות', '']);
  const lb = S.call(LIM, 'apiBestList');
  ok(lb.length === 1 && lb[0].t && !lb[0].m && !lb[0].r && S.call(ADMIN, 'apiBestList')[0].m === src.m, 'שיטות מוצלחות: מי שלא רואה את התצפית מקבל את השיטה בלי שם');
  throws(() => S.call(LIM, 'apiBestAdd', [src.r, sf, 'עוד שיטה שאסור להוסיף', '']), /הרשאה/, 'ולא מוסיף מתצפית שהוא לא רואה');
  const ke = S.call(LIM, 'apiKeepExamples'), kf = S.call(OBS, 'apiKeepExamples');
  ok(!ke.general.length && ke.crit.every(l => !l.length) && kf.general.length > 0, 'דוגמאות מהתצפיות: רק ממה שמותר לראות');
}

section('3.23: הצפה של קודי כניסה');
{
  const T25 = build({ obs: 20, edge: false }), wb = T25.wb, S25 = new Server(wb, [MAIN, WEBGS]);
  const old = 'veteran@gmail.com';
  S25.call('', 'apiLoginStart', [old]);
  S25.call('', 'apiLoginVerify', [old, /(\d{6})$/.exec(wb.mail[wb.mail.length - 1].subject)[1]]);
  let n = 0, msg = '';
  wb.mailQuota = 1000;
  for (let i = 0; i < 200 && !msg; i++) { try { S25.call('', 'apiLoginStart', ['a' + i + '@gmail.com']); n++; } catch (e) { msg = e.message; } }
  ok(n === 79 && /הרבה בקשות/.test(msg), 'עד 80 קודים בשעה לכתובות חדשות');
  ok(wb.mail.filter(m => /הרבה בקשות כניסה/.test(m.subject)).length === 1, 'המנהל מקבל הודעה אחת');
  delete wb.cache['wotp_' + old];
  ok(S25.call('', 'apiLoginStart', [old]).ok, 'מי שכבר נכנס בעבר ממשיך להיכנס');
  wb.mailQuota = 29;
  throws(() => S25.call('', 'apiLoginStart', ['z@gmail.com']), /מכסת/, 'כתובת חדשה לא אוכלת את המכסה ששמורה לתזכורות');
  delete wb.cache['wotp_' + old];
  ok(S25.call('', 'apiLoginStart', [old]).ok, 'מוכר נכנס גם אז');
}

section('ספריית שיטות מוצלחות');
{
  const T23 = build({ obs: 10, edge: false });
  const S23 = new Server(T23.wb, [MAIN, WEBGS]);
  const a23 = S23.call(ADMIN, 'apiInit');
  const o = a23.obs.filter(x => x.dn)[0], fp = o.m + '|' + o.d;
  ok(S23.call(OBS, 'apiBestList').length === 0 && !T23.wb.getSheetByName('שיטות מוצלחות'), 'בהתחלה הספרייה ריקה, והגיליון עוד לא נוצר');
  throws(() => S23.call(OBS, 'apiBestAdd', [o.r, fp, 'קצר', '']), /משפט או שניים/, 'טקסט קצר מדי נדחה');
  throws(() => S23.call(OBS, 'apiBestAdd', [o.r, fp, 'פתיחה עם חידה שמעוררת סקרנות', 'לא קיים']), /לא מוכר/, 'קריטריון לא מוכר נדחה');
  let l = S23.call(OBS, 'apiBestAdd', [o.r, fp, '=פתיחה עם חידה שמעוררת סקרנות', 'מבנה שיעור']);
  ok(l.length === 1 && l[0].m === o.m && l[0].d === o.d && l[0].c === 'מבנה שיעור' && l[0].by === OBS && l[0].r === o.r, 'שיטה נוספה עם המש"קית, התאריך, הקריטריון ומי הוסיף');
  ok(l[0].t === '=פתיחה עם חידה שמעוררת סקרנות' && !T23.wb.getSheetByName('שיטות מוצלחות').formulas['2,5'], 'טקסט שמתחיל ב-= נשמר כטקסט');
  throws(() => S23.call(OBS, 'apiBestAdd', [o.r, fp, '=פתיחה עם חידה שמעוררת סקרנות', 'מבנה שיעור']), /כבר בספרייה/, 'אותה שיטה מאותה תצפית לא נכנסת פעמיים');
  l = S23.call(OTHER, 'apiBestAdd', [o.r, fp, 'שימוש בשמות התלמידים להחזרת קשב', '']);
  ok(l.length === 2 && l[0].c === '' && S23.call('x9@gmail.com', 'apiBestList').length === 2, 'כולם רואים את הספרייה');
  throws(() => S23.call(OBS, 'apiBestDelete', [l[0].id]), /מנהלי המערכת/, 'רק מנהל מוחק מהספרייה');
  l = S23.call(ADMIN, 'apiBestDelete', [l[0].id]);
  ok(l.length === 1 && l[0].t === '=פתיחה עם חידה שמעוררת סקרנות', 'מנהל מחק שיטה אחת, השנייה נשארה');
}

section('תיק אישי למש"קית');
{
  const T25 = build({ obs: 40, edge: false });
  const S25 = new Server(T25.wb, [MAIN, WEBGS]);
  const a25 = S25.call(ADMIN, 'apiInit');
  const name = Object.entries(a25.obs.reduce((m, o) => { m[o.m] = (m[o.m] || 0) + 1; return m; }, {})).sort((x, y) => y[1] - x[1])[0][0];
  const mineObs = a25.obs.filter(o => o.m === name);
  const one = mineObs.filter(o => o.dn)[0];
  S25.call(ADMIN, 'apiSave', [{ row: one.r, fp: one.m + '|' + one.d, f: { mashakit: one.m, date: one.d, goals: 'יעד לבדיקה', followNote: 'מעקב לבדיקה' } }]);
  const pf = S25.call(OBS, 'apiPersonFile', [name]);
  ok(pf.items.length === mineObs.length && pf.items.every(x => x.d && Array.isArray(x.c)), 'התיק מחזיר את כל התצפיות עליה בקריאה אחת');
  ok(pf.items.every((x, i) => i === 0 || x.d >= pf.items[i - 1].d), 'בסדר כרונולוגי');
  const it = pf.items.filter(x => x.r === one.r)[0];
  ok(it.goals === 'יעד לבדיקה' && it.followNote === 'מעקב לבדיקה' && typeof it.keep === 'string', 'עם היעדים, המעקב והמשוב המילולי');
  ok(S25.call(OBS, 'apiPersonFile', ['אין מש"קית כזו']).items.length === 0, 'שם לא קיים — תיק ריק');
  T25.wb.props.W_OPEN = '0';
  ok(S25.call(OTHER, 'apiPersonFile', [name]).items.length === 0, 'במצב סגור — מתצפת לא רואה תיק של מי שלא צפה בה');
}

section('3.26: שמירה שנקטעת באמצע, ותשובה שאבדה');
{
  const T26 = build({ obs: 12, edge: false });
  const S26 = new Server(T26.wb, [MAIN, WEBGS]);
  const m26 = T26.wb.getSheetByName('ניטור תצפיות');
  const g = S26.call(ADMIN, 'apiInit');
  const U = 'someone@gmail.com', n0 = g.obs.length;
  const F = Object.assign({}, { mashakit: T26.roster[4].name, date: g.today, rashut: T26.roster[4].rashut, school: 'בית ספר א', klass: 'ז', shift: g.lists.shifts[0],
    lesson: 'שיעור 1', role: 'מ"מ', observer: 'צופה לבדיקה', scores: [4, 4, 3, 5, 4, 4], keep: 'פתיחה טובה מאוד', improve: 'לחדד את הסיכום', details: ['א', 'ב', 'ג', 'ד', 'ה', 'ו'], personal: 'אישי' });
  const count = () => { T26.wb.cache = {}; return S26.call(ADMIN, 'apiInit').obs.length; };

  // כמה פעולות כתיבה יש בשמירה מלאה, וניתוק בכל אחת מהן
  S26.call(U, 'apiSave', [{ f: { mashakit: T26.roster[7].name, date: '2026-09-02' } }]);   // יוצר את עמודות האתר
  m26.writes = 0;
  const base = S26.call(U, 'apiSave', [{ id: 'fbase000000', finish: true, f: F, force: true }]);
  const W = m26.writes, want = JSON.stringify([base.obs.c, base.obs.s, base.obs.dn, base.obs.ob, base.obs.x.keep, base.obs.x.details, base.obs.by]);
  ok(W > 3 && W <= 10, 'שמירה מלאה בעד 10 פעולות כתיבה (התקבל ' + W + ')');
  let dupes = 0, broken = 0, early = 0, lastR = base.obs.r;
  for (let i = 1; i <= W; i++) {
    const id = 'fcut' + String(i).padStart(8, '0'), before = count();
    m26.failAt = i;
    let cut = false;
    try { S26.call(U, 'apiSave', [{ id, finish: true, f: F, force: true }]); } catch (e) { cut = true; }
    m26.failAt = 0;
    T26.wb.cache = {};
    if (S26.call(ADMIN, 'apiInit').obs.some(o => o.r > lastR && o.dn)) early++;
    const again = S26.call(U, 'apiSave', [{ id, finish: true, f: F, force: true }]);
    if (!cut || JSON.stringify([again.obs.c, again.obs.s, again.obs.dn, again.obs.ob, again.obs.x.keep, again.obs.x.details, again.obs.by]) !== want) broken++;
    lastR = again.obs.r;
    if (count() !== before + 1) dupes++;
  }
  ok(broken === 0, 'ניתוק בכל אחת מ-' + W + ' הכתיבות: ניסיון חוזר משלים את התצפית בדיוק (' + broken + ' לא הושלמו)');
  ok(dupes === 0, 'ואף פעם לא נוצרת כפילות (' + dupes + ')');
  ok(early === 0, 'תצפית שנקטעה לא מסומנת כמוגשת');

  // התשובה אבדה: הדפדפן שולח שוב בלי מספר שורה
  const id = 'flost0000001', n1 = count();
  const one = S26.call(U, 'apiSave', [{ id, f: { mashakit: F.mashakit, date: g.today, keep: 'גרסה 1' } }]);
  const two = S26.call(U, 'apiSave', [{ id, f: { mashakit: F.mashakit, date: g.today, keep: 'גרסה 2' } }]);
  ok(two.obs.r === one.obs.r && !two.isNew && two.obs.x.keep === 'גרסה 2' && count() === n1 + 1, 'תשובה שאבדה: השמירה הבאה מעדכנת את אותה שורה, גם בלי שם מתצפת');
  ok(two.obs.x.oid === id, 'המזהה נשמר עם התצפית וחוזר לדפדפן');
  // עדכון שהתשובה עליו אבדה: הגרסה בדפדפן ישנה, אבל זו אותה שמירה
  const fp = two.obs.m + '|' + two.obs.d, P = { id, oid: id, row: two.obs.r, fp, v: two.obs.x.v };
  S26.call(U, 'apiSave', [Object.assign({}, P, { f: { mashakit: F.mashakit, date: g.today, keep: 'גרסה 3' } })]);
  const four = S26.call(U, 'apiSave', [Object.assign({}, P, { f: { mashakit: F.mashakit, date: '2026-09-15', keep: 'גרסה 4' } })]);
  ok(four.obs.x.keep === 'גרסה 4', 'עדכון שהתשובה עליו אבדה לא נחשב "מישהו אחר שמר"');
  // אבל שינוי של מישהו אחר באמצע כן נעצר
  const adm = S26.call(ADMIN, 'apiSave', [{ id: 'fadmin00001', row: four.obs.r, fp: four.obs.m + '|' + four.obs.d, v: four.obs.x.v, f: { mashakit: F.mashakit, date: '2026-09-15', keep: 'המנהל' } }]);
  throws(() => S26.call(U, 'apiSave', [Object.assign({}, P, { v: four.obs.x.v, f: { mashakit: F.mashakit, date: g.today, keep: 'דורס' } })]), /מישהו אחר שמר/, 'שינוי של מישהו אחר עדיין לא נדרס');
  throws(() => S26.call(U, 'apiSave', [{ id, f: { mashakit: F.mashakit, date: g.today, keep: 'דורס' } }]), /מישהו אחר שמר/, 'גם כשהדפדפן לא יודע את מספר השורה');
  throws(() => S26.call('other@gmail.com', 'apiSave', [{ id, f: { mashakit: F.mashakit, date: g.today, keep: 'זר' } }]), /הרשאה/, 'מזהה של תצפית של מישהו אחר לא נותן לערוך אותה');
  // שורה שזזה בגיליון
  m26.cells.splice(9, 0, []); m26.maxRows++;
  const moved = S26.call(ADMIN, 'apiSave', [{ id: 'fadmin00002', oid: id, row: adm.obs.r, fp: 'x|y', v: adm.obs.x.v, f: { mashakit: F.mashakit, date: '2026-09-15', keep: 'אחרי הזזה' } }]);
  ok(moved.obs.r === adm.obs.r + 1 && moved.obs.x.oid === id, 'השורה זזה בגיליון: התצפית נמצאת לפי המזהה');
  // תצפית ישנה בלי מזהה
  const old = g.obs.filter(o => o.dn)[0];
  const sOld = S26.call(ADMIN, 'apiSave', [{ row: old.r, fp: old.m + '|' + old.d, f: { mashakit: old.m, date: old.d, keep: 'עדכון לתצפית ישנה' } }]);
  ok(/^o[a-f0-9]{17}$/.test(sOld.obs.x.oid), 'תצפית ישנה מקבלת מזהה בעריכה הראשונה');
  // ביטול טיוטה שהתשובה עליה אבדה
  const l2 = S26.call(U, 'apiSave', [{ id: 'flost0000002', f: { mashakit: T26.roster[5].name, date: g.today } }]);
  ok(S26.call(U, 'apiDiscard', [null, null, 'flost0000002']).row === l2.obs.r, 'ביטול לפי מזהה מוצא את הטיוטה בגיליון');
  ok(S26.call(U, 'apiDiscard', [null, null, 'fnever000001']).row === null, 'ביטול של טיוטה שלא הגיעה לגיליון — בלי שגיאה');
  throws(() => S26.call('other@gmail.com', 'apiDiscard', [null, null, id]), /רק טיוטה שהזנת/, 'ביטול לפי מזהה: רק מי שהזין');
}

section('3.26: בדיקת נתונים לפני כתיבה');
{
  const T27 = build({ obs: 5, edge: false });
  const S27 = new Server(T27.wb, [MAIN, WEBGS]);
  const m27 = T27.wb.getSheetByName('ניטור תצפיות');
  const g = S27.call(ADMIN, 'apiInit'), nm = T27.roster[2].name;
  S27.call(ADMIN, 'apiSave', [{ f: { mashakit: nm, date: '2026-09-01' } }]);
  m27.writes = 0;
  const bad = (f, re, msg) => throws(() => S27.call(ADMIN, 'apiSave', [{ f: Object.assign({ mashakit: nm, date: g.today }, f) }]), re, msg);
  bad({ date: '2026-02-31' }, /תאריך/, '31/02 נדחה, ולא הופך ל-3/3');
  bad({ date: '1999-05-05' }, /לא הגיוני/, 'שנת 1999 נדחית');
  bad({ date: '2099-05-05' }, /לא הגיוני/, 'שנת 2099 נדחית');
  bad({ scores: [7, 1, 1, 1, 1, 1] }, /ציון לא תקין/, 'ציון 7 נדחה');
  bad({ scores: [3.5, 1, 1, 1, 1, 1] }, /ציון לא תקין/, 'ציון 3.5 נדחה');
  bad({ shift: 'שיפט שלא קיים' }, /לא נמצא ברשימה/, 'שיפט שלא ברשימה נדחה');
  bad({ feedback: 'אולי' }, /לא נמצא ברשימה/, 'מצב משוב לא מוכר נדחה');
  bad({ keep: 'א'.repeat(20001) }, /נקודות לשימור.*ארוך מדי/, 'טקסט ארוך מהתא נדחה עם שם השדה');
  bad({ school: 'א'.repeat(301) }, /בית ספר.*ארוך מדי/, 'גם שדה קצר');
  ok(m27.writes === 0, 'כל הבדיקות לפני הכתיבה: לא נכתב אף תא');
  ok(S27.call(ADMIN, 'apiSave', [{ f: { mashakit: nm, date: g.today, role: 'תפקיד חדש', observer: 'שם חדש', lesson: 'שיעור מחוץ לרשימה', keep: 'א'.repeat(20000) } }]).ok, 'תפקיד, שם ושיעור חדשים עדיין מותרים');
  // ערך ישן שכבר כתוב בגיליון
  const o = g.obs[0];
  const head = m27.getRange(4, 1, 1, m27.getLastColumn()).getValues()[0];
  m27.getRange(o.r, head.indexOf('שם השיפט') + 1).setValue('שיפט ישן');
  T27.wb.cache = {};
  ok(S27.call(ADMIN, 'apiSave', [{ row: o.r, fp: o.m + '|' + o.d, f: { mashakit: o.m, date: o.d, shift: 'שיפט ישן', keep: 'x' } }]).obs.sh === 'שיפט ישן', 'ערך ישן שכבר כתוב בתצפית לא חוסם עריכה');
}

section('3.26: סל מחזור');
{
  const T28 = build({ obs: 10, edge: false });
  const S28 = new Server(T28.wb, [MAIN, WEBGS]);
  const m28 = T28.wb.getSheetByName('ניטור תצפיות'), U = 'someone@gmail.com';
  const g = S28.call(ADMIN, 'apiInit');
  ok(S28.call(ADMIN, 'apiTrash').length === 0, 'בהתחלה הסל ריק');
  const f = { mashakit: T28.roster[4].name, rashut: T28.roster[4].rashut, date: g.today, school: 'בית ספר א', klass: '7/2', shift: g.lists.shifts[1], lesson: '=1+1', role: 'מ"מ', observer: 'צופה', scores: [4, 4, 3, 5, 4, 4],
    keep: 'ב'.repeat(19990), improve: 'ג'.repeat(19990), personal: 'ד'.repeat(19990), goals: 'יעד', fbDate: g.today, feedback: 'כן', quotes: [{ t: 'ציטוט', s: true }], details: ['=a', "'b", '', '-', 'ה', 'ו'] };
  const sv = S28.call(U, 'apiSave', [{ id: 'fbin00000001', finish: true, f }]);
  const full = S28.call(ADMIN, 'apiObservation', [sv.obs.r]), fp = sv.obs.m + '|' + sv.obs.d;
  // גיבוי שנכשל עוצר את המחיקה
  S28.call(ADMIN, 'apiDelete', [g.obs[0].r, g.obs[0].m + '|' + g.obs[0].d]);
  const bin = T28.wb.getSheetByName('סל מחזור');
  bin.failAt = 1;
  throws(() => S28.call(ADMIN, 'apiDelete', [sv.obs.r, fp]), /נקטעה/, 'אם הגיבוי נכשל — לא מוחקים');
  bin.failAt = 0;
  ok(S28.call(ADMIN, 'apiObservation', [sv.obs.r]).x.keep === full.x.keep, 'והתצפית נשארה שלמה');
  S28.call(ADMIN, 'apiDelete', [sv.obs.r, fp]);
  let l = S28.call(ADMIN, 'apiTrash');
  ok(l.length === 2 && l[0].m === sv.obs.m && l[0].d === sv.obs.d && l[0].who === ADMIN && !l[0].back, 'התצפית שנמחקה בסל, החדשה ראשונה');
  ok(bin.cells[bin.cells.length - 1].every(c => String(c).length <= 50000), 'הגיבוי מחולק כך שאף תא לא עובר 50,000 תווים');
  ok(S28.call(ADMIN, 'apiInit').obs.every(o => o.r !== sv.obs.r), 'והיא לא באתר');
  throws(() => S28.call(U, 'apiTrash'), /מנהלי המערכת/, 'רק מנהל רואה את הסל');
  throws(() => S28.call(U, 'apiTrashRestore', [l[0].id]), /מנהלי המערכת/, 'רק מנהל משחזר');
  const back = S28.call(ADMIN, 'apiTrashRestore', [l[0].id]);
  const again = S28.call(ADMIN, 'apiObservation', [back.row]);
  const strip = o => { const c = JSON.parse(JSON.stringify(o)); delete c.x.v; return JSON.stringify(c); };
  ok(back.row === sv.obs.r && strip(again) === strip(full), 'שוחזרה לאותה שורה, זהה לחלוטין למה שהיה');
  ok(m28.formulas[back.row + ',32'] === '=SCORE' && !m28.formulas[back.row + ',16'], 'נוסחת הציון נשארה, וטקסט לא הפך לנוסחה');
  throws(() => S28.call(ADMIN, 'apiTrashRestore', [l[0].id]), /כבר שוחזרה/, 'אי אפשר לשחזר פעמיים');
  ok(S28.call(ADMIN, 'apiInit').obs.filter(o => o.r === back.row)[0].by === U, 'מי שהזין נשאר הבעלים');
  // השורה נתפסה בינתיים
  S28.call(ADMIN, 'apiDelete', [back.row, fp]);
  const taken = S28.call(U, 'apiSave', [{ id: 'fbin00000002', f: { mashakit: T28.roster[6].name, date: g.today } }]);
  l = S28.call(ADMIN, 'apiTrash');
  const b2 = S28.call(ADMIN, 'apiTrashRestore', [l[0].id]);
  ok(taken.obs.r === back.row && b2.row !== taken.obs.r && S28.call(ADMIN, 'apiObservation', [taken.obs.r]).m === taken.obs.m, 'אם השורה נתפסה — שוחזרה לשורה פנויה, בלי לדרוס');
  S28.call(U, 'apiDiscard', [taken.obs.r, taken.obs.m + '|' + taken.obs.d]);
  ok(S28.call(ADMIN, 'apiTrash')[0].what === 'טיוטה בוטלה', 'גם טיוטה שבוטלה נשמרת בסל');
}

section('3.26: יומן, נעילות ומטמון');
{
  const T29 = build({ obs: 8, edge: false });
  const S29 = new Server(T29.wb, [MAIN, WEBGS]);
  const log = T29.wb.getSheetByName('יומן שינויים'), U = 'someone@gmail.com';
  const g = S29.call(ADMIN, 'apiInit');
  const f = { mashakit: T29.roster[4].name, rashut: T29.roster[4].rashut, date: g.today, school: 'בית ספר א', klass: 'ז', shift: g.lists.shifts[0], lesson: 'שיעור', role: 'מ"מ', observer: 'צופה', scores: [4, 4, 3, 5, 4, 4], improve: 'לחדד' };
  const n0 = log.getLastRow();
  let sv = null;
  for (let i = 0; i < 25; i++) sv = S29.call(U, 'apiSave', [{ id: 'flog00000001', row: sv && sv.obs.r, fp: sv && sv.obs.m + '|' + sv.obs.d, v: sv && sv.obs.x.v, f: Object.assign({}, f, { keep: 'טקסט ' + i }) }]);
  ok(log.getLastRow() === n0 + 1, '25 שמירות אוטומטיות של טיוטה = שורה אחת ביומן');
  sv = S29.call(U, 'apiSave', [{ id: 'flog00000001', row: sv.obs.r, fp: sv.obs.m + '|' + sv.obs.d, v: sv.obs.x.v, finish: true, f: Object.assign({}, f, { keep: 'סופי' }) }]);
  ok(log.getLastRow() === n0 + 2 && S29.call(ADMIN, 'apiLog')[0].field === 'תצפית הוגשה', 'וההגשה נרשמת');
  S29.call(U, 'apiSave', [{ row: sv.obs.r, fp: sv.obs.m + '|' + sv.obs.d, v: sv.obs.x.v, f: Object.assign({}, f, { keep: 'שונה אחרי הגשה' }) }]);
  const top = S29.call(ADMIN, 'apiLog')[0];
  ok(top.field === 'נקודות לשימור' && top.oldV === 'סופי', 'כל שינוי אחרי ההגשה נרשם');
  // ארכיון
  for (let i = 0; i < 2300; i++) log.cells.splice(1, 0, [new Date(), 'ישן ' + i, 'ניטור תצפיות', 'A1', 5, 'שדה', '=x', 'b']);
  log.maxRows = Math.max(log.maxRows, log.cells.length);
  const total = log.getLastRow() - 1;
  const row1 = S29.call(ADMIN, 'apiLog')[0];
  S29.call(ADMIN, 'apiSetFeedback', [sv.obs.r, sv.obs.m + '|' + sv.obs.d, 'בהמשך']);
  const arc = T29.wb.getSheetByName('יומן שינויים - ארכיון');
  ok(arc && log.getLastRow() - 1 === 2000 && (arc.getLastRow() - 1) + 2000 === total + 1, 'הרשומות הישנות עברו לארכיון, ואף אחת לא נמחקה');
  ok(Object.keys(arc.formulas).length === 0, 'בארכיון אין נוסחאות');
  throws(() => S29.call(ADMIN, 'apiRestore', [500, row1.t + '|' + row1.cell + '|' + row1.field]), /היומן התעדכן/, 'שחזור לפי מספר שורה ישן ביומן נעצר');

  // הרשאה וקריאה בתוך הנעילה: כל פונקציית כתיבה עוברת דרך wWrite_ או נועלת בעצמה
  const src = require('fs').readFileSync(WEBGS, 'utf8');
  ['apiSave', 'apiSetFeedback', 'apiSaveTalk', 'apiReportSet', 'apiBestDelete', 'apiUserSave', 'apiUserDelete', 'apiRestore', 'apiTrashRestore', 'wClearObs_'].forEach(fn => {
    const i = src.indexOf('\nfunction ' + fn + '('), b = src.slice(i, src.indexOf('\n}\n', i)), k = b.indexOf('wWrite_(');
    ok(k > 0 && !/getRange|wReadRow_/.test(b.slice(0, k)), fn + ': הקריאה מהגיליון רק בתוך הנעילה');
  });
  const best = S29.call(U, 'apiBestAdd', [sv.obs.r, sv.obs.m + '|' + sv.obs.d, 'פתיחה עם חידה שמעוררת סקרנות', '']);
  throws(() => S29.call(ADMIN, 'apiBestDelete', [best[0].id, 'טקסט של שיטה אחרת']), /התעדכנה/, 'מחיקה מהספרייה רק אם זו אותה שיטה');
  S29.call(ADMIN, 'apiSaveTalk', [sv.obs.r, sv.obs.m + '|' + sv.obs.d, '=יעד שנראה כמו נוסחה', false]);
  ok(S29.call(ADMIN, 'apiObservation', [sv.obs.r]).x.goals === '=יעד שנראה כמו נוסחה', 'יעד שמתחיל ב-= נשמר כטקסט');

  // מטמון: אותיות עבריות נספרות כשני בתים, וקובץ גדול עדיין נכנס
  const T30 = build({ obs: 360, edge: false });
  const S30 = new Server(T30.wb, [MAIN, WEBGS]);
  const m30 = T30.wb.getSheetByName('ניטור תצפיות'), h30 = m30.getRange(4, 1, 1, m30.getLastColumn()).getValues()[0];
  for (let r = 5; r < 360; r++) m30.getRange(r, h30.indexOf('בית ספר') + 1).setValue('ש'.repeat(250));
  const a30 = S30.call(ADMIN, 'apiInit');
  const keys = Object.keys(T30.wb.cache).filter(k => /^W2_OBS_/.test(k));
  ok(keys.length > 2 && keys.every(k => Buffer.byteLength(T30.wb.cache[k]) <= 100000), 'גם הרבה תצפיות בעברית נכנסות למטמון, כל חלק מתחת ל-100KB');
  ok(!T30.wb.props.W_ERR && a30.cfg.health.every(x => x.k !== 'errs'), 'אין תקלת מטמון');
}

section('מהירות: מטמון ארוך, ובדיקה בדרייב פעם בדקה');
{
  const T5 = build({ obs: 40, edge: false });
  const S5 = new Server(T5.wb, [MAIN, WEBGS]);
  const wb = T5.wb, m5 = wb.getSheetByName('ניטור תצפיות');
  let r5 = S5.call(ADMIN, 'apiInit');
  const d0 = wb.driveCalls;
  for (let i = 0; i < 5; i++) S5.call(ADMIN, 'apiInit');
  ok(wb.driveCalls === d0, 'בטעינות חוזרות לא פונים לדרייב שוב (בתוך דקה)');
  const ttl = Object.keys(wb.cacheExp).filter(k => /^W2_OBS_/.test(k)).map(k => wb.cacheExp[k] - Date.now());
  ok(ttl.length && ttl.every(x => x > 5 * 3600000), 'התצפיות נשמרות במטמון עד 6 שעות');
  const row = r5.obs[0].r;
  wb.props.W_SELF_T = '1';   // הרישום של מש"קיות חדשות בפתיחה הראשונה כבר מאחורינו
  m5.getRange(row, 3).setValue('שם שהשתנה בגיליון');
  ok(S5.call(ADMIN, 'apiInit').obs.filter(o => o.r === row)[0].m !== 'שם שהשתנה בגיליון', 'שינוי ידני בגיליון לא נראה מיד (עד דקה)');
  wb.cacheExp['W2_DRV'] = 0;
  ok(S5.call(ADMIN, 'apiInit').obs.filter(o => o.r === row)[0].m === 'שם שהשתנה בגיליון', 'אחרי דקה — השינוי בגיליון נראה');
  ok(wb.driveCalls === d0 + 1, 'ופונים לדרייב פעם אחת');
  const sv = S5.call(ADMIN, 'apiSave', [{ f: { mashakit: T5.roster[3].name, date: r5.today } }]);
  ok(S5.call(ADMIN, 'apiInit').obs.some(o => o.r === sv.obs.r), 'כתיבה מהאתר נראית מיד');
}


section('3.27: גיבוי שנבדק, ניקוי באישור ושחזור');
{
  const T31 = build({ obs: 30, edge: false }), S31 = new Server(T31.wb, [MAIN, WEBGS]), wb = T31.wb;
  const main = wb.getSheetByName('ניטור תצפיות');
  const a = S31.call(ADMIN, 'apiInit'), daily = () => S31.call(ADMIN, 'apiAutoRun', ['wJobDaily']).result;
  ['apiBackups', 'apiBackupNow', 'apiHealth', 'apiErrClear'].forEach(f => throws(() => S31.call(OBS, f), /מנהלי המערכת/, f + ': למנהל בלבד'));
  [['apiBackupClean', [[]]], ['apiBackupCheck', ['x']], ['apiBackupRestore', ['x', 5, 'a', 'b']], ['apiSemSave', [[]]]].forEach(x => throws(() => S31.call(OBS, x[0], x[1]), /מנהלי המערכת/, x[0] + ': למנהל בלבד'));

  let r = daily();
  ok(r.backup.ok && r.backup.n === a.obs.length && wb.drive.copies.length === 1, 'הגיבוי היומי נפתח ונבדק: אותו מספר תצפיות');
  r = daily();
  ok(r.backup.skipped && wb.drive.copies.length === 1, 'בלי שינוי אין עותק מיותר');
  const mk = (i, sc) => S31.call(ADMIN, 'apiSave', [{ id: 'bk' + i + 'abcdefghijkl', f: { mashakit: T31.roster[i].name, date: a.today, observer: 'צופה', keep: 'לשימור ' + i, scores: [3, 4, 3, sc, 3, 3] } }]).obs;
  const o1 = mk(3, 5), o2 = mk(4, '-');
  r = daily();
  ok(!r.backup.skipped && r.backup.n === a.obs.length + 2 && wb.drive.copies.length === 2, 'אחרי שינוי נשמר גיבוי חדש');

  // תרגול שחזור: שתי תצפיות נעלמות מהגיליון בלי שעברו בסל המחזור
  const keepRow = main.getRange(o1.r, 1, 1, main.getLastColumn()).getValues()[0];
  [o1.r, o2.r].forEach(n => main.getRange(n, 1, 1, main.getLastColumn()).clearContent()); S31.call(ADMIN, 'apiRefresh');
  const id = S31.call(ADMIN, 'apiBackups').list[0].id, w0 = main.writes;
  let c = S31.call(ADMIN, 'apiBackupCheck', [id]);
  ok(c.missing.length === 2 && c.missing.some(x => x.m === o1.m) && c.n === a.obs.length + 2 && main.writes === w0, 'הבדיקה מוצאת בדיוק את מה שחסר, בלי לכתוב לגיליון');
  c.missing.forEach(x => S31.call(ADMIN, 'apiBackupRestore', [id, x.r, x.m, x.d]));
  const af = S31.call(ADMIN, 'apiInit'), b1 = af.obs.filter(o => o.m === o1.m && o.d === o1.d)[0];
  const now = main.getRange(b1.r, 1, 1, main.getLastColumn()).getValues()[0];
  ok(af.obs.length === a.obs.length + 2 && keepRow.every((v, i) => String(v) === String(now[i])), 'אחרי השחזור כל תא זהה למה שהיה');
  ok(S31.call(ADMIN, 'apiBackupCheck', [id]).missing.length === 0, 'ואין יותר מה לשחזר');
  throws(() => S31.call(ADMIN, 'apiBackupRestore', [id, c.missing[0].r, c.missing[0].m, c.missing[0].d]), /כבר נמצאת/, 'שחזור כפול נחסם');
  ok(S31.call(ADMIN, 'apiLog').some(x => /שוחזרה מגיבוי/.test(x.field)), 'השחזור נרשם ביומן');
  throws(() => S31.call(ADMIN, 'apiBackupCheck', ['FAKE_ID']), /לא נמצא בתיקייה/, 'אפשר לפתוח רק גיבוי מהתיקייה');

  // עותק פגום
  wb.copyHook = b => { const s = b.getSheetByName('ניטור תצפיות'); s.getRange(6, 1, 1, s.getLastColumn()).clearContent(); };
  mk(5, 2);
  const m0 = wb.mail.length;
  r = daily();
  ok(!r.backup.ok && wb.mail.slice(m0).some(m => /הגיבוי היומי נכשל/.test(m.subject)), 'עותק שלא זהה למקור: הגיבוי נחשב ככישלון והמנהל מקבל מייל');
  ok(S31.call(ADMIN, 'apiInit').cfg.health.some(x => x.k === 'backup' && x.st === 'bad') && !S31.call(OBS, 'apiInit').cfg.health.length, 'הכישלון מוצג למנהל במסך הבית, ולא לאחרים');
  ok(JSON.parse(wb.props.W_BK).ok, 'הרישום של הגיבוי התקין האחרון נשאר');
  throws(() => S31.call(ADMIN, 'apiBackupNow'), /לא עבר את הבדיקה/, '"גבה עכשיו" לא מדווח הצלחה על עותק פגום');
  wb.copyHook = null;
  S31.call(ADMIN, 'apiBackupNow');
  ok(S31.call(ADMIN, 'apiHealth').items.filter(x => x.k === 'backup')[0].st === 'ok', 'גיבוי תקין מנקה את האזהרה');

  // שמירה: 14 ימים, 12 שבועות
  wb.drive.copies.length = 0; wb.props.W_BK = '';
  const day = n => new Date(Date.UTC(2026, 11, 26) - n * 86400000).toISOString().slice(0, 10);   // 26/12/2026 שבת
  for (let i = 0; i < 200; i++) wb.drive.copies.push({ id: 'B' + i, name: wb.getName() + ' — גיבוי ' + day(i), folder: 'גיבויים — ניטור תצפיות', url: 'u' + i, made: 1000 - i, trashed: false });
  wb.drive.copies.push({ id: 'MINE', name: 'עותק שלי', folder: 'גיבויים — ניטור תצפיות', url: 'm', made: 1, trashed: false });
  const L = S31.call(ADMIN, 'apiBackups').list, kept = L.filter(x => x.keep).map(x => x.d);
  ok(L.length === 200 && kept.length === 24 && kept.slice(0, 14).join() === Array.from({ length: 14 }, (_, i) => day(i)).join() && kept[14] === day(14), 'נשמרים 14 ימים ואחד לכל שבוע ב-12 שבועות');
  ok(!L.some(x => x.id === 'MINE'), 'קובץ אחר בתיקייה לא נכנס לרשימה');
  daily();
  ok(wb.drive.copies.every(x => !x.trashed), 'שום הרצה אוטומטית לא מוחקת גיבוי');
  const cl = S31.call(ADMIN, 'apiBackupClean', [['B0', 'B150', 'MINE', 'B151']]);
  ok(cl.removed === 2 && wb.drive.copies.filter(x => x.trashed).map(x => x.id).join() === 'B150,B151', 'עוברים לאשפה רק גיבויים שאושרו ושהשרת מסמן כמיותרים');
}

section('3.27: תקלות שקטות ותקינות');
{
  const U = 'health.user@example.com';
  const T32 = build({ obs: 20, edge: false }), S32 = new Server(T32.wb, [MAIN, WEBGS]), wb = T32.wb;
  S32.call(ADMIN, 'apiInit');
  S32.call(ADMIN, 'apiAutoSet', [true]);
  ok(!S32.call(ADMIN, 'apiInit').cfg.health.length, 'כשהכל תקין אין הודעה במסך הבית');
  const lg = wb.getSheetByName('יומן שינויים'); lg.failAt = 1;
  const sv = S32.call(U, 'apiSave', [{ f: { mashakit: T32.roster[1].name, date: S32.call(U, 'apiInit').today, observer: 'צופה' } }]);
  lg.failAt = 0;
  let H = S32.call(ADMIN, 'apiHealth');
  ok(sv.ok && H.errs.length === 1 && H.errs[0].w === 'יומן שינויים', 'כישלון ברישום ליומן לא עוצר את השמירה, ומוצג למנהל');
  wb.mailFails = 'Service invoked too many times'; const d = S32.trigger('wJobDaily'); wb.mailFails = '';
  ok(JSON.parse(wb.props.W_JOB_wJobDaily).info.indexOf('גיבוי נשמר') !== -1, 'תקלה במייל לא עוצרת את הגיבוי');
  wb.mailQuota = 0; ok(S32.call(ADMIN, 'apiHealth').items.filter(x => x.k === 'mail')[0].st === 'bad', 'מכסת מיילים שנגמרה מוצגת'); wb.mailQuota = 100;
  wb.props.W_JOB_wJobWarm = JSON.stringify({ t: '2026-01-01 07:00', info: '' });
  ok(S32.call(ADMIN, 'apiHealth').items.filter(x => x.k === 'wJobWarm')[0].st === 'bad', 'הרצה שהפסיקה לרוץ מוצגת');
  H = S32.call(ADMIN, 'apiErrClear');
  ok(!H.errs.length && H.items.filter(x => x.k === 'errs')[0].st === 'ok', '"טיפלתי" מנקה את הרשימה');
}

section('3.27: נתוני אתר בגיליון במקום במאפיין אחד');
{
  const T33 = build({ obs: 5, edge: false }), wb = T33.wb, S33 = new Server(wb, [MAIN, WEBGS]);
  const old = {}; T33.roster.forEach(r => { old[r.name] = 'base'; }); old[T33.roster[0].name] = S33.call(ADMIN, 'apiInit').today;
  const T34 = build({ obs: 5, edge: false }), w4 = T34.wb, S34 = new Server(w4, [MAIN, WEBGS]);
  delete old[T34.roster[1].name];
  w4.props.W_SEEN = JSON.stringify(old);
  const mn = T34.roster.filter(r => r.manhad)[0].manhad;
  w4.props.W_MNEMAIL = JSON.stringify({ [mn]: 'old.mn@example.com' });
  const nm = S34.call(ADMIN, 'apiInit').newMash;
  ok(nm[T34.roster[0].name] && nm[T34.roster[1].name] && Object.keys(nm).length === 2, 'הרשימה הישנה עוברת לגיליון בלי לאבד תאריכים');
  ok(w4.props.W_SEEN === JSON.stringify(old), 'המאפיין הישן נשאר במקומו');
  ok(S34.call(ADMIN, 'apiManhadEmails').some(x => x.name === mn && x.email === 'old.mn@example.com'), 'מיילים ישנים נקראים גם לפני שינוי ראשון');
  S34.call(ADMIN, 'apiManhadEmailsSave', [[{ name: mn, email: 'new.mn@example.com' }]]);
  ok(S34.call(ADMIN, 'apiManhadEmails').some(x => x.name === mn && x.email === 'new.mn@example.com'), 'ואחרי שמירה נקרא הערך החדש');
  S34.call(ADMIN, 'apiManhadEmailsSave', [[]]);
  ok(S34.call(ADMIN, 'apiManhadEmails').every(x => !x.email), 'מייל שהוסר לא חוזר מהמאפיין הישן');
  // 600 שמות: פי שלושה ממה שנכנס למאפיין
  const map = w4.getSheetByName('מיפוי'), base = map.cells[(map.cells[0][0] === 'מש"קית' ? 0 : 1) + 1].slice();
  for (let i = 0; i < 600; i++) { const r = base.slice(); r[0] = 'מש"קית בדיקה עם שם ארוך ' + i; r[1] = String(7000000 + i); map.appendRow(r); }
  S34.call(ADMIN, 'apiRefresh');
  const big = S34.call(ADMIN, 'apiInit').newMash;
  ok(Object.keys(big).length === 602 && !w4.props.W_ERR, 'גם 600 שמות נשמרים');
  ok(Object.keys(w4.props).every(k => k === 'W_SEEN' || Buffer.byteLength(w4.props[k]) < 9000), 'אף מאפיין לא מתקרב למגבלה');
  ok(w4.getSheetByName('נתוני אתר').cells.filter(r => r[0] === 'seen').length === new Set(w4.getSheetByName('נתוני אתר').cells.filter(r => r[0] === 'seen').map(r => r[1])).size, 'שורה אחת לכל שם');
}

section('3.27: סמסטרים מהאתר, וסביבת ניסיון');
{
  const T35 = build({ obs: 20, edge: false }), wb = T35.wb, S35 = new Server(wb, [MAIN, WEBGS]);
  const a = S35.call(ADMIN, 'apiInit'), iso = n => { const t = a.today.split('-').map(Number); return new Date(Date.UTC(t[0], t[1] - 1, t[2] + n)).toISOString().slice(0, 10); };
  ok(a.cfg.semesters.length === 2, 'ברירת המחדל מקוד הגיליון');
  const sv = l => S35.call(ADMIN, 'apiSemSave', [l]);
  throws(() => sv([{ n: 'א', a: iso(0), b: iso(-1) }]), /אחרי ההתחלה/, 'סיום לפני התחלה');
  throws(() => sv([{ n: 'א', a: iso(0), b: iso(20) }, { n: 'ב', a: iso(20), b: iso(40) }]), /חופפים/, 'חפיפה');
  throws(() => sv([{ n: 'א', a: '2027-02-31', b: iso(400) }]), /תאריך תקין/, 'תאריך שלא קיים');
  throws(() => sv([]), /סמסטר אחד/, 'רשימה ריקה');
  sv([{ n: 'קיץ', a: iso(1), b: iso(20) }, { n: 'אביב', a: iso(-50), b: iso(0) }]);
  const b = S35.call(ADMIN, 'apiInit');
  ok(b.cfg.semesters.map(x => x[0]).join() === 'אביב,קיץ' && b.cfg.semesters[0][2][1] === +iso(0).slice(5, 7) - 1, 'הסמסטרים נשמרים לפי הסדר, באותו מבנה');
  ok(b.cfg.health.some(x => x.k === 'sem' && x.st === 'warn'), 'חודש לפני הסוף המנהל מקבל התראה');
  sv([{ n: 'עבר', a: iso(-50), b: iso(-1) }]);
  ok(S35.call(ADMIN, 'apiInit').cfg.health.some(x => x.k === 'sem' && x.st === 'bad'), 'ואחרי הסוף, אזהרה');

  const fs = require('fs'), os = require('os'), path = require('path'), f = path.join(fs.mkdtempSync(path.join(os.tmpdir(), 'nitur-')), 'WebApp.gs');
  fs.writeFileSync(f, fs.readFileSync(WEBGS, 'utf8').replace("ENV: 'prod'", "ENV: 'test'"));
  const X = new Server(wb, [MAIN, f]), m0 = wb.mail.length;
  ok(X.call(ADMIN, 'apiInit').cfg.env === 'test' && b.cfg.env === 'prod', 'הדפדפן יודע אם זו סביבת ניסיון');
  X.call('', 'apiLoginStart', ['guest.trial@example.com']);
  ok(wb.mail.length === m0 + 1 && /ניסיון/.test(wb.mail[m0].subject), 'קוד כניסה נשלח גם בניסיון, ומסומן');
  X.call('trial.user@example.com', 'apiSave', [{ f: { mashakit: T35.roster[2].name, date: iso(-3), observer: 'צופה' } }]);
  const m1 = wb.mail.length; X.call(ADMIN, 'apiAutoSet', [true]); dow(X, 4); X.trigger('wJobDaily');
  ok(wb.mail.slice(m1).length > 0 && wb.mail.slice(m1).every(m => m.to === ADMIN), 'בניסיון רק המנהל מקבל תזכורות וסיכומים');
}

/* ---------- 3.30: טעינה של מה שהשתנה בלבד ---------- */
{
  const T = build(), wb = T.wb; wb.props.W_OPEN = '1';
  const S30 = new Server(wb, [MAIN, WEBGS]), U = 'someone30@cyber.org.il';
  const join = (base, res) => { const got = {}; res.obs.forEach(o => { got[Math.floor(o.r / 50)] = 1; }); return base.obs.filter(o => { const k = Math.floor(o.r / 50); return !got[k] && res.obsH[k] === base.obsH[k]; }).concat(res.obs).sort((a, b) => a.r - b.r); };
  const eq = (a, b) => JSON.stringify(a) === JSON.stringify(b);
  const a = S30.call(U, 'apiInit');
  ok(a.obsN === a.obs.length && !a.obsPart && Object.keys(a.obsH).length > 2, 'בלי סימנים: כל התצפיות, כמו קודם');
  const b = S30.call(U, 'apiInit', [a.obsH]);
  ok(b.obsPart && b.obs.length === 0 && b.obsN === a.obsN && eq(b.obsH, a.obsH) && b.roster.length === a.roster.length, 'לא השתנה כלום: לא נשלחת אף תצפית');
  ok(JSON.stringify(b).length < JSON.stringify(a).length * 0.35, 'והתשובה קטנה: ' + JSON.stringify(b).length + ' במקום ' + JSON.stringify(a).length);
  const sv = S30.call(U, 'apiSave', [{ finish: false, f: { mashakit: T.roster.filter(r => !r.sus)[3].name, date: a.today, klass: 'ח1', observer: 'צופה' } }]);
  const c = S30.call(U, 'apiInit', [a.obsH]), full = S30.call(U, 'apiInit');
  ok(c.obs.length > 0 && c.obs.length <= 50 && c.obs.some(o => o.r === sv.obs.r) && eq(join(a, c), full.obs), 'תצפית חדשה: נשלח רק המקטע שלה, והחיבור זהה לטעינה מלאה');
  S30.call(ADMIN, 'apiSetFeedback', [a.obs[3].r, a.obs[3].m + '|' + a.obs[3].d, a.obs[3].fb === 'כן' ? 'לא' : 'כן']);
  const d = S30.call(U, 'apiInit', [full.obsH]), full2 = S30.call(U, 'apiInit');
  ok(d.obs.length <= 50 && eq(join(full, d), full2.obs), 'עדכון בתצפית קיימת');
  S30.call(U, 'apiDiscard', [sv.obs.r, sv.obs.m + '|' + sv.obs.d]);
  const e = S30.call(U, 'apiInit', [full2.obsH]), full3 = S30.call(U, 'apiInit');
  ok(full3.obsN === full2.obsN - 1 && eq(join(full2, e), full3.obs), 'מחיקה: השורה יורדת גם מהצד של הדפדפן');
  const adm = S30.call(ADMIN, 'apiInit', [full3.obsH]);
  ok(eq(join(full3, adm), S30.call(ADMIN, 'apiInit').obs) && adm.obs.length > 0, 'סימנים של משתמש אחר: מקבלים מה ששונה עבורו');
  ['x', 5, [], { 0: {} }, { __proto__: null, constructor: 1 }].forEach(h => ok(join({ obs: [], obsH: {} }, S30.call(U, 'apiInit', [h])).length === full3.obsN, 'סימנים לא תקינים: נשלח הכל'));
  ok(eq(S30.call(U, 'apiRefresh', [full3.obsH]).obsH, full3.obsH), 'רענון ידני קורא הכל מהגיליון ושולח רק הבדלים');

  /* אותו ציון בקוד הגיליון ובאתר */
  const fs = require('fs'), os = require('os'), path = require('path'), f = path.join(fs.mkdtempSync(path.join(os.tmpdir(), 'nitur-')), 'x.gs');
  fs.writeFileSync(f, "function tScores_() { const o = getObservations_(); return o.rows.map(function (r) { return [r._row, r[o.c.score]]; }); }\nfunction tRaw_() { const o = getObservations_(); return SpreadsheetApp.getActive().getSheetByName(CFG.SRC).getRange(CFG.FIRST_ROW, o.c.score + 1, 400, 1).getValues(); }");
  const X = new Server(wb, [MAIN, WEBGS, f]);
  const part = S30.call(U, 'apiSave', [{ finish: false, f: { mashakit: T.roster.filter(r => !r.sus)[5].name, date: a.today, klass: 'ח2', observer: 'צופה', scores: [5, 4, null, null, null, null] } }]);
  const site = {}; S30.call(ADMIN, 'apiRefresh').obs.forEach(o => { site[o.r] = o; });
  const sheet = X.call(ADMIN, 'tScores_');
  const bad = sheet.filter(x => { const o = site[x[0]]; return !o || (typeof x[1] === 'number' ? Math.round(x[1] * 10) / 10 : null) !== o.s; });
  ok(sheet.length > 100 && !bad.length, 'הציון בגיליונות הניתוח זהה לאתר בכל התצפיות: ' + JSON.stringify(bad.slice(0, 3)));
  ok(site[part.obs.r].s === null && sheet.some(x => x[0] === part.obs.r && x[1] === ''), 'תצפית חלקית: בלי ציון בשני המקומות');
  ok(X.call(ADMIN, 'tRaw_')[part.obs.r - 5][0] > 0, 'והגיליון עצמו לא השתנה (הנוסחה שם עדיין סופרת ריק כאפס)');
}

console.log('\n' + (fail ? '✗ ' : '✓ ') + pass + ' עברו, ' + fail + ' נכשלו');
const slow = S.calls.slice().sort((x, y) => y.ms - x.ms)[0];
console.log('הקריאה האיטית ביותר בסימולציה: ' + slow.fn + ' ' + slow.ms + 'ms');
process.exit(fail ? 1 : 0);
