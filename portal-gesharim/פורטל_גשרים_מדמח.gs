/**
 * פורטל גשרים מדמ"ח - מסמך מרכז לקישורים ולהודעות
 * ------------------------------------------------
 * התקנה (פעם אחת, כ-5 דקות):
 * 1. יוצרים Google Sheet חדש בשם "פורטל גשרים מדמ"ח - ניהול".
 * 2. תוספים (Extensions) > Apps Script. מוחקים הכל ומדביקים את הקובץ הזה. שומרים.
 * 3. בוחרים בפונקציה setup ולוחצים Run (לאשר הרשאות). נוצרות 3 לשוניות עם קישורים לדוגמה.
 * 4. Deploy > New deployment > Web app.
 *    Execute as: Me  |  Who has access: כל מי שבארגון (או Anyone with the link אם למש"קיות אין חשבון ארגוני).
 * 5. מקבלים קישור לפורטל. קישורים ייעודיים:
 *    <קישור>?role=m  -> נפתח מסונן למש"קיות
 *    <קישור>?role=n  -> נפתח מסונן למנה"דים
 *
 * תפריט 🌉 פורטל בגיליון: רק "מסך ניהול" ו"⚡ עדכון ורענון הכל". כל השאר (בקשות, דיווחים, גיבוי, ייבוא, עדכון שבועי) במסך הניהול.
 * הצעות מסמכים מהצוות: נכנסות ללשונית "בקשות" ומופיעות במסך הניהול, לשונית "📨 בקשות ודיווחים". מייל מסכם אחד בשעה.
 * בהגדרות B5 מדביקים את קישור הפורטל (משמש את "פתיחת הפורטל" ואת העדכון השבועי).
 * תחזוקה: עובדים רק בגיליון. מוסיפים שורה, בוחרים קטגוריה ומסמנים וי למי המסמך מיועד (מש"קיות / מנה"דים / שניהם).
 * שורה בלי וי היא טיוטה: נצבעת אפור ולא מופיעה בפורטל.
 * תג"ב (עמודה M): תאריך אחרון למילוי. עד התאריך המסמך מופיע בראש הפורטל ב"⏰ למילוי", עם ספירה לאחור.
 * שגרה (עמודות N-P): "כל שבוע" / "כל שבועיים", יום ושעה. הפורטל מחשב לבד את המועד הבא.
 *   בשגרה דו-שבועית ממלאים ב-M את המועד הקרוב, וממנו נספרים השבועיים. השעה (P) חלה גם על תג"ב חד-פעמי.
 * אחראי (עמודה Q): בחירה מתוך רשימת האחראים בהגדרות, עמודה F. מוצג בכרטיס בפורטל.
 * דוח הרשאות (בתפריט): מי יכול לערוך כל מסמך מפורסם, ואיפה השיתוף פתוח מדי או סגור מדי.
 * תת-קטגוריה (R): כותרת משנה בתוך הקטגוריה, למשל "שנה א'". בארכיון (S): המסמך יורד לאזור הארכיון בתחתית הפורטל.
 * דיווח על טעות: כפתור בכל כרטיס. הדיווח נכנס ללשונית "דיווחים" ונשלח אליך מייל.
 * צבע ואימוג'י לקטגוריה: בהגדרות, האימוג'י בעמודה E ליד הקטגוריה, והצבע = צבע המילוי של תא הקטגוריה בעמודה D.
 *   בלי צבע, הפורטל בוחר צבע לבד.
 * סריקה יומית של הדרייב (6:00): כל קובץ בתיקיית גשרים מדמ"ח (הגדרות B6) שעוד לא בגיליון נוסף כטיוטה,
 *   עם התיקייה שממנה הגיע (עמודה T), ונשלח אליך מייל. תיקיות שלא נסרקות: הגדרות, עמודה G.
 *   מסמך מוצע פעם אחת בלבד. הזיכרון נשמר בלשונית המוסתרת "נסרקו".
 *   ממסך הניהול: "לא לפורטל" משאיר את השורה מסומנת (עמודה U, עם תאריך וסיבה ב-V-W), כדי שאפשר יהיה להחזיר אותה.
 *   סריקה שלא הספיקה ממשיכה בריצה הבאה מהתיקייה שבה עצרה.
 * מסך ניהול (רק לך): תפריט "🔐 מסך ניהול (קישור אישי)". מיון מסמכים, כפילויות, עריכה, בקשות, דיווחים וכלים, בלי לפתוח את הגיליון.
 * פרטיות: חיפושים נמחקים אחרי 90 יום, ושמות בבקשות ובדיווחים שטופלו נמחקים אחרי 180 יום.
 * גיבוי שבועי: עותק של הגיליון כל שישי לתיקייה "פורטל גשרים - גיבויים" (נשמרים 8 אחרונים).
 * אין צורך לפרוס מחדש, אלא אם משנים את הקוד.
 */

var SHEET_LINKS = 'קישורים';
var SHEET_MSGS = 'הודעות';
var SHEET_SET = 'הגדרות';
var SHEET_REQ = 'בקשות';
var SHEET_SEEN = 'נסרקו';

// ---------------------------------------------------------------- setup
var SCAN_ROOT_DEFAULT = 'https://drive.google.com/drive/folders/1_PhnrpO-lQ4CjILZUFJ55hcRJKRyRAJK';
var SCAN_EXCLUDE_DEFAULT = ['https://drive.google.com/drive/folders/1v8vZTthz3ssTVxQLvuAFGoVBWGdm2tHl']; // פ"ע (פגישות עבודה)
var CATS = ['תוכן ושיעורים', 'אקזיט טיקט', 'זה"ת והכשרות', 'תצפיות ומשוב', 'נהלים ותפקיד', 'טפסים ושאלונים', 'כללי'];
var CAT_EMOJI = { 'תוכן ושיעורים': '📚', 'אקזיט טיקט': '🎯', 'זה"ת והכשרות': '🎓', 'תצפיות ומשוב': '👀', 'נהלים ותפקיד': '📋', 'טפסים ושאלונים': '📝', 'כללי': '📂' };

function setup(e) {
  ownerOnly_(e);
  var ss = SpreadsheetApp.getActiveSpreadsheet();
  var old = ss.getSheetByName(SHEET_LINKS);
  if (old && old.getLastRow() > 1 && !confirmWipe_()) return;
  var today = new Date();

  // ---- הגדרות (נבנה ראשון כי רשימת הקטגוריות משמשת את הדרופדאון)
  var S = ss.getSheetByName(SHEET_SET) || ss.insertSheet(SHEET_SET);
  S.clear();
  S.getRange(1, 1, 5, 2).setValues([
    ['הגדרה', 'ערך'],
    ['שם הפורטל', 'פורטל גשרים מדמ"ח'],
    ['כמה ימים מסמנים "חדש" / "עודכן"', 14],
    ['בדיקת "עודכן" מול הדרייב (TRUE/FALSE)', true],
    ['קישור לפורטל (מדביקים אחרי הפריסה)', '']
  ]);
  S.getRange(1, 4).setValue('קטגוריות (לפי סדר ההצגה בפורטל)');
  S.getRange(1, 6, 2, 1).setValues([['אחראים (לבחירה בעמודת "אחראי")'], ['אלמוג']]);
  S.getRange(2, 4, CATS.length, 1).setValues(CATS.map(function (c) { return [c]; }));
  catEmojiColumn_(S);
  styleHeader_(S, 6);
  S.setColumnWidth(1, 300); S.setColumnWidth(4, 260); S.setColumnWidth(6, 240);

  // ---- קישורים
  var L = ss.getSheetByName(SHEET_LINKS) || ss.insertSheet(SHEET_LINKS);
  L.clear();
  var lh = ['כותרת', 'קישור', 'קטגוריה', 'מש"קיות ✓', 'מנה"דים ✓', 'תיאור קצר', '📌 מוצמד', 'תאריך הוספה', 'צפיות', 'צפייה אחרונה', 'צפיות מש"קיות', 'צפיות מנה"דים', 'תג"ב (למילוי עד)', 'שגרה', 'יום', 'עד שעה', '👤 אחראי', 'תת-קטגוריה', '🗄️ בארכיון'];
  L.getRange(1, 1, 1, lh.length).setValues([lh]);
  var B = true, N = false; // B = לשניהם, N = למנה"דים בלבד
  var seed = [
    ['טבלה מרכזת - מפגשי גשרים מדמ"ח', 'https://docs.google.com/document/d/1OkfRDpvqZjV1r_i8JQdFw1n11Ml5JONHo2VqEDnr2MY', 'תוכן ושיעורים', B, 'כל המפגשים של שנה א\' ושנה ב\' במקום אחד', true],
    ['סילבוס גשרים מדמ"ח', 'https://docs.google.com/document/d/1OlvPx1g23pAObfBHZ0i51nbNaj_VrtPiaWErGIj-BKI', 'תוכן ושיעורים', B, 'מבנה התוכנית ויעדי הלמידה', false],
    ['חומרי שנה א\' - מבואות', 'https://drive.google.com/drive/folders/1WlHAZx_-brKw1LV2wvPvtZjuq8_AnJVV', 'תוכן ושיעורים', B, 'מצגות, קולאב ומסמכים למורה - כיתות ח\'', false],
    ['חומרי שנה ב\' - תכנות, סייבר, דאטה', 'https://drive.google.com/drive/folders/1bqc1NdYbhY9gC6GuCSCFBRFBIBL02Trq', 'תוכן ושיעורים', B, 'כיתות ט\'', false],
    ['דף עזר לתלמיד', 'https://docs.google.com/document/d/1hIsnbnzpL-gSOCbNXW6O73-yxndWkC4-qKhIlbXnqdY', 'תוכן ושיעורים', B, 'לחלוקה לתלמידים', false],
    ['מצגות הכנה לאקזיט טיקט', 'https://drive.google.com/drive/folders/1K0OU4iNKihActGrRhY8zPkdb0rfBaRau', 'אקזיט טיקט', B, 'מפגש הכנה של 30 דקות לכל אקזיט', true],
    ['אקזיט טיקט שנה א\'+ב\' - מחוון', 'https://docs.google.com/document/d/1bZUC3b5sO4KwLGHSzdexrWOptuU9XUyrEpWlaIyWV1A', 'אקזיט טיקט', B, 'לא להעביר לתלמידים', false],
    ['מודל פעולה תשפ"ז', 'https://docs.google.com/document/d/13shs1graH7-kudlzuON1b1Nh_r-jioNEVDScNszbOaA', 'נהלים ותפקיד', N, 'נהלי עבודה, תצפיות ומשוב', false],
    ['היערכות לתחילת למידה', 'https://docs.google.com/document/d/1_n5GKOTDSBCPMcTUshj2aXC0R6BlMEVJagx-pgMMmkQ', 'נהלים ותפקיד', B, '', false],
    ['טמפלייט זה"ת', 'https://docs.google.com/document/d/1GfaUgOgr4UzVqqvJr_zr_og-w85W3Xlh7cElMmKH27o', 'זה"ת והכשרות', N, 'מבנה קבוע להכנת זה"ת', false],
    ['ניטור תצפיות תשפ"ז', 'https://docs.google.com/spreadsheets/d/1gXpKq_dm5KVliVUBL3Hfe2hOsENDb_aHWG6toYVYCYg', 'תצפיות ומשוב', N, 'מילוי שורה אחרי כל תצפית', false],
    ['טמפלייט חוו"ד תצפית', 'https://docs.google.com/document/d/187XIHxDYmpOK_mU3l9G0WDwqCbnQ1cQm6TGyps6GdUQ', 'תצפיות ומשוב', N, '', false]
  ];
  var rows = seed.map(function (r) { return [r[0], r[1], r[2], r[3], true, r[4], r[5], today, 0, '', 0, 0, '', '', '', '', '', '', false]; });
  L.getRange(2, 1, rows.length, lh.length).setValues(rows);
  styleHeader_(L, lh.length);
  L.setColumnWidth(1, 260); L.setColumnWidth(2, 300); L.setColumnWidth(3, 150); L.setColumnWidth(6, 280);
  L.getRange('C2:C').setDataValidation(SpreadsheetApp.newDataValidation().requireValueInRange(S.getRange('D2:D40'), true).build());
  L.getRange('D2:E').insertCheckboxes();
  L.getRange('G2:G').insertCheckboxes();
  L.getRange('H2:H').setNumberFormat('dd/MM/yyyy');
  L.getRange('J2:J').setNumberFormat('dd/MM/yyyy HH:mm');
  L.getRange(1, 9, 1, 4).setBackground('#475569');
  // שורה בלי אף וי בקהל = טיוטה: נצבעת אפור ולא מופיעה בפורטל
  var draft = SpreadsheetApp.newConditionalFormatRule().whenFormulaSatisfied('=AND($A2<>"",NOT($D2),NOT($E2))')
    .setBackground('#f1f5f9').setFontColor('#94a3b8').setRanges([L.getRange('A2:S')]).build();
  var fresh = SpreadsheetApp.newConditionalFormatRule().whenFormulaSatisfied('=AND($H2<>"",TODAY()-$H2<=INDIRECT("הגדרות!B3"))')
    .setBackground('#ecfdf5').setRanges([L.getRange('A2:A')]).build();
  L.setConditionalFormatRules([draft, fresh]);
  dueColumn_(L); // אחרי הכללים הקודמים, כי הוא מוסיף עליהם
  routineColumns_(L);
  ownerColumn_(L, S);
  extraColumns_(L);

  // ---- הודעות
  var M = ss.getSheetByName(SHEET_MSGS) || ss.insertSheet(SHEET_MSGS);
  M.clear();
  var mh = ['תאריך', 'כותרת', 'תוכן', 'מש"קיות ✓', 'מנה"דים ✓', 'דחיפות', 'מוצג עד'];
  M.getRange(1, 1, 1, mh.length).setValues([mh]);
  var until = new Date(); until.setDate(until.getDate() + 14);
  M.getRange(2, 1, 1, mh.length).setValues([[today, 'ברוכים הבאים לפורטל גשרים מדמ"ח', 'כל הקישורים החשובים במקום אחד. שמרו את הקישור במועדפים 🙂', true, true, 'רגיל', until]]);
  styleHeader_(M, mh.length);
  M.setColumnWidth(2, 240); M.setColumnWidth(3, 420);
  M.getRange('D2:E').insertCheckboxes();
  dropdown_(M, 'F2:F', ['רגיל', 'חשוב', 'דחוף']);
  M.getRange('A2:A').setNumberFormat('dd/MM/yyyy');
  M.getRange('G2:G').setNumberFormat('dd/MM/yyyy');

  installTriggers_();
  installBackupTrigger_();
  installScanTrigger_();
  ensureRequests_();
  ensureIssues_();
  ensureColumns_();

  var def = ss.getSheetByName('Sheet1') || ss.getSheetByName('גיליון1');
  if (def && ss.getSheets().length > 3) ss.deleteSheet(def);
  ss.setActiveSheet(L);
  clearPortalCache_();
  try { SpreadsheetApp.getUi().alert('הפורטל מוכן. עכשיו: Deploy > New deployment > Web app.'); } catch (err) {}
}

// התקנה מחדש מוחקת הכל, ולכן דורשת אישור. מהעורך (בלי חלון אישור) היא נחסמת כשיש נתונים.
function confirmWipe_() {
  var ui;
  try { ui = SpreadsheetApp.getUi(); }
  catch (err) { throw new Error('בגיליון יש נתונים. התקנה מחדש אפשרית רק מהתפריט 🌉 פורטל בגיליון.'); }
  return ui.alert('⚠️ התקנה מחדש', 'הפעולה תמחק את כל הקישורים, ההודעות ומוני הצפיות, ותחזיר את קישורי הדוגמה.\n\nלהמשיך?', ui.ButtonSet.YES_NO) === ui.Button.YES;
}

function styleHeader_(sh, n) {
  sh.setRightToLeft(true);
  sh.getRange(1, 1, 1, n).setFontWeight('bold').setBackground('#0f766e').setFontColor('#ffffff');
  sh.setFrozenRows(1);
}
function dropdown_(sh, a1, values) {
  sh.getRange(a1).setDataValidation(SpreadsheetApp.newDataValidation().requireValueInList(values, true).build());
}

// ---------------------------------------------------------------- תאריך הוספה אוטומטי + תפריט
function installTriggers_() {
  ScriptApp.getProjectTriggers().forEach(function (t) {
    if (t.getHandlerFunction() === 'onEditInstalled') ScriptApp.deleteTrigger(t);
  });
  ScriptApp.newTrigger('onEditInstalled').forSpreadsheet(SpreadsheetApp.getActive()).onEdit().create();
}

// רץ בכל עריכה: תאריך אוטומטי, ושם המסמך נמשך מהדרייב כשמדביקים קישור בלי כותרת.
// בסוף כל עריכה מנקים את הזיכרון הזמני, כדי שהפורטל יציג את השינוי מיד.
function onEditInstalled(e) {
  var sh = e.range.getSheet(), r = e.range.getRow(), one = e.range.getNumRows() === 1 && r >= 2;
  try {
    if (sh.getName() === SHEET_LINKS) fillLinkRows_(sh, e.range);
    if (one && sh.getName() === SHEET_MSGS && e.range.getColumn() === 2 && e.value && !sh.getRange(r, 1).getValue())
      sh.getRange(r, 1).setValue(new Date());
    if (one && sh.getName() === SHEET_REQ && e.range.getColumn() === 8) {
      if (e.value === 'אושר') approveRequest_(sh, r);
      else if (e.value === 'נדחה' && !sh.getRange(r, 9).getValue()) sh.getRange(r, 9).setValue('נדחה ' + fmt_(new Date(), 'dd/MM'));
    }
  } finally { clearPortalCache_(); }
}

// עובד גם כשמדביקים הרבה קישורים בבת אחת (עד 200 שורות; שם מהדרייב לעד 30 שורות, כדי לא לחרוג מזמן הריצה)
function fillLinkRows_(sh, rg) {
  if (rg.getColumn() > 2 || rg.getLastColumn() < 2) return;
  var r0 = Math.max(rg.getRow(), 2), r1 = Math.min(rg.getLastRow(), r0 + 199);
  if (r1 < r0) return;
  var n = r1 - r0 + 1, AB = sh.getRange(r0, 1, n, 2).getValues(), HL = sh.getRange(r0, 8, n, 5).getValues(), changed = false, looked = 0;
  for (var i = 0; i < n; i++) {
    var url = String(AB[i][1] || '').trim();
    if (!url) continue;
    if (!HL[i][0]) { HL[i][0] = new Date(); changed = true; }
    [1, 3, 4].forEach(function (j) { if (HL[i][j] === '') { HL[i][j] = 0; changed = true; } }); // צפיות: סה"כ, מש"קיות, מנה"דים
    if (!AB[i][0] && looked++ < 30) {
      var name = driveName_(url);
      if (name) sh.getRange(r0 + i, 1).setValue(name);
    }
  }
  if (changed) sh.getRange(r0, 8, n, 5).setValues(HL);
}

function driveId_(url) {
  var m = String(url).match(/\/d\/([a-zA-Z0-9_-]{20,})/) || String(url).match(/folders\/([a-zA-Z0-9_-]{20,})/) || String(url).match(/[?&]id=([a-zA-Z0-9_-]{20,})/);
  return m ? m[1] : null;
}
function driveName_(url) {
  var id = driveId_(url);
  if (!id) return null;
  try { return (url.indexOf('/folders/') > -1 ? DriveApp.getFolderById(id) : DriveApp.getFileById(id)).getName(); }
  catch (err) { return null; }
}

// ---------------------------------------------------------------- ייבוא מתיקייה
function importFolder(e) {
  ownerOnly_(e);
  var ui = SpreadsheetApp.getUi();
  var r1 = ui.prompt('ייבוא מתיקייה בדרייב', 'הדביקו קישור לתיקייה:', ui.ButtonSet.OK_CANCEL);
  if (r1.getSelectedButton() !== ui.Button.OK) return;
  var S = SpreadsheetApp.getActiveSpreadsheet().getSheetByName(SHEET_SET);
  var cats = S.getRange(2, 4, Math.max(S.getLastRow() - 1, 1), 1).getValues().map(function (x) { return String(x[0]); }).filter(String);
  var r2 = ui.prompt('קטגוריה', 'לאיזו קטגוריה לשייך? (השאירו ריק ל"כללי")\n\nקיימות: ' + cats.join(' · '), ui.ButtonSet.OK_CANCEL);
  if (r2.getSelectedButton() !== ui.Button.OK) return;
  var res = importFolder_(r1.getResponseText(), r2.getResponseText());
  ui.alert(res.error || (res.added ? 'נוספו ' + res.added + ' פריטים כטיוטה (אפורים).\nכדי לפרסם: סמנו וי למש"קיות ו/או למנה"דים.' : 'לא נמצאו קבצים חדשים בתיקייה (כל הקבצים כבר בגיליון).'));
}
// Shared by the sheet menu and the admin "tools" tab. Adds the folder's files (and sub-folders as links) as drafts.
function importFolder_(folderUrl, catIn) {
  var fid = driveId_(String(folderUrl || '').trim()), folder;
  try { folder = DriveApp.getFolderById(fid); } catch (err) { return { added: 0, error: 'לא הצלחתי לפתוח את התיקייה. בדקו את הקישור וההרשאות.' }; }
  if (!headersOk_()) return { added: 0, error: 'כותרות העמודות בלשונית "קישורים" השתנו. ראו "⚡ עדכון ורענון הכל".' };
  var ss = SpreadsheetApp.getActiveSpreadsheet();
  var S = ss.getSheetByName(SHEET_SET);
  var cats = S.getRange(2, 4, Math.max(S.getLastRow() - 1, 1), 1).getValues().map(function (x) { return String(x[0]); }).filter(String);
  var cat = clean_(catIn, 80) || 'כללי';
  if (cats.indexOf(cat) < 0) S.getRange(cats.length + 2, 4).setValue(cat);

  var L = ss.getSheetByName(SHEET_LINKS);
  var have = {};
  if (L.getLastRow() > 1) L.getRange(2, 2, L.getLastRow() - 1, 1).getValues().forEach(function (x) { var id = driveId_(x[0]); if (id) have[id] = 1; });

  ensureColumns_();
  var today = new Date(), rows = [];
  var subs = folder.getFolders();
  while (subs.hasNext()) { var f = subs.next(); if (!have[f.getId()]) rows.push([clean_(f.getName(), 200), f.getUrl(), cat, false, false, 'תיקייה', false, today, 0, '', 0, 0, '', '', '', '', '', '', false]); }
  var files = folder.getFiles();
  while (files.hasNext()) {
    var x = files.next();
    if (have[x.getId()] || x.getMimeType() === MimeType.SHORTCUT) continue;
    rows.push([clean_(x.getName(), 200), x.getUrl(), cat, false, false, '', false, today, 0, '', 0, 0, '', '', '', '', '', '', false]);
  }
  if (!rows.length) return { added: 0 };
  rows.sort(function (a, b) { return String(a[0]).localeCompare(String(b[0]), 'he'); });
  L.getRange(nextLinkRow_(L), 1, rows.length, rows[0].length).setValues(rows);
  clearPortalCache_();
  return { added: rows.length };
}

// ---------------------------------------------------------------- מונה צפיות
// who = הקהל שמופיע בקישור שממנו נכנסו (?role=m / ?role=n). כניסה מהקישור הכללי נספרת רק בסה"כ.
function logClick(url, who) {
  url = String(url || '');
  var lock = LockService.getScriptLock();
  if (!lock.tryLock(10000)) return;
  try {
    var L = SpreadsheetApp.getActiveSpreadsheet().getSheetByName(SHEET_LINKS);
    var n = L.getLastRow() - 1;
    if (n < 1) return;
    var urls = L.getRange(2, 2, n, 4).getValues(), arch = L.getRange(2, 19, n, 3).getValues();
    for (var i = 0; i < n; i++) {
      if (String(urls[i][0]).trim() === url) {
        if (!(urls[i][2] === true || urls[i][3] === true) || arch[i][0] === true || arch[i][2] === true) return;
        var cell = L.getRange(i + 2, 9, 1, 4), v = cell.getValues()[0];
        v[0] = (Number(v[0]) || 0) + 1;
        v[1] = new Date();
        if (who === 'm') v[2] = (Number(v[2]) || 0) + 1;
        if (who === 'n') v[3] = (Number(v[3]) || 0) + 1;
        cell.setValues([v]);
        return;
      }
    }
  } finally { lock.releaseLock(); }
}

// ---------------------------------------------------------------- יומן חיפושים
// נקרא מהפורטל כשחיפוש נעצר: רק הטקסט, הקהל ומספר התוצאות, בלי פרטים מזהים. מסך הניהול מציג מה מחפשים ומה חסר
var SHEET_SEARCH = 'חיפושים';
function logSearch(q, who, count) {
  q = clean_(q, 60);
  if (q.replace(/^'/, '').length < 2) return;
  var lock = LockService.getScriptLock();
  if (!lock.tryLock(5000)) return;
  try {
    var ss = SpreadsheetApp.getActiveSpreadsheet(), sh = ss.getSheetByName(SHEET_SEARCH);
    if (!sh) {
      sh = ss.insertSheet(SHEET_SEARCH);
      sh.getRange(1, 1, 1, 4).setValues([['זמן', 'חיפוש', 'קהל', 'תוצאות']]);
      try { sh.hideSheet(); } catch (err) {}
    }
    var n = Math.max(0, Math.min(9999, Math.floor(Number(count) || 0)));
    sh.getRange(sh.getLastRow() + 1, 1, 1, 4).setValues([[new Date(), q, who === 'm' || who === 'n' ? who : 'all', n]]);
    if (sh.getLastRow() > 5001) sh.deleteRows(2, 1000);
  } finally { lock.releaseLock(); }
}
// סיכום ל-60 הימים האחרונים: הכי מחפשים, וחיפושים שלא מצאו כלום (כנראה חסר מסמך או מילה)
function searchSummary_(ss) {
  var sh = ss.getSheetByName(SHEET_SEARCH), out = { total: 0, top: [], zero: [] };
  if (!sh || sh.getLastRow() < 2) return out;
  var from = Date.now() - 60 * 864e5, by = {};
  sh.getRange(2, 1, sh.getLastRow() - 1, 4).getValues().forEach(function (r) {
    if (!(r[0] instanceof Date) || r[0].getTime() < from) return;
    var q = String(r[1] || '').replace(/^'/, '').trim(), k = q.toLowerCase();
    if (!k) return;
    out.total++;
    var x = by[k] || (by[k] = { q: q, n: 0, z: 0 });
    x.n++;
    if (Number(r[3]) === 0) x.z++;
  });
  var all = Object.keys(by).map(function (k) { return by[k]; });
  out.top = all.slice().sort(function (a, b) { return b.n - a.n; }).slice(0, 8).map(function (x) { return { q: x.q, n: x.n }; });
  out.zero = all.filter(function (x) { return x.z; }).sort(function (a, b) { return b.z - a.z; }).slice(0, 8).map(function (x) { return { q: x.q, n: x.z }; });
  return out;
}

// ---------------------------------------------------------------- דוח הרשאות
// לכל מסמך מפורסם: בעלים, מי יכול לערוך, ומה השיתוף הכללי. רק קורא, לא משנה כלום.
// ההמלצה: הצוות בצפייה או בתגובה בלבד, ורק מעטים עורכים. כך אין "כל אחד משנה את המקור".
var MAX_EDITORS_OK = 3;
// Shared by the sheet report and the admin "tools" tab. Only reads; never changes sharing.
function permRows_(budget) {
  var ss = SpreadsheetApp.getActiveSpreadsheet(), L = ss.getSheetByName(SHEET_LINKS);
  var n = L.getLastRow() - 1;
  if (n < 1) return { rows: [], skipped: 0 };
  var start = Date.now(), out = [], skipped = 0;
  var A = DriveApp.Access, P = DriveApp.Permission;
  var ACC = {}; ACC[A.ANYONE] = 'ציבורי'; ACC[A.ANYONE_WITH_LINK] = 'כל מי שיש לו קישור'; ACC[A.DOMAIN] = 'כל הארגון';
  ACC[A.DOMAIN_WITH_LINK] = 'בארגון, עם קישור'; ACC[A.PRIVATE] = 'פרטי (רק מי שהוזמן)';
  var PER = {}; PER[P.VIEW] = 'צפייה'; PER[P.COMMENT] = 'תגובה'; PER[P.EDIT] = 'עריכה';
  L.getRange(2, 1, n, 17).getValues().forEach(function (r) {
    var url = String(r[1] || '').trim(), id = driveId_(url);
    if (!r[0] || !id || !aud_(r[3], r[4])) return;
    if (Date.now() - start > budget) { skipped++; return; } // מגבלת הזמן של גוגל היא 6 דקות
    var row = [r[0], r[2], String(r[16] || ''), '', 0, '', '', '', url];
    try {
      var f = url.indexOf('/folders/') > -1 ? DriveApp.getFolderById(id) : DriveApp.getFileById(id);
      var owner = f.getOwner(), eds = f.getEditors().map(function (u) { return u.getEmail(); });
      var acc = f.getSharingAccess(), per = f.getSharingPermission();
      row[3] = owner ? owner.getEmail() : 'אחסון שיתופי';
      row[4] = eds.length;
      row[5] = eds.join(', ');
      row[6] = (ACC[acc] || String(acc)) + (acc === A.PRIVATE ? '' : ' · ' + (PER[per] || String(per)));
      var bad = [];
      if (acc !== A.PRIVATE && per === P.EDIT) bad.push('🔴 כל מי שיש לו קישור יכול לערוך. מומלץ לשנות לצפייה');
      if (eds.length > MAX_EDITORS_OK) bad.push('🟠 ' + eds.length + ' עורכים. כדאי לצמצם לבעלים בלבד');
      if (acc === A.PRIVATE) bad.push('🟡 פרטי: מי שלא הוזמן לא יוכל לפתוח');
      row[7] = bad.length ? bad.join(' | ') : '✅ תקין';
    } catch (err) {
      row[7] = '⚪ אין לי גישה לקובץ, או שהוא נמחק';
    }
    out.push(row);
  });
  var rank = function (t) { return ['🔴', '🟠', '🟡', '⚪', '✅'].map(function (m) { return t.indexOf(m) > -1; }).indexOf(true); };
  out.sort(function (a, b) { return rank(a[7]) - rank(b[7]) || b[4] - a[4]; });
  return { rows: out, skipped: skipped };
}

function permissionsReport(e) {
  ownerOnly_(e);
  var ss = SpreadsheetApp.getActiveSpreadsheet(), pr = permRows_(300000), out = pr.rows, skipped = pr.skipped;
  if (!out.length) { SpreadsheetApp.getUi().alert('לא נמצאו מסמכים מפורסמים מהדרייב.'); return; }
  var R = ss.getSheetByName('דוח הרשאות') || ss.insertSheet('דוח הרשאות');
  R.clear();
  R.getRange(1, 1, 1, 9).setValues([['מסמך', 'קטגוריה', 'אחראי', 'בעלים', 'עורכים', 'רשימת עורכים', 'שיתוף כללי', 'מה לבדוק', 'קישור']]);
  R.getRange(2, 1, out.length, 9).setValues(out);
  styleHeader_(R, 9);
  R.setColumnWidth(1, 260); R.setColumnWidth(6, 320); R.setColumnWidth(7, 200); R.setColumnWidth(8, 380);
  var rule = function (f, bg) { return SpreadsheetApp.newConditionalFormatRule().whenFormulaSatisfied(f).setBackground(bg).setRanges([R.getRange('A2:I')]).build(); };
  R.setConditionalFormatRules([rule('=ISNUMBER(SEARCH("🔴",$H2))', '#fee2e2'), rule('=ISNUMBER(SEARCH("עורכים",$H2))', '#ffedd5'), rule('=ISNUMBER(SEARCH("פרטי",$H2))', '#fef9c3')]);
  R.getRange(1, 11).setValue('הדוח רק קורא ולא משנה הרשאות. לתיקון: פותחים את הקישור > שיתוף.' + (skipped ? ' ⚠️ ' + skipped + ' מסמכים לא נבדקו בגלל מגבלת זמן. הריצו שוב.' : '')).setFontColor('#64748b');
  ss.setActiveSheet(R);
}

var DEAD_DAYS = 90;
function viewsReport(e) {
  ownerOnly_(e);
  var ss = SpreadsheetApp.getActiveSpreadsheet();
  var L = ss.getSheetByName(SHEET_LINKS);
  var n = L.getLastRow() - 1;
  if (n < 1) return;
  ensureColumns_();
  // רדום = מפורסם יותר מ-90 יום, ואף אחד לא פתח אותו ב-90 הימים האחרונים. מועמד לארכיון.
  var now = Date.now(), DEAD = DEAD_DAYS * 86400000;
  var v = L.getRange(2, 1, n, 19).getValues().filter(function (r) { return r[0]; })
    .map(function (r) {
      var pub = aud_(r[3], r[4]), arch = r[18] === true;
      var old = r[7] instanceof Date && now - r[7].getTime() > DEAD;
      var seenRecently = r[9] instanceof Date && now - r[9].getTime() <= DEAD;
      var st = arch ? 'בארכיון' : pub ? 'מפורסם' : 'טיוטה';
      var dead = pub && !arch && old && !seenRecently ? '💤 אף אחד לא פתח ' + DEAD_DAYS + ' יום. לשקול ארכיון' : '';
      return [r[0], r[2], Number(r[8]) || 0, Number(r[10]) || 0, Number(r[11]) || 0, r[9] || '', st, dead];
    })
    .sort(function (a, b) { return (b[7] ? 1 : 0) - (a[7] ? 1 : 0) || b[2] - a[2]; });
  if (!v.length) return;
  var R = ss.getSheetByName('דוח צפיות') || ss.insertSheet('דוח צפיות');
  R.clear();
  R.getRange(1, 1, 1, 8).setValues([['מסמך', 'קטגוריה', 'צפיות (סה"כ)', 'מש"קיות', 'מנה"דים', 'צפייה אחרונה', 'סטטוס', '💤 רדום']]);
  R.getRange(2, 1, v.length, 8).setValues(v);
  R.getRange('F2:F').setNumberFormat('dd/MM/yyyy HH:mm');
  styleHeader_(R, 8);
  R.setColumnWidth(1, 300); R.setColumnWidth(8, 300);
  R.getRange(1, 10).setValue('מש"קיות / מנה"דים = כניסות דרך הקישור הייעודי. כניסה מהקישור הכללי נספרת רק בסה"כ.').setFontColor('#64748b');
  var dead = SpreadsheetApp.newConditionalFormatRule().whenFormulaSatisfied('=$H2<>""')
    .setBackground('#ffedd5').setRanges([R.getRange('A2:H')]).build();
  var zero = SpreadsheetApp.newConditionalFormatRule().whenFormulaSatisfied('=AND($A2<>"",$C2=0,$G2="מפורסם")')
    .setBackground('#fef2f2').setRanges([R.getRange('A2:H')]).build();
  R.setConditionalFormatRules([dead, zero]);
  ss.setActiveSheet(R);
}

// פונקציות שמופעלות מהתפריט חייבות שם בלי קו תחתון בסוף (פונקציה עם _ היא פרטית ב-Apps Script)
// The sheet is only the database: everything else (requests, issues, backup, import, digest, key reset) lives in the admin screen
function onOpen(e) {
  ownerOnly_(e);
  var pending = 0, issues = 0;
  try { ensureColumns_(); pending = pendingCount_(); issues = openIssuesCount_(); } catch (err) {}
  var waiting = pending + issues;
  SpreadsheetApp.getUi().createMenu('🌉 פורטל')
    .addItem('🔐 מסך ניהול' + (waiting ? ' (' + waiting + ' מחכים)' : ''), 'showAdminLink')
    .addItem('⚡ עדכון ורענון הכל', 'updateAndScan')
    .addToUi();
}
// גיליונות שנבנו לפני שנוספו עמודות הצפיות לפי קהל (K-L), התג"ב (M) ולשונית הבקשות מקבלים אותן כאן
var SCHEMA_VER = '23';
function ensureColumns_(force) {
  var props = PropertiesService.getScriptProperties();
  if (!force && props.getProperty('schemaVer') === SCHEMA_VER) return;
  ensureColumnsRun_();
  props.setProperty('schemaVer', SCHEMA_VER);
  props.setProperty('hdr', headerPrint_());
}

// The code addresses columns by number. If someone moves or renames a column in the links sheet, writes would land in the wrong place,
// so every write checks the header row against the one recorded at the last update and stops with a clear message.
var COL_REJ_AT = 22, COL_REJ_WHY = 23, LINK_COLS = 23;
function headerPrint_() {
  var L = SpreadsheetApp.getActiveSpreadsheet().getSheetByName(SHEET_LINKS);
  if (!L) return '';
  return L.getRange(1, 1, 1, LINK_COLS).getValues()[0].map(function (h) { return String(h).trim(); }).join('|');
}
function headersOk_() {
  var want = PropertiesService.getScriptProperties().getProperty('hdr');
  return !want || want === headerPrint_();
}
function requireHeaders_() {
  if (!headersOk_()) throw new Error('כותרות העמודות בלשונית "קישורים" השתנו (עמודה הוזזה או שונתה). אם הזזת עמודה, החזר/י אותה למקום. אם רק שינית שם, הריצו "⚡ עדכון ורענון הכל".');
}
function ensureColumnsRun_() {
  var ss = SpreadsheetApp.getActiveSpreadsheet();
  ensureRequests_();
  var L = ss.getSheetByName(SHEET_LINKS);
  if (L && !L.getRange(1, 11).getValue())
    L.getRange(1, 11, 1, 2).setValues([['צפיות מש"קיות', 'צפיות מנה"דים']]).setFontWeight('bold').setFontColor('#ffffff').setBackground('#475569');
  if (L && !L.getRange(1, 13).getValue()) dueColumn_(L);
  if (L && !L.getRange(1, 14).getValue()) routineColumns_(L);
  var S = ss.getSheetByName(SHEET_SET);
  if (S && !S.getRange(1, 5).getValue()) catEmojiColumn_(S);
  if (S && !S.getRange(1, 6).getValue()) {
    S.getRange(1, 6).setValue('אחראים (לבחירה בעמודת "אחראי")').setFontWeight('bold').setBackground('#0f766e').setFontColor('#ffffff');
    if (!S.getRange(2, 6).getValue()) S.getRange(2, 6).setValue('אלמוג');
    S.setColumnWidth(6, 240);
  }
  if (L && S && !L.getRange(1, 17).getValue()) ownerColumn_(L, S);
  if (L && !L.getRange(1, 18).getValue()) extraColumns_(L);
  if (S && !S.getRange(5, 1).getValue()) S.getRange(5, 1).setValue('קישור לפורטל (מדביקים אחרי הפריסה)');
  if (S && !S.getRange(6, 1).getValue()) S.getRange(6, 1, 1, 2).setValues([['תיקיית הדרייב לסריקה יומית', SCAN_ROOT_DEFAULT]]);
  if (S && !S.getRange(1, 7).getValue()) scanExcludeColumn_(S);
  if (L && !L.getRange(1, 20).getValue())
    L.getRange(1, 20).setValue('📁 תיקייה בדרייב').setFontWeight('bold').setFontColor('#ffffff').setBackground('#475569');
  if (L && !L.getRange(1, COL_IGNORE).getValue()) {
    L.getRange(1, COL_IGNORE).setValue('🚫 לא לפורטל').setFontWeight('bold').setFontColor('#ffffff').setBackground('#475569')
      .setNote('מסמך שהוחלט לא לפרסם (ממסך הניהול). נשאר בגיליון כדי שהסריקה היומית לא תחזיר אותו.');
    L.getRange('U2:U').insertCheckboxes();
  }
  if (L && !L.getRange(1, COL_REJ_AT).getValue()) {
    L.getRange(1, COL_REJ_AT, 1, 2).setValues([['🚫 נדחה בתאריך', '🚫 סיבת דחייה']]).setFontWeight('bold').setFontColor('#ffffff').setBackground('#475569');
    L.getRange('V2:V').setNumberFormat('dd/MM/yyyy');
  }
  if (S && !S.getRange(7, 1).getValue())
    S.getRange(7, 1, 1, 2).setValues([['♿ פרטי קשר לנגישות (שם, טלפון, מייל)', '']]);
  // Column H used to list extra admin emails. Admin is now the owner only, so the column is marked unused (its contents are ignored).
  if (S && String(S.getRange(1, 8).getValue()).indexOf('מנהלים') > -1)
    S.getRange(1, 8).setValue('(לא בשימוש)').setNote('מסך הניהול פתוח רק לבעלים. מיילים כאן לא נותנים גישה.');
}

// הגדרות G: תיקיות שהסריקה היומית לא נכנסת אליהן (קישור לתיקייה בכל שורה). כולל כל מה שבתוכן.
function scanExcludeColumn_(S) {
  S.getRange(1, 7).setValue('🚫 תיקיות שלא נסרקות').setFontWeight('bold').setBackground('#0f766e').setFontColor('#ffffff');
  S.getRange(1, 7).setNote('מדביקים כאן קישור לתיקייה בדרייב, אחת בכל שורה. הסריקה היומית לא תיכנס אליה ולא לתיקיות שבתוכה.');
  S.getRange(2, 7, SCAN_EXCLUDE_DEFAULT.length, 1).setValues(SCAN_EXCLUDE_DEFAULT.map(function (u) { return [u]; }));
  S.setColumnWidth(7, 320);
}

// עמודת תג"ב: כותרת, פורמט תאריך, לוח שנה בלחיצה כפולה, ואדום כשנשארו 3 ימים או פחות
function dueColumn_(L) {
  L.getRange(1, 13).setValue('תג"ב (למילוי עד)').setFontWeight('bold').setFontColor('#ffffff').setBackground('#b91c1c');
  L.setColumnWidth(13, 130);
  L.getRange('M2:M').setNumberFormat('dd/MM/yyyy')
    .setDataValidation(SpreadsheetApp.newDataValidation().requireDate().setAllowInvalid(false).setHelpText('תאריך אחרון למילוי. לחיצה כפולה פותחת לוח שנה.').build());
  var soon = SpreadsheetApp.newConditionalFormatRule().whenFormulaSatisfied('=AND($M2<>"",$M2>=TODAY(),$M2-TODAY()<=3)')
    .setBackground('#fee2e2').setFontColor('#b91c1c').setRanges([L.getRange('M2:M')]).build();
  var past = SpreadsheetApp.newConditionalFormatRule().whenFormulaSatisfied('=AND($M2<>"",$M2<TODAY())')
    .setFontColor('#94a3b8').setRanges([L.getRange('M2:M')]).build();
  L.setConditionalFormatRules(L.getConditionalFormatRules().concat([soon, past]));
}

var DAYS = ['ראשון', 'שני', 'שלישי', 'רביעי', 'חמישי', 'שישי', 'שבת'];

// עמודות שגרה: N שגרה | O יום | P עד שעה
function routineColumns_(L) {
  L.getRange(1, 14, 1, 3).setValues([['שגרה', 'יום', 'עד שעה']]).setFontWeight('bold').setFontColor('#ffffff').setBackground('#7c3aed');
  dropdown_(L, 'N2:N', ['כל שבוע', 'כל שבועיים']);
  dropdown_(L, 'O2:O', DAYS);
  L.getRange('P2:P').setNumberFormat('HH:mm');
  L.getRange(1, 14).setNote('מסמך שממלאים שוב ושוב: בוחרים "כל שבוע" או "כל שבועיים", יום (O) ושעה (P).\n' +
    'בשגרה דו-שבועית: בעמודה M (תג"ב) ממלאים את המועד הקרוב, וממנו נספרים השבועיים.');
  L.getRange(1, 16).setNote('למשל 14:00. בלי שעה = עד סוף היום. השעה חלה גם על תג"ב חד-פעמי.');
}

// המועד הקרוב למילוי. r = שורה מלשונית הקישורים, timeText = השעה (P) כפי שהיא מוצגת בגיליון.
// שגרה: מתחילים מהתג"ב (או מתאריך ההוספה), מזיזים ליום שנבחר, ומוסיפים 7/14 יום עד שמגיעים לעתיד.
function nextDue_(r, now, timeText) {
  var tm = String(timeText || '').match(/(\d{1,2}):(\d{2})/), h = tm ? Number(tm[1]) : 23, mi = tm ? Number(tm[2]) : 59;
  var rec = String(r[13] || ''), period = rec.indexOf('שבועיים') > -1 ? 14 : rec.indexOf('שבוע') > -1 ? 7 : 0;
  var base = r[12] instanceof Date ? r[12] : null;
  if (!period && !base) return null;
  var a = base || (r[7] instanceof Date ? r[7] : new Date(now));
  var d = new Date(a.getFullYear(), a.getMonth(), a.getDate(), h, mi);
  if (period) {
    var day = DAYS.indexOf(String(r[14]).trim());
    if (day > -1) while (d.getDay() !== day) d.setDate(d.getDate() + 1);
    while (d.getTime() < now) d.setDate(d.getDate() + period);
  }
  return { at: d, time: tm ? fmt_(d, 'HH:mm') : '', rec: period === 7 ? 'כל שבוע' : period === 14 ? 'כל שבועיים' : '' };
}

// עמודת אחראי (Q): רשימה נפתחת מתוך הגדרות F. מוסיפים שם בהגדרות, והוא מופיע לבחירה.
function ownerColumn_(L, S) {
  L.getRange(1, 17).setValue('👤 אחראי').setFontWeight('bold').setFontColor('#ffffff').setBackground('#0f766e');
  L.setColumnWidth(17, 130);
  L.getRange('Q2:Q').setDataValidation(SpreadsheetApp.newDataValidation().requireValueInRange(S.getRange('F2:F40'), true).build());
}

// R תת-קטגוריה (טקסט חופשי) | S בארכיון (וי). שורה בארכיון נצבעת אפור ומחוקה בגיליון.
function extraColumns_(L) {
  L.getRange(1, 18, 1, 2).setValues([['תת-קטגוריה', '🗄️ בארכיון']]).setFontWeight('bold').setFontColor('#ffffff').setBackground('#0f766e');
  L.getRange(1, 19).setBackground('#475569');
  L.setColumnWidth(18, 150);
  L.getRange(1, 18).setNote('כותרת משנה בתוך הקטגוריה, למשל "שנה א\'" או "מפגשים 1-6". הסדר בפורטל לפי הסדר בגיליון.');
  L.getRange(1, 19).setNote('מסמך שהוחלף או כבר לא בשימוש. יורד לאזור "ארכיון" בתחתית הפורטל, ועדיין נמצא בחיפוש.');
  L.getRange('S2:S').insertCheckboxes();
  var arch = SpreadsheetApp.newConditionalFormatRule().whenFormulaSatisfied('=$S2=TRUE')
    .setFontColor('#94a3b8').setStrikethrough(true).setRanges([L.getRange('A2:A')]).build();
  L.setConditionalFormatRules(L.getConditionalFormatRules().concat([arch]));
}

// הגדרות E: אימוג'י לכל קטגוריה (ממלא ברירות מחדל לקטגוריות המוכרות). הצבע נלקח ממילוי התא בעמודה D.
function catEmojiColumn_(S) {
  S.getRange(1, 5).setValue("אימוג'י").setFontWeight('bold').setBackground('#0f766e').setFontColor('#ffffff');
  S.getRange(1, 4).setNote('צבע לקטגוריה: מסמנים את התא של הקטגוריה וצובעים אותו בכלי "צבע מילוי" (דלי הצבע). בלי צבע, הפורטל בוחר לבד.');
  S.setColumnWidth(5, 80);
  var n = Math.max(S.getLastRow() - 1, 1), names = S.getRange(2, 4, n, 1).getValues(), em = S.getRange(2, 5, n, 1).getValues();
  S.getRange(2, 5, n, 1).setValues(names.map(function (x, i) { return [em[i][0] || CAT_EMOJI[String(x[0])] || (x[0] ? '📂' : '')]; }));
  S.getRange(2, 5, n, 1).setHorizontalAlignment('center');
}

function portalUrl_() {
  return getSettings_().url || ScriptApp.getService().getUrl() || '';
}

function openPortal(e) {
  ownerOnly_(e);
  var url = portalUrl_();
  var html = url ? '<a href="' + url + '" target="_blank" style="font-family:Arial;font-size:16px">פתיחת הפורטל ↗</a>'
                 : '<p style="font-family:Arial">עדיין לא בוצעה פריסה: Deploy > New deployment > Web app</p>';
  SpreadsheetApp.getUi().showModalDialog(HtmlService.createHtmlOutput(html).setWidth(260).setHeight(80), 'פורטל');
}

// ---------------------------------------------------------------- הצעות מסמכים מהצוות
// עמודות "בקשות": תאריך | שם המציע/ה | כותרת | קישור | קטגוריה | קהל | תיאור | סטטוס | הערות מערכת | תג"ב
var MAX_SUBMITS_PER_DAY = 40;

function ensureRequests_() {
  var ss = SpreadsheetApp.getActiveSpreadsheet();
  var R = ss.getSheetByName(SHEET_REQ);
  if (R) {
    if (!R.getRange(1, 10).getValue()) {
      R.getRange(1, 10).setValue('תג"ב').setFontWeight('bold').setFontColor('#ffffff').setBackground('#b91c1c');
      R.getRange('J2:J').setNumberFormat('dd/MM/yyyy');
    }
    return R;
  }
  R = ss.insertSheet(SHEET_REQ);
  var h = ['תאריך', 'שם המציע/ה', 'כותרת', 'קישור', 'קטגוריה', 'קהל', 'תיאור', 'סטטוס', 'הערות מערכת', 'תג"ב'];
  R.getRange(1, 1, 1, h.length).setValues([h]);
  styleHeader_(R, h.length);
  R.getRange(1, 8).setBackground('#b45309');
  R.getRange(1, 10).setBackground('#b91c1c');
  R.getRange('J2:J').setNumberFormat('dd/MM/yyyy');
  R.setColumnWidth(2, 140); R.setColumnWidth(3, 240); R.setColumnWidth(4, 260); R.setColumnWidth(7, 240); R.setColumnWidth(9, 320);
  R.getRange('A2:A').setNumberFormat('dd/MM/yyyy HH:mm');
  dropdown_(R, 'H2:H', ['ממתין', 'אושר', 'נדחה']);
  var rule = function (v, bg, fg) {
    return SpreadsheetApp.newConditionalFormatRule().whenFormulaSatisfied('=$H2="' + v + '"').setBackground(bg).setFontColor(fg).setRanges([R.getRange('A2:I')]).build();
  };
  R.setConditionalFormatRules([rule('ממתין', '#fffbeb', '#000000'), rule('אושר', '#ecfdf5', '#000000'), rule('נדחה', '#f1f5f9', '#94a3b8')]);
  return R;
}

function pendingCount_() {
  var R = SpreadsheetApp.getActiveSpreadsheet().getSheetByName(SHEET_REQ);
  if (!R || R.getLastRow() < 2) return 0;
  return R.getRange(2, 8, R.getLastRow() - 1, 1).getValues().filter(function (x) { return x[0] === 'ממתין'; }).length;
}

function openRequests(e) {
  ownerOnly_(e);
  SpreadsheetApp.getActiveSpreadsheet().setActiveSheet(ensureRequests_());
}

function fmt_(d, f) { return Utilities.formatDate(d, Session.getScriptTimeZone(), f); }

// טקסט מהמשתמשים: מקצר, ומונע שהגיליון יפרש אותו כנוסחה
function clean_(v, max) {
  var t = String(v == null ? '' : v).replace(/\s+/g, ' ').trim().slice(0, max);
  return /^[=+\-@]/.test(t) ? "'" + t : t;
}

// Daily counter per sender name (lower-cased), so one person filling the form cannot use up the shared daily quota
var MAX_PER_NAME_PER_DAY = 8;
function perNameOk_(props, prefix, name) {
  var key = prefix + fmt_(new Date(), 'yyyyMMdd'), map = {};
  try { map = JSON.parse(props.getProperty(key) || '{}') || {}; } catch (err) { map = {}; }
  var k = String(name || '').replace(/^'/, '').trim().toLowerCase().slice(0, 40) || '(בלי שם)';
  if ((map[k] || 0) >= MAX_PER_NAME_PER_DAY) return false;
  map[k] = (map[k] || 0) + 1;
  var s = JSON.stringify(map);
  if (s.length < 8500) props.setProperty(key, s);
  return true;
}

// נקרא מהפורטל (google.script.run) כשמישהו מציע מסמך.
// mode 'miss' = "חסר לי מסמך": בלי קישור, עם תיאור של מה חסר. נרשם בבקשות עם "חסר:" בכותרת.
function submitDoc(f) {
  f = f || {};
  if (f.website) return { ok: true }; // שדה מוסתר: רק בוטים ממלאים אותו
  var miss = f.mode === 'miss';
  var name = clean_(f.name, 60), title = clean_(f.title, 120), desc = clean_(f.desc, 300);
  var url = miss ? '' : String(f.url || '').trim().slice(0, 500);
  if (!name || !title) return { ok: false, msg: miss ? 'חסרים שם או מה חסר.' : 'חסרים שם או כותרת.' };
  if (!miss && !/^https:\/\/[^\s]+$/.test(url)) return { ok: false, msg: 'הקישור צריך להתחיל ב-https://' };
  if (miss) title = clean_('חסר: ' + String(title).replace(/^'/, ''), 120);
  var aud = { m: 'מש"קיות', n: 'מנה"דים', all: 'שניהם' }[f.aud] || 'שניהם';
  var due = '', dm = String(f.due || '').match(/^(\d{4})-(\d{2})-(\d{2})$/);
  if (dm) {
    due = new Date(Number(dm[1]), Number(dm[2]) - 1, Number(dm[3]));
    var today = new Date(); today.setHours(0, 0, 0, 0);
    if (isNaN(due) || due < today) return { ok: false, msg: 'התג"ב כבר עבר. בחרו תאריך עתידי או השאירו ריק.' };
  }

  var lock = LockService.getScriptLock();
  if (!lock.tryLock(10000)) return { ok: false, msg: 'עומס רגעי. נסו שוב בעוד דקה.' };
  try {
    var props = PropertiesService.getScriptProperties(), key = 'sub_' + fmt_(new Date(), 'yyyyMMdd');
    var count = Number(props.getProperty(key)) || 0;
    if (count >= MAX_SUBMITS_PER_DAY) return { ok: false, msg: 'הגענו למכסת ההצעות היומית. נסו שוב מחר.' };

    var ss = SpreadsheetApp.getActiveSpreadsheet(), R = ensureRequests_();
    var S = ss.getSheetByName(SHEET_SET), cats = [];
    if (S && S.getLastRow() > 1) cats = S.getRange(2, 4, S.getLastRow() - 1, 1).getValues().map(function (x) { return String(x[0]); });
    var cat = cats.indexOf(f.cat) > -1 ? f.cat : 'כללי';

    if (url) {
      var id = driveId_(url);
      var same = function (u) { u = String(u).trim(); return !!u && (u === url || (id && driveId_(u) === id)); };
      var L = ss.getSheetByName(SHEET_LINKS);
      // Same answer whether the link is published, a draft or rejected: the form must not reveal what the sheet holds
      if (L.getLastRow() > 1 && L.getRange(2, 2, L.getLastRow() - 1, 1).getValues().some(function (r) { return same(r[0]); }))
        return { ok: true };
      if (R.getLastRow() > 1 && R.getRange(2, 4, R.getLastRow() - 1, 5).getValues().some(function (r) { return same(r[0]) && r[4] === 'ממתין'; }))
        return { ok: true };
    }
    if (!perNameOk_(props, 'subn_', name)) return { ok: false, msg: 'שלחת הרבה הצעות היום. נמשיך מחר 🙂' };

    R.getRange(R.getLastRow() + 1, 1, 1, 10).setValues([[new Date(), name, title, url, cat, aud, desc, 'ממתין', miss ? 'חסר מסמך' : '', due]]);
    props.setProperty(key, String(count + 1));
  } finally { lock.releaseLock(); }
  return { ok: true };
}

// ---------------------------------------------------------------- מייל מסכם (פעם בשעה)
// במקום מייל לכל הצעה או דיווח: מייל אחד בשעה עם כל מה שהגיע מאז המייל הקודם. כך טופס מוצף לא מציף את התיבה.
// הדומיין של כל קישור מוצג בטקסט גלוי, וקישור שאינו של גוגל מסומן באזהרה.
var MAIL_EVERY_HOURS = 1;
function installMailTrigger_() {
  var has = ScriptApp.getProjectTriggers().some(function (t) { return t.getHandlerFunction() === 'mailDigest'; });
  if (!has) ScriptApp.newTrigger('mailDigest').timeBased().everyHours(MAIL_EVERY_HOURS).create();
}
function mailDigest(e) {
  ownerOnly_(e);
  return health_('mail', mailDigestRun_);
}
function linkNote_(url) {
  var m = String(url || '').match(/^https?:\/\/([^\/?#]+)/i), host = m ? m[1].toLowerCase() : '';
  if (!host) return '';
  var google = /(^|\.)(google\.com|forms\.gle|youtube\.com|youtu\.be)$/.test(host);
  return ' <span style="color:' + (google ? '#64748b' : '#b91c1c') + '">[' + escapeHtml_(host) + (google ? '' : ' ⚠️ לא של גוגל, לבדוק לפני שפותחים') + ']</span>';
}
function mailDigestRun_() {
  var props = PropertiesService.getScriptProperties(), since = Number(props.getProperty('mailAt')) || (Date.now() - 3600000), now = Date.now();
  var ss = SpreadsheetApp.getActiveSpreadsheet(), reqs = [], iss = [];
  var R = ss.getSheetByName(SHEET_REQ), I = ss.getSheetByName(SHEET_ISSUES);
  var plain = function (s) { return escapeHtml_(String(s || '').replace(/^'/, '')); };
  if (R && R.getLastRow() > 1) R.getRange(2, 1, R.getLastRow() - 1, 9).getValues().forEach(function (r) {
    if (r[0] instanceof Date && r[0].getTime() > since) reqs.push('• <b>' + plain(r[1]) + '</b>: ' + plain(r[2]) + (r[3] ? linkNote_(r[3]) : ' <span style="color:#64748b">[בלי קישור]</span>'));
  });
  if (I && I.getLastRow() > 1) I.getRange(2, 1, I.getLastRow() - 1, 6).getValues().forEach(function (r) {
    if (r[0] instanceof Date && r[0].getTime() > since) iss.push('• <b>' + plain(r[1]) + '</b>' + (r[4] ? ' (' + plain(r[4]) + ')' : '') + ': ' + plain(r[5]));
  });
  props.setProperty('mailAt', String(now));
  cleanupCounters_(props);
  if (!reqs.length && !iss.length) return { sent: 0 };
  var me = Session.getEffectiveUser().getEmail();
  if (!me) return { sent: 0 };
  var admin = portalUrl_() ? portalUrl_() + '?admin=' : SpreadsheetApp.getActiveSpreadsheet().getUrl();
  MailApp.sendEmail({
    to: me,
    subject: '📨 פורטל גשרים: ' + (reqs.length ? reqs.length + ' הצעות' : '') + (reqs.length && iss.length ? ' ו-' : '') + (iss.length ? iss.length + ' דיווחים' : '') + ' חדשים',
    htmlBody: '<div dir="rtl" style="font-family:Arial;font-size:15px;line-height:1.7">' +
      (reqs.length ? '<p style="margin:0 0 4px;color:#0f766e"><b>📨 הצעות מסמכים</b></p>' + reqs.slice(0, 40).join('<br>') + (reqs.length > 40 ? '<br>ועוד ' + (reqs.length - 40) + '...' : '') : '') +
      (iss.length ? '<p style="margin:14px 0 4px;color:#b91c1c"><b>🛠️ דיווחים על טעויות</b></p>' + iss.slice(0, 40).join('<br>') + (iss.length > 40 ? '<br>ועוד ' + (iss.length - 40) + '...' : '') : '') +
      '<br><br>הקישורים לא לחיצים במייל הזה, בכוונה. מטפלים במסך הניהול, לשונית "📨 בקשות ודיווחים".<br>' +
      '<a href="' + escapeHtml_(admin) + '">פתיחת מסך הניהול</a></div>'
  });
  return { sent: reqs.length + iss.length };
}
// Daily counters (sub_/rep_/subn_/repn_ + yyyyMMdd) are only needed for today; old ones are removed so the property store stays small
function cleanupCounters_(props) {
  try {
    var today = fmt_(new Date(), 'yyyyMMdd');
    Object.keys(props.getProperties()).forEach(function (k) {
      var m = k.match(/^(sub|rep|subn|repn)_(\d{8})$/);
      if (m && m[2] !== today) props.deleteProperty(k);
    });
  } catch (err) {}
}

// אישור הצעה: מעביר ללשונית הקישורים ורושם הערה. לא משנה שיתוף בדרייב (רק מזהיר אם המסמך פרטי).
// שם המציע/ה נשאר רק בגיליון הבקשות ולא מתפרסם בפורטל.
function approveRequest_(R, r) {
  var v = R.getRange(r, 1, 1, 10).getValues()[0];
  if (String(v[8]).indexOf('פורסם') === 0 || !v[3]) return;
  var L = SpreadsheetApp.getActiveSpreadsheet().getSheetByName(SHEET_LINKS);
  var forM = v[5] !== 'מנה"דים', forN = v[5] !== 'מש"קיות';
  // הגיליון מחזיר את הטקסט בלי סימן ההגנה ('), אז מגינים שוב לפני ההעתקה
  var desc = clean_(String(v[6] || ''), 400);
  L.getRange(nextLinkRow_(L), 1, 1, 13).setValues([[clean_(v[2], 120), v[3], v[4] || 'כללי', forM, forN, desc, false, new Date(), 0, '', 0, 0, v[9] instanceof Date ? v[9] : '']]);

  var note = '';
  var id = driveId_(v[3]);
  if (id) {
    try {
      var item = String(v[3]).indexOf('/folders/') > -1 ? DriveApp.getFolderById(id) : DriveApp.getFileById(id);
      var acc = item.getSharingAccess();
      if (acc !== DriveApp.Access.ANYONE && acc !== DriveApp.Access.ANYONE_WITH_LINK) note = ' · ⚠️ המסמך פרטי: הצוות לא יוכל לפתוח אותו עד שישותף. השיתוף לא שונה אוטומטית';
    } catch (err) {
      note = ' · ⚠️ לא הצלחתי לבדוק את השיתוף. ודאו שהמסמך משותף לצוות';
    }
  }
  R.getRange(r, 9).setValue('פורסם ' + fmt_(new Date(), 'dd/MM') + note);
}

// מריצים פעם אחת מהעורך אחרי העדכון, כדי לאשר את הרשאת המייל
function authorize(e) {
  ownerOnly_(e);
  authorize_();
}
function authorize_() {
  MailApp.getRemainingDailyQuota();
  ensureRequests_();
  ensureIssues_();
  installBackupTrigger_();
  installScanTrigger_();
  installWarmTrigger_();
  installMailTrigger_();
  ensureColumns_(true);
}

// ---------------------------------------------------------------- סריקה יומית של הדרייב
// עוברת על כל תיקיית גשרים מדמ"ח (ותתי-התיקיות), ומוסיפה כטיוטה כל קובץ שעוד לא בגיליון.
// קיצור דרך נספר לפי הקובץ שהוא מפנה אליו. תיקיות עצמן לא נוספות.
// מסמך מוצע פעם אחת בלבד: כל מסמך שהיה פעם בגיליון נרשם בלשונית "נסרקו", ולא נוסף שוב גם אם מחקו את השורה שלו.
var SCAN_HOUR = 6, SCAN_BUDGET_MS = 300000; // גוגל מגבילה ריצה ל-6 דקות. מה שלא הספיק ייסרק בריצה הבאה
function installScanTrigger_() {
  var has = ScriptApp.getProjectTriggers().some(function (t) { return t.getHandlerFunction() === 'dailyScan'; });
  if (!has) ScriptApp.newTrigger('dailyScan').timeBased().everyDays(1).atHour(SCAN_HOUR).create();
}

function dailyScan(e) {
  ownerOnly_(e);
  return dailyScan_();
}
function dailyScan_() {
  return health_('scan', dailyScanRun_);
}
function dailyScanRun_() {
  try { purgeOld_(); } catch (err) { console.log('purge: ' + err.message); }
  var res = scanDrive_();
  console.log(res.error || ('נוספו ' + res.added.length + ' · ' + res.folders + ' תיקיות' + (res.partial ? ' · חלקי, ימשיך בריצה הבאה' : ' · הושלם')));
  if (res.added && res.added.length) notifyScan_(res);
  return res;
}

// ---------------------------------------------------------------- פרטיות: מחיקה אוטומטית
// חיפושים ישנים מ-90 יום נמחקים. בבקשות ובדיווחים שטופלו לפני יותר מ-180 יום נמחק רק השם. הבקשה עצמה נשארת.
var KEEP_SEARCH_DAYS = 90, KEEP_NAME_DAYS = 180;
function purgeOld_() {
  var ss = SpreadsheetApp.getActiveSpreadsheet(), now = Date.now(), out = { searches: 0, names: 0 };
  var sh = ss.getSheetByName(SHEET_SEARCH);
  if (sh && sh.getLastRow() > 1) {
    var v = sh.getRange(2, 1, sh.getLastRow() - 1, 1).getValues(), cut = now - KEEP_SEARCH_DAYS * 864e5, k = 0;
    while (k < v.length && v[k][0] instanceof Date && v[k][0].getTime() < cut) k++; // rows are appended in time order
    if (k) { sh.deleteRows(2, k); out.searches = k; }
  }
  var cutN = now - KEEP_NAME_DAYS * 864e5;
  [[SHEET_REQ, 2, 8, function (s) { return s && s !== 'ממתין'; }], [SHEET_ISSUES, 5, 7, function (s) { return s === 'טופל'; }]].forEach(function (x) {
    var R = ss.getSheetByName(x[0]);
    if (!R || R.getLastRow() < 2) return;
    var n = R.getLastRow() - 1, d = R.getRange(2, 1, n, 1).getValues(), nm = R.getRange(2, x[1], n, 1).getValues(), st = R.getRange(2, x[2], n, 1).getValues();
    // only the expired cells are cleared: rewriting the whole column would drop the ' that keeps other names from running as formulas
    for (var i = 0; i < n; i++) if (d[i][0] instanceof Date && d[i][0].getTime() < cutN && nm[i][0] && x[3](String(st[i][0]))) { R.getRange(i + 2, x[1]).setValue(''); out.names++; }
  });
  return out;
}

function scanNow(e) {
  ownerOnly_(e);
  var res = dailyScan_(), ui = SpreadsheetApp.getUi();
  if (res.error) { ui.alert('⚠️ ' + res.error); return; }
  ui.alert(res.added.length
    ? '✅ נוספו ' + res.added.length + ' מסמכים חדשים כטיוטה (אפורים) בלשונית "קישורים".\nכדי לפרסם: מסמנים וי למש"קיות ו/או למנה"דים.\nמסמך שלא רוצים: במסך הניהול לוחצים "🚫 לא לפורטל". הוא לא יוצע שוב.' + (res.partial ? '\n\nהסריקה לא הספיקה לעבור על הכל. השאר ייסרק בריצה הבאה.' : '')
    : '✅ אין מסמכים חדשים. כל מה שבדרייב כבר נמצא בגיליון.' + (res.partial ? '\n(הסריקה לא הספיקה לעבור על הכל.)' : ''));
}

// Only one scan at a time (the daily trigger and a manual scan could otherwise add the same rows twice).
// A flag with a time stamp, not a script lock: a lock held for 5 minutes would block views, suggestions and admin actions.
var SCAN_FLAG_MS = 7 * 60000;
function scanDrive_() {
  var props = PropertiesService.getScriptProperties(), lock = LockService.getScriptLock();
  if (!lock.tryLock(10000)) return { added: [], error: 'הגיליון עסוק כרגע. נסו שוב בעוד דקה.' };
  try {
    var running = Number(props.getProperty('scanRunning')) || 0;
    if (running && Date.now() - running < SCAN_FLAG_MS) return { added: [], error: 'סריקה אחרת רצה עכשיו. נסו שוב בעוד כמה דקות.' };
    props.setProperty('scanRunning', String(Date.now()));
  } finally { lock.releaseLock(); }
  try { return scanDriveRun_(props); } finally { props.setProperty('scanRunning', '0'); }
}
// Where a partial scan stopped: the folders still in the queue, saved in chunks (one property holds at most 9KB)
function saveScanQueue_(props, q) {
  var json = JSON.stringify(q.map(function (x) { return [x.id, x.path]; })), n = 0;
  for (var i = 0; i < json.length; i += 8000) props.setProperty('scanQ_' + n++, json.slice(i, i + 8000));
  props.setProperty('scanQ_n', String(n));
}
function loadScanQueue_(props) {
  var n = Number(props.getProperty('scanQ_n')) || 0, json = '';
  for (var i = 0; i < n; i++) json += props.getProperty('scanQ_' + i) || '';
  try { return n ? JSON.parse(json) : []; } catch (err) { return []; }
}
function scanDriveRun_(props) {
  ensureColumns_();
  if (!headersOk_()) return { added: [], error: 'כותרות העמודות בלשונית "קישורים" השתנו. הסריקה לא כתבה כלום. ראו "⚡ עדכון ורענון הכל".' };
  var ss = SpreadsheetApp.getActiveSpreadsheet(), S = ss.getSheetByName(SHEET_SET), L = ss.getSheetByName(SHEET_LINKS);
  var rootId = driveId_(S.getRange(6, 2).getValue()), root;
  try { root = DriveApp.getFolderById(rootId); } catch (err) { return { added: [], error: 'לא הצלחתי לפתוח את תיקיית הסריקה (הגדרות, B6).' }; }
  var excl = {};
  if (S.getLastRow() > 1) S.getRange(2, 7, S.getLastRow() - 1, 1).getValues().forEach(function (r) { var id = driveId_(r[0]); if (id) excl[id] = 1; });
  var seenSh = seenSheet_(ss), seen = {}, now = new Date(), seenNew = [];
  if (seenSh.getLastRow() > 1) seenSh.getRange(2, 1, seenSh.getLastRow() - 1, 1).getValues().forEach(function (r) { if (r[0]) seen[r[0]] = 1; });
  var have = {};
  if (L.getLastRow() > 1) L.getRange(2, 1, L.getLastRow() - 1, 2).getValues().forEach(function (r) {
    var id = driveId_(r[1]);
    if (!id) return;
    have[id] = 1;
    if (!seen[id]) { seen[id] = 1; seenNew.push([id, clean_(String(r[0]), 200), now, '(היה בגיליון)']); }
  });

  // Resume: a scan that ran out of time continues from the folders it did not reach, instead of starting over from the root
  var saved = loadScanQueue_(props), resumed = saved.length > 0;
  var start = Date.now(), added = [], seenFolders = {}, partial = false, folders = 0, queue = [];
  if (resumed) saved.forEach(function (x) {
    try { var f = DriveApp.getFolderById(x[0]); if (!f.isTrashed()) { queue.push({ f: f, path: x[1] }); seenFolders[x[0]] = 1; } } catch (err) {}
  });
  if (!queue.length) { queue = [{ f: root, path: '' }]; resumed = false; }
  seenFolders[root.getId()] = 1;
  while (queue.length) {
    if (Date.now() - start > SCAN_BUDGET_MS) { partial = true; break; }
    var cur = queue.shift();
    folders++;
    var subs = cur.f.getFolders();
    while (subs.hasNext()) {
      var sf = subs.next(), sid = sf.getId();
      if (excl[sid] || seenFolders[sid] || sf.isTrashed()) continue;
      seenFolders[sid] = 1;
      queue.push({ f: sf, path: (cur.path ? cur.path + ' / ' : '') + sf.getName() });
    }
    var files = cur.f.getFiles();
    while (files.hasNext()) {
      var x = files.next();
      if (x.isTrashed()) continue;
      var id = x.getId(), name = x.getName(), url = x.getUrl();
      if (x.getMimeType() === MimeType.SHORTCUT) {
        var tid = x.getTargetId(), t = null;
        try { t = tid && DriveApp.getFileById(tid); } catch (err) { t = null; } // קיצור דרך לתיקייה או לקובץ בלי גישה
        if (!t || t.isTrashed()) continue;
        id = tid; name = t.getName(); url = t.getUrl();
      }
      if (have[id] || seen[id]) continue;
      have[id] = 1; seen[id] = 1;
      seenNew.push([id, clean_(name, 200), now, cur.path || '(תיקייה ראשית)']);
      added.push([clean_(name, 200), url, '', false, false, '', false, now, 0, '', 0, 0, '', '', '', '', '', '', false, cur.path || '(תיקייה ראשית)']);
    }
  }
  if (added.length) {
    L.getRange(nextLinkRow_(L), 1, added.length, 20).setValues(added);
    clearPortalCache_();
  }
  if (seenNew.length) seenSh.getRange(seenSh.getLastRow() + 1, 1, seenNew.length, 4).setValues(seenNew);
  // the time check runs before taking the next folder, so every folder taken from the queue was scanned in full
  if (partial) saveScanQueue_(props, queue.map(function (x) { return { id: x.f.getId(), path: x.path }; }));
  else props.setProperty('scanQ_n', '0');
  props.setProperty('lastScan', fmt_(now, 'dd/MM HH:mm') + ' · ' + folders + ' תיקיות · ' + added.length + ' חדשים' + (resumed ? ' · המשך' : '') + (partial ? ' · חלקי, ימשיך' : ''));
  return { added: added, partial: partial, folders: folders, resumed: resumed };
}

// זיכרון הסריקה: כל מסמך שהוצע או היה בגיליון. מוסתרת, כדי שלא יערכו אותה בטעות
function seenSheet_(ss) {
  var sh = ss.getSheetByName(SHEET_SEEN);
  if (sh) return sh;
  sh = ss.insertSheet(SHEET_SEEN);
  sh.getRange(1, 1, 1, 4).setValues([['מזהה בדרייב', 'שם', 'נרשם', 'תיקייה']]);
  sh.hideSheet();
  return sh;
}

// השורה הפנויה הבאה בקישורים. getLastRow לא מתאים: תיבות סימון ריקות (FALSE) נספרות בו כשורות מלאות
function nextLinkRow_(L) {
  var n = L.getLastRow();
  if (n < 2) return 2;
  var v = L.getRange(2, 1, n - 1, 2).getValues();
  for (var i = v.length - 1; i >= 0; i--) if (v[i][0] !== '' || v[i][1] !== '') return i + 3;
  return 2;
}

// מוחקת שורות ריקות לגמרי (רק תיבות סימון לא מסומנות) שנמצאות בין שורות עם נתונים
function removeEmptyLinkRows_() {
  var L = SpreadsheetApp.getActiveSpreadsheet().getSheetByName(SHEET_LINKS), last = nextLinkRow_(L) - 1;
  if (last < 3) return 0;
  var v = L.getRange(2, 1, last - 1, L.getLastColumn()).getValues(), removed = 0, end = -1;
  var blank = function (row) { return row.every(function (x) { return x === '' || x === false; }); };
  for (var i = v.length - 1; i >= -1; i--) {
    if (i >= 0 && blank(v[i])) { if (end < 0) end = i; continue; }
    if (end >= 0) { L.deleteRows(i + 3, end - i); removed += end - i; end = -1; }
  }
  return removed;
}

// מסמכים שנסרקו ושהשורה שלהם נמחקה (נדחו לפני שהיה "לא לפורטל") חוזרים לגיליון מסומנים "לא לפורטל",
// כדי שיופיעו במסך הניהול ואפשר יהיה להחזיר אותם. קובץ שנמחק מהדרייב או שאין אליו גישה לא חוזר.
function restoreRejected_() {
  ensureColumns_();
  var ss = SpreadsheetApp.getActiveSpreadsheet(), L = ss.getSheetByName(SHEET_LINKS), seenSh = seenSheet_(ss);
  if (seenSh.getLastRow() < 2) return { added: 0, gone: 0, partial: false };
  var have = {}, last = nextLinkRow_(L) - 1;
  if (last >= 2) L.getRange(2, 2, last - 1, 1).getValues().forEach(function (r) { var id = driveId_(r[0]); if (id) have[id] = 1; });
  var start = Date.now(), rows = [], gone = 0, partial = false;
  seenSh.getRange(2, 1, seenSh.getLastRow() - 1, 4).getValues().forEach(function (s) {
    var id = String(s[0] || '').trim();
    if (!id || have[id] || partial) return;
    if (Date.now() - start > SCAN_BUDGET_MS) { partial = true; return; }
    var f = null;
    try { f = DriveApp.getFileById(id); if (f.isTrashed()) f = null; } catch (err) { f = null; }
    if (!f) { gone++; return; }
    have[id] = 1;
    var folder = String(s[3] || '') === '(היה בגיליון)' ? '' : String(s[3] || '');
    var r = [clean_(f.getName(), 200), f.getUrl(), '', false, false, '', false, s[2] instanceof Date ? s[2] : new Date(), 0, '', 0, 0, '', '', '', '', '', '', false, folder, true];
    rows.push(r);
  });
  if (rows.length) {
    L.getRange(nextLinkRow_(L), 1, rows.length, COL_IGNORE).setValues(rows);
    clearPortalCache_();
  }
  return { added: rows.length, gone: gone, partial: partial };
}

// ⚡ לחיצה אחת אחרי כל עדכון (מהתפריט בגיליון, מהעורך או מלשונית "כלים" במסך הניהול):
// הרשאות, טריגרים (סריקה, גיבוי, ריענון מהירות, מייל מסכם), עמודות חדשות (תאריך וסיבת דחייה), רישום כותרות, ניקוי שורות ריקות,
// החזרת הנדחים ל"לא לפורטל", מחיקה לפי מדיניות הפרטיות, סריקה ובניית נתוני הפורטל. מחזיר סיכום אחד.
function updateAndScan(e) {
  ownerOnly_(e);
  var s = updateAll_();
  try { SpreadsheetApp.getUi().alert('⚡ עדכון ורענון הכל', s.text, SpreadsheetApp.getUi().ButtonSet.OK); } catch (err) {}
  return s;
}
function updateAll_() {
  authorize_();
  var lines = [];
  lines.push('✓ הרשאות, טריגרים ועמודות עודכנו');
  lines.push('🧹 שורות ריקות שנמחקו: ' + removeEmptyLinkRows_());
  var rr = restoreRejected_();
  lines.push('↩️ הוחזרו ל"לא לפורטל": ' + rr.added + (rr.gone ? ' · לא קיימים בדרייב: ' + rr.gone : '') + (rr.partial ? ' (חלקי, להריץ שוב)' : ''));
  var pg = {};
  try { pg = purgeOld_(); } catch (err) { pg = {}; }
  lines.push('🔒 פרטיות: נמחקו ' + (pg.searches || 0) + ' חיפושים ישנים ו-' + (pg.names || 0) + ' שמות ישנים');
  var res = dailyScan_();
  lines.push(res.error ? '⚠️ ' + res.error : '🔎 סריקה: ' + res.added.length + ' חדשים' + (res.partial ? ' (תמשיך בריצה הבאה)' : ''));
  try { lines.push('⚡ נתוני הפורטל נבנו: ' + warmCache_() + ' מסמכים'); } catch (err) { lines.push('⚠️ בניית נתוני הפורטל נכשלה: ' + err.message); }
  console.log(lines.join('\n'));
  return { text: lines.join('\n'), scan: res };
}

// מייל אליך בלבד, ורק כשנמצאו מסמכים חדשים
function notifyScan_(res) {
  try {
    var me = Session.getEffectiveUser().getEmail();
    if (!me) return;
    var by = {}, order = [];
    res.added.forEach(function (r) { var k = r[19]; if (!by[k]) { by[k] = []; order.push(k); } by[k].push(r); });
    var html = order.map(function (k) {
      return '<p style="margin:14px 0 4px;color:#0f766e"><b>📁 ' + escapeHtml_(k) + '</b></p>' +
        by[k].slice(0, 30).map(function (r) { return '• <a href="' + escapeHtml_(r[1]) + '">' + escapeHtml_(String(r[0]).replace(/^'/, '')) + '</a>'; }).join('<br>') +
        (by[k].length > 30 ? '<br>ועוד ' + (by[k].length - 30) + '...' : '');
    }).join('');
    MailApp.sendEmail({
      to: me,
      subject: '🔎 פורטל גשרים: ' + res.added.length + ' מסמכים חדשים בדרייב',
      htmlBody: '<div dir="rtl" style="font-family:Arial;font-size:15px;line-height:1.6">' +
        'הסריקה היומית מצאה <b>' + res.added.length + '</b> מסמכים שעוד לא היו בפורטל. הם נוספו לגיליון כטיוטה (אפורים), ולא פורסמו.' +
        html + '<br><br>כדי לפרסם מסמך: בלשונית "קישורים" מסמנים לו וי למש"קיות ו/או למנה"דים.<br>' +
        'מסמך שלא רוצים: במסך הניהול לוחצים "🚫 לא לפורטל". הוא לא יוצע שוב.<br>' +
        '<a href="' + SpreadsheetApp.getActiveSpreadsheet().getUrl() + '">פתיחת הגיליון</a></div>'
    });
  } catch (err) {}
}

// ---------------------------------------------------------------- דיווח על טעות במסמך
// עמודות "דיווחים": תאריך | מסמך | קישור | אחראי | מדווח/ת | מה הבעיה | סטטוס
var SHEET_ISSUES = 'דיווחים';
var MAX_REPORTS_PER_DAY = 60;

function ensureIssues_() {
  var ss = SpreadsheetApp.getActiveSpreadsheet();
  var R = ss.getSheetByName(SHEET_ISSUES);
  if (R) return R;
  R = ss.insertSheet(SHEET_ISSUES);
  var h = ['תאריך', 'מסמך', 'קישור', 'אחראי', 'מדווח/ת', 'מה הבעיה', 'סטטוס'];
  R.getRange(1, 1, 1, h.length).setValues([h]);
  styleHeader_(R, h.length);
  R.getRange(1, 7).setBackground('#b45309');
  R.setColumnWidth(2, 240); R.setColumnWidth(3, 220); R.setColumnWidth(6, 380);
  R.getRange('A2:A').setNumberFormat('dd/MM/yyyy HH:mm');
  dropdown_(R, 'G2:G', ['פתוח', 'טופל']);
  var rule = function (v, bg, fg) {
    return SpreadsheetApp.newConditionalFormatRule().whenFormulaSatisfied('=$G2="' + v + '"').setBackground(bg).setFontColor(fg).setRanges([R.getRange('A2:G')]).build();
  };
  R.setConditionalFormatRules([rule('פתוח', '#fff7ed', '#000000'), rule('טופל', '#f1f5f9', '#94a3b8')]);
  return R;
}

function openIssuesCount_() {
  var R = SpreadsheetApp.getActiveSpreadsheet().getSheetByName(SHEET_ISSUES);
  if (!R || R.getLastRow() < 2) return 0;
  return R.getRange(2, 7, R.getLastRow() - 1, 1).getValues().filter(function (x) { return x[0] === 'פתוח'; }).length;
}

function openIssues(e) {
  ownerOnly_(e);
  SpreadsheetApp.getActiveSpreadsheet().setActiveSheet(ensureIssues_());
}

// נקרא מהפורטל. מקבל רק מסמך שקיים בפורטל.
function reportIssue(f) {
  f = f || {};
  if (f.website) return { ok: true };
  var msg = clean_(f.msg, 500), name = clean_(f.name, 60), url = String(f.u || '').trim();
  if (msg.length < 3) return { ok: false, msg: 'נא לכתוב בקצרה מה הבעיה.' };
  var lock = LockService.getScriptLock();
  if (!lock.tryLock(10000)) return { ok: false, msg: 'עומס רגעי. נסו שוב בעוד דקה.' };
  var title = '', owner = '';
  try {
    var props = PropertiesService.getScriptProperties(), key = 'rep_' + fmt_(new Date(), 'yyyyMMdd');
    var count = Number(props.getProperty(key)) || 0;
    if (count >= MAX_REPORTS_PER_DAY) return { ok: false, msg: 'הגענו למכסת הדיווחים היומית. נסו שוב מחר.' };
    var L = SpreadsheetApp.getActiveSpreadsheet().getSheetByName(SHEET_LINKS);
    var rows = L.getLastRow() > 1 ? L.getRange(2, 1, L.getLastRow() - 1, 17).getValues() : [];
    var hit = rows.filter(function (r) { return String(r[1]).trim() === url && (r[3] === true || r[4] === true); })[0];
    if (!hit) return { ok: false, msg: 'המסמך לא נמצא בפורטל.' };
    title = String(hit[0]); owner = String(hit[16] || '');
    if (name && !perNameOk_(props, 'repn_', name)) return { ok: false, msg: 'שלחת הרבה דיווחים היום. נמשיך מחר 🙂' };
    var R = ensureIssues_();
    R.getRange(R.getLastRow() + 1, 1, 1, 7).setValues([[new Date(), clean_(title, 200), url, owner, name, msg, 'פתוח']]);
    props.setProperty(key, String(count + 1));
  } finally { lock.releaseLock(); }
  return { ok: true }; // the hourly mail (mailDigest) reports it
}

// ---------------------------------------------------------------- גיבוי שבועי
var BACKUP_FOLDER = 'פורטל גשרים - גיבויים';
var BACKUPS_TO_KEEP = 8;

function installBackupTrigger_() {
  var has = ScriptApp.getProjectTriggers().some(function (t) { return t.getHandlerFunction() === 'weeklyBackup'; });
  if (!has) ScriptApp.newTrigger('weeklyBackup').timeBased().onWeekDay(ScriptApp.WeekDay.FRIDAY).atHour(3).create();
}

function backupNow(e) {
  ownerOnly_(e);
  var name = weeklyBackup_();
  try { SpreadsheetApp.getUi().alert('✅ נשמר גיבוי: ' + name + '\nבתיקייה "' + BACKUP_FOLDER + '" בדרייב שלך.'); } catch (err) {}
}

// עותק של הגיליון לתיקיית הגיבויים, ומחיקה (לפח) של גיבויים ישנים מעבר ל-8 האחרונים
function weeklyBackup(e) {
  ownerOnly_(e);
  return weeklyBackup_();
}
function weeklyBackup_() {
  return health_('backup', weeklyBackupRun_);
}
function weeklyBackupRun_() {
  var ss = SpreadsheetApp.getActiveSpreadsheet();
  var props = PropertiesService.getScriptProperties(), folder = null;
  try { folder = DriveApp.getFolderById(props.getProperty('backupFolder')); } catch (err) {}
  if (!folder || folder.isTrashed()) { folder = DriveApp.createFolder(BACKUP_FOLDER); props.setProperty('backupFolder', folder.getId()); }
  var name = 'גיבוי ' + ss.getName() + ' ' + fmt_(new Date(), 'yyyy-MM-dd HH:mm');
  DriveApp.getFileById(ss.getId()).makeCopy(name, folder);
  var files = [], it = folder.getFiles();
  while (it.hasNext()) { var f = it.next(); if (f.getName().indexOf('גיבוי ') === 0) files.push(f); }
  files.sort(function (a, b) { return b.getDateCreated() - a.getDateCreated(); });
  files.slice(BACKUPS_TO_KEEP).forEach(function (f) { f.setTrashed(true); });
  return name;
}

// ---------------------------------------------------------------- נתונים
function getSettings_() {
  var S = SpreadsheetApp.getActiveSpreadsheet().getSheetByName(SHEET_SET);
  var v = S ? S.getRange(2, 2, 4, 1).getValues() : [['פורטל גשרים מדמ"ח'], [14], [true], ['']];
  return {
    title: v[0][0] || 'פורטל', days: Number(v[1][0]) || 14, checkDrive: String(v[2][0]).toUpperCase() !== 'FALSE',
    url: String(v[3][0] || '').trim().replace(/\?.*$/, '')
  };
}

function aud_(m, n) {
  if (m === true && n === true) return 'all';
  if (m === true) return 'm';
  if (n === true) return 'n';
  return null; // אין וי = טיוטה
}

function fileType_(url) {
  if (/\/presentation\//.test(url)) return 'slides';
  if (/\/spreadsheets\//.test(url)) return 'sheet';
  if (/\/document\//.test(url)) return 'doc';
  if (/\/forms\/|forms\.gle/.test(url)) return 'form';
  if (/\/folders\//.test(url)) return 'folder';
  if (/drive\.google\.com\/(file|open)/.test(url)) return 'file';
  return 'link';
}

// מחזיר {url: זמן עדכון אחרון בדרייב}. קורא את כל הזיכרון הזמני בפעם אחת (במקום פנייה לכל קישור),
// ופונה לדרייב רק על מה שחסר. אם הבדיקה מתארכת, מפסיקים כדי שהדף ייטען מהר. השאר יושלם בכניסה הבאה.
var DRIVE_BUDGET_MS = 8000, DRIVE_CACHE_SEC = 21600;
function driveUpdatedAll_(urls, budget) {
  var cache = CacheService.getScriptCache(), start = Date.now();
  budget = budget || DRIVE_BUDGET_MS;
  var ids = {}, out = {}, put = {};
  urls.forEach(function (u) { var id = driveId_(u); if (id) ids[u] = id; });
  var keys = Object.keys(ids).map(function (u) { return 'u_' + ids[u]; });
  var hit = keys.length ? cache.getAll(keys) : {};
  Object.keys(ids).forEach(function (u) {
    var k = 'u_' + ids[u], v = hit[k] || put[k];
    if (!v) {
      if (Date.now() - start > budget) { out[u] = null; return; }
      var t = null;
      try { t = (u.indexOf('/folders/') > -1 ? DriveApp.getFolderById(ids[u]) : DriveApp.getFileById(ids[u])).getLastUpdated().getTime(); }
      catch (err) { t = null; }
      v = put[k] = t ? String(t) : 'x';
    }
    out[u] = v === 'x' ? null : Number(v);
  });
  if (Object.keys(put).length) cache.putAll(put, Math.floor(DRIVE_CACHE_SEC * (0.8 + 0.4 * Math.random())));
  return out;
}

// winDays: חלון "חדש/עודכן" בימים. ברירת המחדל לפי הגדרות B3 (העדכון השבועי שולח 7).
function getData_(winDays) {
  var ss = SpreadsheetApp.getActiveSpreadsheet();
  var st = getSettings_();
  var now = Date.now(), win = (winDays || st.days) * 86400000;

  var links = [];
  var L = ss.getSheetByName(SHEET_LINKS);
  if (L && L.getLastRow() > 1) {
    var times = L.getRange(2, 16, L.getLastRow() - 1, 1).getDisplayValues();
    var rows = L.getRange(2, 1, L.getLastRow() - 1, 19).getValues().map(function (r, i) { r.time = times[i][0]; return r; }).filter(function (r) {
      // רק קישורי http(s). קישור מסוג אחר (למשל javascript:) לא יוצג בפורטל
      return r[0] && /^https?:\/\//i.test(String(r[1] || '').trim()) && aud_(r[3], r[4]);
    });
    var updAll = st.checkDrive ? driveUpdatedAll_(rows.map(function (r) { return String(r[1]).trim(); })) : {};
    rows.forEach(function (r) {
      var url = String(r[1]).trim(), a = aud_(r[3], r[4]);
      var added = r[7] instanceof Date ? r[7].getTime() : null;
      var upd = updAll[url] || null;
      var isNew = added && now - added <= win, nd = r[18] === true ? null : nextDue_(r, now, r.time);
      links.push({
        t: String(r[0]), u: url, c: String(r[2] || 'כללי'), a: a, d: String(r[5] || ''),
        p: r[6] === true, type: fileType_(url),
        isNew: !!isNew, isUpd: !isNew && upd && now - upd <= win,
        when: Math.max(added || 0, upd || 0),
        due: nd ? fmt_(nd.at, 'yyyy-MM-dd') : '', dueTs: nd ? nd.at.getTime() : 0, dueT: nd ? nd.time : '', rec: nd ? nd.rec : '',
        o: String(r[16] || '').trim(), s: String(r[17] || '').trim(), x: r[18] === true, v: Number(r[8]) || 0
      });
    });
  }

  var msgs = [];
  var M = ss.getSheetByName(SHEET_MSGS);
  if (M && M.getLastRow() > 1) {
    var startToday = new Date(); startToday.setHours(0, 0, 0, 0);
    M.getRange(2, 1, M.getLastRow() - 1, 7).getValues().forEach(function (r) {
      var a = aud_(r[3], r[4]);
      if ((!r[1] && !r[2]) || !a) return;
      if (r[6] instanceof Date && r[6].getTime() < startToday.getTime()) return;
      msgs.push({
        date: r[0] instanceof Date ? Utilities.formatDate(r[0], Session.getScriptTimeZone(), 'dd/MM') : '',
        t: String(r[1] || ''), b: String(r[2] || ''), a: a,
        lvl: String(r[5]).indexOf('דחוף') > -1 ? 'urgent' : (String(r[5]).indexOf('חשוב') > -1 ? 'important' : 'normal'),
        ts: r[0] instanceof Date ? r[0].getTime() : 0
      });
    });
    var rank = { urgent: 0, important: 1, normal: 2 };
    msgs.sort(function (x, y) { return rank[x.lvl] - rank[y.lvl] || y.ts - x.ts; });
  }
  // קטגוריות לפי הסדר בהגדרות, עם אימוג'י (E) וצבע (מילוי התא ב-D. לבן = בלי צבע)
  var S = ss.getSheetByName(SHEET_SET), cats = [], cm = {};
  if (S && S.getLastRow() > 1) {
    var n = S.getLastRow() - 1, cv = S.getRange(2, 4, n, 2).getValues(), bg = S.getRange(2, 4, n, 1).getBackgrounds();
    cv.forEach(function (x, i) {
      var c = String(x[0]).trim();
      if (!c) return;
      cats.push(c);
      var col = String(bg[i][0] || '').toLowerCase();
      cm[c] = { e: catEmoji_(x[1]), c: /^#[0-9a-f]{6}$/.test(col) && col !== '#ffffff' ? col : '' };
    });
  }
  // ♿ accessibility contact from settings B7 (shown in the portal's accessibility statement)
  var a11y = S && S.getLastRow() >= 7 ? String(S.getRange(7, 2).getValue() || '').replace(/^'/, '').slice(0, 200) : '';
  return { title: st.title, days: st.days, links: links, msgs: msgs, cats: cats, cm: cm, a11y: a11y };
}

// ---------------------------------------------------------------- זיכרון זמני לנתוני הפורטל
// כל כניסה לפורטל קוראת את הגיליון. עם עשרות כניסות בבת אחת זה איטי, וגוגל מגבילה ל-30 הרצות במקביל.
// לכן הנתונים נשמרים בזיכרון ל-2 דקות, ומתנקים בכל עריכה בגיליון (או ב"רענון הפורטל" בתפריט).
// הזיכרון מוגבל ל-100KB לערך, אז הנתונים נשמרים בחלקים.
var DATA_CACHE_SEC = 21600, CACHE_CHUNK = 40000;
function portalData_() {
  var c = CacheService.getScriptCache();
  try {
    var n = Number(c.get('pd_n'));
    if (n > 0) {
      var keys = [];
      for (var i = 0; i < n; i++) keys.push('pd_' + i);
      var got = c.getAll(keys), parts = keys.map(function (k) { return got[k]; });
      if (parts.every(function (x) { return x != null; })) return JSON.parse(parts.join(''));
    }
  } catch (err) {}
  var data = getData_(), json = JSON.stringify(data), put = {}, pos = 0, k = 0;
  while (pos < json.length) {
    var end = Math.min(pos + CACHE_CHUNK, json.length);
    var code = json.charCodeAt(end - 1);
    if (end < json.length && code >= 0xD800 && code <= 0xDBFF) end--; // לא לחתוך אימוג'י באמצע
    put['pd_' + k++] = json.slice(pos, end);
    pos = end;
  }
  if (k <= 20) { put.pd_n = String(k); try { c.putAll(put, DATA_CACHE_SEC); } catch (err) {} }
  return data;
}
// Every 10 minutes: fill the Drive cache (long budget, nobody waits) and rebuild the portal data, so visitors never hit an empty cache
var WARM_MINUTES = 10;
function installWarmTrigger_() {
  var has = ScriptApp.getProjectTriggers().some(function (t) { return t.getHandlerFunction() === 'warmCache'; });
  if (!has) ScriptApp.newTrigger('warmCache').timeBased().everyMinutes(WARM_MINUTES).create();
}
function warmCache(e) {
  ownerOnly_(e);
  return health_('warm', warmCache_);
}
function warmCache_() {
  var L = SpreadsheetApp.getActiveSpreadsheet().getSheetByName(SHEET_LINKS);
  if (getSettings_().checkDrive && L && L.getLastRow() > 1) {
    var urls = L.getRange(2, 2, L.getLastRow() - 1, COL_IGNORE - 1).getValues()
      .filter(function (r) { return r[COL_IGNORE - 2] !== true && /^https?:\/\//i.test(String(r[0]).trim()); })
      .map(function (r) { return String(r[0]).trim(); });
    driveUpdatedAll_(urls, 240000);
  }
  return portalData_().links.length;
}
// Runs a scheduled job and records when it last succeeded or failed (shown in the admin overview)
function health_(name, fn) {
  var p = PropertiesService.getScriptProperties();
  try {
    var res = fn();
    if (res && res.error) p.setProperty('err_' + name, String(Date.now()) + '|' + String(res.error).slice(0, 200));
    else p.setProperty('ok_' + name, String(Date.now()));
    return res;
  } catch (err) {
    p.setProperty('err_' + name, String(Date.now()) + '|' + String(err && err.message || err).slice(0, 200));
    throw err;
  }
}
function healthSnapshot_() {
  var p = PropertiesService.getScriptProperties(), out = {};
  ['scan', 'backup', 'warm', 'mail'].forEach(function (k) {
    var e = String(p.getProperty('err_' + k) || '').split('|');
    out[k] = { ok: Number(p.getProperty('ok_' + k)) || 0, err: Number(e[0]) || 0, msg: e.slice(1).join('|') };
  });
  return out;
}
function clearPortalCache_() {
  try { CacheService.getScriptCache().remove('pd_n'); } catch (err) {}
}
function refreshPortal(e) {
  ownerOnly_(e);
  clearPortalCache_();
  SpreadsheetApp.getUi().alert('✅ הפורטל יציג את השינויים האחרונים בכניסה הבאה.\n(שינויים בגיליון מתעדכנים לבד. זה נחוץ רק אחרי שינוי צבעים.)');
}

// ---------------------------------------------------------------- טיוטת עדכון שבועי
// בונה נוסח מוכן להעתקה (וואטסאפ / מייל) של מה שחדש ועודכן ב-7 הימים האחרונים. לא שולח כלום.
function weeklyDigest(e) {
  ownerOnly_(e);
  var url = portalUrl_();
  var parts = digestTexts_().map(function (t, i) {
    return '<h3>ל' + t.name + '</h3><textarea id="t' + i + '">' + escapeHtml_(t.body) + '</textarea>' +
      '<button onclick="var x=document.getElementById(\'t' + i + '\');x.select();document.execCommand(\'copy\');this.textContent=\'הועתק ✓\'">📋 העתקה</button>';
  }).join('');
  var html = '<div dir="rtl" style="font-family:Arial">' +
    '<style>h3{margin:14px 0 6px;color:#0f766e}textarea{width:100%;height:170px;font:14px Arial;direction:rtl;box-sizing:border-box}' +
    'button{margin-top:6px;padding:6px 14px;border:0;border-radius:8px;background:#0f766e;color:#fff;cursor:pointer}</style>' +
    (url ? '' : '<p style="color:#b91c1c">טיפ: הדביקו את קישור הפורטל בלשונית הגדרות, תא B5, והוא יתווסף לנוסח.</p>') +
    parts + '<p style="color:#64748b;font-size:12px">זו טיוטה בלבד. שום דבר לא נשלח.</p></div>';
  SpreadsheetApp.getUi().showModalDialog(HtmlService.createHtmlOutput(html).setWidth(560).setHeight(560), '✉️ טיוטת עדכון שבועי');
}
// The two texts (for m and for n), shared by the sheet dialog and the admin "tools" tab
function digestTexts_() {
  var data = getData_(7), url = portalUrl_(), weekAgo = Date.now() - 7 * 86400000;
  var NAME = { m: 'מש"קיות', n: 'מנה"דים' };
  function text(who) {
    var mine = function (x) { return !x.x && (x.a === 'all' || x.a === who); };
    var links = data.links.filter(mine).filter(function (l) { return l.isNew || l.isUpd; })
      .sort(function (a, b) { return b.when - a.when; });
    var msgs = data.msgs.filter(mine).filter(function (m) { return m.ts >= weekAgo; });
    var out = ['היי צוות 👋', '', 'העדכון השבועי מפורטל גשרים מדמ"ח:'];
    if (msgs.length) {
      out.push('', '📢 הודעות:');
      msgs.forEach(function (m) { out.push((m.lvl === 'urgent' ? '🔴 ' : m.lvl === 'important' ? '🟡 ' : '• ') + m.t + (m.b ? ': ' + m.b.replace(/\n+/g, ' ') : '')); });
    }
    var todayStr = fmt_(new Date(), 'yyyy-MM-dd'), in14 = fmt_(new Date(Date.now() + 14 * 86400000), 'yyyy-MM-dd');
    var due = data.links.filter(mine).filter(function (l) { return l.due && l.due >= todayStr && l.due <= in14; })
      .sort(function (a, b) { return a.due < b.due ? -1 : 1; });
    if (due.length) {
      out.push('', '⏰ למילוי:');
      due.forEach(function (l) {
        var d = l.due.split('-');
        out.push('• ' + l.t + ' (עד ' + d[2] + '/' + d[1] + (l.dueT ? ' ' + l.dueT : '') + (l.rec ? ', ' + l.rec : '') + ')');
      });
    }
    out.push('', '📄 מסמכים:');
    if (links.length) links.forEach(function (l) { out.push((l.isNew ? '🆕 ' : '✏️ ') + l.t + (l.isNew ? '' : ' (עודכן)')); });
    else out.push('השבוע לא נוספו מסמכים חדשים.');
    if (url) out.push('', 'הכל בפורטל: ' + url + '?role=' + who);
    return { name: NAME[who], body: out.join('\n') };
  }
  return [text('m'), text('n')];
}

// ---------------------------------------------------------------- מסך ניהול (רק לך)
// כניסה: <קישור הפורטל>?admin=<מפתח>. את הקישור האישי מקבלים מהתפריט "🔐 מסך ניהול (קישור אישי)".
// הבעלים (החשבון שהסקריפט רץ בשמו) נכנס גם בלי מפתח, אם גוגל מוסרת לפורטל מי הוא. אין מנהלים נוספים.
// כל פעולה נבדקת בשרת מחדש. בלי הרשאה לא חוזר שום מידע.
var COL_IGNORE = 21; // U: 🚫 לא לפורטל. טיוטה שהוחלט לא לפרסם. נשארת בגיליון כדי שהסריקה לא תחזיר אותה.

function newAdminKey_() { return (Utilities.getUuid() + Utilities.getUuid()).replace(/-/g, '').toLowerCase(); }
function adminKey_() {
  var p = PropertiesService.getScriptProperties(), k = p.getProperty('adminKey');
  if (!k) { k = newAdminKey_(); p.setProperty('adminKey', k); }
  return k;
}
// Owner only. A list in the sheet would let anyone who can edit the sheet make themselves admin.
function adminEmails_() {
  var out = [];
  try { out.push(String(Session.getEffectiveUser().getEmail() || '')); } catch (err) {}
  return out.map(function (e) { return e.trim().toLowerCase(); }).filter(function (e) { return /^[^@\s]+@[^@\s]+$/.test(e); });
}
// Blocks anonymous calls through google.script.run: every top-level function without a trailing _ is callable from the public portal.
// Allowed: a real installed trigger, the sheet's own menu/dialog (getUi works only there), or the owner (editor run).
function ownerOnly_(e) {
  if (e && e.triggerUid) {
    var id = String(e.triggerUid);
    try { if (ScriptApp.getProjectTriggers().some(function (t) { return String(t.getUniqueId()) === id; })) return; } catch (err) {}
  }
  try { SpreadsheetApp.getUi(); return; } catch (err) {}
  var a = '', f = '';
  try { a = String(Session.getActiveUser().getEmail() || '').toLowerCase(); f = String(Session.getEffectiveUser().getEmail() || '').toLowerCase(); } catch (err) {}
  if (a && a === f) return;
  throw new Error('הפעולה זמינה רק מתוך הגיליון');
}
function catEmoji_(v) { return String(v || '').replace(/[<>"'&`\\]/g, '').trim().slice(0, 8); }
function viewerIsAdmin_() {
  var me = '';
  try { me = String(Session.getActiveUser().getEmail() || '').trim().toLowerCase(); } catch (err) {}
  return !!me && adminEmails_().indexOf(me) > -1;
}
function safeEq_(a, b) {
  if (a.length !== b.length) return false;
  var d = 0;
  for (var i = 0; i < a.length; i++) d |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return d === 0;
}
// המפתח: 64 תווים אקראיים (256 ביט). אי אפשר לנחש אותו, ולכן אין צורך בנעילה (נעילה רק הייתה מאפשרת לזר לחסום אותך).
function isAdmin_(key) {
  if (viewerIsAdmin_()) return true;
  if (typeof key === 'string' && /^t[a-f0-9]{48}$/.test(key)) return tokenOk_(key);
  if (typeof key !== 'string' || !/^[a-f0-9]{64}$/.test(key)) return false;
  var stored = PropertiesService.getScriptProperties().getProperty('adminKey');
  return !!stored && safeEq_(stored, key);
}
function guard_(key) { if (!isAdmin_(key)) throw new Error('אין גישה'); }

// Login token: the personal link (with the key) is used once; the page swaps it for a token kept on this device and removes the key from the address bar.
// A token lasts TOKEN_DAYS from its last use, "logout" revokes it at once, and replacing the key revokes all tokens.
var TOKEN_DAYS = 7, MAX_TOKENS = 12;
function tokenOk_(tok) {
  var p = PropertiesService.getScriptProperties(), exp = Number(p.getProperty('tk_' + tok.slice(1))) || 0;
  if (exp < Date.now()) return false;
  if (exp - Date.now() < (TOKEN_DAYS - 1) * 864e5) p.setProperty('tk_' + tok.slice(1), String(Date.now() + TOKEN_DAYS * 864e5)); // sliding, at most one write a day
  return true;
}
function adminLogin(key) {
  if (typeof key !== 'string' || !/^[a-f0-9]{64}$/.test(key) || !isAdmin_(key)) throw new Error('אין גישה');
  var p = PropertiesService.getScriptProperties(), now = Date.now();
  var all = p.getProperties(), toks = Object.keys(all).filter(function (k) { return /^tk_/.test(k); })
    .sort(function (a, b) { return Number(all[a]) - Number(all[b]); });
  toks.forEach(function (k, i) { if (Number(all[k]) < now || i < toks.length - MAX_TOKENS + 1) p.deleteProperty(k); });
  var tok = (Utilities.getUuid() + Utilities.getUuid()).replace(/-/g, '').toLowerCase().slice(0, 48);
  p.setProperty('tk_' + tok, String(now + TOKEN_DAYS * 864e5));
  return 't' + tok;
}
function adminLogout(tok) {
  if (typeof tok === 'string' && /^t[a-f0-9]{48}$/.test(tok)) PropertiesService.getScriptProperties().deleteProperty('tk_' + tok.slice(1));
  return true;
}
function dropTokens_() {
  var p = PropertiesService.getScriptProperties();
  Object.keys(p.getProperties()).forEach(function (k) { if (/^tk_/.test(k)) p.deleteProperty(k); });
}

// מהתפריט בגיליון בלבד. בפורטל אין חלון כזה, ולכן אי אפשר לחלץ ממנו את המפתח.
function showAdminLink(e) {
  ownerOnly_(e);
  var ui = SpreadsheetApp.getUi();
  var base = portalUrl_();
  if (!base) { ui.alert('קודם צריך לפרוס את הפורטל: Deploy > New deployment > Web app.'); return; }
  var link = base + '?admin=' + adminKey_();
  var html = '<div dir="rtl" style="font-family:Arial;font-size:14px;line-height:1.6">' +
    '<p style="margin:0 0 8px">זה הקישור האישי שלך למסך הניהול. <b>לא לשתף אותו.</b> מי שמחזיק אותו יכול לפרסם ולהסתיר מסמכים.</p>' +
    '<input id="l" readonly value="' + escapeHtml_(link) + '" style="width:100%;direction:ltr;font:12px monospace;padding:6px;box-sizing:border-box">' +
    '<p style="margin:10px 0 0"><button onclick="var x=document.getElementById(\'l\');x.select();document.execCommand(\'copy\');this.textContent=\'הועתק ✓\'" ' +
    'style="padding:7px 14px;border:0;border-radius:8px;background:#0f766e;color:#fff;cursor:pointer">📋 העתקה</button> ' +
    '<a href="' + escapeHtml_(link) + '" target="_blank" style="margin-inline-start:10px">פתיחה ↗</a></p>' +
    '<p style="color:#64748b;font-size:12px;margin-top:12px">💡 שמרו אותו במועדפים בדפדפן. אם הקישור דלף: בתפריט "🔑 החלפת מפתח למסך הניהול", והקישור הישן מפסיק לעבוד מיד.</p></div>';
  ui.showModalDialog(HtmlService.createHtmlOutput(html).setWidth(520).setHeight(250), '🔐 מסך הניהול');
}
function resetAdminKey(e) {
  ownerOnly_(e);
  var ui = SpreadsheetApp.getUi();
  if (ui.alert('להחליף את המפתח?', 'הקישור הקודם למסך הניהול יפסיק לעבוד מיד, וכל המכשירים המחוברים יתנתקו.', ui.ButtonSet.YES_NO) !== ui.Button.YES) return;
  PropertiesService.getScriptProperties().setProperty('adminKey', newAdminKey_());
  dropTokens_();
  showAdminLink();
}

// כל מה שמסך הניהול צריך, בקריאה אחת
function adminData(key) {
  guard_(key);
  ensureColumns_();
  return adminSnapshot_();
}
function adminSnapshot_() {
  var ss = SpreadsheetApp.getActiveSpreadsheet(), L = ss.getSheetByName(SHEET_LINKS), S = ss.getSheetByName(SHEET_SET);
  var st = getSettings_(), items = [];
  var n = L && L.getLastRow() > 1 ? L.getRange(2, 1, L.getLastRow() - 1, LINK_COLS).getValues() : [];
  var times = n.length ? L.getRange(2, 16, n.length, 1).getDisplayValues() : [];
  var urls = [];
  n.forEach(function (r) { var u = String(r[1] || '').trim(); if (r[20] !== true && /^https?:\/\//i.test(u)) urls.push(u); });
  var upd = {};
  if (st.checkDrive) { try { upd = driveUpdatedAll_(urls); } catch (err) { upd = {}; } }
  var ts = function (v) { return v instanceof Date ? v.getTime() : 0; };
  n.forEach(function (r, i) {
    var u = String(r[1] || '').trim();
    if (!r[0] && !u) return;
    items.push({
      r: i + 2, t: String(r[0] || ''), u: u, ok: /^https?:\/\//i.test(u), id: driveId_(u) || '', type: fileType_(u),
      c: String(r[2] || '').trim(), m: r[3] === true, n: r[4] === true, d: String(r[5] || ''), p: r[6] === true,
      add: ts(r[7]), v: Number(r[8]) || 0, lv: ts(r[9]), vm: Number(r[10]) || 0, vn: Number(r[11]) || 0,
      due: r[12] instanceof Date ? fmt_(r[12], 'yyyy-MM-dd') : '', rec: String(r[13] || ''), day: String(r[14] || ''), time: String((times[i] || [''])[0] || ''),
      o: String(r[16] || '').trim(), s: String(r[17] || '').trim(), x: r[18] === true, f: String(r[19] || ''), ig: r[20] === true,
      rj: r[20] === true ? ts(r[21]) : 0, why: r[20] === true ? String(r[22] || '') : '',
      upd: upd[u] || 0, sg: r[3] === true || r[4] === true ? null : reviewSg_(r[19], r[0])
    });
  });
  var cats = [], cm = {}, owners = [];
  if (S && S.getLastRow() > 1) {
    var k = S.getLastRow() - 1, cv = S.getRange(2, 4, k, 3).getValues(), bg = S.getRange(2, 4, k, 1).getBackgrounds();
    cv.forEach(function (x, i) {
      var c = String(x[0]).trim(), o = String(x[2]).trim();
      if (o) owners.push(o);
      if (!c) return;
      cats.push(c);
      var col = String(bg[i][0] || '').toLowerCase();
      cm[c] = { e: catEmoji_(x[1]), c: /^#[0-9a-f]{6}$/.test(col) && col !== '#ffffff' ? col : '' };
    });
  }
  var props = PropertiesService.getScriptProperties(), dupOk = [];
  try { dupOk = JSON.parse(props.getProperty('dupOk') || '[]') || []; } catch (err) { dupOk = []; }
  var gid = function (name) { try { var sh = ss.getSheetByName(name); return sh ? Number(sh.getSheetId()) || 0 : 0; } catch (err) { return 0; } };
  var pend = 0, iss = 0;
  try { pend = pendingCount_(); } catch (err) {}
  try { iss = openIssuesCount_(); } catch (err) {}
  var rq = { reqs: [], iss: [] };
  try { rq = inboxSnapshot_(ss); } catch (err) {}
  return {
    title: st.title, items: items, cats: cats, cm: cm, owners: owners, dupOk: dupOk,
    lastScan: props.getProperty('lastScan') || '', pending: pend, issues: iss, reqs: rq.reqs, iss: rq.iss,
    sheet: ss.getUrl(), gid: { links: gid(SHEET_LINKS), req: gid(SHEET_REQ), iss: gid(SHEET_ISSUES) },
    portal: portalUrl_(), now: Date.now(), searches: searchSummary_(ss), health: healthSnapshot_(),
    hdrOk: headersOk_(), ver: APP_VER, scanQ: Number(props.getProperty('scanQ_n')) > 0
  };
}
var APP_VER = 'v17 · גל 2';

// Requests and issues for the admin "inbox" tab: everything open, plus what was handled in the last 30 days
function inboxSnapshot_(ss) {
  var out = { reqs: [], iss: [] }, from = Date.now() - 30 * 864e5;
  var ts = function (v) { return v instanceof Date ? v.getTime() : 0; };
  var R = ss.getSheetByName(SHEET_REQ);
  if (R && R.getLastRow() > 1) R.getRange(2, 1, R.getLastRow() - 1, 10).getValues().forEach(function (v, i) {
    var st = String(v[7] || '');
    if (st !== 'ממתין' && ts(v[0]) < from) return;
    out.reqs.push({ r: i + 2, at: ts(v[0]), name: String(v[1] || ''), t: String(v[2] || ''), u: String(v[3] || ''), c: String(v[4] || ''), a: String(v[5] || ''),
      d: String(v[6] || ''), st: st, note: String(v[8] || ''), due: v[9] instanceof Date ? fmt_(v[9], 'yyyy-MM-dd') : '', miss: !v[3] });
  });
  var I = ss.getSheetByName(SHEET_ISSUES);
  if (I && I.getLastRow() > 1) I.getRange(2, 1, I.getLastRow() - 1, 7).getValues().forEach(function (v, i) {
    var st = String(v[6] || '');
    if (st !== 'פתוח' && ts(v[0]) < from) return;
    out.iss.push({ r: i + 2, at: ts(v[0]), t: String(v[1] || ''), u: String(v[2] || ''), o: String(v[3] || ''), name: String(v[4] || ''), msg: String(v[5] || ''), st: st });
  });
  out.reqs.reverse(); out.iss.reverse(); // newest first
  return out;
}

// פעולות מהמסך. כל פעולה מזהה את השורה לפי מספר השורה והקישור יחד, כדי לא לכתוב לשורה הלא נכונה אם הגיליון זז בינתיים.
// הגיליון נקרא פעם אחת, הפעולות מחושבות בזיכרון, ונכתבים רק התאים שהשתנו: רצף של שורות סמוכות באותה עמודה נכתב בפנייה אחת.
// (50 פרסומים: כ-10 פניות לגיליון במקום 358.) תאים שלא השתנו, כמו צפיות וטקסט מוגן, לא נכתבים.
function adminApply(key, ops) {
  guard_(key);
  if (!Array.isArray(ops) || !ops.length || ops.length > 300) throw new Error('בקשה לא תקינה');
  requireHeaders_();
  var lock = LockService.getScriptLock();
  if (!lock.tryLock(20000)) throw new Error('הגיליון עסוק כרגע. נסו שוב בעוד רגע.');
  var res = { done: 0, miss: 0 };
  try {
    var L = SpreadsheetApp.getActiveSpreadsheet().getSheetByName(SHEET_LINKS), n = L.getLastRow() - 1;
    var V = n > 0 ? L.getRange(2, 1, n, LINK_COLS).getValues() : [];
    var B = V.map(function (r) { return String(r[1]).trim(); }), changes = {};
    ops.forEach(function (op) {
      var row = adminRow_(B, op && op.r, op && op.u);
      if (!row) { res.miss++; return; }
      var cur = V[row - 2].slice(), pend = {};
      var ctx = {
        get: function (col) { return col in pend ? pend[col] : cur[col - 1]; },
        set: function (col, v) { pend[col] = v; }
      };
      if (!adminOp_(ctx, op)) { res.miss++; return; } // an op that fails half-way writes nothing
      Object.keys(pend).forEach(function (col) {
        if (pend[col] === cur[col - 1]) return; // same value: no write
        V[row - 2][col - 1] = pend[col]; (changes[col] = changes[col] || {})[row] = pend[col];
      });
      res.done++;
    });
    flushChanges_(L, changes);
  } finally { lock.releaseLock(); }
  clearPortalCache_();
  var snap = adminSnapshot_();
  snap.res = res;
  return snap;
}
// changes: {col: {row: value}}. Each run of consecutive rows in a column becomes one setValues call.
function flushChanges_(L, changes) {
  var calls = 0;
  Object.keys(changes).forEach(function (col) {
    var rows = Object.keys(changes[col]).map(Number).sort(function (a, b) { return a - b; });
    for (var i = 0; i < rows.length;) {
      var j = i;
      while (j + 1 < rows.length && rows[j + 1] === rows[j] + 1) j++;
      var vals = rows.slice(i, j + 1).map(function (r) { return [changes[col][r]]; });
      L.getRange(rows[i], Number(col), vals.length, 1).setValues(vals);
      calls++;
      i = j + 1;
    }
  });
  return calls;
}
// הצעה לפי כללי המיון (REVIEW_RULES_): המלצה, קטגוריה, תת-קטגוריה וקהל. def = רק כלל ברירת המחדל התאים
function reviewSg_(folder, title) {
  var x = reviewSuggest_(folder, title);
  if (!x) return null;
  return { rec: x.rec, c: x.cat, s: x.sub, a: x.aud === 'b' ? 'all' : x.aud, why: x.why, def: !x.why && x.cat === 'כללי' && x.rec === 'm' && !x.sub };
}

function adminRow_(B, r, u) {
  u = String(u || '').trim();
  if (!u) return 0;
  r = Number(r);
  if (r >= 2 && B[r - 2] === u) return r;
  var i = B.indexOf(u);
  if (i < 0 || B.indexOf(u, i + 1) > -1) return 0; // missing, or duplicated and ambiguous
  return i + 2;
}
// Rejection reasons shown in the "rejected" tab (free text is also accepted, up to 40 characters)
var REJ_WHY = ['ישן', 'כפול', 'אישי / פנימי', 'לא רלוונטי', 'אחר'];
function adminOp_(ctx, op) {
  var set = ctx.set, get = ctx.get;
  var aud = function (a) { set(4, a === 'm' || a === 'all'); set(5, a === 'n' || a === 'all'); };
  var unreject = function () { set(COL_IGNORE, false); if (get(COL_REJ_AT) !== '') set(COL_REJ_AT, ''); if (get(COL_REJ_WHY) !== '') set(COL_REJ_WHY, ''); };
  var k = String(op.k || '');
  if (k === 'pub') {
    if (['m', 'n', 'all'].indexOf(op.a) < 0) return false;
    if (get(4) !== true && get(5) !== true) set(8, new Date()); // טיוטה שמתפרסמת עכשיו מסומנת "חדש" בפורטל
    aud(op.a);
    if (op.c != null) set(3, clean_(op.c, 80));
    if (op.s != null) set(18, clean_(op.s, 80));
    unreject();
  } else if (k === 'draft') aud('');
  else if (k === 'ign') { aud(''); set(COL_IGNORE, true); set(COL_REJ_AT, new Date()); set(COL_REJ_WHY, clean_(op.why, 40)); }
  else if (k === 'why') { if (get(COL_IGNORE) !== true) return false; set(COL_REJ_WHY, clean_(op.why, 40)); }
  else if (k === 'unign') unreject();
  else if (k === 'arch') set(19, true);
  else if (k === 'unarch') set(19, false);
  else if (k === 'edit') {
    var f = op.f || {};
    if (f.t != null) { var t = clean_(f.t, 200); if (!t) return false; set(1, t); }
    if (f.c != null) set(3, clean_(f.c, 80));
    if (f.s != null) set(18, clean_(f.s, 80));
    if (f.d != null) set(6, clean_(f.d, 400));
    if (f.o != null) set(17, clean_(f.o, 60));
    if (f.p != null) set(7, f.p === true);
    if (f.x != null) set(19, f.x === true);
    if (f.due != null) {
      var m = String(f.due).match(/^(\d{4})-(\d{2})-(\d{2})$/);
      if (f.due !== '' && !m) return false;
      set(13, m ? new Date(Number(m[1]), Number(m[2]) - 1, Number(m[3])) : '');
    }
    if (f.a != null) {
      if (['m', 'n', 'all', ''].indexOf(f.a) < 0) return false;
      if (f.a) unreject();
      aud(f.a);
    }
  } else return false;
  return true;
}

function adminScan(key) {
  guard_(key);
  var res = dailyScan_(), snap = adminSnapshot_();
  snap.scan = { added: (res.added || []).length, partial: !!res.partial, error: res.error || '' };
  return snap;
}

// ---- תיבת בקשות ודיווחים במסך הניהול. שורה מזוהה לפי מספר השורה וזמן ההגשה יחד.
// בקשה: ok = אישור (מסמך עם קישור עובר לפורטל, "חסר מסמך" מסומן כטופל) · no = דחייה. דיווח: done = טופל · open = פתוח מחדש.
function adminInbox(key, kind, r, at, act) {
  guard_(key);
  var lock = LockService.getScriptLock();
  if (!lock.tryLock(20000)) throw new Error('הגיליון עסוק כרגע. נסו שוב בעוד רגע.');
  try {
    var ss = SpreadsheetApp.getActiveSpreadsheet(), isReq = kind === 'req';
    var R = ss.getSheetByName(isReq ? SHEET_REQ : SHEET_ISSUES);
    r = Number(r);
    if (!R || !(r >= 2) || r > R.getLastRow()) throw new Error('השורה לא נמצאה. רעננו את הדף.');
    var d = R.getRange(r, 1).getValue();
    if (!(d instanceof Date) || d.getTime() !== Number(at)) throw new Error('השורה זזה בגיליון. רעננו את הדף.');
    if (isReq) {
      if (act === 'ok') {
        var v = R.getRange(r, 1, 1, 9).getValues()[0];
        R.getRange(r, 8).setValue('אושר');
        if (v[3]) { requireHeaders_(); approveRequest_(R, r); clearPortalCache_(); }
        else if (!v[8] || v[8] === 'חסר מסמך') R.getRange(r, 9).setValue('חסר מסמך · טופל ' + fmt_(new Date(), 'dd/MM'));
      } else if (act === 'no') {
        R.getRange(r, 8).setValue('נדחה');
        var note = String(R.getRange(r, 9).getValue() || '');
        R.getRange(r, 9).setValue((note ? note + ' · ' : '') + 'נדחה ' + fmt_(new Date(), 'dd/MM'));
      } else if (act === 'reopen') R.getRange(r, 8).setValue('ממתין');
      else throw new Error('בקשה לא תקינה');
    } else {
      if (act !== 'done' && act !== 'open') throw new Error('בקשה לא תקינה');
      R.getRange(r, 7).setValue(act === 'done' ? 'טופל' : 'פתוח');
    }
  } finally { lock.releaseLock(); }
  return adminSnapshot_();
}

// ---- לשונית "⚙️ כלים": מה שהיה בתפריט הגיליון
function adminTool(key, name, arg) {
  guard_(key);
  arg = arg || {};
  if (name === 'backup') return { msg: '✓ נשמר גיבוי: ' + weeklyBackup_() };
  if (name === 'refresh') { clearPortalCache_(); return { msg: '✓ נתוני הפורטל נבנו מחדש: ' + warmCache_() + ' מסמכים' }; }
  if (name === 'digest') return { digest: digestTexts_() };
  if (name === 'import') { var im = importFolder_(arg.url, arg.cat); return { msg: im.error ? '⚠️ ' + im.error : im.added ? '✓ נוספו ' + im.added + ' פריטים למיון' : 'אין קבצים חדשים בתיקייה', reload: !!im.added }; }
  if (name === 'update') return { msg: updateAll_().text, reload: true };
  if (name === 'perm') return { perm: permRows_(240000) };
  if (name === 'status') return { triggers: triggerList_(), health: healthSnapshot_(), quota: mailQuota_() };
  if (name === 'rekey') {
    var p = PropertiesService.getScriptProperties(), k = newAdminKey_();
    p.setProperty('adminKey', k);
    dropTokens_();
    return { key: k, tok: adminLogin(k), link: (portalUrl_() || ScriptApp.getService().getUrl()) + '?admin=' + k };
  }
  throw new Error('בקשה לא תקינה');
}
function triggerList_() {
  var NAMES = { dailyScan: '🔎 סריקה יומית (6:00)', weeklyBackup: '🛟 גיבוי שבועי (שישי)', warmCache: '⚡ ריענון מהירות (כל 10 דקות)', mailDigest: '📨 מייל מסכם (כל שעה)', onEditInstalled: '✏️ עדכון אוטומטי בעריכה' };
  var have = {};
  try { ScriptApp.getProjectTriggers().forEach(function (t) { have[t.getHandlerFunction()] = 1; }); } catch (err) {}
  return Object.keys(NAMES).map(function (k) { return { k: k, n: NAMES[k], on: !!have[k] }; });
}
function mailQuota_() { try { return MailApp.getRemainingDailyQuota(); } catch (err) { return -1; } }

// "זה לא כפול": שומרים את קבוצת המסמכים (כטביעות קצרות), והיא לא תוצג שוב בכפילויות
function adminDupOk(key, g, on) {
  guard_(key);
  g = String(g || '');
  if (!/^[a-z0-9]{1,8}(\.[a-z0-9]{1,8}){1,30}$/.test(g)) throw new Error('בקשה לא תקינה');
  var p = PropertiesService.getScriptProperties(), list = [];
  try { list = JSON.parse(p.getProperty('dupOk') || '[]') || []; } catch (err) { list = []; }
  list = list.filter(function (x) { return x !== g; });
  if (on) list.push(g);
  while (JSON.stringify(list).length > 8500) list.shift(); // מגבלת גוגל לערך אחד: 9KB
  p.setProperty('dupOk', JSON.stringify(list));
  return list;
}

// כתובת שנכנסת לתוך קוד הדף: רק תווים בטוחים, אחרת ריק
function safeUrl_(u) { u = String(u || ''); return /^https:\/\/[\w.\-\/]+$/.test(u) ? u : ''; }

function adminLockedPage_() {
  return HtmlService.createHtmlOutput('<!DOCTYPE html><html lang="he" dir="rtl"><head><meta charset="utf-8"><title>אין גישה</title></head>' +
    '<body style="margin:0;min-height:100vh;display:grid;place-items:center;font-family:Arial,sans-serif;background:#f3f5fa;color:#0b1324">' +
    '<div style="text-align:center;padding:24px"><div style="font-size:44px">🔒</div><h1 style="font-size:22px;margin:8px 0">אין גישה לעמוד הזה</h1>' +
    '<p style="color:#5b6478;margin:0">הקישור לא תקין או שפג תוקפו.</p></div></body></html>')
    .setTitle('אין גישה').addMetaTag('viewport', 'width=device-width, initial-scale=1');
}
function adminPage_(key) {
  key = String(key || '');
  // Empty key: serve the shell only. It holds no data; the page uses the key saved on this device, and every server call checks it.
  if (key && !isAdmin_(key)) return adminLockedPage_();
  var title = escapeHtml_(getSettings_().title);
  var base = ScriptApp.getService().getUrl() || portalUrl_();
  var html = ADMIN_.replace('__KEY__', /^[a-f0-9]{64}$/.test(key) ? key : '').replace('__BASE__', safeUrl_(base))
    .replace(/__TITLE__/g, function () { return title; });
  return HtmlService.createHtmlOutput(html)
    .setTitle('ניהול · ' + getSettings_().title)
    .addMetaTag('viewport', 'width=device-width, initial-scale=1, viewport-fit=cover')
    .setFaviconUrl(ICON_URL);
}

// ---------------------------------------------------------------- אפליקציית הרשת
// אייקון הפורטל (לשונית הדפדפן ומסך הבית). חייב להיות קישור ל-PNG.
var ICON_URL = 'https://fonts.gstatic.com/s/e/notoemoji/latest/1f309/512.png';
function doGet(e) {
  if (e && e.parameter && e.parameter.admin !== undefined) return adminPage_(e.parameter.admin);
  var data = portalData_();
  var role = (e && e.parameter && e.parameter.role) || 'all';
  if (['all', 'm', 'n'].indexOf(role) < 0) role = 'all';
  var json = JSON.stringify(data).replace(/</g, '\\u003c');
  var title = escapeHtml_(data.title);
  // הנתונים נכנסים אחרונים, כדי שטקסט בתוכם (למשל כותרת מסמך) לא יוחלף בטעות
  var html = PAGE_.replace('__ROLE__', role).replace('__ADM__', viewerIsAdmin_() ? '1' : '').replace('__BASE__', safeUrl_(ScriptApp.getService().getUrl()))
    .replace(/__TITLE__/g, function () { return title; }).replace('__DATA__', function () { return json; });
  return HtmlService.createHtmlOutput(html)
    .setTitle(data.title)
    .addMetaTag('viewport', 'width=device-width, initial-scale=1, viewport-fit=cover')
    .setFaviconUrl(ICON_URL)
    .setXFrameOptionsMode(HtmlService.XFrameOptionsMode.ALLOWALL);
}

function escapeHtml_(s) {
  return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
}

var PAGE_ = String.raw`
<!DOCTYPE html><html lang="he" dir="rtl"><head><meta charset="utf-8"><title>__TITLE__</title><meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<link rel="preconnect" href="https://fonts.googleapis.com"><link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?family=Heebo:wght@400;500;600;700;800&display=swap" rel="stylesheet">
<style>
:root{--bg:#f3f5fa;--surface:#fff;--surface2:#f6f8fc;--ink:#0b1324;--muted:#5b6478;--line:#e4e9f1;--brand:#0f766e;--brand2:#14b8a6;--soft:#d5f5ef;
  --shadow:0 1px 2px rgba(15,23,42,.04),0 4px 16px rgba(15,23,42,.06);--shadow2:0 12px 32px rgba(15,23,42,.14);--r:16px}
@media (prefers-color-scheme:dark){:root{--bg:#0a0f1c;--surface:#121a2b;--surface2:#0e1524;--ink:#e8edf6;--muted:#9aa6bb;--line:#1f2a3f;--soft:rgba(20,184,166,.16);
  --shadow:0 1px 2px rgba(0,0,0,.35);--shadow2:0 12px 32px rgba(0,0,0,.55)}}
*{box-sizing:border-box}
[hidden]{display:none!important}
body.lock{overflow:hidden}
html{scroll-behavior:smooth}
body{margin:0;font-family:Heebo,Arial,sans-serif;background:var(--bg);color:var(--ink);-webkit-font-smoothing:antialiased;line-height:1.5}
button,input,select,textarea{font-family:inherit}
svg{display:block}
.wrap{max-width:1120px;margin:0 auto;padding:0 16px;position:relative}

/* ---- כותרת */
.hero{position:relative;overflow:hidden;color:#fff;background:linear-gradient(135deg,#0f766e 0%,#0e7490 48%,#1e3a8a 100%);padding:32px 0 66px}
.hero:before{content:"";position:absolute;inset:0;background:radial-gradient(620px 300px at 90% -20%,rgba(255,255,255,.2),transparent 60%),radial-gradient(520px 280px at 0% 130%,rgba(45,212,191,.4),transparent 60%)}
.hero:after{content:"";position:absolute;inset:0;background-image:radial-gradient(rgba(255,255,255,.13) 1px,transparent 1px);background-size:20px 20px;-webkit-mask-image:linear-gradient(#000,transparent 85%);mask-image:linear-gradient(#000,transparent 85%)}
.hero .wrap{z-index:1}
.admbtn{position:absolute;top:0;left:16px;display:inline-flex;align-items:center;gap:4px;font-size:13px;font-weight:700;color:#fff;text-decoration:none;background:rgba(0,0,0,.18);border:1px solid rgba(255,255,255,.3);border-radius:999px;padding:5px 12px}
.admbtn:hover{background:rgba(0,0,0,.3)}
.brand{display:flex;align-items:center;gap:14px}
.logo{flex:0 0 52px;height:52px;border-radius:16px;background:rgba(255,255,255,.16);border:1px solid rgba(255,255,255,.28);display:grid;place-items:center;font-size:28px;box-shadow:0 8px 24px rgba(0,0,0,.15)}
h1{margin:0;font-size:clamp(23px,4.2vw,34px);font-weight:800;letter-spacing:-.02em;line-height:1.15}
.sub{margin:4px 0 0;opacity:.88;font-size:15px}
.who{display:inline-block;margin-inline-start:8px;vertical-align:middle;font-size:12px;font-weight:700;background:rgba(255,255,255,.2);border:1px solid rgba(255,255,255,.3);border-radius:999px;padding:2px 10px}
.stats{display:flex;gap:8px;flex-wrap:wrap;margin-top:20px}
.stat{background:rgba(255,255,255,.13);border:1px solid rgba(255,255,255,.22);border-radius:999px;padding:5px 13px;font-size:13.5px}
.stat b{font-weight:800}
.seg{display:inline-flex;gap:4px;margin-top:16px;padding:4px;border-radius:999px;background:rgba(0,0,0,.18);border:1px solid rgba(255,255,255,.18)}
.chip{border:0;background:none;color:#fff;opacity:.85;border-radius:999px;padding:7px 16px;font-size:14px;font-weight:600;cursor:pointer}
.chip.on{background:#fff;color:var(--brand);opacity:1;box-shadow:0 2px 8px rgba(0,0,0,.15)}

/* ---- חיפוש, סרגל כלים וניווט */
.sr{position:absolute;width:1px;height:1px;overflow:hidden;clip:rect(0 0 0 0)}
.tools{display:flex;gap:8px;align-items:center;margin-top:12px}
.sel{position:relative;flex:1;min-width:0;max-width:220px}
.sel select{width:100%;appearance:none;-webkit-appearance:none;font-size:16px;padding:9px 12px 9px 30px;border:1px solid var(--line);border-radius:12px;text-overflow:ellipsis;background:var(--surface);color:var(--ink);cursor:pointer;box-shadow:var(--shadow)}
.sel:after{content:"▾";position:absolute;left:12px;top:50%;transform:translateY(-50%);color:var(--muted);pointer-events:none;font-size:12px}
.vt{display:flex;gap:2px;margin-inline-start:auto;padding:3px;border:1px solid var(--line);border-radius:12px;background:var(--surface);box-shadow:var(--shadow)}
.vt button{width:38px;height:36px;display:grid;place-items:center;border:0;border-radius:9px;background:none;color:var(--muted);cursor:pointer}
.vt button svg{width:18px;height:18px}
.vt button.on{background:var(--soft);color:var(--brand)}
/* פירורי הלחם צפים מתחת לשורת הקטגוריות, כדי שהופעתם לא תזיז את התוכן */
.nav .wrap{position:relative}
.crumb{position:absolute;top:100%;right:0;left:0;padding:0 16px 6px;display:flex;align-items:center;gap:6px;height:30px;opacity:0;pointer-events:none;font-size:13px;color:var(--muted);transition:opacity .15s;white-space:nowrap;
  background:var(--bg);border-bottom:1px solid var(--line)}
.crumb.show{opacity:1;pointer-events:auto}
.crumb b{color:var(--ink);font-weight:600;overflow:hidden;text-overflow:ellipsis}
.crumb button{border:0;background:none;color:var(--brand);font-size:13px;font-weight:600;cursor:pointer;padding:0}
.pill.on{background:var(--brand);border-color:var(--brand);color:#fff}
.pill.on small{color:rgba(255,255,255,.8)}
mark{background:#fde68a;color:inherit;border-radius:3px;padding:0 1px}
@media (prefers-color-scheme:dark){mark{background:rgba(250,204,21,.35)}}
.tip{display:flex;align-items:center;gap:8px;margin-top:12px;padding:10px 12px;border-radius:14px;background:var(--soft);color:var(--brand);font-size:14px;font-weight:500}
.tip span{flex:1}
@media (prefers-color-scheme:dark){.tip{color:#5eead4}.tip button{color:#5eead4}}
.tip button{border:0;background:var(--surface);color:var(--brand);border-radius:999px;padding:6px 12px;font-size:13px;font-weight:700;cursor:pointer}
.tip .tipx{background:none;padding:4px 6px;font-size:18px;color:var(--muted)}
.box{display:flex;align-items:center;gap:10px;background:var(--surface);border:1px solid var(--line);border-radius:18px;box-shadow:var(--shadow2);padding:0 18px;color:var(--muted)}
.box svg{width:20px;height:20px;flex:0 0 auto}
.box:focus-within{border-color:var(--brand2);box-shadow:0 0 0 3px color-mix(in srgb,var(--brand2) 45%,transparent),var(--shadow2)}
.srlive{position:absolute;width:1px;height:1px;overflow:hidden;clip:rect(0 0 0 0);white-space:nowrap}
.catjump{display:flex;flex-wrap:wrap;gap:10px;margin:4px 0 16px}.catjump .tile{flex:0 1 auto;flex-direction:row;gap:8px;padding:10px 14px}
@media (prefers-color-scheme:dark){.tip button{color:#5eead4}.tile small{color:var(--ink);opacity:.85}}
@media (max-width:600px){#out>.kpis{display:none}}
#q{flex:1;min-width:0;border:0;outline:0;background:transparent;font-size:16.5px;padding:16px 0;color:var(--ink)}
#q::placeholder{color:var(--muted)}
/* הסרגל הצף: חיפוש + שורת הקטגוריות. בראש הדף הוא חופף לתחתית הכותרת, ובגלילה נצמד למעלה עם רקע */
.nav{position:sticky;top:0;z-index:5;margin-top:-30px;transition:background .15s,box-shadow .15s}
.nav.stuck{background:var(--bg);box-shadow:0 6px 18px rgba(15,23,42,.08)}
.nav .box{transition:box-shadow .15s}
.nav.stuck .box{box-shadow:var(--shadow);margin-top:8px}
.nav.stuck #q{padding:11px 0}
@media (prefers-color-scheme:dark){.nav.stuck{box-shadow:0 6px 18px rgba(0,0,0,.45)}}
.pills{display:flex;gap:8px;overflow-x:auto;padding:14px 0 10px;scrollbar-width:none}
.pills::-webkit-scrollbar{display:none}
.pill{flex:0 0 auto;border:1px solid var(--line);background:var(--surface);color:var(--ink);border-radius:999px;padding:6px 14px;font-size:13.5px;font-weight:500;cursor:pointer;white-space:nowrap;transition:.15s}
.pill:hover{border-color:var(--brand2);color:var(--brand)}
.pill small{color:var(--muted);margin-inline-start:4px}
.res{color:var(--muted);font-size:14px;padding:4px 2px}

/* ---- הודעות */
.msg{display:flex;gap:12px;align-items:flex-start;background:var(--surface);border:1px solid var(--line);border-inline-start:4px solid var(--brand2);border-radius:14px;padding:14px 16px;margin-top:12px;box-shadow:var(--shadow)}
.msg .mi{font-size:20px;line-height:1.3}
.msg b{display:block;font-size:15.5px}
.msg p{margin:2px 0 0;color:var(--muted);font-size:14.5px}
.msg small{color:var(--muted);font-size:12px}
.msg.important{border-inline-start-color:#f59e0b;background:color-mix(in srgb,#f59e0b 8%,var(--surface))}
.msg.urgent{border-inline-start-color:#ef4444;background:color-mix(in srgb,#ef4444 9%,var(--surface))}

/* ---- אזורים וכרטיסים */
.sec{margin-top:30px;scroll-margin-top:150px}
/* קטגוריה מקופלת: כותרת שהיא כפתור. תת-קטגוריה: שורה מקופלת בתוך הקטגוריה */
.catsec{margin-top:12px}
.cath{display:flex;align-items:center;gap:12px;width:100%;text-align:start;border:1px solid var(--line);border-inline-start:4px solid var(--k);background:var(--surface);color:var(--ink);
  border-radius:16px;padding:12px 14px;cursor:pointer;box-shadow:var(--shadow);font-size:17px;transition:border-color .15s,box-shadow .15s}
.cath:hover{box-shadow:var(--shadow2)}
.cath .hi{flex:0 0 38px;height:38px;border-radius:12px;background:var(--ks);display:grid;place-items:center;font-size:19px}
.cath .ct{flex:1;min-width:0;display:flex;flex-direction:column}
.cath .ct b{font-weight:700;line-height:1.3}
.cath .ct small{color:var(--muted);font-size:12.5px;font-weight:500;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.cath .n,.subh .n{font-size:12px;font-weight:700;color:var(--muted);background:var(--surface2);border:1px solid var(--line);border-radius:999px;padding:1px 9px}
.chev{width:22px;height:22px;flex:0 0 22px;display:grid;place-items:center;color:var(--muted);transition:transform .2s}
.chev:before{content:"";width:8px;height:8px;border-left:2px solid currentColor;border-bottom:2px solid currentColor;transform:translateY(-2px) rotate(-45deg)}
.open>.cath .chev,.subh[aria-expanded=true] .chev{transform:rotate(180deg)}
.open>.cath{border-radius:16px 16px 6px 6px}
.catbody{padding:12px 0 6px}
.subh{display:flex;align-items:center;gap:10px;width:100%;margin:8px 0;padding:10px 12px;border:1px solid var(--line);border-radius:12px;background:var(--surface2);
  color:var(--k);font-size:15px;font-weight:700;text-align:start;cursor:pointer;scroll-margin-top:150px}
.subh .st{flex:1}
.subh[aria-expanded=true]{margin-bottom:12px}
.subgrid{margin-bottom:14px}
.cathead{display:flex;align-items:center;gap:10px;margin-top:30px;scroll-margin-top:150px}
.cathead h2{flex:1;margin:0}
.xall{border:1px solid var(--line);background:var(--surface);color:var(--ink);border-radius:12px;padding:9px 12px;font-size:14px;font-weight:600;cursor:pointer;box-shadow:var(--shadow);white-space:nowrap}
.archt{display:flex;align-items:center;gap:10px;width:100%;border:1px dashed var(--line);background:none;color:var(--muted);border-radius:14px;padding:12px 14px;font-size:16px;font-weight:700;cursor:pointer;text-align:start}
.archt .hi{width:30px;height:30px;border-radius:10px;background:var(--surface2);display:grid;place-items:center}
.archt .chev{margin-inline-start:auto}
.archt .n{font-size:12px;color:var(--muted);background:var(--surface);border:1px solid var(--line);border-radius:999px;padding:1px 9px}
.archnote{color:var(--muted);font-size:13.5px;margin:10px 2px}
.cw.old{opacity:.75}
.tag.arch{background:var(--surface2);color:var(--muted);border:1px solid var(--line)}
h2{display:flex;align-items:center;gap:10px;font-size:19px;font-weight:700;margin:0 0 14px;letter-spacing:-.01em}
h2 .hi{width:34px;height:34px;border-radius:11px;background:var(--soft);display:grid;place-items:center;font-size:17px}
h2 .n{font-size:12px;font-weight:700;color:var(--muted);background:var(--surface);border:1px solid var(--line);border-radius:999px;padding:1px 9px}
.grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(272px,1fr));gap:14px}
.cw{display:flex;flex-direction:column;background:var(--surface);border:1px solid var(--line);border-radius:var(--r);box-shadow:var(--shadow);transition:transform .18s,box-shadow .18s,border-color .18s;animation:in .35s ease both}
.cw:hover{transform:translateY(-2px);box-shadow:var(--shadow2);border-color:color-mix(in srgb,var(--brand2) 45%,var(--line))}
@keyframes in{from{opacity:0;transform:translateY(6px)}to{opacity:1;transform:none}}
a.card{flex:1;display:flex;gap:14px;align-items:flex-start;padding:16px 16px 6px;text-decoration:none;color:inherit;border-radius:var(--r) var(--r) 0 0;outline:0}
a.card:focus-visible{box-shadow:inset 0 0 0 2px var(--brand2)}
.ic{flex:0 0 46px;height:46px;border-radius:13px;display:grid;place-items:center}
.ic svg{width:23px;height:23px}
.t-doc{background:#dbeafe;color:#1d4ed8}.t-slides{background:#fef3c7;color:#b45309}.t-sheet{background:#dcfce7;color:#15803d}
.t-form{background:#ede9fe;color:#6d28d9}.t-folder{background:#e2e8f0;color:#475569}.t-file,.t-link{background:#ccfbf1;color:#0f766e}
@media (prefers-color-scheme:dark){.t-doc{background:rgba(59,130,246,.16);color:#93c5fd}.t-slides{background:rgba(245,158,11,.16);color:#fcd34d}
  .t-sheet{background:rgba(34,197,94,.16);color:#86efac}.t-form{background:rgba(139,92,246,.18);color:#c4b5fd}
  .t-folder{background:rgba(148,163,184,.16);color:#cbd5e1}.t-file,.t-link{background:rgba(20,184,166,.16);color:#5eead4}}
.body{min-width:0;flex:1}
.tt{font-weight:700;font-size:15.5px;line-height:1.35;overflow-wrap:anywhere}
.dd{color:var(--muted);font-size:13.5px;margin-top:3px;line-height:1.45;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden}
.meta{display:flex;flex-wrap:wrap;gap:6px;align-items:center;margin-top:8px;font-size:12px;color:var(--muted)}
.tag{font-size:11.5px;font-weight:700;border-radius:6px;padding:1px 8px}
.tag.due{background:#e0e7ff;color:#3730a3}.tag.due.soon{background:#fee2e2;color:#b91c1c}.tag.due.past{background:var(--surface2);color:var(--muted);border:1px solid var(--line)}
.tag.rec{background:#f3e8ff;color:#6b21a8}
.own:before{content:"·";margin-inline-end:6px;color:var(--line)}
.cw.hot{border-color:#fca5a5;box-shadow:0 0 0 3px rgba(239,68,68,.08),var(--shadow)}
.tag.new{background:#dcfce7;color:#166534}.tag.upd{background:#dbeafe;color:#1e40af}.tag.pin{background:#fef3c7;color:#92400e}.tag.aud{background:var(--surface2);color:var(--muted);border:1px solid var(--line)}
@media (prefers-color-scheme:dark){.tag.rec{background:rgba(168,85,247,.2);color:#d8b4fe}.tag.due{background:rgba(99,102,241,.2);color:#c7d2fe}.tag.due.soon{background:rgba(239,68,68,.2);color:#fca5a5}.cw.hot{border-color:rgba(239,68,68,.5)}.tag.new{background:rgba(34,197,94,.18);color:#86efac}.tag.upd{background:rgba(59,130,246,.2);color:#93c5fd}.tag.pin{background:rgba(245,158,11,.2);color:#fcd34d}}
.acts{display:flex;justify-content:flex-end;gap:2px;padding:0 8px 8px}
.act{width:36px;height:36px;display:grid;place-items:center;border:0;background:none;border-radius:10px;color:var(--muted);cursor:pointer;text-decoration:none;transition:.15s}
.act svg{width:18px;height:18px}
.act:hover,.act:focus-visible{background:var(--surface2);color:var(--ink);outline:0}
.act.on{color:#f59e0b}
.more{display:block;margin:14px auto 0;border:1px solid var(--line);background:var(--surface);color:var(--brand);border-radius:999px;padding:9px 20px;font-size:14px;font-weight:600;cursor:pointer;box-shadow:var(--shadow)}
.more:hover{border-color:var(--brand2)}
.empty{text-align:center;color:var(--muted);padding:56px 16px}
.empty .big{font-size:42px}
footer{color:var(--muted);font-size:12.5px;text-align:center;padding:40px 16px 110px}

/* ---- הצעת מסמך */
.fab{position:fixed;right:20px;bottom:calc(20px + env(safe-area-inset-bottom));z-index:20;display:flex;align-items:center;gap:8px;border:0;border-radius:999px;padding:14px 20px 14px 22px;background:linear-gradient(135deg,#0f766e,#1e3a8a);color:#fff;font-size:15px;font-weight:700;cursor:pointer;box-shadow:0 12px 28px rgba(15,118,110,.38);transition:transform .15s}
.fab:hover{transform:translateY(-2px)}
.fab svg{width:20px;height:20px}
.modal{position:fixed;inset:0;z-index:30;background:rgba(2,6,23,.55);display:flex;align-items:flex-end;justify-content:center;animation:fade .2s}
.modal[hidden]{display:none}
@keyframes fade{from{opacity:0}}
.sheet{position:relative;width:100%;max-width:520px;max-height:92vh;overflow:auto;background:var(--surface);color:var(--ink);border-radius:22px 22px 0 0;padding:24px 22px 22px;box-shadow:var(--shadow2);animation:up .25s ease}
@keyframes up{from{transform:translateY(30px);opacity:0}}
@media (min-width:640px){.modal{align-items:center;padding:20px}.sheet{border-radius:22px}}
.sheet h3{margin:0;font-size:21px;font-weight:800}
.sheet .lead{margin:4px 0 6px;color:var(--muted);font-size:14px}
.x{position:absolute;left:14px;top:14px;width:36px;height:36px;border:0;border-radius:10px;background:var(--surface2);color:var(--muted);font-size:20px;cursor:pointer}
.f{display:block;margin-top:14px;font-size:13.5px;font-weight:600}
.f input,.f select,.f textarea{display:block;width:100%;margin-top:6px;font-size:15px;padding:11px 13px;border:1px solid var(--line);border-radius:11px;background:var(--surface2);color:var(--ink);outline:0;transition:.15s}
.f input:focus,.f select:focus,.f textarea:focus{border-color:var(--brand2);box-shadow:0 0 0 3px color-mix(in srgb,var(--brand2) 22%,transparent)}
.f textarea{resize:vertical}
.radios{display:flex;gap:8px;margin-top:6px}
.radios label{flex:1;position:relative}
.radios input{position:absolute;opacity:0}
.radios span{display:block;text-align:center;padding:10px 6px;border:1px solid var(--line);border-radius:11px;background:var(--surface2);font-weight:500;cursor:pointer;transition:.15s}
.radios input:checked+span{border-color:var(--brand);background:var(--soft);color:var(--brand);font-weight:700}
.radios input:focus-visible+span{box-shadow:0 0 0 3px color-mix(in srgb,var(--brand2) 30%,transparent)}
.hint{margin:14px 0 0;font-size:13px;color:var(--muted);background:var(--surface2);border-radius:10px;padding:10px 12px}
.err{margin:12px 0 0;color:#dc2626;font-size:14px;font-weight:600}
.btn{display:block;width:100%;margin-top:16px;border:0;border-radius:13px;padding:14px;background:var(--brand);color:#fff;font-size:16px;font-weight:700;cursor:pointer}
.btn:disabled{opacity:.6;cursor:wait}
.btn.ghost{background:var(--surface2);color:var(--ink)}
.hp{position:absolute;width:1px;height:1px;margin:-1px;padding:0;border:0;overflow:hidden;clip:rect(0 0 0 0);clip-path:inset(50%);opacity:0;pointer-events:none}
.ok{text-align:center;padding:18px 4px 4px}
.ok .big{width:64px;height:64px;margin:0 auto 10px;border-radius:50%;background:var(--soft);color:var(--brand);display:grid;place-items:center;font-size:32px}
#toast{position:fixed;bottom:88px;left:50%;transform:translate(-50%,10px);z-index:40;background:#0b1324;color:#fff;padding:10px 18px;border-radius:999px;font-size:14px;opacity:0;transition:.2s;pointer-events:none;white-space:nowrap}
#toast.show{opacity:1;transform:translate(-50%,0)}
@media (max-width:480px){.fab span{display:none}.fab{padding:16px}}
.totop{position:fixed;left:20px;bottom:calc(24px + env(safe-area-inset-bottom));z-index:19;width:44px;height:44px;border-radius:50%;border:1px solid var(--line);background:var(--surface);color:var(--ink);display:grid;place-items:center;box-shadow:var(--shadow2);cursor:pointer;opacity:0;pointer-events:none;transform:translateY(10px);transition:.2s}
.totop.show{opacity:1;pointer-events:auto;transform:none}
.totop svg{width:20px;height:20px}
.flink{margin-top:8px;border:0;background:none;color:var(--brand);font-size:13px;font-weight:600;cursor:pointer}
.quick{display:flex;flex-wrap:wrap;gap:6px;margin-top:12px}
.quick button{border:1px solid var(--line);background:var(--surface2);color:var(--ink);border-radius:999px;padding:7px 12px;font-size:13.5px;cursor:pointer}
.quick button.on{border-color:var(--brand);background:var(--soft);color:var(--brand);font-weight:600}
.howto{margin-top:14px;padding:12px 14px;border:1px solid var(--line);border-radius:14px}
.howto ol{margin:8px 0 0;padding-inline-start:20px;line-height:1.9}
.k{display:inline-block;background:var(--surface2);border:1px solid var(--line);border-radius:7px;padding:0 7px;font-weight:600}

/* ---- תצוגת רשימה */
body.list .grid{grid-template-columns:1fr;gap:8px}
body.list .cw{flex-direction:row;align-items:center;animation:none}
body.list a.card{padding:10px 14px;align-items:center;gap:12px}
body.list .ic{flex-basis:36px;height:36px;border-radius:10px}
body.list .ic svg{width:19px;height:19px}
body.list .dd{-webkit-line-clamp:1}
body.list .meta{margin-top:4px}
body.list .acts{padding:0 8px 0 6px;align-self:center}
@media (max-width:600px){body.list .cw{flex-direction:column;align-items:stretch}body.list .acts{padding:0 6px 4px}body.list .dd{display:none}}

/* ---- הקיצורים שלי, אריחי נושאים ומסך "לא נמצא" */
.qks{display:flex;gap:8px;overflow-x:auto;padding:2px 2px 8px;scrollbar-width:thin}
.qk{flex:0 0 auto;max-width:250px;display:flex;align-items:center;gap:9px;min-height:48px;padding:7px 12px 7px 14px;border-radius:13px;background:var(--surface);border:1px solid var(--line);border-inline-start:4px solid var(--k);color:var(--ink);text-decoration:none;font-weight:600;font-size:14px;box-shadow:var(--shadow)}
.qk .ic{flex:0 0 30px;height:30px;border-radius:9px}.qk .ic svg{width:17px;height:17px}
.qk .qt{overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.tiles{display:grid;grid-template-columns:repeat(auto-fill,minmax(150px,1fr));gap:10px}
.tile{display:flex;flex-direction:column;align-items:flex-start;gap:3px;min-height:100px;padding:14px;border-radius:16px;border:1px solid var(--line);background:var(--ks);color:var(--ink);text-align:start;font:inherit;cursor:pointer;box-shadow:var(--shadow)}
.tile .te{font-size:28px;line-height:1.1}
.tile b{color:var(--k);font-size:15.5px;line-height:1.3}
.tile small{color:var(--muted);font-size:12.5px}
.qk:hover,.tile:hover{border-color:var(--k)}
.qk:focus-visible,.tile:focus-visible{outline:3px solid var(--k);outline-offset:2px}
.nores{max-width:640px;margin:0 auto;text-align:center;color:var(--muted);padding:34px 8px}
.nores .big{font-size:42px}
.nores h3{color:var(--ink);margin:6px 0}
.nores .dym{margin:12px 0;font-size:15.5px}
.nores .dym button,.nores .nb{font:inherit;cursor:pointer;border-radius:999px;border:1px solid var(--line);background:var(--surface);color:var(--ink);padding:8px 16px;min-height:44px}
.nores .dym button{color:var(--brand);font-weight:700;border-color:var(--brand)}
.nores .nbs{display:flex;gap:8px;justify-content:center;flex-wrap:wrap;margin:14px 0 22px}
.nores .tiles{text-align:start}

/* ---- צבעי קטגוריות (המשתנים נקבעים לכל כרטיס / אזור) */
.cat{--k:var(--cc);--ks:var(--cs)}
@media (prefers-color-scheme:dark){.cat{--k:var(--ccd);--ks:var(--csd)}}
.cw.cat{border-inline-start:4px solid var(--k)}
.sec.cat h2 .hi{background:var(--ks)}
.sec.cat .subh{color:var(--k)}
.catchip{color:var(--k);font-weight:700}
.pill .dot{display:inline-block;width:8px;height:8px;border-radius:50%;background:var(--k);margin-inline-end:7px;vertical-align:1px}
.pill.cat.on{background:var(--k);border-color:var(--k)}
.pill.cat.on .dot{background:#fff}

/* ---- נייד: פס עליון מכווץ וסרגל ניווט תחתון */
.bnav{display:none}
@media (max-width:700px){
  .bnav{display:flex;align-items:flex-end;position:fixed;left:0;right:0;bottom:0;z-index:20;background:var(--surface);border-top:1px solid var(--line);
    padding:6px 4px calc(6px + env(safe-area-inset-bottom));box-shadow:0 -6px 22px rgba(15,23,42,.08)}
  .bnav button{flex:1;position:relative;display:flex;flex-direction:column;align-items:center;gap:3px;border:0;background:none;color:var(--muted);font-size:11.5px;font-weight:600;padding:3px 0;cursor:pointer;-webkit-tap-highlight-color:transparent}
  .bnav button svg{width:23px;height:23px}
  .bnav button.on{color:var(--brand)}
  .bnav .bplus{flex:0 0 70px}
  .bnav .bplus i{width:54px;height:54px;margin-top:-26px;border-radius:50%;display:grid;place-items:center;color:#fff;background:linear-gradient(135deg,#0f766e,#1e3a8a);border:4px solid var(--surface);box-shadow:0 8px 20px rgba(15,118,110,.35)}
  .bnav .bplus i svg{width:24px;height:24px}
  .badge{position:absolute;top:-2px;left:50%;margin-left:4px;min-width:18px;height:18px;padding:0 5px;border-radius:9px;background:#dc2626;color:#fff;font-size:11px;font-weight:700;display:grid;place-items:center;border:2px solid var(--surface)}
  .fab,.totop{display:none}
  #toast{bottom:calc(96px + env(safe-area-inset-bottom))}
  footer{padding-bottom:calc(120px + env(safe-area-inset-bottom))}
}
@media (max-width:700px) and (prefers-color-scheme:dark){.bnav{box-shadow:0 -6px 22px rgba(0,0,0,.4)}}

/* ---- מסך הבית */
.tab{flex:0 0 auto;border:1px solid var(--line);background:var(--surface);color:var(--ink);border-radius:999px;padding:6px 14px;font-size:13.5px;font-weight:700;cursor:pointer;white-space:nowrap}
.tab.on{background:var(--ink);border-color:var(--ink);color:var(--surface)}
.tabsep{flex:0 0 1px;align-self:stretch;margin:4px 2px;background:var(--line)}
.kpis{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:12px;margin-top:22px}
.kpi{display:flex;flex-direction:column;gap:2px;text-align:start;border:1px solid var(--line);background:var(--surface);color:var(--ink);border-radius:16px;padding:14px 16px;box-shadow:var(--shadow);cursor:pointer}
.kpi b{font-family:Heebo,Arial,sans-serif;font-size:30px;font-weight:800;line-height:1.1;font-variant-numeric:tabular-nums}
.kpi span{color:var(--muted);font-size:13.5px;font-weight:600}
.kpi.hot b{color:#dc2626}
.kpi:hover{box-shadow:var(--shadow2)}
@media (prefers-color-scheme:dark){.kpi.hot b{color:#f87171}}
.hgroup{margin:16px 0 8px;font-size:13px;font-weight:700;color:var(--muted);letter-spacing:.02em}
.hlist{display:flex;flex-direction:column;gap:8px}
.hrow{display:flex;align-items:center;gap:12px;background:var(--surface);border:1px solid var(--line);border-radius:14px;padding:10px 12px;box-shadow:var(--shadow)}
.hrow.hot{border-color:#fca5a5}
.hdate{flex:0 0 54px;height:54px;border-radius:12px;background:var(--surface2);border:1px solid var(--line);display:flex;flex-direction:column;align-items:center;justify-content:center;line-height:1.15;font-variant-numeric:tabular-nums}
.hdate small{font-size:11.5px;color:var(--muted);font-weight:600}
.hdate b{font-size:16px}
.hrow.hot .hdate{background:#fee2e2;border-color:#fecaca;color:#b91c1c}
.hrow.hot .hdate small{color:#b91c1c}
@media (prefers-color-scheme:dark){.hrow.hot{border-color:rgba(239,68,68,.5)}.hrow.hot .hdate{background:rgba(239,68,68,.18);border-color:rgba(239,68,68,.4);color:#fca5a5}.hrow.hot .hdate small{color:#fca5a5}}
.hbody{flex:1;min-width:0}
.hbody a{color:var(--ink);font-weight:700;font-size:15px;text-decoration:none;overflow-wrap:anywhere}
.hbody a:hover{text-decoration:underline}
.hmeta{display:flex;flex-wrap:wrap;gap:6px;align-items:center;margin-top:4px;font-size:12.5px;color:var(--muted)}
.hrow .ic{flex-basis:40px;height:40px}
.hrow .act{flex:0 0 auto}
.hmsgs{margin-top:18px}
.hempty{background:var(--surface);border:1px dashed var(--line);border-radius:14px;padding:18px;text-align:center;color:var(--muted)}
.hall{margin-top:10px;border:0;background:none;color:var(--brand);font-size:14px;font-weight:700;cursor:pointer;padding:4px 0}
@media (max-width:480px){.kpis{gap:8px}.kpi{padding:12px}.kpi b{font-size:24px}.kpi span{font-size:12px}}

/* ---- נייד ומגע */
@media (max-width:480px){.hero{padding:22px 0 58px}.stats{margin-top:14px}.logo{flex-basis:44px;height:44px;font-size:24px}.sec{margin-top:24px}h2{font-size:17.5px}}
@media (hover:none){.cw:hover{transform:none;box-shadow:var(--shadow);border-color:var(--line)}.fab:hover{transform:none}}
@media (pointer:coarse){.act{width:42px;height:42px}.pill{padding:8px 14px}}
.f input,.f select,.f textarea{font-size:16px!important}
.sheet{padding-bottom:calc(22px + env(safe-area-inset-bottom))}
@media (prefers-reduced-motion:reduce){*{animation:none!important;transition:none!important}html{scroll-behavior:auto}}
/* במצב כהה, טקסט בצבע המותג מקבל גוון בהיר יותר כדי להיות קריא (בסוף, כדי לגבור על ההגדרות שלמעלה) */
/* ---- גל 2: מילאתי, קיצורי חיפוש, מצבי הצעה, פרטיות ונגישות */
.donebtn{flex:0 0 auto;min-width:44px;min-height:44px;border:1px solid var(--line);background:var(--surface);color:var(--muted);border-radius:12px;font-size:13px;font-weight:700;cursor:pointer;padding:0 10px}
.donebtn[aria-pressed=true]{background:#dcfce7;border-color:#86efac;color:#166534}
.hrow.isdone{opacity:.62}.hrow.isdone .hbody a{text-decoration:line-through}
.intents{display:flex;flex-wrap:wrap;gap:8px;margin-top:16px}
.intent{border:1px solid var(--line);background:var(--surface);color:var(--ink);border-radius:999px;padding:8px 14px;min-height:44px;font:inherit;font-size:14px;font-weight:600;cursor:pointer;box-shadow:var(--shadow)}
.intent:hover{border-color:var(--brand2)}
.modes{display:flex;gap:8px;margin-top:12px}
.modes button{flex:1;min-height:44px;border:1px solid var(--line);background:var(--surface2);color:var(--ink);border-radius:11px;font:inherit;font-weight:600;cursor:pointer}
.modes button[aria-pressed=true]{border-color:var(--brand);background:var(--soft);color:var(--brand)}
.priv{margin:10px 0 0;font-size:12px;color:var(--muted)}
.a11yt{font-size:14.5px;line-height:1.7}.a11yt h4{margin:14px 0 4px}
.tile small,.qk .qt{color:var(--ink)}
@media (pointer:coarse){.act{width:44px;height:44px}.chip,.tab,.pill{min-height:44px}}
@media (prefers-color-scheme:dark){.donebtn[aria-pressed=true]{background:rgba(34,197,94,.18);border-color:rgba(34,197,94,.5);color:#86efac}.modes button[aria-pressed=true]{color:#5eead4}.tip,.tip button{color:#99f6e4}}
@media (prefers-color-scheme:dark){.hall,.more,.flink,.crumb button,.vt button.on,.radios input:checked+span,.ok .big,.bnav button.on,.pill:hover{color:#5eead4}}
</style></head><body>
<header class="hero"><div class="wrap">
  <div class="brand"><div class="logo" aria-hidden="true">🌉</div><div><h1>__TITLE__<span class="who" id="who" hidden></span></h1><p class="sub">כל מה שצריך לעבודה, במקום אחד</p></div></div>
  <a class="admbtn" id="admbtn" hidden target="_top" aria-label="מסך ניהול">⚙️ ניהול</a>
  <div class="stats" id="stats"></div>
  <div class="seg" id="seg" hidden><button class="chip" data-r="all">הכל</button><button class="chip" data-r="m">מש"קיות</button><button class="chip" data-r="n">מנה"דים</button></div>
</div></header>
<div class="nav" id="nav"><div class="wrap"><label class="box"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><circle cx="11" cy="11" r="7"/><path d="M20 20l-3.5-3.5"/></svg><input id="q" type="search" placeholder="חיפוש מסמך, נושא או קטגוריה..." autocomplete="off" aria-label="חיפוש"></label><div class="pills" id="pills"></div><div class="crumb" id="crumb"></div></div></div>
<div class="wrap tools">
  <label class="sel"><span class="sr">סוג קובץ</span><select id="ftype" aria-label="סינון לפי סוג קובץ"></select></label>
  <label class="sel"><span class="sr">מיון</span><select id="fsort" aria-label="מיון בתוך הקטגוריות">
    <option value="sheet">סדר מומלץ</option><option value="az">א-ב</option><option value="new">חדש ביותר</option><option value="top">הכי נצפה</option></select></label>
  <div class="vt" role="group" aria-label="תצוגה">
    <button type="button" data-view="grid" title="כרטיסים" aria-label="תצוגת כרטיסים"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="4" y="4" width="7" height="7" rx="1.5"/><rect x="13" y="4" width="7" height="7" rx="1.5"/><rect x="4" y="13" width="7" height="7" rx="1.5"/><rect x="13" y="13" width="7" height="7" rx="1.5"/></svg></button>
    <button type="button" data-view="list" title="רשימה" aria-label="תצוגת רשימה"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M9 6h11M9 12h11M9 18h11M4.5 6h.01M4.5 12h.01M4.5 18h.01"/></svg></button>
  </div>
</div>
<main class="wrap"><div class="tip" id="tip" hidden><span>📲 שמרו את הפורטל במסך הבית, ותמיד יהיה בהישג יד</span><button type="button" data-a2hs>איך?</button><button type="button" class="tipx" data-tipx aria-label="סגירה">×</button></div>
<div id="msgs"></div><div id="out"></div></main>
<div id="srlive" class="srlive" aria-live="polite" role="status"></div>
<footer>הפורטל מתעדכן אוטומטית · נבנה עבור צוות גשרים מדמ"ח · המרכז לחינוך סייבר<br><button type="button" class="flink" data-a2hs>📲 הוספה למסך הבית</button> · <button type="button" class="flink" data-a11y>♿ הצהרת נגישות</button> · <button type="button" class="flink" data-privacy>🔒 פרטיות</button></footer>
<nav class="bnav" id="bnav" aria-label="ניווט מהיר">
  <button type="button" data-bn="home" class="on"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 10.5L12 4l8 6.5V20a1 1 0 0 1-1 1h-4.5v-6h-5v6H5a1 1 0 0 1-1-1z"/></svg><span>ראשי</span></button>
  <button type="button" data-bn="search"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><circle cx="11" cy="11" r="7"/><path d="M20 20l-3.5-3.5"/></svg><span>חיפוש</span></button>
  <button type="button" data-bn="add" class="bplus" aria-label="הצעת מסמך"><i><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round"><path d="M12 5v14M5 12h14"/></svg></i><span>הצעה</span></button>
  <button type="button" data-bn="fav"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"><path d="M12 3.5l2.6 5.3 5.9.9-4.3 4.1 1 5.8L12 16.9l-5.2 2.7 1-5.8-4.3-4.1 5.9-.9z"/></svg><span>מועדפים</span></button>
  <button type="button" data-bn="due"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><circle cx="12" cy="13" r="8"/><path d="M12 9v4l2.5 2.5M9 2.5h6"/></svg><span>למילוי</span><b class="badge" id="bdue" hidden></b></button>
</nav>
<button class="totop" id="totop" type="button" aria-label="חזרה למעלה"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M12 19V5M5 12l7-7 7 7"/></svg></button>

<button class="fab" id="fab" type="button"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"><path d="M12 5v14M5 12h14"/></svg><span>הצעת מסמך</span></button>
<div class="modal" id="modal" hidden><div class="sheet" role="dialog" aria-modal="true" aria-labelledby="mt">
  <button class="x" type="button" data-close aria-label="סגירה">×</button>
  <form id="sf" novalidate>
    <h3 id="mt">הצעת מסמך לפורטל</h3>
    <p class="lead">מצאת משהו שכדאי שכל הצוות יכיר, או שחסר לך מסמך? ההצעה תפורסם אחרי אישור.</p>
    <div class="modes" role="group" aria-label="סוג ההצעה"><button type="button" data-mode="link" aria-pressed="true">🔗 יש לי קישור</button><button type="button" data-mode="miss" aria-pressed="false">🔎 חסר לי מסמך</button></div>
    <label class="f">השם שלך<input name="name" required maxlength="60" autocomplete="name"></label>
    <label class="f"><span id="stl">כותרת המסמך</span><input name="title" required maxlength="120"></label>
    <label class="f" id="surl">קישור למסמך<input name="url" type="url" required dir="ltr" placeholder="https://docs.google.com/..."></label>
    <label class="f">קטגוריה<select name="cat" id="scat"></select></label>
    <div class="f">למי זה מיועד?<div class="radios">
      <label><input type="radio" name="aud" value="m"><span>מש"קיות</span></label>
      <label><input type="radio" name="aud" value="n"><span>מנה"דים</span></label>
      <label><input type="radio" name="aud" value="all"><span>שניהם</span></label></div></div>
    <label class="f">תג"ב למילוי <small style="color:var(--muted);font-weight:400">(אם צריך למלא עד תאריך)</small><input name="due" type="date"></label>
    <label class="f">תיאור קצר <small style="color:var(--muted);font-weight:400">(לא חובה)</small><textarea name="desc" rows="2" maxlength="300"></textarea></label>
    <input class="hp" name="website" tabindex="-1" autocomplete="off" aria-hidden="true">
    <p class="hint" id="shint">💡 ודאו שהמסמך משותף ל"כל מי שיש לו את הקישור", כדי שכולם יוכלו לפתוח אותו.</p>
    <p class="err" id="serr" role="alert" hidden></p>
    <button class="btn" id="sbtn" type="submit">שליחה לאישור</button>
    <p class="priv">🔒 השם משמש רק לטיפול בהצעה, לא מתפרסם בפורטל, ונמחק אוטומטית חצי שנה אחרי הטיפול.</p>
  </form>
  <div class="ok" id="sok" role="status" hidden><div class="big">✓</div><h3>תודה! ההצעה נשלחה</h3><p class="lead">המסמך יופיע בפורטל אחרי שיאושר.</p><button class="btn ghost" type="button" data-close>סגירה</button></div>
</div></div>
<div class="modal" id="rmodal" hidden><div class="sheet" role="dialog" aria-modal="true" aria-labelledby="rt">
  <button class="x" type="button" data-close aria-label="סגירה">×</button>
  <form id="rf" novalidate>
    <h3 id="rt">דיווח על טעות</h3>
    <p class="lead" id="rdoc"></p>
    <div class="quick" id="rquick"><button type="button" aria-pressed="false">הקישור לא נפתח</button><button type="button" aria-pressed="false">אין לי הרשאה</button><button type="button" aria-pressed="false">יש גרסה חדשה יותר</button><button type="button" aria-pressed="false">טעות בתוכן</button><button type="button" aria-pressed="false">בעיית נגישות</button></div>
    <label class="f">מה לא תקין?<textarea name="msg" rows="3" maxlength="500" placeholder="כמה מילים יעזרו לתקן מהר"></textarea></label>
    <label class="f">השם שלך <small style="color:var(--muted);font-weight:400">(לא חובה)</small><input name="name" maxlength="60" autocomplete="name"></label>
    <input class="hp" name="website" tabindex="-1" autocomplete="off" aria-hidden="true">
    <p class="err" id="rerr" role="alert" hidden></p>
    <button class="btn" id="rbtn" type="submit">שליחת דיווח</button>
    <p class="priv">🔒 השם לא חובה. הוא משמש רק לטיפול בדיווח, ונמחק אוטומטית חצי שנה אחרי הטיפול.</p>
  </form>
  <div class="ok" id="rok" role="status" hidden><div class="big">✓</div><h3>תודה! הדיווח התקבל</h3><p class="lead">נטפל בזה בהקדם.</p><button class="btn ghost" type="button" data-close>סגירה</button></div>
</div></div>
<div class="modal" id="amodal" hidden><div class="sheet" role="dialog" aria-modal="true" aria-labelledby="at">
  <button class="x" type="button" data-close aria-label="סגירה">×</button>
  <h3 id="at">📲 הוספה למסך הבית</h3>
  <p class="lead">ככה הפורטל נפתח בלחיצה אחת, כמו אפליקציה.</p>
  <div class="howto" id="h-ios"><b>באייפון (Safari)</b><ol><li>לוחצים על כפתור השיתוף <span class="k">⬆︎</span> בתחתית המסך</li><li>גוללים ובוחרים <span class="k">הוספה למסך הבית</span></li><li>לוחצים <span class="k">הוספה</span></li></ol></div>
  <div class="howto" id="h-and"><b>באנדרואיד (Chrome)</b><ol><li>לוחצים על שלוש הנקודות <span class="k">⋮</span> למעלה</li><li>בוחרים <span class="k">הוספה למסך הבית</span></li><li>לוחצים <span class="k">הוספה</span></li></ol></div>
  <p class="hint">💡 כדאי לשמור את הקישור הייעודי שלכם (של מש"קיות או של מנה"דים), כדי שהפורטל ייפתח ישר עם החומרים שלכם.</p>
  <button class="btn ghost" type="button" data-close>הבנתי</button>
</div></div>
<div class="modal" id="imodal" hidden><div class="sheet" role="dialog" aria-modal="true" aria-labelledby="it">
  <button class="x" type="button" data-close aria-label="סגירה">×</button>
  <h3 id="it"></h3><div class="a11yt" id="itext"></div>
  <button class="btn ghost" type="button" data-close>סגירה</button>
</div></div>
<div id="toast" role="status" aria-live="polite"></div>

<script>
var D=__DATA__, role='__ROLE__', ROLE0=role, MORE=false, FRESH_MAX=6;
var ADM='__ADM__', BASE='__BASE__';
var BYU={};D.links.forEach(function(l){BYU[l.u]=l});
function store(k,v){try{if(v===undefined)return localStorage.getItem(k);localStorage.setItem(k,v)}catch(e){return null}}
// מועדפים נשמרים בדפדפן של כל משתמשת (לא בגיליון)
var FAV={};try{FAV=JSON.parse(store('gesharim_fav')||'{}')||{}}catch(e){}
function saveFav(){store('gesharim_fav',JSON.stringify(FAV))}
// פתחתי לאחרונה: גם הוא בדפדפן בלבד, עד 8 מסמכים
var RECENT=[];try{RECENT=JSON.parse(store('gesharim_recent')||'[]')||[]}catch(e){}
if(!Array.isArray(RECENT))RECENT=[];
function opened(u){
  if(!u)return;
  RECENT=[u].concat(RECENT.filter(function(x){return x!==u})).slice(0,8);store('gesharim_recent',JSON.stringify(RECENT));
  if(window.google&&google.script&&google.script.run)google.script.run.logClick(u,ROLE0);
}
var tt;function toast(s){var t=document.getElementById('toast');t.textContent=s;t.classList.add('show');clearTimeout(tt);tt=setTimeout(function(){t.classList.remove('show')},1900)}
function copy(u){
  var l=BYU[u],txt=(l?l.t+'\n':'')+u;
  function ok(){toast('הקישור הועתק ✓')}
  function old(){
    var t=document.createElement('textarea');t.value=txt;t.style.position='fixed';t.style.opacity='0';document.body.appendChild(t);t.select();
    var s=false;try{s=document.execCommand('copy')}catch(e){}document.body.removeChild(t);
    if(s)ok();else window.prompt('העתיקו את הקישור:',txt);
  }
  if(navigator.clipboard&&navigator.clipboard.writeText)navigator.clipboard.writeText(txt).then(ok,old);else old();
}
var P='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">';
var ICON={
  doc:P+'<path d="M14 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8z"/><path d="M14 3v5h5M9 13h6M9 17h4"/></svg>',
  slides:P+'<rect x="3" y="4" width="18" height="12" rx="2"/><path d="M8 20h8M12 16v4M10 8.5v4l3.5-2z"/></svg>',
  sheet:P+'<rect x="4" y="3" width="16" height="18" rx="2"/><path d="M4 9h16M4 15h16M10 3v18"/></svg>',
  form:P+'<rect x="5" y="3" width="14" height="18" rx="2"/><path d="M8.5 8.5l1 1 2-2M13.5 9h2M8.5 14.5l1 1 2-2M13.5 15h2"/></svg>',
  folder:P+'<path d="M3 7a2 2 0 0 1 2-2h4l2 2h8a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/></svg>',
  file:P+'<path d="M14 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8z"/><path d="M14 3v5h5"/></svg>',
  link:P+'<path d="M10 14a4 4 0 0 0 5.7 0l3-3a4 4 0 0 0-5.7-5.7l-1 1"/><path d="M14 10a4 4 0 0 0-5.7 0l-3 3a4 4 0 0 0 5.7 5.7l1-1"/></svg>'};
var STAR='<path d="M12 3.5l2.6 5.3 5.9.9-4.3 4.1 1 5.8L12 16.9l-5.2 2.7 1-5.8-4.3-4.1 5.9-.9z"/></svg>';
var COPY=P+'<rect x="9" y="9" width="11" height="11" rx="2"/><path d="M5 15V5a2 2 0 0 1 2-2h10"/></svg>';
var WA=P+'<path d="M20.5 11.6a8.5 8.5 0 0 1-12.6 7.5L3.5 20.5l1.4-4.2a8.5 8.5 0 1 1 15.6-4.7z"/><path d="M9 9.5c0 3 2.5 5.5 5.5 5.5"/></svg>';
var CAL=P+'<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M3 10h18M8 3v4M16 3v4M12 13v5M9.5 15.5h5"/></svg>';
// "הוסף ליומן": אירוע מוכן ביומן גוגל של המשתמשת. עם שעה = חצי שעה שמסתיימת בשעת התג"ב, בלי שעה = יום שלם.
// בשגרה האירוע חוזר כל שבוע / שבועיים. שום דבר לא נשלח, המשתמשת שומרת בעצמה.
function calUrl(l){
  var d=l.due.replace(/-/g,''),dates;
  if(l.dueT){
    var p=l.due.split('-'),t=l.dueT.split(':'),end=new Date(+p[0],p[1]-1,+p[2],+t[0],+t[1]),st=new Date(end.getTime()-30*6e4);
    var f=function(x){return x.getFullYear()+('0'+(x.getMonth()+1)).slice(-2)+('0'+x.getDate()).slice(-2)+'T'+('0'+x.getHours()).slice(-2)+('0'+x.getMinutes()).slice(-2)+'00'};
    dates=f(st)+'/'+f(end);
  }else{
    var p2=l.due.split('-'),n=new Date(+p2[0],p2[1]-1,+p2[2]+1);
    dates=d+'/'+n.getFullYear()+('0'+(n.getMonth()+1)).slice(-2)+('0'+n.getDate()).slice(-2);
  }
  var q='action=TEMPLATE&text='+encodeURIComponent('⏰ '+l.t)+'&dates='+dates+'&ctz=Asia/Jerusalem'+
    '&details='+encodeURIComponent('למילוי'+(l.dueT?' עד '+l.dueT:'')+(l.rec?' ('+l.rec+')':'')+'\n'+l.u);
  if(l.rec)q+='&recur='+encodeURIComponent('RRULE:FREQ=WEEKLY;INTERVAL='+(l.rec.indexOf('שבועיים')>-1?2:1));
  return 'https://calendar.google.com/calendar/render?'+q;
}
var KIND={doc:'מסמך',slides:'מצגת',sheet:'גיליון',form:'טופס',folder:'תיקייה',file:'קובץ',link:'קישור'};
var AUD={all:'',m:'למש"קיות',n:'למנה"דים'};
function esc(s){return String(s).replace(/[&<>"]/g,function(c){return{'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]})}
// חיפוש סלחני: בלי גרשיים ומקפים, אותיות סופיות כרגילות, וכל מילה בנפרד בכל סדר
// ("משקיות" מוצא "מש"קיות", "אקזיט מחוון" מוצא "אקזיט טיקט ... - מחוון")
var FIN={'ך':'כ','ם':'מ','ן':'נ','ף':'פ','ץ':'צ'};
function norm(s){return String(s).toLowerCase().replace(/["'\x60״׳ְ-ׇ]/g,'').replace(/[ךםןףץ]/g,function(c){return FIN[c]}).replace(/[-–—_.,:;()\/|+]+/g,' ').replace(/\s+/g,' ').trim()}
function seen(x){return role==='all'||x.a==='all'||x.a===role}
// עברית: אותיות שימוש בתחילת מילה ("בשיעור", "והמחוון") וטעות הקלדה אחת במילים ארוכות
var PRE='והבלמשכ';
var SYN={'exit':'אקזיט','יציאה':'אקזיט','ticket':'טיקט','feedback':'משוב','observation':'תצפית','form':'טופס','presentation':'מצגת'};
function variants(w){var v=[w];if(w.length>=4&&PRE.indexOf(w[0])>-1){v.push(w.slice(1));if(w.length>=5&&PRE.indexOf(w[1])>-1)v.push(w.slice(2))}
  // plural (words are normalized, so final ם is מ): "טיקטים" also finds "טיקט", "מצגות" finds "מצגת"
  v.slice().forEach(function(x){if(x.length>=6&&/יות$/.test(x))v.push(x.slice(0,-3));else if(x.length>=5&&/(ימ|ות)$/.test(x)){v.push(x.slice(0,-2));if(/ות$/.test(x))v.push(x.slice(0,-2)+'ת')}});
  v.slice().forEach(function(x){if(SYN[x]&&v.indexOf(SYN[x])<0)v.push(SYN[x])});
  return v}
// relevance: title match beats description, which beats category/owner
function score(l,words){var t=norm(l.t),d=norm(l.d||''),sc=0;
  words.forEach(function(w){var best=0;variants(w).forEach(function(x){var b=0;if((' '+t).indexOf(' '+x)>-1)b=15;else if(t.indexOf(x)>-1)b=10;else if(d.indexOf(x)>-1)b=3;else if(hayOf(l).indexOf(x)>-1)b=1;if(b>best)best=b});sc+=best});
  if(t.indexOf(words.join(' '))===0)sc+=5;
  return sc}
function ed1(a,b){
  if(a===b)return true;var la=a.length,lb=b.length;if(Math.abs(la-lb)>1)return false;
  var i=0,j=0,d=0;
  while(i<la&&j<lb){if(a[i]===b[j]){i++;j++;continue}if(++d>1)return false;if(la>lb)i++;else if(lb>la)j++;else{i++;j++}}
  return d+(la-i)+(lb-j)<=1;
}
function lev(a,b){
  var m=a.length,n=b.length,p=[],i,j;for(j=0;j<=n;j++)p[j]=j;
  for(i=1;i<=m;i++){var prev=p[0],c;p[0]=i;for(j=1;j<=n;j++){c=p[j];p[j]=Math.min(p[j]+1,p[j-1]+1,prev+(a[i-1]===b[j-1]?0:1));prev=c}}
  return p[n];
}
function hayOf(l){return l.n||(l.n=norm(l.t+' '+l.d+' '+l.c+' '+(l.s||'')+' '+(l.o||'')))}
function wordHit(l,w){
  var hay=hayOf(l);
  // אות בודדת (כמו "ב" ב"שנה ב") מתאימה רק לתחילת מילה
  if(w.length<2)return (' '+hay).indexOf(' '+w)>-1;
  var v=variants(w);for(var i=0;i<v.length;i++)if(hay.indexOf(v[i])>-1)return true;
  if(w.length<5)return false;
  var tk=l.tk||(l.tk=hay.split(' ').filter(function(t){return t.length>=4}));
  for(var k=0;k<tk.length;k++)if(ed1(w,tk[k])||(tk[k].length>w.length&&ed1(w,tk[k].slice(0,w.length))))return true;
  return false;
}
// "אולי התכוונת": לכל מילה, המילה הקרובה ביותר מהמסמכים. ההצעה מוצגת כפי שהמילה כתובה במסמך (עם אותיות סופיות)
var TOFIN={'כ':'ך','מ':'ם','נ':'ן','פ':'ף','צ':'ץ'};
function didYouMean(words,V){
  var voc={};
  V.forEach(function(l){String(l.t+' '+l.d+' '+l.c+' '+(l.s||'')).split(/\s+/).forEach(function(raw){
    var k=norm(raw);if(k.length>=3&&k.indexOf(' ')<0&&!voc[k])voc[k]=raw.replace(/^[^\u05D0-\u05EA\w]+|[^\u05D0-\u05EA\w"״'׳]+$/g,'')})});
  var vs=Object.keys(voc),ch=false,keys=[];
  var out=words.map(function(w){
    if(w.length<3||voc[w]){keys.push(w);return voc[w]||w.replace(/[כמנפצ]$/,function(c){return TOFIN[c]})}
    var best='',bd=w.length>=5?3:2; // עד 2 שינויים במילה של 5 אותיות ומעלה, אחד במילה קצרה
    vs.forEach(function(t){if(Math.abs(t.length-w.length)>2)return;var d=lev(w,t);if(d<bd){bd=d;best=t}});
    if(!best){keys.push(w);return w.replace(/[כמנפצ]$/,function(c){return TOFIN[c]})}
    ch=true;keys.push(best);return voc[best];
  });
  if(!ch)return '';
  var ok=V.some(function(l){return keys.every(function(w){return wordHit(l,w)})});
  return ok?out.join(' '):'';
}
// תג"ב: כמה ימים נשארו (לפי התאריך בדפדפן). null = אין תג"ב
var T0=new Date();T0.setHours(0,0,0,0);
// אם הדף נשאר פתוח: שגרה שהמועד שלה עבר עוברת למועד הבא (באותה שעה מקומית), ו"היום" מתעדכן אחרי חצות
function roll(){
  T0=new Date();T0.setHours(0,0,0,0);
  var now=Date.now();
  D.links.forEach(function(l){
    if(!l.rec||!l.dueTs||l.dueTs>=now)return;
    var d=new Date(l.dueTs),step=l.rec.indexOf('שבועיים')>-1?14:7;
    while(d.getTime()<now)d.setDate(d.getDate()+step);
    l.dueTs=d.getTime();l.due=d.getFullYear()+'-'+('0'+(d.getMonth()+1)).slice(-2)+'-'+('0'+d.getDate()).slice(-2);
  });
}
function left(l){if(!l.due)return null;var p=l.due.split('-');return Math.round((new Date(+p[0],p[1]-1,+p[2])-T0)/864e5)}
function past(l){return !!l.dueTs&&l.dueTs<Date.now()}
// "למילוי" = תג"ב חד-פעמי שעוד לא עבר, או שגרה שהמועד שלה בעוד יומיים או פחות
function isTodo(l){return !!l.due&&!past(l)&&(!l.rec||left(l)<=2)}
// "✓ מילאתי": kept only on this device, keyed by link + due date, so it resets by itself when the next cycle starts
var DONE={};try{DONE=JSON.parse(store('gesharim_done')||'{}')||{}}catch(e){}
function doneKey(l){return l.u+'|'+l.due}
function isDone(l){return !!(l.due&&DONE[doneKey(l)])}
function setDone(l,on){var k=doneKey(l);if(on)DONE[k]=Date.now();else delete DONE[k];
  var cut=Date.now()-60*864e5;Object.keys(DONE).forEach(function(x){if(DONE[x]<cut)delete DONE[x]});store('gesharim_done',JSON.stringify(DONE))}
var DAYN=['א׳','ב׳','ג׳','ד׳','ה׳','ו׳','ש׳'];
function dueTag(l){
  var n=left(l);if(n===null)return '';var p=l.due.split('-'),d=p[2]+'/'+p[1],at=l.dueT?' עד '+l.dueT:'';
  var rec=l.rec?'<span class="tag rec">🔁 '+l.rec+'</span>':'';
  if(past(l))return '<span class="tag due past">התג"ב עבר ('+d+')</span>';
  var txt=n===0?'⏰ היום'+(at||'!'):n===1?'⏰ מחר'+at:n<=3?'⏰ עוד '+n+' ימים':'📅 עד יום '+DAYN[new Date(+p[0],p[1]-1,+p[2]).getDay()]+' '+d+(l.dueT?' '+l.dueT:'');
  return '<span class="tag due'+(n<=3?' soon':'')+'" title="למילוי עד '+d+(l.dueT?' '+l.dueT:'')+'">'+txt+'</span>'+rec;
}
var TYPES={doc:'מסמכים',slides:'מצגות',sheet:'גיליונות',form:'טפסים',folder:'תיקיות',file:'קבצים',link:'קישורים'};
var FLAG=P+'<path d="M5 21V4M5 4h11l-2 4 2 4H5"/></svg>';
D.links.forEach(function(l,i){l.i=i});
// צבע ואימוג'י לכל קטגוריה. צבע מהגיליון מותאם לגוון קריא (כהה בבהיר, בהיר בכהה), ובלי צבע נבחר אחד מהפלטה
var PAL=['#0f766e','#2563eb','#d97706','#7c3aed','#db2777','#0891b2','#65a30d','#dc2626','#4f46e5','#ea580c'],CM={};
(function(){var all=(D.cats||[]).slice();D.links.forEach(function(l){if(all.indexOf(l.c)<0)all.push(l.c)});
  all.forEach(function(c,i){var m=(D.cm||{})[c]||{};CM[c]={e:esc(m.e||'')||'📂',c:m.c||PAL[i%PAL.length]}})})();
function hslOf(hex){
  var r=parseInt(hex.substr(1,2),16)/255,g=parseInt(hex.substr(3,2),16)/255,b=parseInt(hex.substr(5,2),16)/255;
  var mx=Math.max(r,g,b),mn=Math.min(r,g,b),l=(mx+mn)/2,h=0,s=0,d=mx-mn;
  if(d){s=d/(1-Math.abs(2*l-1));h=mx===r?((g-b)/d)%6:mx===g?(b-r)/d+2:(r-g)/d+4;h=Math.round(h*60);if(h<0)h+=360}
  return [h,Math.round(s*100)];
}
function tone(hex,l){var x=hslOf(hex),s=x[1]<8?x[1]:Math.max(x[1],50);return 'hsl('+x[0]+','+s+'%,'+l+'%)'}
// גוון טקסט קריא: מכהים (או מבהירים במצב כהה) עד ניגודיות 4.5 לפחות מול הרקע, לפי תקן הנגישות
function lum(h,s,l){s/=100;l/=100;var k=function(n){return (n+h/30)%12},a=s*Math.min(l,1-l);
  var f=function(n){var c=l-a*Math.max(-1,Math.min(k(n)-3,Math.min(9-k(n),1)));return c<=.03928?c/12.92:Math.pow((c+.055)/1.055,2.4)};
  return .2126*f(0)+.7152*f(8)+.0722*f(4)}
function readable(hex,dark){
  var x=hslOf(hex),s=x[1]<8?x[1]:Math.max(x[1],50),bg=dark?.0107:1,l=dark?72:40;
  for(var i=0;i<30;i++){var L=lum(x[0],s,l),r=dark?(L+.05)/(bg+.05):(bg+.05)/(L+.05);if(r>=4.6)break;l+=dark?2:-2}
  return 'hsl('+x[0]+','+s+'%,'+l+'%)';
}
var TONES={};
function cvars(c){
  if(TONES[c])return TONES[c];
  var m=CM[c]||{c:'#64748b'};
  return TONES[c]='--cc:'+readable(m.c,false)+';--cs:'+tone(m.c,93)+';--ccd:'+readable(m.c,true)+';--csd:'+tone(m.c,20);
}
var VIEW=store('gesharim_view')==='list'?'list':'grid',SORT=store('gesharim_sort')||'sheet',FTYPE='',ARCH_OPEN=false,HRE=null;
if(!/^(sheet|az|new|top)$/.test(SORT))SORT='sheet';
// מיון בתוך הקטגוריות. "סדר מומלץ" = הסדר בגיליון
function sorter(){
  if(SORT==='az')return function(a,b){return a.t.localeCompare(b.t,'he')};
  if(SORT==='new')return function(a,b){return b.when-a.when};
  if(SORT==='top')return function(a,b){return b.v-a.v};
  return function(a,b){return a.i-b.i};
}
// הדגשת מילות החיפוש: סלחני כמו החיפוש עצמו (גרשיים, מקפים ואותיות סופיות באמצע מילה)
var FINS={'כ':'[כך]','מ':'[מם]','נ':'[נן]','פ':'[פף]','צ':'[צץ]'};
function makeHre(words){
  var gap='["\'\x60״׳ְ-ׇ_.,:;()/|+–—-]*';
  var parts=words.filter(function(w){return w.length>1}).map(function(w){
    return w.split('').map(function(c){return FINS[c]||c.replace(/[-.*+?^$(){}|[\]\\\/]/g,'\\$&')}).join(gap);
  });
  return parts.length?new RegExp(parts.join('|'),'gi'):null;
}
function hl(t){
  t=String(t);if(!HRE)return esc(t);
  var out='',last=0,m;HRE.lastIndex=0;
  while((m=HRE.exec(t))){if(!m[0]){HRE.lastIndex++;continue}out+=esc(t.slice(last,m.index))+'<mark>'+esc(m[0])+'</mark>';last=m.index+m[0].length}
  return out+esc(t.slice(last));
}
// showCat: להציג את שם הקטגוריה בכרטיס (באזורים שמערבבים קטגוריות)
function card(l,showCat){
  var f=!!FAV[l.u],u=esc(l.u),n=left(l);
  var tags=(l.x?'<span class="tag arch">🗄️ בארכיון</span>':'')+dueTag(l)+(l.p?'<span class="tag pin">📌 חשוב</span>':'')+(l.isNew?'<span class="tag new">חדש</span>':'')+(l.isUpd?'<span class="tag upd">עודכן</span>':'')+
    (role==='all'&&l.a!=='all'?'<span class="tag aud">'+AUD[l.a]+'</span>':'');
  var cat=showCat?'<span class="catchip">'+(CM[l.c]?CM[l.c].e+' ':'')+esc(l.c)+'</span>':'';
  return '<div class="cw cat'+(n!==null&&!past(l)&&n<=3?' hot':'')+(l.x?' old':'')+'" style="'+cvars(l.c)+'"><a class="card" href="'+u+'" target="_blank" rel="noopener" data-u="'+u+'"><div class="ic t-'+l.type+'">'+ICON[l.type]+'</div><div class="body">'+
    '<div class="tt">'+hl(l.t)+'</div>'+(l.d?'<div class="dd">'+hl(l.d)+'</div>':'')+
    '<div class="meta">'+tags+cat+'<span>'+KIND[l.type]+'</span>'+(l.o?'<span class="own" title="אחראי על המסמך">👤 '+esc(l.o)+'</span>':'')+'</div></div></a>'+
    '<div class="acts"><button class="act'+(f?' on':'')+'" data-act="fav" data-u="'+u+'" title="'+(f?'הסרה מהמועדפים':'הוספה למועדפים')+'" aria-label="מועדפים: '+esc(l.t)+'" aria-pressed="'+f+'">'+
      P.replace('fill="none"','fill="'+(f?'currentColor':'none')+'"')+STAR+'</button>'+
    (l.due&&!past(l)?'<a class="act" href="'+esc(calUrl(l))+'" target="_blank" rel="noopener" title="הוספה ליומן" aria-label="הוספה ליומן: '+esc(l.t)+'">'+CAL+'</a>':'')+
    '<button class="act" data-act="copy" data-u="'+u+'" title="העתקת קישור" aria-label="העתקת קישור: '+esc(l.t)+'">'+COPY+'</button>'+
    '<a class="act" href="https://wa.me/?text='+esc(encodeURIComponent(l.t+'\n'+l.u))+'" target="_blank" rel="noopener" title="שליחה בוואטסאפ" aria-label="שליחה בוואטסאפ: '+esc(l.t)+' (נפתח בלשונית חדשה)">'+WA+'</a>'+
    '<button class="act" data-act="report" data-u="'+u+'" title="דיווח על טעות" aria-label="דיווח על טעות: '+esc(l.t)+'">'+FLAG+'</button></div></div>';
}
function grid(items,showCat){return '<div class="grid">'+items.map(function(l){return card(l,showCat)}).join('')+'</div>'}
// תת-קטגוריות: מסמכים בלי תת-קטגוריה ראשונים, ואחריהם כל תת-קטגוריה לפי הסדר שבו היא מופיעה לראשונה בגיליון
// קטגוריות ותת-קטגוריות נטענות מקופלות. OPEN/SOPEN = מה שהמשתמשת פתחה. בחיפוש או בסינון הכל פתוח (FORCE)
var OPEN={},SOPEN={},FORCE=false,ALLC=[],ALLS=[];
function bySubs(items,cat){
  var g={},first={};
  items.forEach(function(l){var k=l.s||'';(g[k]=g[k]||[]).push(l);if(!(k in first)||l.i<first[k])first[k]=l.i});
  var keys=Object.keys(g);
  if(keys.length===1&&!keys[0])return grid(items);
  keys.sort(function(a,b){return (a?1:0)-(b?1:0)||first[a]-first[b]});
  return keys.map(function(k){
    if(!k)return grid(g[k]);
    var key=cat+'|'+k,open=FORCE||!!SOPEN[key];ALLS.push(key);
    return '<button type="button" class="subh" data-sub="'+esc(k)+'" data-sk="'+esc(key)+'" aria-expanded="'+open+'"><span class="st">'+esc(k)+'</span><span class="n">'+g[k].length+'</span><span class="chev" aria-hidden="true"></span></button>'+
      (open?'<div class="subgrid">'+grid(g[k])+'</div>':'');
  }).join('');
}
// max: כמה כרטיסים להציג לפני כפתור "הצג עוד" (0 = הכל). cat: אזור של קטגוריה אחת (עם הצבע שלה ותת-קטגוריות)
var NAV=[];
function section(id,icon,title,items,max,cat){
  if(!items.length)return '';
  NAV.push({id:id,t:title,n:items.length,c:cat});
  if(cat){
    var open=FORCE||!!OPEN[cat],subs=[];ALLC.push(cat);
    items.forEach(function(l){if(l.s&&subs.indexOf(l.s)<0)subs.push(l.s)});
    return '<section class="sec cat catsec'+(open?' open':'')+'" id="'+id+'" data-t="'+esc(title)+'" style="'+cvars(cat)+'">'+
      '<button type="button" class="cath" data-cat="'+esc(cat)+'" aria-expanded="'+open+'"><span class="hi">'+(CM[cat]?CM[cat].e:icon)+'</span>'+
      '<span class="ct"><b>'+esc(title)+'</b>'+(subs.length?'<small>'+esc(subs.join(' · '))+'</small>':'')+'</span><span class="n">'+items.length+'</span><span class="chev" aria-hidden="true"></span></button>'+
      (open?'<div class="catbody">'+bySubs(items,cat)+'</div>':'')+'</section>';
  }
  var cut=max&&items.length>max,show=cut?items.slice(0,max):items;
  return '<section class="sec" id="'+id+'" data-t="'+esc(title)+'"><h2><span class="hi">'+icon+'</span>'+esc(title)+' <span class="n">'+items.length+'</span></h2>'+
    grid(show,true)+(cut?'<button class="more" data-more>הצג עוד '+(items.length-max)+'</button>':'')+'</section>';
}
function tools(V){
  var have={};V.forEach(function(l){have[l.type]=(have[l.type]||0)+1});
  if(FTYPE&&!have[FTYPE])FTYPE='';
  document.getElementById('ftype').innerHTML='<option value="">כל הסוגים</option>'+Object.keys(TYPES).filter(function(t){return have[t]}).map(function(t){
    return '<option value="'+t+'"'+(t===FTYPE?' selected':'')+'>'+TYPES[t]+' ('+have[t]+')</option>'}).join('');
  document.getElementById('fsort').value=SORT;
  document.querySelectorAll('[data-view]').forEach(function(b){var on=b.dataset.view===VIEW;b.classList.toggle('on',on);b.setAttribute('aria-pressed',on)});
  document.body.classList.toggle('list',VIEW==='list');
}
function render(){
  roll();
  document.querySelectorAll('.chip').forEach(function(c){c.classList.toggle('on',c.dataset.r===role);c.setAttribute('aria-pressed',c.dataset.r===role)});
  var raw=document.getElementById('q').value,q=norm(raw),words=q.split(' ').filter(String);
  var hw=[];words.forEach(function(w){hw=hw.concat(variants(w))});
  HRE=makeHre(hw);FORCE=!!(words.length||FTYPE);ALLC=[];ALLS=[];
  var V=D.links.filter(seen),A=V.filter(function(l){return !l.x});
  var fresh=A.filter(function(l){return l.isNew||l.isUpd}).length,cats={};A.forEach(function(l){cats[l.c]=1});
  var todo=dueSoon(A).length;
  document.getElementById('bdue').textContent=todo;document.getElementById('bdue').hidden=!todo;
  document.getElementById('stats').innerHTML='<span class="stat"><b>'+A.length+'</b> מסמכים</span><span class="stat"><b>'+Object.keys(cats).length+'</b> קטגוריות</span>'+
    (todo?'<span class="stat">⏰ <b>'+todo+'</b> למילוי</span>':'')+(fresh?'<span class="stat">🆕 <b>'+fresh+'</b> חדשים ועודכנו</span>':'');
  var msgOne=function(m){
    return '<div class="msg '+m.lvl+'"><div class="mi">'+(m.lvl==='urgent'?'🔴':m.lvl==='important'?'⚠️':'💬')+'</div><div><b>'+esc(m.t)+'</b>'+
      (m.b?'<p>'+esc(m.b).replace(/\n/g,'<br>')+'</p>':'')+(m.date?'<small>'+m.date+'</small>':'')+'</div></div>';
  };
  var MS=q?[]:D.msgs.filter(seen),msgHtml=MS.map(msgOne).join('');
  // במסך הבית: דחופות וחשובות למעלה, רגילות אחרי "למילוי"
  var msgTop=MS.filter(function(m){return m.lvl!=='normal'}).map(msgOne).join(''),msgLow=MS.filter(function(m){return m.lvl==='normal'}).map(msgOne).join('');
  tools(q?V:A);
  var pills=document.getElementById('pills');
  // מסך הבית: כשאין חיפוש או סינון. חיפוש תמיד מציג תוצאות מכל המסמכים
  var home=TAB==='home'&&!q&&!FTYPE;
  document.querySelector('.tools').hidden=home;
  // במסך הבית המדדים מחליפים את שורת המספרים שבכותרת, וההודעות באות אחריהם
  document.getElementById('stats').hidden=home||!!q;
  announce(q||FTYPE?'':' ');
  document.getElementById('msgs').innerHTML=home?'':msgHtml;
  if(home){
    document.getElementById('out').innerHTML=renderHome(A,msgTop,msgLow);
    pills.innerHTML=tabsHtml();
    spy();return;
  }
  var L=V.filter(function(l){
    if(FTYPE&&l.type!==FTYPE)return false;
    if(!words.length)return true;
    return words.every(function(w){return wordHit(l,w)});
  });
  LASTN=L.length;
  if(!L.length){
    pills.innerHTML=tabsHtml();
    var dym=words.length?didYouMean(words,V):'';
    announce('לא נמצאו מסמכים'+(dym?'. אולי התכוונת: '+dym:''));
    document.getElementById('out').innerHTML='<div class="nores"><div class="big" aria-hidden="true">🔍</div><h3>לא נמצאו מסמכים'+(q?' עבור "'+esc(raw)+'"':'')+(FTYPE?' מסוג '+TYPES[FTYPE]:'')+'</h3>'+
      (dym?'<p class="dym">אולי התכוונת: <button type="button" data-sugq="'+esc(dym)+'">'+esc(dym)+'</button></p>':'<p>אפשר לנסות מילה אחת, או מילה קצרה יותר.</p>')+
      '<div class="nbs">'+(q||FTYPE?'<button type="button" class="nb" data-clearq>✕ ניקוי החיפוש</button>':'')+'<button type="button" class="nb" data-addform>🔎 חסר מסמך? ספרו לנו</button></div>'+
      (q?'<p>או בוחרים נושא:</p>'+tilesHtml(V.filter(function(l){return !l.x})):'')+'</div>';
    spy();return;
  }
  // בחיפוש מוצגים גם מסמכים מהארכיון (עם תג). בלי חיפוש הם רק באזור הארכיון בתחתית
  var act=q?L:L.filter(function(l){return !l.x}),srt=sorter();
  NAV=[];var h='';
  if(q){
    var cj=(D.cats||[]).filter(function(c){return q.length>=3&&norm(c).indexOf(q)>-1});
    if(cj.length)h+='<div class="catjump">'+cj.map(function(c){return '<button type="button" class="tile cat" data-tile="'+esc(c)+'" style="'+cvars(c)+'"><span class="te" aria-hidden="true">'+(CM[c]?CM[c].e:'📂')+'</span><b>לכל הקטגוריה "'+esc(c)+'"</b></button>'}).join('')+'</div>';
    if(L.length>5){var top=act.map(function(l){return {l:l,s:score(l,words)}}).filter(function(x){return x.s>=10}).sort(function(a,b){return b.s-a.s}).slice(0,5).map(function(x){return x.l});
      h+=section('s-top','🎯','התאמות מובילות',top)}
  }
  if(!q){
    h+=section('s-fav','⭐','המועדפים שלי',L.filter(function(l){return FAV[l.u]}));
    // מסמך מופיע רק באזור העליון הראשון שמתאים לו: למילוי > שגרות > חשוב עכשיו > חדש ועודכן
    var byDue=function(a,b){return a.dueTs-b.dueTs},top=function(l){return isTodo(l)||!!l.rec};
    h+=section('s-due','⏰','למילוי עד תאריך',act.filter(isTodo).sort(byDue));
    h+=section('s-rec','🔁','שגרות קבועות',act.filter(function(l){return l.rec&&!isTodo(l)}).sort(byDue));
    h+=section('s-pin','📌','חשוב עכשיו',act.filter(function(l){return l.p&&!top(l)}));
    h+=section('s-new','🆕','חדש ועודכן ב-'+D.days+' הימים האחרונים',act.filter(function(l){return (l.isNew||l.isUpd)&&!l.p&&!top(l)}).sort(function(a,b){return b.when-a.when}),MORE?0:FRESH_MAX);
  }
  var cs=(D.cats||[]).slice();act.forEach(function(l){if(cs.indexOf(l.c)<0)cs.push(l.c)});
  var ch='';cs.forEach(function(c,i){ch+=section('s-c'+i,'📂',c,act.filter(function(l){return l.c===c}).sort(srt),0,c)});
  // כותרת לרשימת הקטגוריות, עם כפתור פתיחה/צמצום של הכל (לא בחיפוש, שבו הכל פתוח ממילא)
  if(ch){
    var allOpen=ALLC.every(function(c){return OPEN[c]})&&ALLS.every(function(k){return SOPEN[k]});
    h+='<div class="cathead"><h2><span class="hi">📂</span>'+(FORCE?'תוצאות לפי קטגוריה':'קטגוריות')+'</h2>'+
      (FORCE?'':'<button type="button" class="xall" data-xall="'+(allOpen?'1':'')+'">'+(allOpen?'▴ צמצום הכל':'▾ פתיחת הכל')+'</button>')+'</div>'+ch;
  }
  var AR=q?[]:L.filter(function(l){return l.x}).sort(srt);
  if(AR.length){
    NAV.push({id:'s-arch',t:'ארכיון',n:AR.length});
    h+='<section class="sec archs" id="s-arch" data-t="ארכיון"><button class="archt" type="button" data-arch aria-expanded="'+ARCH_OPEN+'"><span class="hi">🗄️</span>ארכיון <span class="n">'+AR.length+'</span><span class="chev">'+(ARCH_OPEN?'▴':'▾')+'</span></button>'+
      (ARCH_OPEN?'<p class="archnote">מסמכים שהוחלפו או כבר לא בשימוש. נשמרים כאן למקרה שצריך לחזור אליהם.</p>'+grid(AR,true):'')+'</section>';
  }
  document.getElementById('out').innerHTML=h;
  if(q||FTYPE)announce(L.length===1?'נמצא מסמך אחד':'נמצאו '+L.length+' מסמכים');
  pills.innerHTML=tabsHtml()+'<span class="tabsep" aria-hidden="true"></span>'+(q||FTYPE?'<div class="res">'+L.length+' תוצאות'+(FTYPE?' · '+TYPES[FTYPE]:'')+'</div>':NAV.map(function(s){
    return '<button class="pill'+(s.c?' cat':'')+'" data-go="'+s.id+'"'+(s.c?' data-c="'+esc(s.c)+'"':'')+(s.c?' style="'+cvars(s.c)+'"':'')+'>'+(s.c?'<i class="dot"></i>':'')+esc(s.t.replace(/ ב-\d+ הימים האחרונים/,''))+'<small>'+s.n+'</small></button>';
  }).join(''));
  spy();
}
// one source for every "to fill" number: open due dates in the next 7 days (the badge, the stats line and the home tiles agree)
function dueSoon(A){return A.filter(function(l){return l.due&&!past(l)&&left(l)<=7&&!isDone(l)})}
// screen-reader announcement of the search result count (debounced, so typing is not read letter by letter)
var ANN;function announce(t){clearTimeout(ANN);if(!t)return;ANN=setTimeout(function(){var e=document.getElementById('srlive');if(e)e.textContent=t.trim()},600)}
// ---- מסך הבית: מה צריך למלא ומתי, ומה חדש. TAB = 'home' (ברירת המחדל) או 'all' (כל המסמכים)
var TAB='home';
function dueDate(l){var p=l.due.split('-');return {d:p[2]+'/'+p[1],w:DAYN[new Date(+p[0],p[1]-1,+p[2]).getDay()]}}
function countdown(l){
  var n=left(l),h=(l.dueTs-Date.now())/36e5;
  if(n===0)return h<6&&h>0?'עוד '+Math.max(1,Math.round(h))+' שעות':'היום'+(l.dueT?' עד '+l.dueT:'');
  if(n===1)return 'מחר'+(l.dueT?' עד '+l.dueT:'');
  return 'בעוד '+n+' ימים'+(l.dueT?' · עד '+l.dueT:'');
}
function hrowDue(l){
  var n=left(l),dd=dueDate(l),u=esc(l.u),dn=isDone(l);
  return '<div class="hrow'+(n<=1&&!dn?' hot':'')+(dn?' isdone':'')+'"><div class="hdate"><small>יום '+dd.w+'</small><b>'+dd.d+'</b></div>'+
    '<div class="hbody"><a href="'+u+'" target="_blank" rel="noopener" data-log="'+u+'">'+esc(l.t)+'</a>'+
    '<div class="hmeta"><span class="tag due'+(n<=3?' soon':'')+'">⏰ '+countdown(l)+'</span>'+(l.rec?'<span class="tag rec">🔁 '+l.rec+'</span>':'')+
    '<span class="catchip" style="'+cvars(l.c)+'">'+(CM[l.c]?CM[l.c].e+' ':'')+esc(l.c)+'</span></div></div>'+
    '<button type="button" class="donebtn" data-done="'+u+'" aria-pressed="'+dn+'" aria-label="מילאתי: '+esc(l.t)+'" title="'+(dn?'בטל סימון':'סמנו שמילאתם. יתאפס במחזור הבא')+'">'+(dn?'✓ מולא':'✓ מילאתי')+'</button>'+
    '<a class="act" href="'+esc(calUrl(l))+'" target="_blank" rel="noopener" title="הוספה ליומן" aria-label="הוספה ליומן: '+esc(l.t)+'">'+CAL+'</a></div>';
}
function ago(ts){var d=Math.floor((Date.now()-ts)/864e5);return d<=0?'היום':d===1?'אתמול':'לפני '+d+' ימים'}
function hrowNew(l){
  var u=esc(l.u);
  return '<div class="hrow"><div class="ic t-'+l.type+'">'+ICON[l.type]+'</div>'+
    '<div class="hbody"><a href="'+u+'" target="_blank" rel="noopener" data-log="'+u+'">'+esc(l.t)+'</a>'+
    '<div class="hmeta"><span class="tag '+(l.isNew?'new">חדש':'upd">עודכן')+'</span><span>'+ago(l.when)+'</span>'+
    '<span class="catchip" style="'+cvars(l.c)+'">'+(CM[l.c]?CM[l.c].e+' ':'')+esc(l.c)+'</span></div></div></div>';
}
// אריחי נושאים: אימוג'י, צבע ומספר מסמכים. לחיצה פותחת את הקטגוריה בכל המסמכים
function tilesHtml(A){
  var cs=(D.cats||[]).slice(),n={};
  A.forEach(function(l){n[l.c]=(n[l.c]||0)+1;if(cs.indexOf(l.c)<0)cs.push(l.c)});
  cs=cs.filter(function(c){return n[c]});
  if(!cs.length)return '';
  return '<div class="tiles">'+cs.map(function(c){
    return '<button type="button" class="tile cat" data-tile="'+esc(c)+'" style="'+cvars(c)+'"><span class="te" aria-hidden="true">'+(CM[c]?CM[c].e:'📂')+'</span><b>'+esc(c)+'</b><small>'+(n[c]===1?'מסמך אחד':n[c]+' מסמכים')+'</small></button>';
  }).join('')+'</div>';
}
function goCat(c){
  var q=document.getElementById('q');q.value='';FTYPE='';TAB='all';OPEN[c]=true;render();
  var el=[].filter.call(document.querySelectorAll('.catsec'),function(s){return s.dataset.t===c})[0];
  // אחרי מעבר לשונית הדף נבנה מחדש, אז גוללים בפריים הבא ובלי אנימציה (גלילה חלקה נקטעת)
  requestAnimationFrame(function(){if(el)el.scrollIntoView({block:'start'});else window.scrollTo({top:0})});
}
// הקיצורים שלי: מועדפים ומה שפתחו לאחרונה, גלויים במסך הבית (לא מוחבאים בתפריט)
function mineHtml(A){
  var by={};A.forEach(function(l){by[l.u]=l});
  var fav=A.filter(function(l){return FAV[l.u]}),rec=RECENT.map(function(u){return by[u]}).filter(Boolean).slice(0,6);
  if(!fav.length&&!rec.length)return '<section class="sec" id="h-mine" data-t="הקיצורים שלי"><h2><span class="hi">⚡</span>הקיצורים שלי</h2><div class="hempty">לוחצים ☆ על מסמך, והוא יופיע כאן. גם מסמכים שפתחתם לאחרונה יופיעו כאן.</div></section>';
  var chip=function(l){var u=esc(l.u);
    return '<a class="qk cat" style="'+cvars(l.c)+'" href="'+u+'" target="_blank" rel="noopener" data-log="'+u+'" title="'+esc(l.t)+'"><span class="ic t-'+l.type+'" aria-hidden="true">'+ICON[l.type]+'</span><span class="qt">'+esc(l.t)+'</span></a>'};
  var h='<section class="sec" id="h-mine" data-t="הקיצורים שלי"><h2><span class="hi">⚡</span>הקיצורים שלי</h2>';
  if(fav.length)h+='<div class="hgroup">⭐ מועדפים</div><div class="qks">'+fav.map(chip).join('')+'</div>';
  if(rec.length)h+='<div class="hgroup">🕘 פתחתי לאחרונה</div><div class="qks">'+rec.map(chip).join('')+'</div>';
  return h+'</section>';
}
// intent shortcuts under the search box, for people who do not know what to type. Only those with results are shown.
var INTENTS=[['📝 טפסים למילוי',{t:'form'}],['📊 מצגות',{t:'slides'}],['👀 תצפיות',{q:'תצפית'}],['📋 נהלים',{q:'נוהל'}],['🎯 אקזיט טיקט',{q:'אקזיט'}],['🎓 זה"ת',{q:'זהת'}]];
function intentsHtml(V){
  var out=INTENTS.filter(function(x){var o=x[1];return V.some(function(l){return o.t?l.type===o.t:wordHit(l,norm(o.q))})});
  if(out.length<2)return '';
  return '<div class="intents" role="group" aria-label="קיצורי חיפוש">'+out.map(function(x){return '<button type="button" class="intent" data-intent="'+INTENTS.indexOf(x)+'">'+x[0]+'</button>'}).join('')+'</div>';
}
function renderHome(A,msgTop,msgLow){
  var dueAll=A.filter(function(l){return l.due&&!past(l)}).sort(function(a,b){return a.dueTs-b.dueTs});
  var due=dueAll.filter(function(l){return !isDone(l)}),doneL=dueAll.filter(isDone);
  var week=dueSoon(A),urgent=due.filter(function(l){return left(l)<=1});
  var fresh=A.filter(function(l){return l.isNew||l.isUpd}).sort(function(a,b){return b.when-a.when});
  var pins=A.filter(function(l){return l.p});
  NAV=[];
  var h='<div class="kpis">'+
    '<button type="button" class="kpi'+(urgent.length?' hot':'')+'" data-jump="s-due"><b>'+urgent.length+'</b><span>למילוי היום או מחר</span></button>'+
    '<button type="button" class="kpi" data-jump="s-due"><b>'+week.length+'</b><span>למילוי ב-7 הימים הקרובים</span></button>'+
    '<button type="button" class="kpi" data-jump="h-new"><b>'+fresh.length+'</b><span>חדשים ועודכנו</span></button></div>';
  h=intentsHtml(A)+(msgTop||'')+h;
  // ⏰ למילוי, לפי מועד: היום, מחר, השבוע, בהמשך
  var G=[['היום',function(n){return n===0}],['מחר',function(n){return n===1}],['השבוע',function(n){return n>=2&&n<=7}],['בהמשך',function(n){return n>7}]];
  h+='<section class="sec" id="s-due" data-t="למילוי"><h2><span class="hi">⏰</span>למילוי <span class="n">'+due.length+'</span></h2>';
  if(!due.length)h+='<div class="hempty">🎉 '+(doneL.length?'מילאת הכל. כל הכבוד!':'אין כרגע מסמכים למילוי')+'</div>';
  G.forEach(function(g){var items=due.filter(function(l){return g[1](left(l))});
    if(items.length)h+='<div class="hgroup">'+g[0]+' · '+items.length+'</div><div class="hlist">'+items.map(hrowDue).join('')+'</div>'});
  if(doneL.length)h+='<div class="hgroup">✓ מילאתי · '+doneL.length+'</div><div class="hlist">'+doneL.map(hrowDue).join('')+'</div>';
  h+='</section>';
  if(pins.length)h+=section('h-pin','📌','חשוב עכשיו',pins);
  h+=mineHtml(A);
  var tl=tilesHtml(A);
  if(tl)h+='<section class="sec" id="h-cats" data-t="לפי נושא"><h2><span class="hi">📂</span>לפי נושא</h2>'+tl+'</section>';
  if(msgLow)h+='<div class="hmsgs">'+msgLow+'</div>';
  // 🆕 חדש בפורטל
  h+='<section class="sec" id="h-new" data-t="חדש בפורטל"><h2><span class="hi">🆕</span>חדש ועודכן ב-'+D.days+' הימים האחרונים <span class="n">'+fresh.length+'</span></h2>';
  h+=fresh.length?'<div class="hlist">'+fresh.slice(0,8).map(hrowNew).join('')+'</div>'+(fresh.length>8?'<button type="button" class="hall" data-allnew>כל '+fresh.length+' החדשים ←</button>':'')
    :'<div class="hempty">אין מסמכים חדשים מאז '+D.days+' הימים האחרונים</div>';
  h+='</section>';
  NAV=[];
  return h;
}
function tabsHtml(){
  return '<button type="button" class="tab'+(TAB==='home'?' on':'')+'" data-tab="home"'+(TAB==='home'?' aria-current="page"':'')+'><span aria-hidden="true">🏠</span> בית</button>'+
    '<button type="button" class="tab'+(TAB==='all'?' on':'')+'" data-tab="all"'+(TAB==='all'?' aria-current="page"':'')+'><span aria-hidden="true">📚</span> כל המסמכים</button>';
}
function setTab(t){TAB=t;MORE=false;render();window.scrollTo({top:0})}

// פירורי לחם + סימון האזור הנוכחי בשורת הקטגוריות + כפתור "חזרה למעלה"
var CUR=null,ticking=false;
function spy(){
  ticking=false;
  var base=document.getElementById('pills').getBoundingClientRect().bottom+48,cur=null,sub=null;
  document.querySelectorAll('.sec').forEach(function(s){if(s.getBoundingClientRect().top<=base)cur=s});
  if(cur&&cur.getBoundingClientRect().bottom<=base)cur=null;
  if(cur)cur.querySelectorAll('.subh').forEach(function(x){if(x.getBoundingClientRect().top<=base)sub=x});
  var c=document.getElementById('crumb');
  if(cur){c.innerHTML='<button type="button" data-top>🏠 ראשי</button><span aria-hidden="true">›</span><b>'+esc(cur.dataset.t.replace(/ ב-\d+ הימים האחרונים/,''))+'</b>'+(sub?'<span aria-hidden="true">›</span><b>'+esc(sub.dataset.sub)+'</b>':'');c.classList.add('show')}
  else c.classList.remove('show');
  var id=cur?cur.id:null;
  if(id!==CUR){
    CUR=id;
    document.querySelectorAll('.pill').forEach(function(p){
      var on=p.dataset.go===id;p.classList.toggle('on',on);
      if(on)p.scrollIntoView({block:'nearest',inline:'center'});
    });
  }
  document.getElementById('totop').classList.toggle('show',window.scrollY>700);
  // בנייד: כשהכותרת הגדולה יוצאת מהמסך, מופיע פס עליון דק
  document.getElementById('nav').classList.toggle('stuck',document.querySelector('.hero').getBoundingClientRect().bottom<1);
  var qf=document.activeElement===document.getElementById('q');
  var bn=qf?'search':id==='s-fav'?'fav':id==='s-due'?'due':TAB==='home'?'home':'';
  document.querySelectorAll('[data-bn]').forEach(function(b){b.classList.toggle('on',b.dataset.bn===bn);if(b.dataset.bn===bn)b.setAttribute('aria-current','true');else b.removeAttribute('aria-current')});
}
window.addEventListener('scroll',function(){if(!ticking){ticking=true;requestAnimationFrame(spy)}},{passive:true});
window.addEventListener('resize',function(){if(!ticking){ticking=true;requestAnimationFrame(spy)}});

document.querySelectorAll('.chip').forEach(function(c){c.onclick=function(){role=c.dataset.r;render()}});
// בקישור ייעודי (?role=m / ?role=n) מסתירים את בחירת הקהל. זו הסתרה בתצוגה בלבד, לא חסימת גישה.
if(ROLE0==='all')document.getElementById('seg').hidden=false;
else{var w=document.getElementById('who');w.textContent=ROLE0==='m'?'מש"קיות':'מנה"דים';w.hidden=false}
// יומן חיפושים: כשמפסיקים להקליד לשנייה וחצי נשלח הטקסט ומספר התוצאות (בלי פרטים מזהים)
var LASTN=0,LASTQ='',slt;
function logSearchSoon(){clearTimeout(slt);slt=setTimeout(function(){
  var r=document.getElementById('q').value.trim();
  if(r.length<2||r===LASTQ)return;LASTQ=r;
  if(window.google&&google.script&&google.script.run)google.script.run.logSearch(r,ROLE0,LASTN);
},1500)}
var qt;document.getElementById('q').oninput=function(){logSearchSoon();clearTimeout(qt);qt=setTimeout(function(){
  render();
  var t=document.querySelector('.tools'),y=t.getBoundingClientRect().top+window.scrollY-document.getElementById('nav').offsetHeight;
  if(window.scrollY>y)window.scrollTo({top:Math.max(0,y)});
},D.links.length>80?150:0)};
document.getElementById('pills').addEventListener('click',function(e){
  var t=e.target.closest('[data-tab]');
  if(t){var qq=document.getElementById('q');if(qq.value||FTYPE){qq.value='';FTYPE=''}setTab(t.dataset.tab);return}
  var b=e.target.closest('[data-go]');if(!b)return;
  if(b.dataset.c&&!OPEN[b.dataset.c]){OPEN[b.dataset.c]=true;render()}
  document.getElementById(b.dataset.go).scrollIntoView({behavior:'smooth',block:'start'});
});
document.getElementById('ftype').onchange=function(){FTYPE=this.value;render();window.scrollTo({top:0})};
document.getElementById('fsort').onchange=function(){SORT=this.value;store('gesharim_sort',SORT);render()};
document.querySelectorAll('[data-view]').forEach(function(b){b.onclick=function(){VIEW=b.dataset.view;store('gesharim_view',VIEW);render()}});
document.getElementById('crumb').addEventListener('click',function(e){if(e.target.closest('[data-top]'))window.scrollTo({top:0,behavior:'smooth'})});
document.getElementById('totop').onclick=function(){window.scrollTo({top:0,behavior:'smooth'})};
// שורת החיפוש צפה תמיד, אז לא צריך לגלול אליה
function focusSearch(){document.getElementById('q').focus({preventScroll:true});spy()}
// קפיצה לאזור. בחיפוש פעיל האזורים העליונים מוסתרים, אז קודם מנקים את החיפוש והסינון
function goSec(id,none){
  var q=document.getElementById('q');
  if(q.value||FTYPE){q.value='';FTYPE='';render()}
  var el=document.getElementById(id);
  if(el)el.scrollIntoView({behavior:'smooth',block:'start'});else toast(none);
}
document.getElementById('bnav').addEventListener('click',function(e){
  var b=e.target.closest('[data-bn]');if(!b)return;
  var k=b.dataset.bn;
  if(k==='home'){var q=document.getElementById('q');q.value='';FTYPE='';q.blur();setTab('home')}
  else if(k==='search')focusSearch();
  else if(k==='add')openForm();
  else if(k==='fav'){if(TAB!=='all'){TAB='all';render()}goSec('s-fav','עוד אין מועדפים. לוחצים ☆ על מסמך כדי להוסיף')}
  else if(k==='due'){if(TAB!=='home'){TAB='home';render()}goSec('s-due','אין כרגע מסמכים למילוי 🎉')}
});
document.getElementById('q').addEventListener('focus',spy);
document.getElementById('q').addEventListener('blur',function(){setTimeout(spy,50)});
// פתיחה וצמצום. אחרי צמצום, אם הכותרת ברחה מעל המסך, מחזירים אותה לתצוגה
function keepInView(el){
  if(!el)return;var top=el.getBoundingClientRect().top,nav=document.getElementById('nav').getBoundingClientRect().bottom;
  if(top<nav)el.scrollIntoView({block:'start'});
}
function toggleAll(open){
  ALLC.forEach(function(c){OPEN[c]=open});ALLS.forEach(function(k){SOPEN[k]=open});
  render();
  // תת-קטגוריות מופיעות רק אחרי שהקטגוריה שלהן נפתחה, אז בפתיחה עוברים פעם שנייה
  if(open){ALLS.forEach(function(k){SOPEN[k]=true});render()}
  keepInView(document.querySelector('.cathead'));
}
document.getElementById('out').addEventListener('click',function(e){
  var db=e.target.closest('[data-done]');
  if(db){var dl=BYU[db.getAttribute('data-done')];if(dl){var on=!isDone(dl);setDone(dl,on);render();toast(on?'✓ סומן כמולא. יתאפס במחזור הבא':'הסימון בוטל');
    var again=[].filter.call(document.querySelectorAll('[data-done]'),function(x){return x.getAttribute('data-done')===dl.u})[0];if(again)again.focus()}return}
  var it=e.target.closest('[data-intent]');
  if(it){var o=INTENTS[Number(it.dataset.intent)][1],qq=document.getElementById('q');TAB='all';
    if(o.t){qq.value='';FTYPE=o.t}else{FTYPE='';qq.value=o.q}render();window.scrollTo({top:0});return}
  var tb=e.target.closest('[data-tile]');
  if(tb){goCat(tb.dataset.tile);return}
  var sq=e.target.closest('[data-sugq]');
  if(sq){document.getElementById('q').value=sq.dataset.sugq;render();return}
  if(e.target.closest('[data-clearq]')){document.getElementById('q').value='';FTYPE='';setTab('home');return}
  if(e.target.closest('[data-addform]')){openForm('miss');var tq=document.getElementById('q').value.trim();if(tq&&!sf.title.value)sf.title.value=tq;return}
  var jp=e.target.closest('[data-jump]');
  if(jp){var el=document.getElementById(jp.dataset.jump);if(el)el.scrollIntoView({behavior:'smooth',block:'start'});return}
  if(e.target.closest('[data-allnew]')){TAB='all';MORE=true;render();goSec('s-new','');return}
  var hl=e.target.closest('a[data-log]');
  if(hl){opened(hl.getAttribute('data-log'));return}
  if(e.target.closest('button[data-more]')){MORE=true;render();return}
  var xa=e.target.closest('button[data-xall]');
  if(xa){toggleAll(!xa.dataset.xall);return}
  var ch=e.target.closest('button[data-cat]');
  if(ch){var c=ch.dataset.cat,id=ch.parentNode.id;OPEN[c]=!OPEN[c];render();keepInView(document.getElementById(id));return}
  var sh=e.target.closest('button[data-sk]');
  if(sh){var k=sh.dataset.sk,sid=sh.closest('.sec').id;SOPEN[k]=!SOPEN[k];render();
    keepInView([].filter.call(document.querySelectorAll('#'+sid+' [data-sk]'),function(x){return x.dataset.sk===k})[0]);return}
  if(e.target.closest('button[data-arch]')){
    ARCH_OPEN=!ARCH_OPEN;render();
    if(ARCH_OPEN)document.getElementById('s-arch').scrollIntoView({behavior:'smooth',block:'start'});
    return;
  }
  var b=e.target.closest('button[data-act]');
  if(b){
    var u=b.getAttribute('data-u');
    if(b.dataset.act==='fav'){if(FAV[u])delete FAV[u];else FAV[u]=1;saveFav();render();toast(FAV[u]?'נוסף למועדפים ⭐':'הוסר מהמועדפים')}
    else if(b.dataset.act==='report')openReport(u);
    else copy(u);
    return;
  }
  var a=e.target.closest('a.card');
  if(a)opened(a.getAttribute('data-u'));
});
// חזרה ללשונית אחרי שפתחו מסמך: מסך הבית מתעדכן, כדי ש"פתחתי לאחרונה" יראה אותו
document.addEventListener('visibilitychange',function(){if(!document.hidden&&TAB==='home'&&!document.getElementById('q').value&&!FTYPE)render()});

// ---- הצעת מסמך
// סגירה של כל החלונות: לחיצה ברקע, כפתור סגירה או Esc
// בזמן שחלון פתוח, הדף שמאחוריו לא נגלל
var MOPENER=null;
function focusables(m){return [].filter.call(m.querySelectorAll('a[href],button:not([disabled]),input:not([type=hidden]):not([name=website]),select,textarea'),function(x){return x.offsetParent!==null})}
function showM(m){if(!m.hidden)return;MOPENER=document.activeElement;m.hidden=false;document.body.classList.add('lock');
  var mn=document.querySelector('main');if(mn)mn.inert=true;
  setTimeout(function(){if(m.contains(document.activeElement))return;var f=focusables(m);(f[0]||m).focus()},60)}
function hideM(m){if(m.hidden)return;m.hidden=true;if(!document.querySelector('.modal:not([hidden])')){document.body.classList.remove('lock');
  var mn=document.querySelector('main');if(mn)mn.inert=false;if(MOPENER&&document.contains(MOPENER))try{MOPENER.focus()}catch(e){}}}
document.addEventListener('keydown',function(e){if(e.key!=='Tab')return;var m=document.querySelector('.modal:not([hidden])');if(!m)return;
  var f=focusables(m);if(!f.length)return;var a=f[0],z=f[f.length-1];
  if(!m.contains(document.activeElement)){e.preventDefault();a.focus()}else if(e.shiftKey&&document.activeElement===a){e.preventDefault();z.focus()}else if(!e.shiftKey&&document.activeElement===z){e.preventDefault();a.focus()}});
document.querySelectorAll('.modal').forEach(function(m){
  m.addEventListener('click',function(e){if(e.target===m||e.target.closest('[data-close]'))hideM(m)});
});
document.addEventListener('keydown',function(e){if(e.key==='Escape')document.querySelectorAll('.modal').forEach(hideM)});

// ---- דיווח על טעות
var rm=document.getElementById('rmodal'),rf=document.getElementById('rf'),RU='';
function openReport(u){
  RU=u;rf.hidden=false;document.getElementById('rok').hidden=true;document.getElementById('rerr').hidden=true;
  rf.reset();rf.name.value=store('gesharim_name')||'';
  document.querySelectorAll('#rquick button').forEach(function(b){b.classList.remove('on')});
  document.getElementById('rdoc').textContent=BYU[u]?BYU[u].t:'';
  showM(rm);
}
document.getElementById('rquick').addEventListener('click',function(e){
  var b=e.target.closest('button');if(!b)return;
  b.classList.toggle('on');b.setAttribute('aria-pressed',b.classList.contains('on'));
  rf.msg.value=[].map.call(document.querySelectorAll('#rquick button.on'),function(x){return x.textContent}).join(' · ');
});
rf.addEventListener('submit',function(e){
  e.preventDefault();
  var err=document.getElementById('rerr'),btn=document.getElementById('rbtn');
  function fail(m){err.textContent=m;err.hidden=false;btn.disabled=false;btn.textContent='שליחת דיווח'}
  var f={u:RU,msg:rf.msg.value.trim(),name:rf.name.value.trim(),website:rf.website.value};
  if(f.msg.length<3)return fail('נא לבחור או לכתוב מה הבעיה.');
  if(!(window.google&&google.script&&google.script.run))return fail('אפשר לשלוח רק מתוך הפורטל עצמו.');
  err.hidden=true;btn.disabled=true;btn.textContent='שולח...';
  if(f.name)store('gesharim_name',f.name);
  google.script.run.withSuccessHandler(function(r){
    if(!r||!r.ok)return fail((r&&r.msg)||'משהו השתבש. נסו שוב.');
    rf.hidden=true;var rk=document.getElementById('rok');rk.hidden=false;btn.disabled=false;btn.textContent='שליחת דיווח';
    rk.setAttribute('tabindex','-1');rk.focus();
  }).withFailureHandler(function(){fail('משהו השתבש. נסו שוב בעוד דקה.')}).reportIssue(f);
});

// ---- הוספה למסך הבית: הסבר, וטיפ חד-פעמי בנייד
var IOS=/iPhone|iPad|iPod/.test(navigator.userAgent);
document.addEventListener('click',function(e){
  if(e.target.closest('[data-a2hs]')){
    var ios=document.getElementById('h-ios'),and=document.getElementById('h-and');
    ios.parentNode.insertBefore(IOS?ios:and,IOS?and:ios);
    showM(document.getElementById('amodal'));
  }
  if(e.target.closest('[data-tipx]')){document.getElementById('tip').hidden=true;store('gesharim_tip','1')}
});
if(window.matchMedia('(max-width:700px)').matches&&!store('gesharim_tip'))document.getElementById('tip').hidden=false;

var modal=document.getElementById('modal'),sf=document.getElementById('sf'),SMODE='link';
function setMode(m){SMODE=m;var miss=m==='miss';
  document.querySelectorAll('[data-mode]').forEach(function(b){b.setAttribute('aria-pressed',String(b.dataset.mode===m))});
  document.getElementById('surl').hidden=miss;document.getElementById('shint').hidden=miss;
  document.getElementById('stl').textContent=miss?'איזה מסמך חסר?':'כותרת המסמך';
  sf.desc.placeholder=miss?'למה צריך אותו, איפה ראית אותו פעם...':'';}
document.querySelector('.modes').addEventListener('click',function(e){var b=e.target.closest('[data-mode]');if(b)setMode(b.dataset.mode)});
document.getElementById('scat').innerHTML=(D.cats.length?D.cats:['כללי']).map(function(c){return '<option value="'+esc(c)+'">'+esc(c.length>46?c.slice(0,45)+'…':c)+'</option>'}).join('');
function openForm(mode){
  sf.hidden=false;document.getElementById('sok').hidden=true;document.getElementById('serr').hidden=true;setMode(mode==='miss'?'miss':'link');
  sf.name.value=store('gesharim_name')||'';
  var r=sf.querySelector('input[name=aud][value="'+(ROLE0==='all'?'all':ROLE0)+'"]');if(r)r.checked=true;
  showM(modal);setTimeout(function(){(sf.name.value?sf.title:sf.name).focus()},50);
}
document.getElementById('fab').onclick=function(){openForm()};
sf.addEventListener('submit',function(e){
  e.preventDefault();
  var err=document.getElementById('serr'),btn=document.getElementById('sbtn');
  function fail(m){err.textContent=m;err.hidden=false;btn.disabled=false;btn.textContent='שליחה לאישור'}
  var f={name:sf.name.value.trim(),title:sf.title.value.trim(),url:SMODE==='miss'?'':sf.url.value.trim(),cat:sf.cat.value,desc:sf.desc.value.trim(),due:sf.due.value,website:sf.website.value,
    aud:(sf.querySelector('input[name=aud]:checked')||{}).value||'all',mode:SMODE};
  if(!f.name||!f.title)return fail(SMODE==='miss'?'נא למלא שם ומה חסר.':'נא למלא שם וכותרת.');
  if(SMODE!=='miss'&&!/^https:\/\/\S+$/.test(f.url))return fail('נא להדביק קישור מלא שמתחיל ב-https://');
  if(!(window.google&&google.script&&google.script.run))return fail('אפשר לשלוח רק מתוך הפורטל עצמו.');
  err.hidden=true;btn.disabled=true;btn.textContent='שולח...';
  store('gesharim_name',f.name);
  google.script.run.withSuccessHandler(function(r){
    if(!r||!r.ok)return fail((r&&r.msg)||'משהו השתבש. נסו שוב.');
    sf.reset();sf.hidden=true;var ok=document.getElementById('sok');ok.hidden=false;btn.disabled=false;btn.textContent='שליחה לאישור';
    ok.setAttribute('tabindex','-1');ok.focus();
  }).withFailureHandler(function(){fail('משהו השתבש. נסו שוב בעוד דקה.')}).submitDoc(f);
});
// הצהרת נגישות ופרטיות: חלון אחד עם תוכן משתנה. פרטי הקשר לנגישות מגיעים מהגדרות B7
function info(kind){
  var h,t;
  if(kind==='a11y'){t='♿ הצהרת נגישות';
    h='<p>אנחנו רוצים שהפורטל יהיה נוח לכל הצוות, כולל אנשים עם מוגבלות. הפורטל נבנה לפי התקן הישראלי ת"י 5568, ברמה AA של הנחיות WCAG.</p>'+
      '<h4>מה נעשה</h4><p>אפשר לעבוד רק עם מקלדת. יש תמיכה בקוראי מסך: כותרות, תוויות לכפתורים והכרזה על מספר תוצאות החיפוש. יש ניגודיות צבעים תקינה במצב בהיר ובמצב כהה, ותמיכה בהגדלת טקסט ובהפחתת אנימציות. אפשר להוסיף את הפורטל למסך הבית.</p>'+
      '<h4>מגבלות ידועות</h4><p>המסמכים עצמם נמצאים ב-Google Drive. הנגישות שלהם תלויה במסמך ובכלים של גוגל, ולא בפורטל.</p>'+
      '<h4>נתקלת בבעיה?</h4><p>'+(D.a11y?'פנו אל: '+esc(D.a11y)+'. ':'')+'אפשר גם לדווח דרך כפתור הדגל 🚩 בכל מסמך ולבחור "בעיית נגישות". נחזור אליך בהקדם.</p>'}
  else{t='🔒 פרטיות';
    h='<p>הפורטל לא מבקש להתחבר, ולא אוסף פרטים מזהים בזמן גלישה.</p><h4>מה נשמר</h4><p>• מילות החיפוש, בלי שם ובלי פרטים מזהים, כדי לשפר את הפורטל. נמחקות אחרי 90 יום.<br>'+
      '• בהצעת מסמך או בדיווח: השם שכתבת והתוכן. השם משמש רק לטיפול, לא מתפרסם, ונמחק חצי שנה אחרי הטיפול.<br>'+
      '• מועדפים, "פתחתי לאחרונה" ו"מילאתי" נשמרים רק בדפדפן שלך, ולא נשלחים לשום מקום.</p>'}
  document.getElementById('it').textContent=t;document.getElementById('itext').innerHTML=h;showM(document.getElementById('imodal'));
}
document.addEventListener('click',function(e){if(e.target.closest('[data-a11y]'))info('a11y');if(e.target.closest('[data-privacy]'))info('privacy')});
// כפתור "ניהול": רק במכשיר שכבר נכנס למסך הניהול (אסימון כניסה נשמר בו), או לחשבון מורשה
(function(){var k=store('gesharim_tok')||store('gesharim_adm'),b=document.getElementById('admbtn');
  if(!BASE||!(ADM||/^(t[a-f0-9]{48}|[a-f0-9]{64})$/.test(k||'')))return;b.href=BASE+'?admin=';b.hidden=false})();
render();
</script></body></html>`;

// ---------------------------------------------------------------- דף מסך הניהול
var ADMIN_ = String.raw`
<!DOCTYPE html><html lang="he" dir="rtl"><head><meta charset="utf-8"><title>ניהול · __TITLE__</title><meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<link rel="preconnect" href="https://fonts.googleapis.com"><link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?family=Heebo:wght@400;500;600;700;800&display=swap" rel="stylesheet">
<style>
:root{--bg:#f3f5fa;--surface:#fff;--surface2:#f6f8fc;--ink:#0b1324;--muted:#5b6478;--line:#e4e9f1;--brand:#0f766e;--brandt:#0f766e;--brand2:#14b8a6;--soft:#d5f5ef;
  --warn:#b45309;--warnbg:#fef3c7;--bad:#b91c1c;--badbg:#fee2e2;--info:#1d4ed8;--infobg:#dbeafe;--vio:#6d28d9;--viobg:#ede9fe;
  --shadow:0 1px 2px rgba(15,23,42,.04),0 4px 16px rgba(15,23,42,.06);--shadow2:0 12px 32px rgba(15,23,42,.16);--r:16px}
@media (prefers-color-scheme:dark){:root{--bg:#0a0f1c;--surface:#121a2b;--surface2:#0e1524;--ink:#e8edf6;--muted:#9aa6bb;--line:#22304a;--soft:rgba(20,184,166,.16);--brandt:#5eead4;
  --warn:#fcd34d;--warnbg:rgba(245,158,11,.16);--bad:#fca5a5;--badbg:rgba(239,68,68,.16);--info:#93c5fd;--infobg:rgba(59,130,246,.18);--vio:#c4b5fd;--viobg:rgba(139,92,246,.18);
  --shadow:0 1px 2px rgba(0,0,0,.35);--shadow2:0 12px 32px rgba(0,0,0,.6)}}
*{box-sizing:border-box}
[hidden]{display:none!important}
body{margin:0;font-family:Heebo,Arial,sans-serif;background:var(--bg);color:var(--ink);-webkit-font-smoothing:antialiased;line-height:1.5;padding-bottom:40px}
body.lock{overflow:hidden}
button,input,select,textarea{font-family:inherit;font-size:inherit;color:inherit}
a{color:inherit}
.wrap{max-width:1180px;margin:0 auto;padding:0 16px}
.sr{position:absolute;width:1px;height:1px;overflow:hidden;clip:rect(0 0 0 0)}

/* ---- כותרת */
.top{position:relative;overflow:hidden;color:#fff;background:linear-gradient(135deg,#0b3b4a 0%,#0f766e 45%,#1e3a8a 100%);padding:20px 0 18px}
.top:after{content:"";position:absolute;inset:0;background-image:radial-gradient(rgba(255,255,255,.12) 1px,transparent 1px);background-size:18px 18px;-webkit-mask-image:linear-gradient(90deg,#000,transparent 70%);mask-image:linear-gradient(90deg,#000,transparent 70%);pointer-events:none}
.tb{position:relative;z-index:1;display:flex;align-items:center;gap:14px;flex-wrap:wrap}
.brand{display:flex;align-items:center;gap:12px;flex:1;min-width:220px}
.logo{flex:0 0 46px;height:46px;border-radius:14px;background:rgba(255,255,255,.16);border:1px solid rgba(255,255,255,.28);display:grid;place-items:center;font-size:24px}
h1{margin:0;font-size:clamp(20px,3.4vw,26px);font-weight:800;letter-spacing:-.02em;line-height:1.2;display:flex;align-items:center;gap:8px;flex-wrap:wrap}
.badge-adm{font-size:11.5px;font-weight:700;letter-spacing:0;background:rgba(255,255,255,.18);border:1px solid rgba(255,255,255,.3);border-radius:999px;padding:2px 9px}
.sub{margin:2px 0 0;opacity:.88;font-size:13.5px}
.acts{display:flex;gap:8px;flex-wrap:wrap}
.hb{display:inline-flex;align-items:center;gap:6px;border:1px solid rgba(255,255,255,.3);background:rgba(255,255,255,.12);color:#fff;border-radius:999px;padding:8px 14px;font-size:14px;font-weight:600;cursor:pointer;text-decoration:none;white-space:nowrap}
.hb:hover{background:rgba(255,255,255,.22)}
.hb.pri{background:#fff;color:#0f766e;border-color:#fff}
.hb[disabled]{opacity:.7;cursor:progress}
.prog{position:fixed;top:0;left:0;right:0;height:3px;z-index:60;overflow:hidden;opacity:0;transition:opacity .2s}
.prog:before{content:"";position:absolute;inset:0;width:40%;background:linear-gradient(90deg,transparent,#2dd4bf,transparent);animation:pg 1.1s linear infinite}
body.busy .prog{opacity:1}
@keyframes pg{from{transform:translateX(-120%)}to{transform:translateX(300%)}}

/* ---- לשוניות */
.tabs{position:sticky;top:0;z-index:20;background:var(--bg);border-bottom:1px solid var(--line)}
.tabs .wrap{display:flex;gap:4px;overflow-x:auto;scrollbar-width:none}
.tabs .wrap::-webkit-scrollbar{display:none}
.tab{flex:0 0 auto;display:flex;align-items:center;gap:7px;border:0;background:none;padding:14px 14px 12px;font-size:15px;font-weight:600;color:var(--muted);cursor:pointer;border-bottom:3px solid transparent;white-space:nowrap}
.tab:hover{color:var(--ink)}
.tab[aria-current=page]{color:var(--brandt);border-bottom-color:var(--brand2)}
.tab b{font-size:12px;font-weight:700;min-width:22px;padding:1px 7px;border-radius:999px;background:var(--surface);border:1px solid var(--line);color:var(--muted);text-align:center}
.tab b.hot{background:#b91c1c;border-color:#b91c1c;color:#fff}

main{padding-top:18px}
.load{padding:60px 0;text-align:center;color:var(--muted)}
.sk{height:84px;border-radius:var(--r);background:linear-gradient(90deg,var(--surface) 0,var(--surface2) 50%,var(--surface) 100%);background-size:200% 100%;animation:sk 1.2s infinite;margin-bottom:10px;border:1px solid var(--line)}
@keyframes sk{from{background-position:100% 0}to{background-position:-100% 0}}
h2{font-size:18px;margin:0 0 4px;font-weight:800;letter-spacing:-.01em}
.lead{color:var(--muted);margin:0 0 14px;font-size:14px}

/* ---- סקירה */
.health{background:#fef2f2;border:1px solid #fecaca;color:#7f1d1d;border-radius:12px;padding:10px 14px;margin:0 0 14px}.health ul{margin:6px 0;padding-inline-start:20px}.health small{color:#991b1b}
.kpis{display:grid;grid-template-columns:repeat(auto-fill,minmax(170px,1fr));gap:12px}
.kpi{display:flex;flex-direction:column;gap:2px;text-align:start;background:var(--surface);border:1px solid var(--line);border-radius:var(--r);padding:14px 16px;box-shadow:var(--shadow);cursor:pointer;text-decoration:none;color:inherit;transition:transform .12s,box-shadow .12s;position:relative;overflow:hidden}
.kpi:hover{transform:translateY(-2px);box-shadow:var(--shadow2)}
.kpi:before{content:"";position:absolute;inset-inline-start:0;top:0;bottom:0;width:4px;background:var(--k,var(--brand2))}
.kpi .n{font-size:30px;font-weight:800;line-height:1.1;letter-spacing:-.02em}
.kpi .l{font-weight:600;font-size:14.5px}
.kpi small{color:var(--muted);font-size:12.5px}
.cards{display:grid;grid-template-columns:repeat(auto-fit,minmax(320px,1fr));gap:14px;margin-top:16px}
.card{background:var(--surface);border:1px solid var(--line);border-radius:var(--r);padding:16px 18px;box-shadow:var(--shadow);min-width:0}
.card h3{margin:0 0 10px;font-size:15.5px;font-weight:700;display:flex;align-items:center;gap:8px}
.card h3 small{margin-inline-start:auto;font-weight:500;color:var(--muted);font-size:12.5px}
.bars{display:flex;flex-direction:column;gap:6px}
.bar{display:grid;grid-template-columns:minmax(0,1fr) auto;gap:2px 10px;border:0;background:none;padding:6px 8px;margin:0 -8px;border-radius:10px;text-align:start;cursor:pointer;width:calc(100% + 16px)}
.bar:hover{background:var(--surface2)}
.bar span{overflow:hidden;text-overflow:ellipsis;white-space:nowrap;font-size:14px}
.bar b{font-size:13.5px}
.bar i{grid-column:1/-1;height:6px;border-radius:99px;background:var(--surface2);overflow:hidden;display:block}
.bar i:after{content:"";display:block;height:100%;width:var(--w);border-radius:99px;background:linear-gradient(90deg,var(--brand2),#0e7490)}
.scanbox{display:flex;align-items:center;gap:14px;flex-wrap:wrap}
.scanbox p{margin:0;flex:1;min-width:200px;color:var(--muted);font-size:14px}
.scanbox b{color:var(--ink)}
.empty{text-align:center;color:var(--muted);padding:34px 16px;background:var(--surface);border:1px dashed var(--line);border-radius:var(--r)}
.empty .e{font-size:34px}

/* ---- כפתורים ושדות */
.b{display:inline-flex;align-items:center;justify-content:center;gap:6px;border:1px solid var(--line);background:var(--surface);color:var(--ink);border-radius:10px;padding:7px 12px;font-size:14px;font-weight:600;cursor:pointer;white-space:nowrap;text-decoration:none;min-height:36px}
.b:hover{border-color:var(--brand2)}
.b.pri{background:var(--brand);border-color:var(--brand);color:#fff}
.b.pri:hover{background:#115e59}
.b.ghost{background:none}
.b.warn{color:var(--bad)}
.b.sm{padding:4px 10px;font-size:13px;min-height:30px}
.b[disabled]{opacity:.5;cursor:not-allowed}
.in,.sel{border:1px solid var(--line);background:var(--surface);color:var(--ink);border-radius:10px;padding:7px 10px;font-size:16px;min-height:38px;min-width:0}
.sel{appearance:none;-webkit-appearance:none;padding-left:30px;background-image:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='12' height='8' viewBox='0 0 12 8'%3E%3Cpath d='M1 1.5l5 5 5-5' fill='none' stroke='%238491a7' stroke-width='1.8' stroke-linecap='round' stroke-linejoin='round'/%3E%3C/svg%3E");background-position:11px 50%;background-size:12px 8px;background-repeat:no-repeat;cursor:pointer;text-overflow:ellipsis}
.in:focus,.sel:focus,.b:focus-visible,.tab:focus-visible,.kpi:focus-visible,.bar:focus-visible{outline:2px solid var(--brand2);outline-offset:1px}
.seg3{display:inline-flex;padding:3px;gap:2px;border:1px solid var(--line);border-radius:11px;background:var(--surface2)}
.seg3 button{border:0;background:none;border-radius:8px;padding:5px 10px;font-size:13.5px;font-weight:600;color:var(--muted);cursor:pointer;white-space:nowrap;min-height:30px}
.seg3 button[aria-pressed=true]{background:var(--brand);color:#fff;box-shadow:0 1px 4px rgba(15,118,110,.35)}

/* ---- סרגל סינון */
.fbar{display:flex;gap:8px;flex-wrap:wrap;align-items:center;margin:0 0 12px}
.fbar .q{flex:1 1 220px;display:flex;align-items:center;gap:8px;border:1px solid var(--line);background:var(--surface);border-radius:12px;padding:0 12px;box-shadow:var(--shadow)}
.fbar .q svg{width:18px;height:18px;color:var(--muted);flex:0 0 auto}
.fbar .q input{flex:1;min-width:0;border:0;outline:0;background:none;padding:10px 0;font-size:16px}
.fbar .sel{flex:0 1 190px;box-shadow:var(--shadow)}
.subt{display:flex;gap:8px;align-items:center;flex-wrap:wrap;margin-bottom:12px}
.cnt{color:var(--muted);font-size:13.5px;margin-inline-start:auto}
.allck{display:flex;align-items:center;gap:8px;font-size:14px;font-weight:600;cursor:pointer}
input[type=checkbox]{width:18px;height:18px;accent-color:var(--brand);cursor:pointer;margin:0}

/* ---- פריט למיון */
.list{display:flex;flex-direction:column;gap:10px}
.it{display:grid;grid-template-columns:auto 112px minmax(0,1fr);gap:14px;align-items:start;background:var(--surface);border:1px solid var(--line);border-radius:var(--r);padding:12px;box-shadow:var(--shadow);transition:border-color .12s,background .12s}
.it.on{border-color:var(--brand2);background:linear-gradient(0deg,var(--soft),var(--soft)),var(--surface)}
.it .ck{padding-top:4px}
.th{display:block;width:112px;height:76px;border-radius:10px;overflow:hidden;background:var(--surface2);border:1px solid var(--line);position:relative}
.th img{width:100%;height:100%;object-fit:cover;object-position:top;display:block}
.th.ti{display:grid;place-items:center;font-size:30px}
.th.sm{width:64px;height:46px;font-size:22px;border-radius:8px}
.tt{font-weight:700;font-size:15.5px;text-decoration:none;color:var(--ink);overflow-wrap:anywhere}
.tt:hover{color:var(--brandt);text-decoration:underline}
.meta{display:flex;flex-wrap:wrap;gap:4px 12px;color:var(--muted);font-size:13px;margin-top:2px}
.meta span{overflow-wrap:anywhere}
.ctl{display:flex;flex-wrap:wrap;gap:8px;align-items:center;margin-top:10px}
.ctl .sel{flex:0 1 190px;font-size:14px;min-height:36px}
.ctl .in{flex:0 1 150px;font-size:14px;min-height:36px}
.ctl .push{margin-inline-start:auto;display:flex;gap:8px}
.sug{margin-top:6px;font-size:12.5px;color:var(--muted)}
.sug b{color:var(--brandt);font-weight:600}
.fh{display:flex;align-items:center;gap:10px;margin:14px 0 2px;font-weight:700;font-size:14.5px;color:var(--brandt)}
.fh:first-child{margin-top:0}
.fh small{color:var(--muted);font-weight:500}
.more{display:block;margin:14px auto 0}

/* ---- תגיות */
.tag{display:inline-flex;align-items:center;gap:4px;border-radius:999px;padding:1px 9px;font-size:12px;font-weight:600;white-space:nowrap;background:var(--surface2);color:var(--muted);border:1px solid var(--line)}
.t-live{background:var(--soft);color:var(--brandt);border-color:transparent}
.t-draft{background:var(--infobg);color:var(--info);border-color:transparent}
.t-ign{background:var(--badbg);color:var(--bad);border-color:transparent}
.t-arch{background:var(--surface2)}
.t-warn{background:var(--warnbg);color:var(--warn);border-color:transparent}
.t-vio{background:var(--viobg);color:var(--vio);border-color:transparent}
.t-best{background:#0f766e;color:#fff;border-color:transparent}

/* ---- כפילויות */
.grp{background:var(--surface);border:1px solid var(--line);border-radius:var(--r);box-shadow:var(--shadow);overflow:hidden}
.grp>header{display:flex;align-items:center;gap:10px;flex-wrap:wrap;padding:10px 14px;background:var(--surface2);border-bottom:1px solid var(--line)}
.grp>header b{font-size:14px}
.grp>header .push{margin-inline-start:auto}
.mem{display:grid;grid-template-columns:64px minmax(0,1fr) auto;gap:12px;align-items:center;padding:10px 14px;border-top:1px solid var(--line)}
.mem:first-of-type{border-top:0}
.mem .acts2{display:flex;gap:6px;flex-wrap:wrap;justify-content:flex-end}

/* ---- בפורטל */
.lr{display:grid;grid-template-columns:64px minmax(0,1fr) 92px auto;gap:12px;align-items:center;background:var(--surface);border:1px solid var(--line);border-radius:14px;padding:10px 12px;box-shadow:var(--shadow)}
.lr.arch{opacity:.7}
.flags{display:flex;flex-wrap:wrap;gap:4px;margin-top:5px}
.vw{text-align:center;line-height:1.15}
.vw b{display:block;font-size:19px;font-weight:800}
.vw small{color:var(--muted);font-size:11.5px}
.la{display:flex;gap:6px}

/* ---- חלון עריכה */
.modal{position:fixed;inset:0;z-index:50;background:rgba(2,6,23,.55);display:flex;align-items:center;justify-content:center;padding:16px;backdrop-filter:blur(2px)}
.sheet{position:relative;width:100%;max-width:560px;max-height:calc(100vh - 32px);overflow:auto;background:var(--surface);border-radius:20px;box-shadow:var(--shadow2);padding:22px 22px 18px}
.sheet h3{margin:0 0 2px;font-size:19px}
.x{position:absolute;top:10px;left:10px;width:36px;height:36px;border:0;border-radius:50%;background:var(--surface2);font-size:22px;line-height:1;cursor:pointer;color:var(--muted)}
.f{display:flex;flex-direction:column;gap:5px;margin-top:12px;font-weight:600;font-size:14px}
.f .in,.f .sel{width:100%;font-weight:400}
.f textarea.in{resize:vertical;min-height:64px}
.row2{display:grid;grid-template-columns:1fr 1fr;gap:12px}
.chk{display:flex;align-items:center;gap:8px;font-weight:600;font-size:14px;margin-top:14px;cursor:pointer}
.mfoot{display:flex;gap:8px;justify-content:flex-start;margin-top:18px;flex-wrap:wrap}

/* ---- פעולות על כמה מסמכים */
.bulk{position:fixed;bottom:14px;left:50%;transform:translateX(-50%);z-index:30;width:min(1100px,calc(100% - 20px));display:flex;align-items:center;gap:8px;flex-wrap:wrap;background:#0b1324;color:#fff;border-radius:16px;padding:10px 12px;box-shadow:0 14px 40px rgba(2,6,23,.4)}
.bulk b{font-size:14.5px;padding:0 4px}
.bulk .seg3{background:rgba(255,255,255,.08);border-color:rgba(255,255,255,.18)}
.bulk .seg3 button{color:#cbd5e1}
.bulk .seg3 button[aria-pressed=true]{background:#14b8a6;color:#042f2e}
.bulk .sel,.bulk .in{background:#1e293b;border-color:#334155;color:#fff;font-size:14px;min-height:36px;flex:0 1 170px}
.bulk .b{background:#1e293b;border-color:#334155;color:#fff}
.bulk .b.pri{background:#14b8a6;border-color:#14b8a6;color:#042f2e}
.bulk .push{margin-inline-start:auto;display:flex;gap:6px;flex-wrap:wrap}

#toast{position:fixed;bottom:22px;left:50%;transform:translate(-50%,30px);opacity:0;pointer-events:none;z-index:70;display:flex;align-items:center;gap:12px;background:#0b1324;color:#fff;border-radius:12px;padding:11px 16px;font-size:14.5px;box-shadow:0 10px 30px rgba(2,6,23,.35);transition:.2s;max-width:calc(100% - 24px)}
#toast.show{opacity:1;transform:translate(-50%,0);pointer-events:auto}
#toast button{border:0;background:none;color:#5eead4;font-weight:700;cursor:pointer;padding:2px 4px;font-size:14.5px}
body.hasbulk #toast{bottom:96px}

@media (max-width:720px){
  .tb{gap:10px}.acts{width:100%}.acts .hb{flex:1;justify-content:center;padding:8px 10px}
  .it{grid-template-columns:auto 72px minmax(0,1fr);gap:10px;padding:10px}
  .th{width:72px;height:54px}
  .ctl .sel,.ctl .in{flex:1 1 140px}
  .ctl .push{margin-inline-start:0;width:100%}.ctl .push .b{flex:1}
  .mem{grid-template-columns:52px minmax(0,1fr)}.mem .th.sm{width:52px;height:40px}
  .mem .acts2{grid-column:1/-1;justify-content:flex-start}
  .lr{grid-template-columns:52px minmax(0,1fr) auto}.lr .th.sm{width:52px;height:40px}
  .lr .la{grid-column:1/-1}.lr .la .b{flex:1}
  .fbar .sel{flex:1 1 140px}
  .row2{grid-template-columns:1fr}
  .sheet{border-radius:18px;padding:20px 16px 16px}
  .bulk{bottom:8px;padding:10px}.bulk .push{width:100%}.bulk .push .b{flex:1}
  .bulk .sel,.bulk .in{flex:1 1 130px}
}
/* ---- בקשות ודיווחים, כלים */
.ib{display:grid;grid-template-columns:44px minmax(0,1fr) auto;gap:12px;align-items:start;background:var(--surface);border:1px solid var(--line);border-radius:14px;padding:12px;box-shadow:var(--shadow)}
.ib.done{opacity:.72}
.ib .ico{width:44px;height:44px;border-radius:12px;background:var(--surface2);display:grid;place-items:center;font-size:21px}
.ib .msgt{margin:6px 0 0;font-size:14px;white-space:pre-wrap;overflow-wrap:anywhere}
.ib .la{display:flex;gap:6px;flex-wrap:wrap;justify-content:flex-end}
.subh2{font-size:15px;font-weight:800;margin:22px 0 10px;display:flex;align-items:center;gap:8px}
.subh2:first-of-type{margin-top:6px}
.tool p{margin:0 0 10px;color:var(--muted);font-size:14px}
.tool .row{display:flex;gap:8px;flex-wrap:wrap;align-items:center}
.tool .row .in,.tool .row .sel{flex:1 1 200px}
.tool textarea{width:100%;min-height:150px;direction:rtl;font:14px/1.5 Heebo,Arial,sans-serif;border:1px solid var(--line);border-radius:10px;padding:8px;background:var(--surface2);color:var(--ink)}
.tool pre{white-space:pre-wrap;margin:8px 0 0;font:13.5px/1.6 Heebo,Arial,sans-serif;background:var(--surface2);border-radius:10px;padding:10px}
.tl{list-style:none;margin:0;padding:0;display:flex;flex-direction:column;gap:6px;font-size:14px}
.ptab{width:100%;border-collapse:collapse;font-size:13px}.ptab td,.ptab th{border-top:1px solid var(--line);padding:6px;text-align:start;vertical-align:top}.ptab th{color:var(--muted);font-weight:600}
.afoot{color:var(--muted);font-size:12px;text-align:center;padding:28px 16px 90px}
.why{font-size:12.5px;min-height:30px;padding:3px 26px 3px 8px;flex:0 0 auto}
@media (pointer:coarse){.b{min-height:44px}.b.sm{min-height:40px}.tab{min-height:48px}input[type=checkbox]{width:22px;height:22px}}
@media (max-width:720px){.ib{grid-template-columns:40px minmax(0,1fr)}.ib .la{grid-column:1/-1;justify-content:flex-start}.ib .la .b{flex:1}}
@media (prefers-reduced-motion:reduce){*{animation:none!important;transition:none!important}}
</style></head><body>
<div class="prog" aria-hidden="true"></div>
<header class="top"><div class="wrap"><div class="tb">
  <div class="brand"><div class="logo" aria-hidden="true">🌉</div><div><h1>ניהול הפורטל <span class="badge-adm">🔐 רק לך</span></h1><p class="sub" id="sub">__TITLE__</p></div></div>
  <div class="acts"><button type="button" class="hb pri" id="scanbtn">🔎 סריקה עכשיו</button><a class="hb" id="lportal" target="_blank" rel="noopener">🌉 לפורטל</a><a class="hb" id="lsheet" target="_blank" rel="noopener">📗 לגיליון</a><button type="button" class="hb" id="logout" title="מוחק את הכניסה השמורה בדפדפן הזה (למחשב משותף)">🚪 התנתקות</button></div>
</div></div></header>
<nav class="tabs" aria-label="לשוניות ניהול"><div class="wrap" id="tabs">
  <button type="button" class="tab" data-tab="ov">📊 סקירה</button>
  <button type="button" class="tab" data-tab="pend">📥 מחכים למיון <b id="n-pend">·</b></button>
  <button type="button" class="tab" data-tab="ign">🚫 נדחו <b id="n-ign">·</b></button>
  <button type="button" class="tab" data-tab="dup">🔁 כפילויות ודומים <b id="n-dup">·</b></button>
  <button type="button" class="tab" data-tab="live">📄 בפורטל עכשיו <b id="n-live">·</b></button>
  <button type="button" class="tab" data-tab="inbox">📨 בקשות ודיווחים <b id="n-inbox">·</b></button>
  <button type="button" class="tab" data-tab="tools">⚙️ כלים</button>
</div></nav>
<main class="wrap" id="main"><div class="sk"></div><div class="sk"></div><div class="sk"></div></main>
<footer class="afoot" id="afoot"></footer>
<datalist id="subs"></datalist>
<div class="bulk" id="bulk" hidden role="region" aria-label="פעולה על המסמכים שנבחרו"></div>
<div class="modal" id="em" hidden><div class="sheet" role="dialog" aria-modal="true" aria-labelledby="emt">
  <button class="x" type="button" data-close aria-label="סגירה">×</button>
  <form id="ef" novalidate>
    <h3 id="emt">עריכת מסמך</h3>
    <p class="lead" id="emsub" style="margin:0"></p>
    <label class="f">כותרת<input class="in" name="t" maxlength="200" required></label>
    <label class="f">תיאור קצר<textarea class="in" name="d" rows="2" maxlength="400"></textarea></label>
    <div class="row2"><label class="f">קטגוריה<select class="sel" name="c"></select></label><label class="f">תת-קטגוריה<input class="in" name="s" maxlength="80" list="subs"></label></div>
    <div class="f">למי זה מיועד?<div class="seg3" role="group" aria-label="קהל" id="eaud"><button type="button" data-a="m">מש"קיות</button><button type="button" data-a="n">מנה"דים</button><button type="button" data-a="all">שניהם</button><button type="button" data-a="">טיוטה</button></div></div>
    <div class="row2"><label class="f">👤 אחראי<select class="sel" name="o"></select></label><label class="f">תג"ב (למילוי עד)<input class="in" type="date" name="due"></label></div>
    <label class="chk"><input type="checkbox" name="p"> 📌 מוצמד ל"חשוב עכשיו"</label>
    <label class="chk"><input type="checkbox" name="x"> 🗄️ בארכיון</label>
    <p class="lead" id="erec" style="margin:10px 0 0" hidden></p>
    <div class="mfoot"><button class="b pri" type="submit">שמירה</button><button class="b ghost" type="button" data-close>ביטול</button></div>
  </form>
</div></div>
<div id="toast" role="status" aria-live="polite"></div>
<script>
var KEY='__KEY__',BASE='__BASE__',S=null,BUSY=0,TT;
var DAY=864e5;
function st(k,v){try{if(v===undefined)return localStorage.getItem(k);if(v===null)localStorage.removeItem(k);else localStorage.setItem(k,v)}catch(e){return null}}
// Login: the personal link carries the key once. It is swapped for a device token (valid 7 days from last use, revoked by "logout"),
// the key is removed from the address bar, and the key is never stored on the device. A key saved by an older version is migrated the same way.
var TOK=/^t[a-f0-9]{48}$/.test(st('gesharim_tok')||'')?st('gesharim_tok'):'';
var OLDKEY=/^[a-f0-9]{64}$/.test(st('gesharim_adm')||'')?st('gesharim_adm'):'';
function cleanUrl(){try{google.script.history.replace(null,{admin:''},location.hash.slice(1)||'')}catch(e){}}
function boot(){
  var k=KEY||(!TOK&&OLDKEY)||'';
  if(k){api('adminLogin',[k],function(t){TOK=t;st('gesharim_tok',t);st('gesharim_adm',null);KEY='';cleanUrl();reload()});return}
  if(OLDKEY)st('gesharim_adm',null);
  if(TOK){cleanUrl();reload()}else locked();
}
function logout(){var t=TOK;TOK='';st('gesharim_tok',null);st('gesharim_adm',null);
  if(t&&window.google&&google.script&&google.script.run)google.script.run.adminLogout(t);locked('התנתקת מהמכשיר הזה. כדי להיכנס שוב, פותחים את הקישור האישי מהגיליון.')}
function $(id){return document.getElementById(id)}
function esc(s){return String(s==null?'':s).replace(/[&<>"']/g,function(c){return{'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]})}
function att(s){return esc(s)}
var FIN={'ך':'כ','ם':'מ','ן':'נ','ף':'פ','ץ':'צ'};
function norm(s){return String(s).toLowerCase().replace(/["'\x60״׳\u05B0-\u05C7]/g,'').replace(/[ךםןףץ]/g,function(c){return FIN[c]}).replace(/[-–—_.,:;()\/|+\[\]!?#*]+/g,' ').replace(/\s+/g,' ').trim()}
function fdate(ts){if(!ts)return '';var d=new Date(ts);return d.getDate()+'/'+(d.getMonth()+1)+'/'+String(d.getFullYear()).slice(2)}
function ago(ts){if(!ts)return '';var d=Math.floor((Date.now()-ts)/DAY),m=Math.round(d/30);return d<=0?'היום':d===1?'אתמול':d===2?'לפני יומיים':d<30?'לפני '+d+' ימים':d<365?(m<=1?'לפני חודש':m===2?'לפני חודשיים':'לפני '+m+' חודשים'):'לפני יותר משנה'}
var TICON={doc:'📄',slides:'📊',sheet:'📗',form:'📝',folder:'📁',file:'📎',link:'🔗'};
var TNAME={doc:'מסמך',slides:'מצגת',sheet:'גיליון',form:'טופס',folder:'תיקייה',file:'קובץ',link:'קישור'};
var AUDN={m:'מש"קיות',n:'מנה"דים',all:'שניהם'};

// ---- תקשורת עם השרת
function setBusy(){document.body.classList.toggle('busy',BUSY>0)}
function api(fn,args,ok,fail){
  if(!(window.google&&google.script&&google.script.run)){toast('המסך עובד רק מתוך הקישור של הפורטל');fail&&fail();return}
  BUSY++;setBusy();
  var r=google.script.run.withSuccessHandler(function(x){BUSY--;setBusy();ok&&ok(x)}).withFailureHandler(function(e){
    BUSY--;setBusy();var m=(e&&e.message)||'';
    if(/אין גישה/.test(m)){locked();return}
    toast('⚠️ '+(m||'משהו השתבש. נסו שוב.'));fail&&fail(e)});
  r[fn].apply(r,(fn==='adminLogin'?[]:[TOK]).concat(args||[]));
}
function locked(msg){st('gesharim_adm',null);st('gesharim_tok',null);TOK='';S=null;
  $('main').innerHTML='<div class="empty"><div class="e">🔒</div><p>'+esc(msg||'אין גישה. הכניסה פגה, הקישור לא תקין או שהמפתח הוחלף. פותחים את הקישור האישי מתפריט הגיליון ("🔐 מסך ניהול").')+'</p></div>';$('bulk').hidden=true}
function toast(msg,undo){
  var t=$('toast');t.innerHTML='<span>'+esc(msg)+'</span>'+(undo?'<button type="button" id="undo">ביטול</button>':'');
  t.classList.add('show');clearTimeout(TT);TT=setTimeout(function(){t.classList.remove('show')},undo?7000:2800);
  if(undo)$('undo').onclick=function(){t.classList.remove('show');undo()};
}

// ---- מצב
var TABS=['ov','pend','ign','dup','live','inbox','tools'];
var TAB=(function(){var h=String(location.hash||'').slice(1);return TABS.indexOf(h)>-1?h:'ov'})();
var F={q:'',folder:'',type:'',per:'',sort:'new',view:'wait',rec:'',sig:'',why:''};
var LF={q:'',cat:'',aud:'',flag:'',sort:'sheet',arch:false};
var DQ='';
var SEL={},CH={},LIMIT=60,SHOWDISMISSED=false;
var BULK={a:'',c:'',s:'',why:''};
var REJ=['ישן','כפול','אישי / פנימי','לא רלוונטי','אחר'];
var TS={status:null,digest:null,perm:null,rekey:null,out:'',busy:''};
var BYU={},LIVE=[],PEND=[],IGN=[],GROUPS=[],HIDDEN=[],SUG={},SUBS=[],TODAY='';

function stat(it){return it.ig?'ign':(it.m||it.n)?'live':'draft'}
function audOf(it){return it.m&&it.n?'all':it.m?'m':it.n?'n':''}
function prep(){
  BYU={};S.items.forEach(function(it){BYU[it.r+'|'+it.u]=it});
  var t=new Date();TODAY=t.getFullYear()+'-'+String(t.getMonth()+1).padStart(2,'0')+'-'+String(t.getDate()).padStart(2,'0');
  LIVE=S.items.filter(function(it){return stat(it)==='live'});
  PEND=S.items.filter(function(it){return stat(it)==='draft'});
  IGN=S.items.filter(function(it){return stat(it)==='ign'});
  // הצעת קטגוריה: הקטגוריה הנפוצה בין המסמכים המפורסמים מאותה תיקייה בדרייב
  var by={};
  LIVE.forEach(function(it){if(!it.f||!it.c)return;var k=it.f;by[k]=by[k]||{};var key=it.c+'\u0001'+it.s;by[k][key]=(by[k][key]||0)+1});
  SUG={};
  Object.keys(by).forEach(function(f){var best='',n=0;for(var k in by[f])if(by[f][k]>n){n=by[f][k];best=k}var p=best.split('\u0001');SUG[f]={c:p[0],s:p[1]||'',n:n}});
  var subs={};S.items.forEach(function(it){if(it.s)subs[it.s]=1});SUBS=Object.keys(subs).sort();
  $('subs').innerHTML=SUBS.map(function(s){return '<option value="'+att(s)+'">'}).join('');
  GROUPS=dupGroups();
  var nd=GROUPS.filter(function(g){return !g.hid}).length;
  setN('n-pend',PEND.length,PEND.length>0);setN('n-ign',IGN.length,false);setN('n-dup',nd,nd>0);setN('n-live',LIVE.filter(function(it){return !it.x}).length,false);
  var ni=(S.reqs||[]).filter(function(x){return x.st==='ממתין'}).length+(S.iss||[]).filter(function(x){return x.st==='פתוח'}).length;setN('n-inbox',ni,ni>0);
  $('afoot').textContent='גרסה '+(S.ver||'')+' · '+S.items.length+' שורות בגיליון';
  $('lsheet').href=S.sheet+(S.gid.links?'#gid='+S.gid.links:'');$('lportal').href=S.portal||BASE;
  $('sub').textContent=S.title+(S.lastScan?' · סריקה אחרונה: '+S.lastScan:'');
}
function setN(id,n,hot){var b=$(id);b.textContent=n;b.classList.toggle('hot',!!hot)}
function sugFor(it){
  var g=it.sg;
  if(g&&!g.def&&g.c)return {c:g.c,s:g.s,n:0,rule:1,a:g.a};
  if(SUG[it.f])return SUG[it.f];
  var f=norm(it.f||'');if(!f)return null;
  for(var i=0;i<S.cats.length;i++){var c=norm(S.cats[i]);if(c&&f.indexOf(c)>-1)return {c:S.cats[i],s:'',n:0}}
  return null;
}
function choice(it){var k=it.u;if(!CH[k]){var g=sugFor(it);CH[k]={a:(g&&g.a)||'',c:it.c||(g?g.c:''),s:it.s||(g?g.s:'')}}return CH[k]}
var RECN={y:'✅ מומלץ',m:'🤔 לבדוק',n:'❌ לא מומלץ'},RECC={y:'t-live',m:'t-warn',n:'t-ign'};
// אותות רלוונטיות: שנת לימודים בכותרת, "עותק של", עדכון אחרון בדרייב והמלצת הכללים. ציון גבוה = כנראה שווה פרסום
var HEBL={'א':1,'ב':2,'ג':3,'ד':4,'ה':5,'ו':6,'ז':7,'ח':8,'ט':9,'י':10,'כ':20,'ך':20,'ל':30,'מ':40,'ם':40,'נ':50,'ן':50,'ס':60,'ע':70,'פ':80,'ף':80,'צ':90,'ץ':90,'ק':100,'ר':200,'ש':300,'ת':400};
function curYear(){var d=new Date(S.now);return d.getFullYear()+3760+(d.getMonth()>=8?1:0)} // שנת הלימודים מתחלפת בספטמבר
function yearOf(t){
  var best=0,m,re=/(?:^|[^\u05D0-\u05EA])ה?תש(["״׳']?)([\u05D0-\u05EA])(["״׳']?)([\u05D0-\u05EA]?)(?=[^\u05D0-\u05EA]|$)/g;
  t=String(t);
  while((m=re.exec(t))){
    if(!m[4]&&!m[1])continue; // "תשע" בלי גרש: כנראה מילה, לא שנה
    var v=700+(HEBL[m[2]]||0)+(HEBL[m[4]]||0);if(v>=770&&v<=799)best=Math.max(best,5000+v);
  }
  var g=t.match(/(?:^|\D)(20[12]\d)(?!\d)/g);
  if(g)g.forEach(function(x){var y=Number(x.replace(/\D/g,''));best=Math.max(best,y+3760)});
  return best;
}
function yLabel(y){var n=y-5000,o='',vals=[400,300,200,100,90,80,70,60,50,40,30,20,10,9,8,7,6,5,4,3,2,1],ls='תשרקצפעסנמלכיטחזוהדגבא';
  vals.forEach(function(v,i){while(n>=v){o+=ls[i];n-=v}});return o.length>1?o.slice(0,-1)+'"'+o.slice(-1):o}
var COPYRE=/(^|\s)(עותק של|העתק של|copy of)\s|\s-\s?עותק(?=\s|$)|\(\d\)\s*$/i;
function sigOf(it){
  if(it._sig)return it._sig;
  var sc=0,tags=[],y=yearOf(it.t),cy=curYear(),now=S.now;
  if(y){if(y>=cy-1){sc+=2;tags.push(['t-live','📅 '+yLabel(y)])}else{sc-=3;tags.push(['t-ign','📅 '+yLabel(y)+' (ישן)'])}}
  if(COPYRE.test(it.t)){sc-=2;tags.push(['t-warn','📋 עותק'])}
  if(it.upd){if(now-it.upd<180*DAY){sc+=1;tags.push(['t-live','✏️ עודכן לאחרונה'])}else if(now-it.upd>730*DAY){sc-=1;tags.push(['t-arch','💤 לא עודכן שנתיים'])}}
  var rc=it.sg&&!it.sg.def?it.sg.rec:'';if(rc==='y')sc+=2;else if(rc==='n')sc-=2;
  return it._sig={s:sc,tags:tags};
}

// ---- כפילויות: אותו קובץ, עותקים, גרסאות, שמות דומים
function hsh(s){var h=5381;s=String(s);for(var i=0;i<s.length;i++)h=((h<<5)+h+s.charCodeAt(i))|0;return (h>>>0).toString(36).slice(0,7)}
function baseT(t){var s=String(t).toLowerCase().replace(/\.(docx?|pptx?|xlsx?|pdf|csv|txt|png|jpe?g|mp4)$/,'');
  s=s.replace(/עותק של|העתק של|copy of|עותק|העתק|\bcopy\b/g,' ').replace(/\(\s*\d{1,2}\s*\)/g,' ');return norm(s)}
var VERW=/^(ה?תש[א-ת]{1,2}|(19|20)\d\d|v\d[\d.]*|ver|גרסה|גרסא|גירסה|סופי|סופית|final|new|old|חדש|חדשה|ישן|ישנה|עדכני|מעודכן|מעודכנת|טיוטה|draft)$/;
function verT(s){var w=s.split(' '),o=[];for(var i=0;i<w.length;i++){if(!w[i]||VERW.test(w[i]))continue;if(/^\d+$/.test(w[i])&&i>0&&/^(גרסה|גרסא|גירסה|ver|v)$/.test(w[i-1]))continue;o.push(w[i])}return o.join(' ')}
function bigr(s){s=s.replace(/ /g,'');var o={},n=0;for(var i=0;i<s.length-1;i++){var b=s.substr(i,2);if(!o[b]){o[b]=1;n++}}return {m:o,n:n}}
function nums(s){return (s.match(/\d+/g)||[]).join(',')}
function dupGroups(){
  var A=S.items.filter(function(it){return !it.ig&&!it.x&&(it.t||it.u)});
  var P=A.map(function(_,i){return i}),R=A.map(function(){return 0}); // R: סוגי הקשר בקבוצה (ביטים)
  function fd(i){while(P[i]!==i){P[i]=P[P[i]];i=P[i]}return i}
  function un(i,j,why){var a=fd(i),b=fd(j);if(a!==b){P[a]=b;R[b]|=R[a]|(1<<why)}else R[a]|=1<<why}
  function bucket(keyf,why){var m={};A.forEach(function(it,i){var k=keyf(it,i);if(!k)return;if(k in m)un(m[k],i,why);else m[k]=i})}
  bucket(function(it){return it.id||it.u},0);
  var bt=A.map(function(it){return baseT(it.t)});
  bucket(function(it,i){return bt[i].length>=4?bt[i]:''},1);
  // שתי כותרות שאחרי ניקוי שנה/גרסה יוצאות זהות (למשל תשפ"ו ותשפ"ז)
  bucket(function(it,i){var k=verT(bt[i]);return k.length>=6?k:''},2);
  if(A.length<=1500){
    var G=bt.map(bigr),NU=bt.map(nums);
    for(var i=0;i<A.length;i++){if(bt[i].length<8)continue;
      for(var j=i+1;j<A.length;j++){
        if(bt[j].length<8||fd(i)===fd(j))continue;
        var la=bt[i].length,lb=bt[j].length;if(Math.min(la,lb)/Math.max(la,lb)<.8)continue;
        if(NU[i]!==NU[j])continue; // "מפגש 3" ו"מפגש 4" הם מסמכים שונים
        var gi=G[i],gj=G[j],c=0;for(var b in gi.m)if(gj.m[b])c++;
        if(2*c/(gi.n+gj.n)>=.86)un(i,j,3);
      }}
  }
  var g={};A.forEach(function(it,i){var r=fd(i);(g[r]=g[r]||[]).push(it)});
  var ok=(S.dupOk||[]).map(function(k){return k.split('.')});
  function covered(ms){if(!ok.length)return false;var hs=ms.map(function(it){return hsh(it.id||it.u)});
    for(var x=0;x<hs.length;x++)for(var y=x+1;y<hs.length;y++){if(!ok.some(function(set){return set.indexOf(hs[x])>-1&&set.indexOf(hs[y])>-1}))return false}return true}
  var out=[];
  Object.keys(g).forEach(function(r){var ms=g[r];if(ms.length<2)return;
    var bits=R[fd(A.indexOf(ms[0]))],whys=[0,1,2,3].filter(function(w){return bits&(1<<w)}),why=whys[0];
    ms.sort(function(a,b){return keepScore(b)-keepScore(a)});
    var key=ms.length<=30?ms.map(function(it){return hsh(it.id||it.u)}).sort().join('.'):'';
    out.push({ms:ms,why:why,whys:whys,key:key,hid:covered(ms)})});
  out.sort(function(a,b){return a.why-b.why||b.ms.length-a.ms.length});
  return out;
}
// מי מומלץ להשאיר: לא עותק, שנה נוכחית ואיתות טוב, מפורסם, הכי נצפה, עודכן אחרון בדרייב. תאריך הפרסום לא נחשב (פרסום מעדכן אותו)
function keepScore(it){return (COPYRE.test(it.t)?-1e15:0)+sigOf(it).s*1e13+(stat(it)==='live'?5e12:0)+Math.min(it.v,999)*1e9+(it.upd||0)/1e4}
var WHY=['אותו קובץ מופיע פעמיים','עותקים (עותק של..., Copy of)','גרסאות שונות של אותו מסמך','שמות כמעט זהים'];
var WHYC=['t-ign','t-warn','t-vio','t-draft'];

// ---- תצוגה
function thumb(it,sm){var ic=TICON[it.type]||'🔗',c='th'+(sm?' sm':'');
  if(!it.id||it.type==='folder'||it.type==='link')return '<span class="'+c+' ti" aria-hidden="true">'+ic+'</span>';
  return '<span class="'+c+'" aria-hidden="true"><img loading="lazy" alt="" referrerpolicy="no-referrer" src="https://drive.google.com/thumbnail?id='+encodeURIComponent(it.id)+'&sz=w320" data-ic="'+ic+'"></span>'}
document.addEventListener('error',function(e){var t=e.target;if(t&&t.tagName==='IMG'&&t.getAttribute('data-ic')){var p=t.parentNode;p.classList.add('ti');p.textContent=t.getAttribute('data-ic')}},true);
function link(it){return it.ok?'<a class="tt" href="'+att(it.u)+'" target="_blank" rel="noopener">'+esc(it.t||'(בלי כותרת)')+'</a>':'<span class="tt">'+esc(it.t||'(בלי כותרת)')+'</span>'}
function stTag(it){var s=stat(it);
  if(s==='ign')return '<span class="tag t-ign">🚫 לא לפורטל</span>';
  if(s==='draft')return '<span class="tag t-draft">📥 מחכה למיון</span>';
  return (it.x?'<span class="tag t-arch">🗄️ ארכיון</span>':'')+'<span class="tag t-live">✓ בפורטל · '+AUDN[audOf(it)]+'</span>'}
function catOpts(sel,ph){var cs=S.cats.slice();if(sel&&cs.indexOf(sel)<0)cs.push(sel);
  return (ph?'<option value="">'+esc(ph)+'</option>':'')+cs.map(function(c){var e=(S.cm[c]||{}).e;return opt(c,(e?e+' ':'')+c,sel)}).join('')}
function setTab(t){if(t!==TAB&&(t==='ign'||TAB==='ign')){SEL={};LIMIT=60}TAB=t;try{google.script.history.replace(null,{admin:''},t)}catch(e){try{history.replaceState(null,'','#'+t)}catch(e2){}}render();window.scrollTo({top:0});
  if(t==='tools'&&!TS.status&&TOK)tool('status')}
function render(){
  [].forEach.call(document.querySelectorAll('.tab'),function(b){if(b.getAttribute('data-tab')===TAB)b.setAttribute('aria-current','page');else b.removeAttribute('aria-current')});
  if(!S)return;
  F.view=TAB==='ign'?'ign':'wait';
  var h=TAB==='pend'||TAB==='ign'?rPend():TAB==='dup'?rDup():TAB==='live'?rLive():TAB==='inbox'?rInbox():TAB==='tools'?rTools():rOv();
  $('main').innerHTML=h;
  bulkBar();
}

// סקירה
function flagsOf(it){var f=[],now=S.now;if(stat(it)!=='live'||it.x)return f;
  if(it.lv?now-it.lv>90*DAY:(it.add&&now-it.add>30*DAY))f.push('dorm');
  if(!it.d)f.push('nodesc');if(!it.c)f.push('nocat');
  if(it.due&&!it.rec&&it.due<TODAY)f.push('past');
  if(!it.ok)f.push('bad');return f}
var FLAGN={dorm:'💤 לא נפתח 90 יום',nodesc:'✍️ בלי תיאור',nocat:'🏷️ בלי קטגוריה',past:'⌛ תג"ב עבר',bad:'⚠️ קישור לא תקין'};
var FLAGC={dorm:'t-vio',nodesc:'t-draft',nocat:'t-warn',past:'t-warn',bad:'t-ign'};
// System health: a scheduled job that failed or has not succeeded for too long shows a red line at the top of the overview
function healthHtml(){
  var H=S.health||{},J={scan:["🔎 הסריקה היומית",36],backup:["🛟 הגיבוי השבועי",8*24+12],warm:["⚡ ריענון המהירות",2],mail:["📨 המייל המסכם",3]},bad=[];
  if(S.hdrOk===false)bad.push('כותרות העמודות בלשונית "קישורים" השתנו (עמודה הוזזה או שונתה). שינויים ממסך הניהול חסומים עד שזה מתוקן. אם רק שינית שם: לשונית "⚙️ כלים" > "⚡ עדכון ורענון הכל".');
  Object.keys(J).forEach(function(k){var x=H[k]||{},lim=J[k][1]*36e5;
    if(x.err&&x.err>(x.ok||0))bad.push(J[k][0]+" נכשל/ה "+ago(x.err)+(x.msg?": "+x.msg:""));
    else if(x.ok&&S.now-x.ok>lim)bad.push(J[k][0]+" לא רץ/ה בהצלחה מאז "+fdate(x.ok));});
  return bad.length?"<div class=\"health\" role=\"alert\"><b>⚠️ צריך תשומת לב:</b><ul>"+bad.map(function(b){return "<li>"+esc(b)+"</li>"}).join("")+"</ul><small>אם זה חוזר: לשונית ⚙️ כלים &gt; ⚡ עדכון ורענון הכל.</small></div>":"";
}
function rOv(){
  var live=LIVE.filter(function(it){return !it.x}),wk=PEND.filter(function(it){return it.add&&S.now-it.add<7*DAY}).length;
  var fl={},nflag=0;live.forEach(function(it){var f=flagsOf(it);if(f.length)nflag++;f.forEach(function(k){fl[k]=(fl[k]||0)+1})});
  var nd=GROUPS.filter(function(g){return !g.hid}).length;
  var m=live.filter(function(it){return it.m}).length,n=live.filter(function(it){return it.n}).length;
  function kpi(n,l,s,attr,col){return '<button type="button" class="kpi" '+attr+' style="--k:'+col+'"><span class="n">'+n+'</span><span class="l">'+l+'</span><small>'+s+'</small></button>'}
  var h=healthHtml()+'<div class="kpis">'+
    kpi(PEND.length,'📥 מחכים למיון',wk?wk+' נוספו השבוע':'אין חדשים השבוע','data-go="pend"','#2563eb')+
    kpi(IGN.length,'🚫 נדחו','נסרקו והוחלט לא לפרסם. אפשר להחזיר','data-go="ign"','#64748b')+
    kpi(live.length,'📄 בפורטל עכשיו','מש"קיות '+m+' · מנה"דים '+n,'data-go="live"','#14b8a6')+
    kpi(nd,'🔁 כפילויות ודומים',nd?'קבוצות לבדיקה':'הכל נקי','data-go="dup"','#d97706')+
    kpi(nflag,'🩺 דורשים טיפול','בתוך מה שבפורטל','data-go="live" data-flag="any"','#7c3aed')+
    kpi(S.pending,'📨 בקשות ממתינות','הצעות מסמכים מהצוות','data-go="inbox"','#0891b2')+
    kpi(S.issues,'🛠️ דיווחים פתוחים','דיווחים על טעויות','data-go="inbox"','#dc2626')+
  '</div><div class="cards">';
  h+='<section class="card"><h3>🔎 סריקת הדרייב</h3><div class="scanbox"><p>'+(S.lastScan?'האחרונה: <b>'+esc(S.lastScan)+'</b>':'עוד לא הייתה סריקה')+'<br>הסריקה האוטומטית רצה כל בוקר ב-6:00.</p><button type="button" class="b pri" data-scan>סריקה עכשיו</button></div></section>';
  var fc={};PEND.forEach(function(it){var k=it.f||'(בלי תיקייה)';fc[k]=(fc[k]||0)+1});
  var fk=Object.keys(fc).sort(function(a,b){return fc[b]-fc[a]}),mx=fc[fk[0]]||1;
  h+='<section class="card"><h3>📁 מחכים למיון לפי תיקייה<small>'+PEND.length+' מסמכים</small></h3>'+(fk.length?'<div class="bars">'+fk.slice(0,8).map(function(k){
    return '<button type="button" class="bar" data-folder="'+att(k)+'"><span title="'+att(k)+'">'+esc(k)+'</span><b>'+fc[k]+'</b><i style="--w:'+Math.max(4,Math.round(fc[k]/mx*100))+'%"></i></button>'}).join('')+'</div>':'<p class="lead">אין מסמכים שמחכים. 🎉</p>')+'</section>';
  var fks=Object.keys(FLAGN).filter(function(k){return fl[k]});
  h+='<section class="card"><h3>🩺 מה דורש טיפול</h3>'+(fks.length?'<div class="bars">'+fks.map(function(k){
    return '<button type="button" class="bar" data-go="live" data-flag="'+k+'"><span>'+FLAGN[k]+'</span><b>'+fl[k]+'</b></button>'}).join('')+'</div>':'<p class="lead">הכל מסודר. 👌</p>')+'</section>';
  var top=live.slice().sort(function(a,b){return b.v-a.v}).slice(0,6),tm=(top[0]&&top[0].v)||1;
  h+='<section class="card"><h3>🔥 הכי נצפים</h3>'+(top.length&&top[0].v?'<div class="bars">'+top.map(function(it){
    return '<button type="button" class="bar" data-edit="'+att(it.r+'|'+it.u)+'"><span>'+esc(it.t)+'</span><b>'+it.v+'</b><i style="--w:'+Math.max(4,Math.round(it.v/tm*100))+'%"></i></button>'}).join('')+'</div>':'<p class="lead">עוד אין צפיות.</p>')+'</section>';
  var se=S.searches||{total:0,top:[],zero:[]};
  var sl=function(a){return '<div class="bars">'+a.map(function(x){return '<div class="bar"><span>'+esc(x.q)+'</span><b>'+x.n+'</b></div>'}).join('')+'</div>'};
  h+='<section class="card"><h3>🔍 מה מחפשים בפורטל<small>'+se.total+' חיפושים ב-60 יום</small></h3>'+(se.total?
    (se.zero.length?'<p class="lead">❗ חיפושים שלא מצאו כלום (אולי חסר מסמך, או שהשם שונה):</p>'+sl(se.zero):'<p class="lead">כל החיפושים מצאו משהו. 👌</p>')+
    '<p class="lead">הכי מחפשים:</p>'+sl(se.top):'<p class="lead">עוד אין חיפושים. הם יופיעו כאן כשהצוות יחפש בפורטל.</p>')+'</section>';
  var rec=PEND.slice().sort(function(a,b){return b.add-a.add}).slice(0,5);
  if(rec.length)h+='<section class="card"><h3>🆕 נוספו לאחרונה למיון</h3><div class="bars">'+rec.map(function(it){
    return '<button type="button" class="bar" data-go="pend"><span>'+(TICON[it.type]||'')+' '+esc(it.t)+'</span><b>'+esc(ago(it.add))+'</b></button>'}).join('')+'</div></section>';
  return h+'</div>';
}

// מחכים למיון
function pendList(){
  var src=F.view==='ign'?IGN:PEND,q=norm(F.q),now=S.now;
  var L=src.filter(function(it){
    if(F.folder&&(it.f||'(בלי תיקייה)')!==F.folder)return false;
    if(F.type&&it.type!==F.type)return false;
    if(F.rec&&!(it.sg&&!it.sg.def?it.sg.rec===F.rec:F.rec==='m'))return false;
    if(F.per&&!(it.add&&now-it.add<=Number(F.per)*DAY))return false;
    if(F.sig==='good'&&sigOf(it).s<1)return false;
    if(F.sig==='bad'&&sigOf(it).s>-2)return false;
    if(F.view==='ign'&&F.why&&(F.why==='-'?it.why:it.why!==F.why))return false;
    if(q&&norm(it.t+' '+it.f+' '+it.d).indexOf(q)<0)return false;return true});
  var srt={val:function(a,b){return sigOf(b).s-sigOf(a).s||(b.upd||0)-(a.upd||0)||a.r-b.r},new:function(a,b){return F.view==='ign'?(b.rj||0)-(a.rj||0)||a.r-b.r:b.add-a.add||a.r-b.r},old:function(a,b){return a.add-b.add||a.r-b.r},az:function(a,b){return a.t.localeCompare(b.t,'he')},
    folder:function(a,b){return (a.f||'~').localeCompare(b.f||'~','he')||a.t.localeCompare(b.t,'he')}}[F.sort]||function(a,b){return a.r-b.r};
  return L.sort(srt);
}
// Native dropdown popups are as wide as their longest option; a long Drive path makes the popup run off the screen.
// Every option label is therefore capped (paths keep their last folders), and the full text stays in the tooltip.
var OPT_MAX=46;
function fit(l,n){l=String(l==null?'':l);n=n||OPT_MAX;if(l.length<=n)return l;
  var m=l.match(/^(.*?)( \(\d+\))?$/),body=m[1],cnt=m[2]||'',room=n-cnt.length-2;
  if(body.indexOf(' / ')>-1){var seg=body.split(' / '),out=seg.pop();while(seg.length&&(seg[seg.length-1]+' / '+out).length<=room-2)out=seg.pop()+' / '+out;
    if(out.length<=room)return '… / '+out+cnt;body=out}
  return body.slice(0,Math.max(8,room))+'…'+cnt}
function opt(v,l,cur){var s=String(l==null?'':l),f=fit(s);return '<option value="'+att(v)+'"'+(String(v)===String(cur)?' selected':'')+(f!==s?' title="'+att(s)+'"':'')+'>'+esc(f)+'</option>'}
function rPend(){
  var src=F.view==='ign'?IGN:PEND,fc={},tc={},rcn={y:0,m:0,n:0};
  src.forEach(function(it){var k=it.f||'(בלי תיקייה)';fc[k]=(fc[k]||0)+1;tc[it.type]=(tc[it.type]||0)+1;rcn[it.sg&&!it.sg.def?it.sg.rec:'m']++});
  if(F.folder&&!fc[F.folder])F.folder='';
  var L=pendList();
  var h='<h2>'+(F.view==='ign'?'🚫 נדחו':'📥 מחכים למיון')+'</h2><p class="lead">'+(F.view==='ign'
    ?'מסמכים שנסרקו והוחלט לא להכניס לפורטל. הסריקה לא תציע אותם שוב. אפשר להחזיר כל מסמך למיון, או לבחור קהל וקטגוריה ולפרסם אותו ישר מכאן.'
    :'כל מה שבדרייב ועוד לא בפורטל. בוחרים למי, קטגוריה, ולוחצים "פרסום". מה שלא רלוונטי: "לא לפורטל", והסריקה לא תציע אותו שוב.')+'</p>';
  h+='<div class="fbar"><label class="q"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><circle cx="11" cy="11" r="7"/><path d="M20 20l-3.5-3.5"/></svg><input id="pq" type="search" placeholder="חיפוש לפי שם או תיקייה..." value="'+att(F.q)+'" aria-label="חיפוש"></label>'+
    '<select class="sel" id="pf" aria-label="תיקייה">'+opt('','📁 כל התיקיות',F.folder)+Object.keys(fc).sort(function(a,b){return fc[b]-fc[a]}).map(function(k){return opt(k,k+' ('+fc[k]+')',F.folder)}).join('')+'</select>'+
    '<select class="sel" id="pt" aria-label="סוג">'+opt('','כל הסוגים',F.type)+Object.keys(tc).map(function(k){return opt(k,(TICON[k]||'')+' '+(TNAME[k]||k)+' ('+tc[k]+')',F.type)}).join('')+'</select>'+
    '<select class="sel" id="pr" aria-label="המלצה">'+opt('','כל ההמלצות',F.rec)+['y','m','n'].map(function(k){return opt(k,RECN[k]+' ('+rcn[k]+')',F.rec)}).join('')+'</select>'+
    '<select class="sel" id="pp" aria-label="מתי נוסף">'+opt('','כל הזמנים',F.per)+opt('1','נוספו היום',F.per)+opt('7','בשבוע האחרון',F.per)+opt('30','בחודש האחרון',F.per)+'</select>'+
    (F.view==='ign'?'<select class="sel" id="pw" aria-label="סיבת דחייה">'+opt('','כל הסיבות',F.why)+REJ.map(function(k){var n=src.filter(function(it){return it.why===k}).length;return n?opt(k,'🚫 '+k+' ('+n+')',F.why):''}).join('')+opt('-','בלי סיבה ('+src.filter(function(it){return !it.why}).length+')',F.why)+'</select>':'')+
    '<select class="sel" id="pg" aria-label="רלוונטיות">'+opt('','כל הרלוונטיות',F.sig)+opt('good','👍 כנראה רלוונטי',F.sig)+opt('bad','👎 כנראה ישן או מיותר',F.sig)+'</select>'+
    '<select class="sel" id="ps" aria-label="מיון">'+opt('val','הכי רלוונטי קודם',F.sort)+opt('new',F.view==='ign'?'נדחה לאחרונה קודם':'חדש קודם',F.sort)+opt('old','ישן קודם',F.sort)+opt('folder','לפי תיקייה',F.sort)+opt('az','א-ב',F.sort)+'</select></div>';
  if(!src.length)return h+'<div class="empty"><div class="e">'+(F.view==='ign'?'🗂️':'🎉')+'</div><p>'+(F.view==='ign'?'אין מסמכים שנדחו.':'אין מסמכים שמחכים למיון. הכל מסודר!')+'</p></div>';
  if(!L.length)return h+'<div class="empty"><div class="e">🔍</div><p>אין תוצאות לסינון הזה.</p></div>';
  var nsel=L.filter(function(it){return SEL[it.u]}).length;
  h+='<div class="subt"><label class="allck"><input type="checkbox" id="selall"'+(nsel&&nsel===L.length?' checked':'')+'> בחירת כל '+L.length+' המוצגים</label><span class="cnt">'+L.length+' מתוך '+src.length+'</span></div>';
  h+='<div class="list">';var lastF=null,shown=L.slice(0,LIMIT);
  shown.forEach(function(it){
    if(F.sort==='folder'&&it.f!==lastF){lastF=it.f;var nf=L.filter(function(x){return x.f===it.f}).length;
      h+='<div class="fh">📁 '+esc(it.f||'(בלי תיקייה)')+' <small>'+nf+'</small><button type="button" class="b sm ghost" data-selfolder="'+att(it.f)+'">בחירת כל התיקייה</button></div>'}
    h+=pendItem(it)});
  h+='</div>';
  if(L.length>LIMIT)h+='<button type="button" class="b more" data-more>הצגת עוד '+Math.min(60,L.length-LIMIT)+' (נשארו '+(L.length-LIMIT)+')</button>';
  return h;
}
function pendItem(it){
  var on=!!SEL[it.u],k=att(it.r+'|'+it.u),meta='<div class="meta"><span>📁 '+esc(it.f||'(בלי תיקייה)')+'</span><span>'+(TICON[it.type]||'')+' '+(TNAME[it.type]||'')+'</span>'+(F.view==='ign'?'<span class="tag t-ign">🚫 נדחה '+esc(it.rj?ago(it.rj):'(לפני שנשמר תאריך)')+'</span>':it.add?'<span>נוסף '+esc(ago(it.add))+'</span>':'')+(it.upd?'<span>עודכן בדרייב '+esc(ago(it.upd))+'</span>':'')+(it.ok?'':'<span class="tag t-ign">⚠️ קישור לא תקין</span>')+sigOf(it).tags.map(function(x){return '<span class="tag '+x[0]+'">'+esc(x[1])+'</span>'}).join('')+'</div>';
  var h='<article class="it'+(on?' on':'')+'" data-k="'+k+'"><label class="ck"><input type="checkbox" data-sel'+(on?' checked':'')+' aria-label="בחירה: '+att(it.t)+'"></label>'+thumb(it)+'<div>'+link(it)+meta;
  var c=choice(it),g=sugFor(it);
  h+='<div class="ctl"><div class="seg3" role="group" aria-label="למי לפרסם">'+['m','n','all'].map(function(a){return '<button type="button" data-aud="'+a+'" aria-pressed="'+(c.a===a)+'">'+AUDN[a]+'</button>'}).join('')+'</div>'+
    '<select class="sel" data-cat aria-label="קטגוריה">'+catOpts(c.c,'קטגוריה...')+'</select>'+
    '<input class="in" data-sub list="subs" placeholder="תת-קטגוריה" value="'+att(c.s)+'" aria-label="תת-קטגוריה">'+
    (F.view==='ign'?'<select class="sel why" data-why aria-label="סיבת דחייה: '+att(it.t)+'">'+opt('','סיבה...',it.why)+REJ.concat(it.why&&REJ.indexOf(it.why)<0?[it.why]:[]).map(function(w){return opt(w,w,it.why)}).join('')+'</select>':'')+
    '<span class="push"><button type="button" class="b pri" data-op="pub" aria-label="פרסום: '+att(it.t)+'">✓ פרסום</button>'+(F.view==='ign'?'<button type="button" class="b ghost" data-op="unign" aria-label="החזרה למיון: '+att(it.t)+'">↩️ החזרה למיון</button>':'<button type="button" class="b ghost" data-op="ign" aria-label="לא לפורטל: '+att(it.t)+'">🚫 לא לפורטל</button>')+'</span></div>';
  var rc=it.sg&&!it.sg.def?it.sg:null;
  if(rc||(g&&g.c))h+='<div class="sug">'+(rc?'<span class="tag '+RECC[rc.rec]+'">'+RECN[rc.rec]+'</span> '+(rc.why?esc(rc.why)+' · ':''):'')+
    (g&&g.c?'💡 '+(g.rule?'הצעה לפי התיקייה':'הוצע לפי '+(g.n?g.n+' מסמכים מפורסמים מאותה תיקייה':'שם התיקייה'))+': <b>'+esc(g.c+(g.s?' › '+g.s:'')+(g.a?' · '+AUDN[g.a]:''))+'</b>':'')+'</div>';
  return h+'</div></article>';
}

// כפילויות
function rDup(){
  var vis=GROUPS.filter(function(g){return SHOWDISMISSED?g.hid:!g.hid}),nh=GROUPS.filter(function(g){return g.hid}).length;
  var q=norm(DQ);if(q)vis=vis.filter(function(g){return g.ms.some(function(it){return norm(it.t+' '+it.f).indexOf(q)>-1})});
  var h='<h2>🔁 כפילויות ודומים</h2><p class="lead">מסמכים שנראים כמו אותו מסמך. בכל קבוצה מסומן מה מומלץ להשאיר (מפורסם, עודכן אחרון, הכי נצפה). '+
    '"להשאיר רק את זה" מעביר את השאר לארכיון (אם הם בפורטל) או ל"לא לפורטל" (אם הם טיוטה). שום דבר לא נמחק.</p>';
  h+='<div class="fbar"><label class="q"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><circle cx="11" cy="11" r="7"/><path d="M20 20l-3.5-3.5"/></svg><input id="dq" type="search" placeholder="חיפוש בקבוצות..." value="'+att(DQ)+'" aria-label="חיפוש בכפילויות"></label>'+
    (nh||SHOWDISMISSED?'<button type="button" class="b" data-showdis>'+(SHOWDISMISSED?'← חזרה לקבוצות לבדיקה':'הצגת '+nh+' קבוצות שסומנו "לא כפול"')+'</button>':'')+'</div>';
  if(!vis.length)return h+'<div class="empty"><div class="e">✨</div><p>'+(SHOWDISMISSED?'אין קבוצות שסומנו "לא כפול".':q?'אין תוצאות.':'לא נמצאו כפילויות. הכל נקי!')+'</p></div>';
  h+='<div class="list">';
  vis.slice(0,80).forEach(function(g,gi){
    h+='<section class="grp" aria-label="קבוצה: '+att(g.ms[0].t)+'"><header>'+g.whys.map(function(w){return '<span class="tag '+WHYC[w]+'">'+WHY[w]+'</span>'}).join('')+'<b>'+g.ms.length+' מסמכים</b><span class="push">'+
      (g.key?'<button type="button" class="b sm ghost" data-dupok="'+att(g.key)+'" data-on="'+(g.hid?'0':'1')+'">'+(g.hid?'↩️ להחזיר לבדיקה':'זה לא כפול')+'</button>':'')+'</span></header>';
    g.ms.forEach(function(it,i){
      var k=att(it.r+'|'+it.u),s=stat(it);
      h+='<div class="mem" data-k="'+k+'" data-g="'+GROUPS.indexOf(g)+'">'+thumb(it,1)+'<div style="min-width:0">'+link(it)+
        '<div class="meta">'+(i===0?'<span class="tag t-best">⭐ מומלץ להשאיר</span>':'')+stTag(it)+'<span>📁 '+esc(it.f||'—')+'</span>'+(it.add?'<span>נוסף '+fdate(it.add)+'</span>':'')+(it.upd?'<span>עודכן '+esc(ago(it.upd))+'</span>':'')+(s==='live'?'<span>👁 '+it.v+'</span>':'')+'</div></div>'+
        '<div class="acts2"><button type="button" class="b sm'+(i===0?' pri':'')+'" data-keep>להשאיר רק את זה</button>'+
        (s==='live'?'<button type="button" class="b sm ghost" data-op="arch">🗄️ לארכיון</button>':'<button type="button" class="b sm ghost" data-op="ign">🚫 לא לפורטל</button>')+'</div></div>'});
    h+='</section>'});
  if(vis.length>80)h+='<p class="lead" style="margin-top:12px">מוצגות 80 קבוצות ראשונות. אחרי שמטפלים בהן, יופיעו הבאות.</p>';
  return h+'</div>';
}

// בפורטל עכשיו
function rLive(){
  var q=norm(LF.q),all=LIVE.filter(function(it){return LF.arch||!it.x});
  var L=all.filter(function(it){
    if(LF.cat&&(it.c||'')!==LF.cat)return false;
    if(LF.aud&&audOf(it)!==LF.aud)return false;
    if(LF.flag){var f=flagsOf(it);if(LF.flag==='any'?!f.length:f.indexOf(LF.flag)<0)return false}
    if(q&&norm(it.t+' '+it.c+' '+it.s+' '+it.d+' '+it.o).indexOf(q)<0)return false;return true});
  var srt={views:function(a,b){return b.v-a.v},least:function(a,b){return a.v-b.v},new:function(a,b){return b.add-a.add},az:function(a,b){return a.t.localeCompare(b.t,'he')}}[LF.sort]||function(a,b){return a.r-b.r};
  L.sort(srt);
  var cats={};LIVE.forEach(function(it){cats[it.c||'']=1});
  var h='<h2>📄 בפורטל עכשיו</h2><p class="lead">כל מה שמפורסם. לחיצה על "עריכה" משנה כותרת, קטגוריה, קהל, תג"ב, אחראי ועוד. השינוי מופיע בפורטל מיד.</p>';
  h+='<div class="fbar"><label class="q"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><circle cx="11" cy="11" r="7"/><path d="M20 20l-3.5-3.5"/></svg><input id="lq" type="search" placeholder="חיפוש..." value="'+att(LF.q)+'" aria-label="חיפוש במסמכים שבפורטל"></label>'+
    '<select class="sel" id="lc" aria-label="קטגוריה">'+opt('','כל הקטגוריות',LF.cat)+S.cats.concat(Object.keys(cats).filter(function(c){return S.cats.indexOf(c)<0})).filter(function(c){return cats[c]}).map(function(c){return opt(c,c||'(בלי קטגוריה)',LF.cat)}).join('')+'</select>'+
    '<select class="sel" id="la" aria-label="קהל">'+opt('','כל הקהלים',LF.aud)+opt('m','רק מש"קיות',LF.aud)+opt('n','רק מנה"דים',LF.aud)+opt('all','שניהם',LF.aud)+'</select>'+
    '<select class="sel" id="lfl" aria-label="דורש טיפול">'+opt('','🩺 הכל',LF.flag)+opt('any','דורש טיפול (הכל)',LF.flag)+Object.keys(FLAGN).map(function(k){return opt(k,FLAGN[k],LF.flag)}).join('')+'</select>'+
    '<select class="sel" id="ls" aria-label="מיון">'+opt('sheet','סדר הגיליון',LF.sort)+opt('views','הכי נצפה',LF.sort)+opt('least','הכי פחות נצפה',LF.sort)+opt('new','חדש קודם',LF.sort)+opt('az','א-ב',LF.sort)+'</select>'+
    '<label class="allck"><input type="checkbox" id="larch"'+(LF.arch?' checked':'')+'> כולל ארכיון</label></div>';
  if(!L.length)return h+'<div class="empty"><div class="e">🔍</div><p>אין מסמכים לסינון הזה.</p></div>';
  h+='<div class="subt"><span class="cnt">'+L.length+' מסמכים</span></div><div class="list">';
  L.forEach(function(it){
    var k=att(it.r+'|'+it.u),cm=S.cm[it.c]||{},fl=flagsOf(it);
    h+='<div class="lr'+(it.x?' arch':'')+'" data-k="'+k+'">'+thumb(it,1)+'<div style="min-width:0">'+link(it)+
      '<div class="meta"><span>'+esc((cm.e?cm.e+' ':'')+(it.c||'(בלי קטגוריה)')+(it.s?' › '+it.s:''))+'</span><span class="tag t-live">'+AUDN[audOf(it)]+'</span>'+
      (it.p?'<span>📌 מוצמד</span>':'')+(it.o?'<span>👤 '+esc(it.o)+'</span>':'')+(it.rec?'<span>🔁 '+esc(it.rec+(it.day?' · '+it.day:''))+'</span>':it.due?'<span>⏰ עד '+esc(it.due.split('-').reverse().join('/'))+'</span>':'')+(it.x?'<span class="tag t-arch">🗄️ ארכיון</span>':'')+'</div>'+
      (fl.length?'<div class="flags">'+fl.map(function(f){return '<span class="tag '+FLAGC[f]+'">'+FLAGN[f]+'</span>'}).join('')+'</div>':'')+'</div>'+
      '<div class="vw" title="מש&quot;קיות '+it.vm+' · מנה&quot;דים '+it.vn+'"><b>'+it.v+'</b><small>'+(it.lv?'צפייה '+esc(ago(it.lv)):'צפיות')+'</small></div>'+
      '<div class="la"><button type="button" class="b sm" data-edit="'+k+'">✏️ עריכה</button>'+(it.x?'<button type="button" class="b sm ghost" data-op="unarch">↩️ מהארכיון</button>':'<button type="button" class="b sm ghost" data-op="arch">🗄️ לארכיון</button>')+'</div></div>'});
  return h+'</div>';
}

// בקשות ודיווחים
function lnk(u,t){return /^https:\/\//.test(u||'')?'<a class="tt" href="'+att(u)+'" target="_blank" rel="noopener">'+esc(t)+'</a>':'<span class="tt">'+esc(t)+'</span>'}
function host(u){var m=String(u||'').match(/^https?:\/\/([^\/?#]+)/i);return m?m[1].toLowerCase():''}
function rInbox(){
  var R=S.reqs||[],I=S.iss||[],rp=R.filter(function(x){return x.st==='ממתין'}),rd=R.filter(function(x){return x.st!=='ממתין'}),ip=I.filter(function(x){return x.st==='פתוח'}),id=I.filter(function(x){return x.st!=='פתוח'});
  var h='<h2>📨 בקשות ודיווחים</h2><p class="lead">הצעות מסמכים ודיווחים על טעויות מהצוות. "אישור" מפרסם את המסמך מיד, ואפשר לערוך אותו אחר כך בלשונית "בפורטל עכשיו". שם המציע/ה לא מתפרסם בפורטל. מוצגים הממתינים וכל מה שטופל ב-30 הימים האחרונים.</p>';
  function req(x){var g=host(x.u),goo=/(^|\.)(google\.com|forms\.gle)$/.test(g),k=att('req|'+x.r+'|'+x.at),done=x.st!=='ממתין';
    return '<div class="ib'+(done?' done':'')+'"><span class="ico" aria-hidden="true">'+(x.miss?'🔎':'📄')+'</span><div style="min-width:0">'+lnk(x.u,x.t)+
      '<div class="meta"><span>👤 '+esc(x.name||'—')+'</span><span>'+esc(ago(x.at))+'</span>'+(x.c?'<span>🏷️ '+esc(x.c)+'</span>':'')+(x.a?'<span>'+esc(x.a)+'</span>':'')+(x.due?'<span>⏰ עד '+esc(x.due.split('-').reverse().join('/'))+'</span>':'')+
      (x.miss?'<span class="tag t-vio">חסר מסמך</span>':g?'<span class="tag '+(goo?'':'t-warn')+'">'+esc(g)+(goo?'':' ⚠️ לא של גוגל')+'</span>':'')+(done?'<span class="tag '+(x.st==='אושר'?'t-live':'t-ign')+'">'+esc(x.st)+'</span>':'')+'</div>'+
      (x.d?'<p class="msgt">'+esc(x.d)+'</p>':'')+(x.note&&done?'<div class="sug">'+esc(x.note)+'</div>':'')+'</div>'+
      '<div class="la">'+(done?'<button type="button" class="b sm ghost" data-inbox="'+k+'|reopen">↩️ החזרה להמתנה</button>':
        '<button type="button" class="b sm pri" data-inbox="'+k+'|ok" aria-label="'+(x.miss?'טופל':'אישור ופרסום')+': '+att(x.t)+'">'+(x.miss?'✓ טופל':'✓ אישור ופרסום')+'</button><button type="button" class="b sm ghost" data-inbox="'+k+'|no" aria-label="דחייה: '+att(x.t)+'">✕ דחייה</button>')+'</div></div>'}
  function iss(x){var k=att('iss|'+x.r+'|'+x.at),done=x.st!=='פתוח';
    return '<div class="ib'+(done?' done':'')+'"><span class="ico" aria-hidden="true">🛠️</span><div style="min-width:0">'+lnk(x.u,x.t)+
      '<div class="meta"><span>👤 '+esc(x.name||'בלי שם')+'</span><span>'+esc(ago(x.at))+'</span>'+(x.o?'<span>אחראי: '+esc(x.o)+'</span>':'')+(done?'<span class="tag t-live">טופל</span>':'')+'</div>'+
      '<p class="msgt">'+esc(x.msg)+'</p></div><div class="la">'+(done?'<button type="button" class="b sm ghost" data-inbox="'+k+'|open">↩️ פתיחה מחדש</button>':'<button type="button" class="b sm pri" data-inbox="'+k+'|done" aria-label="טופל: '+att(x.t)+'">✓ טופל</button>')+'</div></div>'}
  h+='<h3 class="subh2">📨 הצעות ממתינות <span class="tag">'+rp.length+'</span></h3>'+(rp.length?'<div class="list">'+rp.map(req).join('')+'</div>':'<div class="empty"><p>אין הצעות שמחכות. 👌</p></div>');
  h+='<h3 class="subh2">🛠️ דיווחים פתוחים <span class="tag">'+ip.length+'</span></h3>'+(ip.length?'<div class="list">'+ip.map(iss).join('')+'</div>':'<div class="empty"><p>אין דיווחים פתוחים. 👌</p></div>');
  if(rd.length||id.length)h+='<h3 class="subh2">✔️ טופלו לאחרונה</h3><div class="list">'+rd.map(req).join('')+id.map(iss).join('')+'</div>';
  return h;
}
// כלים
function tool(name,arg,cb){TS.busy=name;if(TAB==='tools')render();
  api('adminTool',[name,arg||{}],function(x){TS.busy='';
    if(name==='status')TS.status=x;else if(name==='digest')TS.digest=x.digest;else if(name==='perm')TS.perm=x.perm;
    else if(name==='rekey'){TS.rekey=x;TOK=x.tok;st('gesharim_tok',x.tok)}
    if(x.msg){TS.out=x.msg;toast(x.msg.split('\n')[0])}
    if(x.reload)reload();else if(TAB==='tools')render();cb&&cb(x)},function(){TS.busy='';if(TAB==='tools')render()})}
function tb(name,label,cls){return '<button type="button" class="b'+(cls?' '+cls:'')+'" data-tool="'+name+'"'+(TS.busy?' disabled':'')+'>'+(TS.busy===name?'⏳ רגע...':label)+'</button>'}
function rTools(){
  var h='<h2>⚙️ כלים</h2><p class="lead">כל מה שהיה בתפריט הגיליון. הגיליון הוא רק מאגר הנתונים.</p><div class="cards">';
  h+='<section class="card tool"><h3>⚡ עדכון ורענון הכל</h3><p>אחרי כל גרסה חדשה, או כשמשהו נראה תקוע: הרשאות וטריגרים, עמודות, ניקוי שורות ריקות, מחיקה לפי מדיניות הפרטיות, סריקה ובניית נתוני הפורטל. לוקח עד כמה דקות.</p>'+tb('update','⚡ להריץ עכשיו','pri')+(TS.out?'<pre>'+esc(TS.out)+'</pre>':'')+'</section>';
  var x=TS.status;
  h+='<section class="card tool"><h3>🩺 מצב המערכת</h3>'+(x?'<ul class="tl">'+x.triggers.map(function(t){return '<li>'+(t.on?'✅':'❌')+' '+esc(t.n)+'</li>'}).join('')+'</ul>'+
    (x.triggers.some(function(t){return !t.on})?'<p style="margin-top:10px">❗ חסר טריגר: להריץ "⚡ עדכון ורענון הכל".</p>':'')+(x.quota>=0?'<p style="margin-top:10px">📧 מכסת מיילים שנשארה היום: '+x.quota+'</p>':''):'<p>טוען...</p>')+tb('status','🔄 בדיקה','sm ghost')+'</section>';
  h+='<section class="card tool"><h3>🛟 גיבוי ורענון</h3><p>גיבוי: עותק של הגיליון לתיקיית הגיבויים בדרייב (נשמרים 8 אחרונים, וגיבוי אוטומטי כל שישי). רענון: בונה מחדש את נתוני הפורטל, למשל אחרי שינוי צבעים בגיליון.</p><div class="row">'+tb('backup','🛟 גיבוי עכשיו')+tb('refresh','🔄 רענון הפורטל')+'</div></section>';
  h+='<section class="card tool"><h3>✉️ טיוטת עדכון שבועי</h3><p>נוסח מוכן להעתקה לוואטסאפ או למייל: מה חדש השבוע ומה למילוי. שום דבר לא נשלח.</p>'+tb('digest',TS.digest?'🔄 בנייה מחדש':'✉️ לבנות טיוטה')+
    (TS.digest?TS.digest.map(function(d,i){return '<p style="margin:12px 0 4px"><b>ל'+esc(d.name)+'</b></p><textarea id="dg'+i+'" readonly>'+esc(d.body)+'</textarea><button type="button" class="b sm" data-copy="dg'+i+'">📋 העתקה</button>'}).join(''):'')+'</section>';
  h+='<section class="card tool"><h3>📥 ייבוא מתיקייה בדרייב</h3><p>כל הקבצים בתיקייה נוספים ל"מחכים למיון" (בלי לפרסם). מה שכבר בגיליון לא נוסף שוב.</p><div class="row"><input class="in" id="ti-url" dir="ltr" placeholder="https://drive.google.com/drive/folders/..." aria-label="קישור לתיקייה"><select class="sel" id="ti-cat" aria-label="קטגוריה">'+catOpts('','קטגוריה (כללי)')+'</select>'+tb('import','📥 ייבוא')+'</div></section>';
  h+='<section class="card tool"><h3>🔐 דוח הרשאות</h3><p>מי יכול לערוך כל מסמך מפורסם, ואיפה השיתוף פתוח מדי או סגור מדי. רק קורא, לא משנה הרשאות. לוקח עד 4 דקות.</p>'+tb('perm',TS.perm?'🔄 בדיקה מחדש':'🔐 להפיק דוח');
  if(TS.perm){var pr=TS.perm.rows||[];h+=pr.length?'<div style="overflow:auto;margin-top:10px"><table class="ptab"><tr><th>מסמך</th><th>שיתוף</th><th>עורכים</th><th>מה לבדוק</th></tr>'+pr.map(function(r){return '<tr><td>'+lnk(r[8],r[0])+'</td><td>'+esc(r[6])+'</td><td>'+esc(r[4])+'</td><td>'+esc(r[7])+'</td></tr>'}).join('')+'</table></div>':'<p>לא נמצאו מסמכים מפורסמים מהדרייב.</p>';
    if(TS.perm.skipped)h+='<p>⚠️ '+TS.perm.skipped+' מסמכים לא נבדקו בגלל מגבלת זמן. להריץ שוב.</p>'}
  h+='</section>';
  h+='<section class="card tool"><h3>🔑 החלפת מפתח הכניסה</h3><p>אם הקישור האישי דלף: הקישור הישן מפסיק לעבוד, וכל המכשירים האחרים מתנתקים. המכשיר הזה נשאר מחובר.</p>'+tb('rekey','🔑 להחליף מפתח','warn')+
    (TS.rekey?'<p style="margin-top:10px">הקישור האישי החדש (לשמור במועדפים, לא לשתף):</p><textarea id="rk" readonly dir="ltr" style="min-height:60px">'+esc(TS.rekey.link)+'</textarea><button type="button" class="b sm" data-copy="rk">📋 העתקה</button>':'')+'</section>';
  return h+'</div>';
}

// ---- פעולה על כמה מסמכים
function bulkBar(){
  var b=$('bulk'),L=TAB==='pend'||TAB==='ign'?pendList():[],sel=L.filter(function(it){return SEL[it.u]});
  if(!sel.length){b.hidden=true;document.body.classList.remove('hasbulk');return}
  b.hidden=false;document.body.classList.add('hasbulk');
  b.innerHTML='<b>נבחרו '+sel.length+'</b><div class="seg3" role="group" aria-label="למי לפרסם את הנבחרים (בלי בחירה: לפי ההצעה)">'+['m','n','all'].map(function(a){return '<button type="button" data-baud="'+a+'" aria-pressed="'+(BULK.a===a)+'">'+AUDN[a]+'</button>'}).join('')+'</div>'+
    '<select class="sel" id="bc" aria-label="קטגוריה לנבחרים">'+catOpts(BULK.c,'קטגוריה (לפי ההצעה)')+'</select><input class="in" id="bs" list="subs" placeholder="תת-קטגוריה" value="'+att(BULK.s)+'" aria-label="תת-קטגוריה לנבחרים">'+
    (F.view==='ign'?'':'<select class="sel" id="bw" aria-label="סיבת דחייה לנבחרים">'+opt('','סיבת דחייה (אוטומטית)',BULK.why)+REJ.map(function(w){return opt(w,w,BULK.why)}).join('')+'</select>')+
    '<span class="push"><button type="button" class="b pri" data-bulk="pub">✓ פרסום '+sel.length+'</button>'+(F.view==='ign'?'<button type="button" class="b" data-bulk="unign">↩️ החזרה למיון</button>':'<button type="button" class="b" data-bulk="ign">🚫 לא לפורטל</button>')+'<button type="button" class="b" data-bulk="clear" aria-label="ניקוי בחירה">✕</button></span>';
}

// ---- ביצוע: קודם בתצוגה (מיד), ואז בשרת. אם יש כמה פעולות ברצף, מקבלים את מצב השרת רק אחרי האחרונה.
function find(k){return BYU[k]}
function applyLocal(op){var it=null;S.items.forEach(function(x){if(x.u===op.u&&(x.r===op.r||!it))it=x});if(!it)return;
  var k=op.k;
  if(k==='pub'){if(!it.m&&!it.n)it.add=Date.now();it.m=op.a==='m'||op.a==='all';it.n=op.a==='n'||op.a==='all';if(op.c!=null)it.c=op.c;if(op.s!=null)it.s=op.s;it.ig=false;it.rj=0;it.why=''}
  else if(k==='draft'){it.m=it.n=false}else if(k==='ign'){it.m=it.n=false;it.ig=true;it.rj=Date.now();it.why=op.why||''}else if(k==='unign'){it.ig=false;it.rj=0;it.why=''}
  else if(k==='why')it.why=op.why||'';
  else if(k==='arch')it.x=true;else if(k==='unarch')it.x=false;
  else if(k==='edit'){var f=op.f;['t','c','s','d','o','p','x','due'].forEach(function(n){if(f[n]!=null)it[n]=f[n]});if(f.a!=null){it.m=f.a==='m'||f.a==='all';it.n=f.a==='n'||f.a==='all';if(f.a)it.ig=false}}}
function run(ops,msg,undo){
  ops.forEach(applyLocal);ops.forEach(function(o){delete SEL[o.u]});prep();render();
  toast(msg,undo?function(){run(undo,'בוטל')}:null);
  api('adminApply',[ops],function(x){if(BUSY)return;S=x;prep();render();if(x.res&&x.res.miss)toast('⚠️ '+x.res.miss+' מסמכים לא נמצאו בגיליון (אולי נמחקו או הוזזו). רעננו את הדף.')},function(){reload()});
}
function reload(){api('adminData',[],function(x){S=x;prep();render()})}
function ref(it){return {r:it.r,u:it.u}}
function opOf(k,it,extra){var o=ref(it);o.k=k;for(var n in extra)o[n]=extra[n];return o}
var UNDO={pub:'draft',ign:'unign',unign:'ign',arch:'unarch',unarch:'arch',draft:'draft'};

// Best guess for why a document is rejected (editable later in the "rejected" tab)
function autoWhy(it){
  if(COPYRE.test(it.t))return 'כפול';
  var y=yearOf(it.t);if(y&&y<curYear()-1)return 'ישן';
  var g=it.sg&&!it.sg.def?it.sg:null;
  if(g&&g.rec==='n'){var w=g.why||'';return /פנימי|אישי|תוצר|שיבוץ|תובנות|גלם|ניהול/.test(w)?'אישי / פנימי':/שעברה|ישן|הסתיים|תשפ"ו|ארכיון/.test(w)?'ישן':/כבר בפורטל/.test(w)?'כפול':'לא רלוונטי'}
  return '';
}
function single(k,it){
  if(k==='pub'){var c=choice(it);if(!c.a)return toast('בחרו למי לפרסם: מש"קיות, מנה"דים או שניהם');if(!c.c)return toast('בחרו קטגוריה');
    var was=it.ig;run([opOf('pub',it,{a:c.a,c:c.c,s:c.s})],'✓ פורסם ל'+AUDN[c.a]+': '+it.t,[opOf(was?'ign':'draft',it)]);return}
  var msg={ign:'🚫 הועבר ל"לא לפורטל"',unign:'↩️ הוחזר למיון',arch:'🗄️ הועבר לארכיון',unarch:'↩️ הוחזר מהארכיון'}[k];
  if(k==='ign'){var w=autoWhy(it);return run([opOf('ign',it,{why:w})],msg+(w?' ('+w+')':'')+': '+it.t,[opOf('unign',it)])}
  if(k==='unign'){var ow=it.why;return run([opOf('unign',it)],msg+': '+it.t,[opOf('ign',it,{why:ow})])}
  run([opOf(k,it)],msg+': '+it.t,[opOf(UNDO[k],it)]);
}
function keepOnly(g,it){
  var ops=[],und=[];g.ms.forEach(function(o){if(o===it)return;var s=stat(o);if(s==='live'){if(!o.x){ops.push(opOf('arch',o));und.push(opOf('unarch',o))}}else if(s==='draft'){ops.push(opOf('ign',o,{why:'כפול'}));und.push(opOf('unign',o))}});
  if(!ops.length)return toast('אין מה לשנות בקבוצה הזו');
  run(ops,'✓ נשאר: '+it.t+' · '+ops.length+' הוסרו מהתצוגה',und);
}

// ---- חלון עריכה
var EIT=null,EAUD='';
function openEdit(it){
  EIT=it;var f=$('ef');f.t.value=it.t;f.d.value=it.d;f.c.innerHTML=catOpts(it.c,'(בלי קטגוריה)');f.s.value=it.s;
  var os=S.owners.slice();if(it.o&&os.indexOf(it.o)<0)os.push(it.o);
  f.o.innerHTML='<option value="">(בלי אחראי)</option>'+os.map(function(o){return opt(o,o,it.o)}).join('');
  f.due.value=it.due||'';f.p.checked=it.p;f.x.checked=it.x;EAUD=audOf(it);markAud();
  $('emsub').innerHTML=link(it)+' · '+(TICON[it.type]||'')+' '+(TNAME[it.type]||'');
  var r=$('erec');r.hidden=!it.rec;if(it.rec){r.textContent='🔁 שגרה: '+it.rec+(it.day?' ביום '+it.day:'')+(it.time?' עד '+it.time:'')+'. את השגרה משנים בגיליון (עמודות N-P).'}
  $('em').hidden=false;document.body.classList.add('lock');setTimeout(function(){f.t.focus()},40);
}
function markAud(){[].forEach.call(document.querySelectorAll('#eaud button'),function(b){b.setAttribute('aria-pressed',String(b.getAttribute('data-a')===EAUD))})}
function closeEdit(){$('em').hidden=true;document.body.classList.remove('lock');EIT=null}
$('eaud').onclick=function(e){var b=e.target.closest('button');if(b){EAUD=b.getAttribute('data-a');markAud()}};
$('em').addEventListener('click',function(e){if(e.target===$('em')||e.target.closest('[data-close]'))closeEdit()});
document.addEventListener('keydown',function(e){if(e.key==='Escape'&&!$('em').hidden)closeEdit()});
$('ef').addEventListener('submit',function(e){
  e.preventDefault();var it=EIT,f=$('ef');if(!it)return;
  var nv={t:f.t.value.trim(),d:f.d.value.trim(),c:f.c.value,s:f.s.value.trim(),o:f.o.value,due:f.due.value,p:f.p.checked,x:f.x.checked,a:EAUD};
  if(!nv.t)return toast('צריך כותרת');
  var old={t:it.t,d:it.d,c:it.c,s:it.s,o:it.o,due:it.due,p:it.p,x:it.x,a:audOf(it)},ch={},back={},n=0;
  for(var k in nv)if(nv[k]!==old[k]){ch[k]=nv[k];back[k]=old[k];n++}
  closeEdit();if(!n)return toast('לא היו שינויים');
  run([opOf('edit',it,{f:ch})],'✓ נשמר: '+nv.t+(ch.a===''?' (הוחזר לטיוטה)':''),[opOf('edit',it,{f:back})]);
});

// ---- אירועים
$('tabs').onclick=function(e){var b=e.target.closest('[data-tab]');if(b)setTab(b.getAttribute('data-tab'))};
function scan(){var b=$('scanbtn');b.disabled=true;b.textContent='⏳ סורק...';toast('🔎 סורק את הדרייב. זה יכול לקחת כמה דקות...');
  api('adminScan',[],function(x){b.disabled=false;b.textContent='🔎 סריקה עכשיו';S=x;prep();render();var s=x.scan||{};
    toast(s.error?'⚠️ '+s.error:s.added?'✓ נמצאו '+s.added+' מסמכים חדשים'+(s.partial?' (הסריקה חלקית, השאר בפעם הבאה)':''):'✓ אין מסמכים חדשים בדרייב');if(s.added&&!s.error)setTab('pend')},
    function(){b.disabled=false;b.textContent='🔎 סריקה עכשיו'})}
$('scanbtn').onclick=scan;
var main=$('main');
main.addEventListener('click',function(e){
  var t=e.target,b;
  if((b=t.closest('[data-scan]')))return scan();
  if((b=t.closest('[data-inbox]'))){var p=b.getAttribute('data-inbox').split('|'),act=p[3];
    if(act==='no'&&!window.confirm('לדחות את ההצעה?'))return;
    b.disabled=true;return api('adminInbox',[p[0],Number(p[1]),Number(p[2]),act],function(x){S=x;prep();render();
      toast({ok:p[0]==='req'?'✓ אושר':'',no:'✕ נדחה',reopen:'↩️ הוחזר להמתנה',done:'✓ סומן כטופל',open:'↩️ נפתח מחדש'}[act]||'✓ אושר')},function(){b.disabled=false})}
  if((b=t.closest('[data-tool]'))){var tn=b.getAttribute('data-tool');
    if(tn==='rekey'&&!window.confirm('להחליף את המפתח? הקישור הישן יפסיק לעבוד וכל המכשירים האחרים יתנתקו.'))return;
    if(tn==='update'&&!window.confirm('להריץ עדכון ורענון הכל? זה יכול לקחת כמה דקות.'))return;
    if(tn==='import'){var iu=$('ti-url').value.trim();if(!/^https:\/\/drive\.google\.com\/.*folders\//.test(iu))return toast('הדביקו קישור לתיקייה בדרייב');return tool('import',{url:iu,cat:$('ti-cat').value})}
    return tool(tn)}
  if((b=t.closest('[data-copy]'))){var ta=$(b.getAttribute('data-copy'));if(ta){ta.select();try{navigator.clipboard.writeText(ta.value)}catch(err){document.execCommand('copy')}b.textContent='הועתק ✓'}return}
  if((b=t.closest('[data-go]'))){var g=b.getAttribute('data-go');if(b.hasAttribute('data-flag')){LF.flag=b.getAttribute('data-flag');LF.arch=false}return setTab(g)}
  if((b=t.closest('[data-folder]'))){F.folder=b.getAttribute('data-folder');F.view='wait';return setTab('pend')}
  if((b=t.closest('[data-more]'))){LIMIT+=60;return render()}
  if((b=t.closest('[data-showdis]'))){SHOWDISMISSED=!SHOWDISMISSED;return render()}
  if((b=t.closest('[data-selfolder]'))){var fo=b.getAttribute('data-selfolder');pendList().forEach(function(it){if(it.f===fo)SEL[it.u]=1});return render()}
  if((b=t.closest('[data-dupok]'))){var key=b.getAttribute('data-dupok'),on=b.getAttribute('data-on')==='1';
    S.dupOk=(S.dupOk||[]).filter(function(x){return x!==key});if(on)S.dupOk.push(key);prep();render();
    toast(on?'✓ סומן "לא כפול". הקבוצה לא תוצג שוב':'↩️ הקבוצה חזרה לבדיקה',function(){api('adminDupOk',[key,!on],function(l){S.dupOk=l;prep();render()})});
    api('adminDupOk',[key,on],function(l){S.dupOk=l;prep();render()});return}
  var host=t.closest('[data-k]'),it=host&&find(host.getAttribute('data-k'));
  if((b=t.closest('[data-edit]'))){var ei=find(b.getAttribute('data-edit'));if(ei)openEdit(ei);return}
  if(!it)return;
  if((b=t.closest('[data-aud]'))){var c=choice(it);c.a=b.getAttribute('data-aud');[].forEach.call(b.parentNode.children,function(x){x.setAttribute('aria-pressed',String(x===b))});return}
  if((b=t.closest('[data-keep]'))){var gr=GROUPS[Number(host.getAttribute('data-g'))];if(gr)keepOnly(gr,it);return}
  if((b=t.closest('[data-op]')))return single(b.getAttribute('data-op'),it);
});
main.addEventListener('change',function(e){
  var t=e.target,id=t.id;
  if(id==='pf'){F.folder=t.value;LIMIT=60;return render()}if(id==='pt'){F.type=t.value;LIMIT=60;return render()}
  if(id==='pp'){F.per=t.value;LIMIT=60;return render()}if(id==='pr'){F.rec=t.value;LIMIT=60;return render()}if(id==='ps'){F.sort=t.value;return render()}if(id==='pg'){F.sig=t.value;LIMIT=60;return render()}if(id==='pw'){F.why=t.value;LIMIT=60;return render()}
  if(id==='ti-cat')return;
  if(id==='lc'){LF.cat=t.value;return render()}if(id==='la'){LF.aud=t.value;return render()}if(id==='lfl'){LF.flag=t.value;return render()}
  if(id==='ls'){LF.sort=t.value;return render()}if(id==='larch'){LF.arch=t.checked;return render()}
  if(id==='selall'){pendList().forEach(function(it){if(t.checked)SEL[it.u]=1;else delete SEL[it.u]});return render()}
  var host=t.closest('[data-k]'),it=host&&find(host.getAttribute('data-k'));if(!it)return;
  if(t.hasAttribute('data-sel')){if(t.checked)SEL[it.u]=1;else delete SEL[it.u];host.classList.toggle('on',t.checked);bulkBar();
    var all=$('selall');if(all){var L=pendList();all.checked=L.every(function(x){return SEL[x.u]})}return}
  if(t.hasAttribute('data-why')){var old=it.why;return run([opOf('why',it,{why:t.value})],'✓ סיבה: '+(t.value||'(בלי)'),[opOf('why',it,{why:old})])}
  if(t.hasAttribute('data-cat'))choice(it).c=t.value;
  if(t.hasAttribute('data-sub'))choice(it).s=t.value.trim();
});
main.addEventListener('input',function(e){
  var t=e.target;if(['pq','lq','dq'].indexOf(t.id)<0)return;
  clearTimeout(window.qt);window.qt=setTimeout(function(){
    if(t.id==='pq'){F.q=t.value;LIMIT=60}else if(t.id==='lq')LF.q=t.value;else DQ=t.value;
    var pos=t.selectionStart;render();var n=$(t.id);if(n){n.focus();try{n.setSelectionRange(pos,pos)}catch(err){}}},180);
});
$('bulk').addEventListener('click',function(e){
  var b=e.target.closest('button');if(!b)return;
  if(b.hasAttribute('data-baud')){var na=b.getAttribute('data-baud');BULK.a=BULK.a===na?'':na;return bulkBar()}
  var k=b.getAttribute('data-bulk'),sel=pendList().filter(function(it){return SEL[it.u]});
  if(k==='clear'){SEL={};return render()}
  if(!sel.length)return;
  if(k==='unign')return run(sel.map(function(it){return opOf('unign',it)}),'↩️ '+sel.length+' הוחזרו למיון',sel.map(function(it){return opOf('ign',it,{why:it.why})}));
  if(k==='ign')return run(sel.map(function(it){return opOf('ign',it,{why:BULK.why||autoWhy(it)})}),'🚫 '+sel.length+' הועברו ל"לא לפורטל"',sel.map(function(it){return opOf('unign',it)}));
  if(k==='pub'){
    var miss=0,noa=0,ops=sel.map(function(it){var ch=choice(it),c=BULK.c||ch.c,a=BULK.a||ch.a;if(!c)miss++;if(!a)noa++;return opOf('pub',it,{a:a,c:c,s:BULK.s||ch.s})});
    if(noa)return toast('ל-'+noa+' מסמכים אין קהל. בחרו למי לפרסם בסרגל');
    if(miss)return toast('ל-'+miss+' מסמכים אין קטגוריה. בחרו קטגוריה לכולם בסרגל');
    var cy=curYear(),cp=sel.filter(function(it){return COPYRE.test(it.t)}).length,old=sel.filter(function(it){var y=yearOf(it.t);return y&&y<cy-1}).length;
    if((cp||old)&&!window.confirm('⚠️ בבחירה יש '+(cp?cp+' עותקים':'')+(cp&&old?' ו-':'')+(old?old+' מסמכים משנה ישנה':'')+'.\nלפרסם בכל זאת?'))return;
    run(ops,'✓ '+ops.length+' פורסמו'+(BULK.a?' ל'+AUDN[BULK.a]:' לפי ההצעות'),sel.map(function(it){return opOf('draft',it)}));
  }
});
$('logout').addEventListener('click',logout);
$('bulk').addEventListener('change',function(e){if(e.target.id==='bc')BULK.c=e.target.value;if(e.target.id==='bs')BULK.s=e.target.value.trim();if(e.target.id==='bw')BULK.why=e.target.value});
window.addEventListener('hashchange',function(){var h=String(location.hash).slice(1);if(TABS.indexOf(h)>-1&&h!==TAB){TAB=h;render()}});

render();
boot();
</script></body></html>`;

// ---------------------------------------------------------------- כללי המלצה למיון
// מסך הניהול ממליץ לכל טיוטה לפי התיקייה בדרייב (עמודה T) והשם, לפי REVIEW_RULES_ (הכלל הראשון שמתאים קובע).
// (חלון "מיון טיוטות" שהיה בתפריט הגיליון הוסר: מסך הניהול מחליף אותו.)
// rec: y = מומלץ, m = לבדוק, n = לא מומלץ. aud: b = שניהם, m = מש"קיות, n = מנה"דים.
var REVIEW_RULES_ = [
  // לפי השם: כמעט אף פעם לא רלוונטי לפורטל
  ['', /\(תגובות\)|^מסמך ללא שם|תמלול|^טופס תיעוד|-\d{8}T\d{6}Z/, 'n', '', '', '', 'תגובות לטופס, תמלול או קובץ זמני'],
  // לפי התיקייה
  [/תשפ"ו \/ (צפון|דרום)/, null, 'n', '', '', '', 'תיקיית בית ספר משנה שעברה'],
  [/תובנות - מנהדים/, null, 'n', '', '', '', 'טפסי תיעוד ותוצרים אישיים של מנה"דים מההכשרה'],
  [/(^| \/ )ארכיון( \/ |$)/, null, 'n', '', '', '', 'ארכיון'],
  [/מצגות זהת כל השיעורים תשפ"ו/, null, 'n', '', '', '', 'מצגות זה"ת של תשפ"ו (יש גרסאות תשפ"ז)'],
  [/קבוצות מיקוד ח'|תובנות קבוצות מיקוד|תובנות מתצפיות|תוצרי מנהדים/, null, 'n', '', '', '', 'חומר גלם פנימי'],
  [/^(קיט שיווק|תמונת עתיד)/, null, 'n', '', '', '', 'כבר בפורטל דרך התיקייה כולה'],
  [/^(סטטוס גשרים מדמח|פגישות עם המנהדים|מערכת דיגיטלית ודשבורד|שותפים|רשויות)/, null, 'n', '', '', '', 'מסמך ניהול פנימי'],
  [/^ניהול התוכנית/, null, 'n', '', '', '', 'מסמך ניהול פנימי'],
  [/^בוטקאמפ 2026 \/ הערכה ומדידה/, null, 'n', '', '', '', 'שאלוני בוטקאמפ שהסתיים'],
  [/^בוטקאמפ 2026/, /תובנות/, 'n', '', '', '', 'תובנות פנימיות'],
  [/^בוטקאמפ 2026/, null, 'm', 'זה"ת והכשרות', 'בוטקאמפ', 'n', ''],
  [/מסמכי לינקים לתלמידים/, null, 'y', 'תוכן ושיעורים', 'קישורים לכל שיעור', 'b', ''],
  [/מדריכים לקלאסרום|כיתה לדוגמה/, null, 'y', 'נהלים ותפקיד', 'קלאסרום', 'b', ''],
  [/ספריית ידע/, null, 'y', 'תוכן ושיעורים', 'ספריית ידע', 'b', ''],
  [/התאמות לזום/, null, 'y', 'תוכן ושיעורים', 'שיעורים מותאמים לזום', 'b', ''],
  [/זה"ת תשפ"ז \/ שנה א/, /השתבצות|שיבוץ/, 'n', '', '', '', 'שיבוץ פנימי'],
  [/זה"ת תשפ"ז \/ שנה א/, null, 'y', 'זה"ת והכשרות', 'זה"ת שנה א\'', 'n', ''],
  [/זה"ת תשפ"ז \/ שנה ב/, null, 'y', 'זה"ת והכשרות', 'זה"ת שנה ב\'', 'n', ''],
  [/זה"ת תשפ"ז|מצגות לזה"ת תשפ"ז|מחברות קולאבים זהתים/, /שיבוצים|איושי/, 'n', '', '', '', 'שיבוץ פנימי'],
  [/זה"ת תשפ"ז|מצגות לזה"ת תשפ"ז|מחברות קולאבים זהתים/, null, 'm', 'זה"ת והכשרות', 'זה"ת - כללי', 'n', ''],
  [/תיקיית מנהדים חנוכה/, null, 'y', 'זה"ת והכשרות', 'יום משימות חנוכה', 'n', ''],
  [/פריסת שיעורים/, null, 'y', 'תוכן ושיעורים', 'פריסת שיעורים', 'n', ''],
  [/גאנט מדמ"ח למפקדות/, null, 'm', 'ניהול התוכנית', '', 'n', ''],
  [/^ניהול הדרכה$/, /בנק שאלות|מילון מושגים/, 'y', 'תוכן ושיעורים', '', 'b', ''],
  [/^ניהול הדרכה$/, /שיחות אישיות/, 'y', 'שיחות אישיות ומניעת נשירה', '', 'b', ''],
  [/^הכשרות/, null, 'm', 'זה"ת והכשרות', 'הכשרות', 'n', ''],
  [/^גשרים מדמח - שטח \/ תשפ"ז/, /גאנט הכשרות/, 'y', 'זה"ת והכשרות', 'הכשרות', 'n', ''],
  [/^איתור ומיון/, /למשקית|סימולציות|ערכת שיח/, 'y', 'איתור ומיון', '', 'b', ''],
  [/^איתור ומיון/, null, 'y', 'איתור ומיון', '', 'n', ''],
  [/^נשר תלמידים/, null, 'm', 'שיחות אישיות ומניעת נשירה', '', 'n', 'חלק כבר בפורטל, לבדוק כפילויות'],
  [/^סדנאות נוספות \/ נערות/, null, 'y', 'תוכן ושיעורים', 'פדגוגיה מותאמת מגדר', 'b', ''],
  [/^סדנאות נוספות/, null, 'y', 'תוכן ושיעורים', 'סדנאות נוספות', 'b', ''],
  [/^יום שיא/, null, 'y', 'תוכן ושיעורים', 'יום שיא', 'b', ''],
  [/^מדידה והערכה \/ מדידה והערכה של התלמידים/, null, 'y', 'טפסים ושאלונים', 'שאלונים לתלמידים', 'n', ''],
  [/^מדידה והערכה/, null, 'm', 'טפסים ושאלונים', 'מדידה והערכה', 'n', ''],
  [/^(חסימות ודרישות מבית ספר|גשרים מדמח תשפ"ז|גשרים מדמח - שטח \/ הכשרת דרייב)/, null, 'y', 'נהלים ותפקיד', '', 'b', ''],
  [/^מודל מנהד מלמד/, null, 'm', 'נהלים ותפקיד', '', 'n', 'יש כבר "מודל מנה"ד מלמד" בפורטל'],
  [/^פתיחת שנה מול ביה"ס/, null, 'm', 'שיווק והורים', 'פתיחת שנה', 'n', 'חלק כבר בפורטל'],
  [/מעקב על פרויקט פיצריה|מסמכי יישום הפיילוט/, null, 'm', 'טפסים ושאלונים', '', 'b', ''],
  ['', null, 'm', 'כללי', '', 'b', '']
];

function reviewSuggest_(folder, title) {
  var f = String(folder || '').replace(/\s+/g, ' ').replace(/ ?\/ ?/g, ' / ').trim(), t = String(title || '');
  for (var i = 0; i < REVIEW_RULES_.length; i++) {
    var r = REVIEW_RULES_[i];
    if (r[0] && !r[0].test(f)) continue;
    if (r[1] && !r[1].test(t)) continue;
    return { rec: r[2], cat: r[3], sub: r[4], aud: r[5], why: r[6] };
  }
}
