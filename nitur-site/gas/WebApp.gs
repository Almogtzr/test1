/* ============================================================================
   #                                                                        #
   #        מערכת ניטור תצפיות — שרת האתר                                  #
   #                                                                        #
   #        גרסה 2.0                                                        #
   #                                                                        #
   ============================================================================

   מה זה
   ------
   האתר של מערכת ניטור התצפיות. הזנה, צפייה, דוחות, טיפול
   וניהול — הכל בדפדפן ובנייד, בלי לפתוח את הגיליון.

   הגיליון נשאר מקום האחסון בלבד. האתר קורא ממנו וכותב אליו,
   ושום נתון לא יוצא מהדרייב הארגוני.

   איפה זה יושב
   --------------
   קובץ נוסף באותו פרויקט Apps Script של הגיליון. הוא נשען על
   CFG, colMap_, findCol_ ועל שאר הקוד הקיים, ולכן הקריטריונים,
   המשקלות, הספים ורשימת המנהלים מוגדרים במקום אחד בלבד.

   כל השמות בקובץ הזה מתחילים ב-w או ב-api, כדי שלא יתנגשו
   עם אף פונקציה בקוד הגיליון.

   התקנה
   ------
   1. בעורך הסקריפטים: קובץ סקריפט בשם WebApp — הדבק את הקובץ הזה.
   2. קובץ HTML בשם WebAppUI — הדבק את הקובץ השני.
   3. פריסה -> פריסה חדשה -> אפליקציית אינטרנט:
         הפעל בתור        אני
         למי יש גישה      כל מי שיש לו חשבון Google
                          (כך Google מזהה את המנהלים; כל השאר נכנסים כ"משתמש")
   4. בכל עדכון קוד: פריסה -> נהל פריסות -> עריכה -> גרסה חדשה.

   "הפעל בתור: אני" הוא לב העניין. הסקריפט ניגש לגיליון
   בהרשאות שלך, והמשתמשים לא צריכים גישה לגיליון בכלל.

   מי רואה מה
   ------------
   התפקיד נקבע בגיליון "משתמשי האתר", שמנוהל מתוך האתר עצמו
   (ניהול -> משתמשים). מנהלי האתר: WEB.ADMINS בלבד.

     מנהל           רואה ועורך הכל
     צופה           רואה הכל, לא מזין ולא עורך
     מנה"ד מחוזי    רואה את המחוז שהוגדר לו
     מנה"ד          רואה את המש"קיות שבאחריותו
     מפקדת          רואה את המש"קיות שלה
     מתצפת          רואה את התצפיות שהוא עצמו הזין

   האתר פתוח (WEB.OPEN): כל מי שאינו מנהל ואינו רשום מקבל "משתמש" —
   רואה את כל התצפיות והדוחות, מזין ועורך. מחיקה וניהול — מנהלים בלבד.
   כשהאתר סגור (מאפיין W_OPEN = 0): מי שאינו רשום ושייך לארגון מקבל
   "מתצפת", וכל השאר נחסמים.

   אבטחה
   -------
   הזהות נלקחת מהסשן של Google ולא מהדפדפן, ולכן אי אפשר
   לזייף אותה. כל פונקציה שנקראת מהאתר מתחילה בזיהוי, וכל
   סינון ההרשאות נעשה כאן בשרת — הדפדפן מקבל רק את מה
   שמותר לו לראות.

   מה האתר כותב לגיליון
   ----------------------
   שורה אחת לכל תצפית, במאגר השורות הקיים, לפי שמות הכותרות.
   נוסחת הציון ועמודות הנוסחה האחרות לא נדרסות. עמודה אחת
   מתווספת בסוף הגיליון — "הוזן באתר" — ובה מי הזין.
   כל כתיבה נרשמת ב"יומן שינויים", כמו עריכה ידנית.
   ============================================================================ */


/* ============================================================================
   הגדרות האתר
   ============================================================================ */

const WEB = {
  // חייב להיות זהה ל-UI_VERSION ב-src/js/core.js. האתר מזהיר כשהם שונים
  // (למשל כשהודבק רק אחד משני הקבצים).
  VERSION: '3.35',

  // 'test' בסביבת הניסיון. הפריסה מחליפה את הערך לבד (tools/deploy-gas.js), לא לשנות כאן
  ENV: 'prod',
  TITLE: 'ניטור תצפיות',

  // אתר פתוח: כל מי שנכנס (גם בלי חשבון מזוהה) מקבל את OPEN_ROLE —
  // רואה הכל ומזין. מנהלים (WEB.ADMINS) ומי שנרשם בניהול מקבלים את
  // התפקיד שלהם. לסגור בלי להדביק קוד: מאפיין סקריפט W_OPEN = 0, ואז חוזרים
  // הכללים הישנים (DOMAINS + DEFAULT_ROLE, וכל השאר נחסם).
  OPEN: true,

  // מנהלי האתר — רק הם. (CFG.ADMIN_EMAILS בקוד הגיליון לא משפיע על האתר.)
  // אי אפשר להפוך מישהו למנהל דרך מסך הניהול.
  ADMINS: ['almogt@cyber.org.il'],
  OPEN_ROLE: 'משתמש',
  GUEST_NAME: 'אורח',

  // כניסה בקוד חד-פעמי, למי ש-Google לא מזהה (כל מי שאינו בדומיין).
  // בלי מייל מאומת אין כניסה, כדי שכל תצפית תירשם על שם מישהו.
  CODE_MIN: 10,        // תוקף הקוד בדקות
  CODE_TRIES: 5,       // ניסיונות שגויים עד שהקוד נחסם
  CODE_GAP_SEC: 60,    // מרווח מינימלי בין שני קודים לאותה כתובת
  CODE_PER_HOUR: 5,    // קודים לכתובת בשעה
  CODE_ALL_HOUR: 80,   // קודים בשעה לכל הכתובות החדשות יחד
  CODE_ALL_DAY: 250,   // וביום
  MAIL_RESERVE: 30,    // מיילים ביום ששמורים לסיכומים ולמשתמשים מוכרים
  LOGIN_HOURS_SHARED: 12, // במחשב משותף ("לא לזכור אותי")
  LOGIN_DAYS: 30,      // כמה זמן המכשיר זוכר את המשתמש

  DOMAINS: ['cyber.org.il'],

  USERS_SHEET: 'משתמשי האתר',
  USERS_HEAD: ['אימייל', 'שם', 'תפקיד', 'היקף', 'עודכן'],
  ROLES: ['מנהל', 'משתמש', 'צופה', 'מנה"ד מחוזי', 'מנה"ד', 'מפקדת', 'מתצפת'],
  DEFAULT_ROLE: 'מתצפת',

  // העמודה שמתווספת בסוף גיליון ההזנה
  BY_COL: 'הוזן באתר',

  // עמודות נוספות שהאתר מנהל, בסוף גיליון ההזנה. נוצרות בשמירה הראשונה.
  // הקידומת "אתר:" מונעת התנגשות עם כותרות קיימות בחיפוש לפי שם.
  SITE_COLS: ['הוזן באתר', 'אתר: מעקב שיפור', 'אתר: הערת מעקב',
              'אתר: תאריך שיחת משוב', 'אתר: יעדים למש"קית',
              'אתר: מתגברות נוספות', 'אתר: ציטוטים מהשיעור',
              'אתר: מזהה תצפית'],

  // אייקון האתר (גם האייקון במסך הבית בטלפון). קובץ PNG ציבורי במאגר.
  ICON_URL: 'https://raw.githubusercontent.com/Almogtzr/test1/claude/affectionate-maxwell-lyf33a/nitur-site/src/assets/icon-512.png',

  // הצהרת הנגישות: פרטי רכז הנגישות (חובה לפי החוק). למלא שם וטלפון.
  A11Y: { name: '', email: 'almogt@cyber.org.il', phone: '', updated: '31/12/2026', limits: '' },

  // מעקב מהתצפית הקודמת: האם ניכר שיפור בנקודות לשיפור שהוגדרו בה
  FOLLOW: ['השתפרה', 'השתפרה חלקית', 'לא השתפרה', 'לא רלוונטי'],

  // בנק המלצות לנקודות לשיפור, לפי קריטריון (טיוטה ראשונה — לעדכן לפי הצוות).
  // לחיצה על המלצה בטופס מוסיפה אותה לנקודות לשיפור.
  BANK: {
    'שליטה בחומרים': [
      'לעבור על מערך השיעור יום לפני, ולסמן 2–3 מקומות שבהם תלמידים עלולים להתקשות.',
      'להכין מראש תשובות לשאלות הצפויות, ודוגמה נוספת לכל מושג חדש.',
      'לתרגל את ההסבר בקול לפני השיעור, בלי להיעזר בדף.'],
    'חיבור מיומנויות': [
      'לפתוח את השיעור במשפט שמחבר את המיומנות לדמות הבוגר.',
      'לשלב משימה קצרה שבה התלמידים מתרגלים את המיומנות בעצמם.',
      'בסיכום, לשאול את התלמידים איפה עוד אפשר להשתמש במיומנות.'],
    'מבנה שיעור': [
      'לפתוח בשאלה, סרטון קצר או אתגר שמעורר סקרנות.',
      'להציג בתחילת השיעור את המטרה ואת סדר הפעילויות.',
      'לשמור 5 דקות לסיכום שבו התלמידים מנסחים בעצמם מה למדו.'],
    'קתימב"ה': [
      'לעמוד מול הכיתה, ולא עם הגב אליה, גם כשכותבים או מציגים.',
      'לנוע בין התלמידים בזמן עבודה עצמית.',
      'לדבר בקול ברור ולשמור על קשר עין עם כל חלקי הכיתה.'],
    'ניהול קשב': [
      'לקבוע סימן קבוע להחזרת קשב, ולהציג אותו לכיתה בתחילת השיעור.',
      'לחלק את השיעור לקטעים קצרים ולהחליף פעילות כל 10–15 דקות.',
      'לפנות לתלמידים בשמם ולתת להם תפקידים בשיעור.'],
    'מענה לאתגרים': [
      'לתאם מראש עם המתגברת מי מטפלת במה בזמן השיעור.',
      'להכין משימת הרחבה לתלמידים שמסיימים מהר.',
      'לדבר עם המורה לפני השיעור על תלמידים שמאתגרים את הכיתה.']
  },
  // בנק ניסוחים לנקודות לשימור, לפי קריטריון (טיוטה ראשונה — לעדכן לפי הצוות).
  BANK_KEEP: {
    'שליטה בחומרים': [
      'הגיעה מוכנה ושולטת בחומר. ההסברים ברורים ובטוחים.',
      'מסבירה את אותו מושג בכמה דרכים, עד שכל התלמידים מבינים.',
      'עונה בביטחון גם על שאלות לא צפויות.',
      'משתמשת במונחים המקצועיים נכון, ומסבירה אותם בגובה העיניים.',
      'מביאה דוגמאות מהחיים שממחישות את החומר.',
      'מעבירה את השיעור בלי להיצמד לדף, ומכירה היטב את מערך השיעור.',
      'מזהה טעויות של תלמידים ומתקנת אותן בעדינות ובדיוק.'],
    'חיבור מיומנויות': [
      'מחברת במפורש בין המיומנות לתוכן השיעור.',
      'מקשרת את הנלמד לדמות הבוגר בצורה טבעית ומשכנעת.',
      'נותנת לתלמידים לתרגל את המיומנות בעצמם, ולא רק לשמוע עליה.',
      'מקשרת את המיומנות לעולם של התלמידים ולעולם התעסוקה.',
      'מסכמת עם התלמידים איפה עוד אפשר להשתמש במיומנות.',
      'מנכיחה את המיומנות לאורך כל השיעור, ולא רק בפתיחה.',
      'שואלת שאלות שגורמות לתלמידים לזהות בעצמם את המיומנות שתרגלו.'],
    'מבנה שיעור': [
      'פתיחה שמעוררת סקרנות ומכניסה את הכיתה לשיעור.',
      'מציגה בתחילת השיעור מטרה ברורה ומה הולך לקרות.',
      'גוף שיעור ממוקד, עם מעברים חלקים בין החלקים.',
      'סיכום שמחבר את התלמידים חזרה למטרת השיעור.',
      'בסיכום, התלמידים מנסחים בעצמם מה למדו.',
      'גיוון בדרכי ההוראה: הסבר, תרגול, דיון ועבודה בקבוצות.',
      'עומדת בזמנים, והשיעור מגיע לסיומו כמתוכנן.'],
    'קתימב"ה': [
      'נוכחות בטוחה מול הכיתה: קול ברור ושפת גוף פתוחה.',
      'שומרת על קשר עין עם כל חלקי הכיתה.',
      'נעה בין התלמידים, ולא נשארת מאחורי השולחן או הלוח.',
      'מגוונת את הטון והקצב, וכך שומרת על עניין.',
      'עומדת מול הכיתה גם כשהיא כותבת או מציגה.',
      'משדרת רוגע וביטחון גם ברגעים מאתגרים.',
      'משתמשת בהומור ובאנרגיה חיובית שמקרבים את התלמידים.'],
    'ניהול קשב': [
      'שומרת על קשב הכיתה לאורך כל השיעור.',
      'מחזירה קשב מהר ובנעימות, בלי להרים קול.',
      'רותמת את התלמידים לעשייה, ונותנת להם תפקידים בשיעור.',
      'מנהלת דיון: נותנת מקום לכמה שיותר תלמידים, ומחברת בין התשובות.',
      'פונה לתלמידים בשמם ויוצרת אווירה של שיח.',
      'מנהלת את הזמן בשליטה, ומחליפה פעילות לפני שהקשב יורד.',
      'קובעת כללים ברורים לשיח, והתלמידים מכבדים אותם.'],
    'מענה לאתגרים': [
      'מזהה אתגרים מראש ונערכת אליהם.',
      'עבודה מתואמת עם המתגברת: ברור מי מטפלת במה.',
      'נעזרת נכון במורה כשצריך.',
      'מפעילה חניכים בתפקידים, וכך מעבירה להם אחריות.',
      'מתמודדת ברוגע ובסבלנות עם תלמידים מאתגרים, בלי לעצור את השיעור.',
      'נותנת מענה מותאם גם לתלמידים שסיימו מהר וגם לתלמידים שמתקשים.',
      'מגיבה לאירוע חריג במהירות, וחוזרת לשיעור בלי לאבד את הכיתה.']
  },
  // חומרי הדרכה לכל קריטריון (אופציונלי): [['שם החומר', 'https://...'], ...]
  MATERIALS: {},

  // מחוון: מה אומר ציון 1, 3 ו-5 בכל קריטריון (2 ו-4 — בין לבין).
  // המפתח הוא השם הקצר של הקריטריון (העמודה השלישית ב-CFG.CRITERIA).
  // טיוטה ראשונה — לעדכן לפי הדרך שבה הצוות מפרש את הסולם.
  RUBRIC: {
    'שליטה בחומרים': [
      'לא מכירה את מערך השיעור, נצמדת לדף או טועה בתוכן.',
      'מכירה את רוב התוכן, נעזרת בדף מדי פעם ועונה על רוב השאלות.',
      'שולטת בתוכן לעומק, מסבירה בכמה דרכים ועונה בביטחון גם על שאלות לא צפויות.'],
    'חיבור מיומנויות': [
      'לא מקשרת בין התוכן למיומנויות או לדמות הבוגר.',
      'מזכירה את המיומנות בשיעור, אבל החיבור כללי.',
      'מחברת במפורש בין המיומנות, התוכן ודמות הבוגר, והתלמידים מתרגלים אותה.'],
    'מבנה שיעור': [
      'אין פתיח או סיכום, והשיעור מפוזר.',
      'יש פתיח, גוף וסיכום, אבל אחד מהם חלש או קצר מדי.',
      'פתיח מעניין, גוף ממוקד וסיכום שמחבר את התלמידים למטרת השיעור.'],
    'קתימב"ה': [
      'קול חלש, גב לכיתה, בלי קשר עין.',
      'עמידה וקול סבירים, קשר עין חלקי.',
      'נוכחות בטוחה: קול ברור, תנועה בכיתה, קשר עין ושפת גוף פתוחה.'],
    'ניהול קשב': [
      'הכיתה לא קשובה, ואין התערבות.',
      'מחזירה את הקשב ברוב הזמן; ניהול הזמן לא מדויק.',
      'רותמת את התלמידים, מנהלת דיון ושיח, והזמן בשליטה.'],
    'מענה לאתגרים': [
      'מתעלמת מאתגרים, או לא נעזרת במתגברת ובמורה.',
      'מגיבה לאתגרים, אבל לא תמיד ביעילות.',
      'מזהה אתגרים מראש ומשתמשת נכון בחניכים, במתגברת ובמורה.']
  },

  // כמה דקות הנתונים נשמרים במטמון (המקסימום של Apps Script: 6 שעות).
  // המטמון מתאפס מיד בכל כתיבה מהאתר, ותוך דקה בכל שינוי בגיליון עצמו.
  CACHE_MIN: 360,
  // כל כמה שניות בודקים בדרייב אם הגיליון שונה (במקום בכל קריאה)
  DRIVE_CHECK_SEC: 60,

  // כמה רשומות של יומן השינויים מוצגות באתר
  LOG_VIEW: 300,

  FEEDBACK: ['כן', 'לא', 'בהמשך', 'אחר'],
  BOOST_FN: ['מעולה', 'טוב', 'בינוני', 'נמוך', 'אין מתגברת'],
  NO_BOOST: 'אין',
  NO_BOOST_FN: 'אין מתגברת',

  // המחוז נגזר מהפלוגה. פלוגה שאינה כאן — לפי קובץ השיוך.
  MAHOZ_BY_PLUGAH: {
    'צפון א': 'צפון',
    'צפון ב': 'צפון',
    'מרכז': 'דרום',
    'דרום': 'דרום'
  },

  // מה חובה כדי לסיים תצפית. טיוטה נשמרת גם בלי זה.
  FINISH_REQUIRED: ['mashakit', 'rashut', 'school', 'klass', 'shift', 'lesson',
                    'role', 'observer', 'date', 'scores', 'keep', 'improve'],

  // בסיום תצפית, שדות רשות שנשארו ריקים מקבלים את הסימן הזה,
  // כדי שבדיקת השלמות בגיליון תעבור ודוח המשוב יופק.
  // מחרוזת ריקה = לא למלא.
  FILL_EMPTY: '-'
};


/* מפתח -> כותרת בגיליון ההזנה. הכל מאותר לפי שם, לא לפי אות. */
const W_FIELDS = [
  ['started',   'תחילת תצפית'],
  ['mashakit',  'משקית'],
  ['pid',       'מ.א מש"קית'],
  ['mahoz',     'מחוז'],
  ['machzor',   'מחזור'],
  ['plugah',    'פלוגה'],
  ['manhad',    'מנהד אזורי'],
  ['mefakedet', 'מפקדת'],
  ['mefPid',    'מ.א מפקדת'],
  ['boost',     'מש"קית מתגברת'],
  ['rashut',    'רשות'],
  ['school',    'בית ספר'],
  ['klass',     'כיתה'],
  ['shift',     'שם השיפט'],
  ['lesson',    'שם ומספר שיעור'],
  ['role',      'תפקיד המתצפת'],
  ['observer',  'שם המתצפת'],
  ['date',      'תאריך'],
  ['score',     'ציון תצפית'],
  ['keep',      'נקודות לשימור'],
  ['improve',   'נקודות לשיפור'],
  ['personal',  'התייחסות אישית'],
  ['boostFn',   'תפקוד המתגברת'],
  ['boostNote', 'הערות מתגברת'],
  ['feedback',  'הועבר משוב'],
  ['done',      'סיום תצפית'],
  ['docUrl',    'Merged Doc URL'],
  ['docStatus', 'Document Merge Status'],
  ['by',        'הוזן באתר'],
  ['follow',    'אתר: מעקב שיפור'],
  ['followNote','אתר: הערת מעקב'],
  ['fbDate',    'אתר: תאריך שיחת משוב'],
  ['goals',     'אתר: יעדים למש"קית'],
  ['boosts',    'אתר: מתגברות נוספות'],
  ['quotes',    'אתר: ציטוטים מהשיעור'],
  ['oid',       'אתר: מזהה תצפית']
];

/* שמות השדות כפי שהם מוצגים למשתמש בהודעות */
const W_LABELS = {
  mashakit: 'מש"קית', rashut: 'רשות', school: 'בית ספר', klass: 'כיתה',
  shift: 'שיפט', lesson: 'שיעור', role: 'תפקיד המתצפת',
  observer: 'שם המתצפת', date: 'תאריך', scores: 'ציונים לכל הקריטריונים',
  keep: 'נקודות לשימור', improve: 'נקודות לשיפור'
};


/* ============================================================================
   כניסה לאתר
   ============================================================================ */

function doGet(e) {
  const out = HtmlService.createHtmlOutputFromFile('WebAppUI')
    .setTitle(WEB.TITLE)
    .addMetaTag('viewport', 'width=device-width, initial-scale=1, viewport-fit=cover')
    // האתר לא מוצג בתוך אתר אחר
    .setXFrameOptionsMode(HtmlService.XFrameOptionsMode.DEFAULT);
  // אייקון ומצב "אפליקציה" למסך הבית בטלפון. כל אחד עטוף בנפרד:
  // אם Google דוחה אחד מהם, האתר עדיין נפתח.
  try { if (WEB.ICON_URL) out.setFaviconUrl(WEB.ICON_URL); } catch (err) {}
  try { out.addMetaTag('mobile-web-app-capable', 'yes'); } catch (err) {}
  try { out.addMetaTag('apple-mobile-web-app-capable', 'yes'); } catch (err) {}
  return out;
}


/** פריט התפריט בגיליון: מציג את כתובת האתר. */
function openWebSite() {
  let url = '';
  try { url = ScriptApp.getService().getUrl() || ''; } catch (err) {}
  const html = url
    ? '<div style="font-family:Arial;direction:rtl;font-size:14px;line-height:1.7">' +
      'כתובת האתר:<br><a href="' + url + '" target="_blank">' + url + '</a></div>'
    : '<div style="font-family:Arial;direction:rtl;font-size:14px;line-height:1.7">' +
      'האתר עוד לא נפרס.<br>פריסה -> פריסה חדשה -> אפליקציית אינטרנט.</div>';
  SpreadsheetApp.getUi().showModalDialog(
    HtmlService.createHtmlOutput(html).setWidth(520).setHeight(130), WEB.TITLE);
}


/* ============================================================================
   עזרים קטנים
   ============================================================================ */

function wS_(v) {
  return (v === null || v === undefined) ? '' : String(v).trim();
}

/** השוואת שמות: בלי גרשיים, בלי רווחים כפולים. */
function wNorm_(v) {
  return wS_(v).replace(/[׳״‘’“”"'`]/g, '')
    .replace(/\s+/g, ' ').trim();
}
function wSame_(a, b) {
  const x = wNorm_(a), y = wNorm_(b);
  return x !== '' && x === y;
}

function wTz_() {
  try { return SpreadsheetApp.getActive().getSpreadsheetTimeZone() || 'Asia/Jerusalem'; }
  catch (err) { return 'Asia/Jerusalem'; }
}

/** ערך תא -> 'yyyy-MM-dd', או '' אם אינו תאריך. */
function wIso_(v, tz) {
  if (v instanceof Date && !isNaN(v.getTime())) {
    return Utilities.formatDate(v, tz, 'yyyy-MM-dd');
  }
  const s = wS_(v);
  let m = s.match(/^(\d{1,2})[\/.](\d{1,2})[\/.](\d{4})$/);
  if (m) {
    return m[3] + '-' + ('0' + m[2]).slice(-2) + '-' + ('0' + m[1]).slice(-2);
  }
  m = s.match(/^(\d{4})-(\d{2})-(\d{2})/);
  if (m) return m[1] + '-' + m[2] + '-' + m[3];
  return '';
}

/**
 * 'yyyy-MM-dd' -> Date בחצות לפי אזור הזמן של הגיליון, או null.
 *
 * התאריך נבנה באזור הזמן של הגיליון ולא של הסקריפט. אם השניים
 * שונים, תאריך שנבנה בשעון הסקריפט נוחת בגיליון יום קודם.
 */
function wDate_(iso, tz) {
  const m = wS_(iso).match(/^(\d{4})-(\d{2})-(\d{2})$/);
  if (!m) return null;
  const mo = Number(m[2]), da = Number(m[3]);
  if (mo < 1 || mo > 12 || da < 1 || da > 31) return null;
  let d = null;
  try { d = Utilities.parseDate(m[0] + ' 00:00', tz || wTz_(), 'yyyy-MM-dd HH:mm'); }
  catch (err) { d = new Date(Number(m[1]), mo - 1, da); }
  if (!d || isNaN(d.getTime())) return null;
  // 31/02 "מתגלגל" לחודש הבא. תאריך שלא קיים בלוח נדחה
  return Utilities.formatDate(d, tz || wTz_(), 'yyyy-MM-dd') === m[0] ? d : null;
}

/**
 * טקסט חופשי שהמשתמש הקליד, לפני כתיבה לתא.
 *
 * setValue מפרש מחרוזת כאילו הוקלדה ביד: "=..." הופך לנוסחה,
 * ו-"7/2" הופך לתאריך. גרש בתחילת הערך אומר לגיליון לשמור אותו
 * כטקסט כמו שהוא, והגרש עצמו אינו נשמר.
 */
function wText_(v) {
  const s = wS_(v);
  if (s === '' || s === '-') return s;
  if (/^[=+@\-']/.test(s) || /^\d{1,4}[\/.\-]\d{1,2}([\/.\-]\d{1,4})?$/.test(s)) return "'" + s;
  return s;
}

/** ערך תא כפי שיירשם ביומן. */
function wShow_(v, tz) {
  if (v instanceof Date && !isNaN(v.getTime())) {
    return Utilities.formatDate(v, tz, 'dd/MM/yyyy');
  }
  if (v === true) return 'כן';
  if (v === false) return '';
  return wS_(v);
}

function wMahoz_(plugah, fallback) {
  const p = wS_(plugah);
  if (p && WEB.MAHOZ_BY_PLUGAH[p]) return WEB.MAHOZ_BY_PLUGAH[p];
  return wS_(fallback);
}


/* ============================================================================
   מטמון
   ============================================================================
   קריאה מהגיליון יקרה, ולכן כל טבלה נקראת פעם אחת ונשמרת.
   המפתח כולל שני חותמים: אחד שהאתר מקדם בכל כתיבה שלו,
   ואחד שהוא זמן העדכון האחרון של הקובץ בדרייב. כך גם עריכה
   ידנית בגיליון מגיעה לאתר, בלי שום חיבור לטריגר העריכה.

   CacheService מוגבל ל-100KB לערך, ולכן ערך גדול נחתך לפרוסות.
   ============================================================================ */

var _W_FRESH = null;

function wProps_() {
  return PropertiesService.getDocumentProperties() || PropertiesService.getScriptProperties();
}

/* ----------------------------------------------------------------------------
   תקלות: כל כישלון שהאתר ממשיך לעבוד אחריו נרשם כאן, ומוצג למנהל במסך
   המערכת. מאפיין אחד (W_ERR), עד 15 תקלות שונות, תקלה שחוזרת נספרת.
   ---------------------------------------------------------------------------- */
function wErrs_() {
  try { return JSON.parse(wProps_().getProperty('W_ERR') || '[]') || []; } catch (err) { return []; }
}
function wErr_(where, err) {
  try {
    const m = String((err && err.message) || err || '').slice(0, 160);
    const l = wErrs_();
    const same = l.filter(function (x) { return x.w === where && x.m === m; })[0];
    const rec = { t: Date.now(), w: where, m: m, n: same ? same.n + 1 : 1 };
    const out = l.filter(function (x) { return x !== same; });
    out.push(rec);
    wProps_().setProperty('W_ERR', JSON.stringify(out.slice(-15)));
  } catch (e2) {}
}

/** שליחת מייל. בשישי ובשבת רק המנהל מקבל מיילים אוטומטיים, ובסביבת ניסיון בכל יום.
    always: קוד כניסה, שנשלח רק למי שביקש אותו עכשיו. */
function wMail_(o, always) {
  const test = WEB.ENV === 'test';
  if (test) o = Object.assign({}, o, { subject: '[ניסיון] ' + o.subject });
  if (!always && (test || wDow_() >= 5)) {
    const to = String(o.to).split(',').filter(function (x) { return WEB.ADMINS.indexOf(x.trim().toLowerCase()) !== -1; });
    if (!to.length) return false;
    o = Object.assign({}, o, { to: to.join(',') });
  }
  MailApp.sendEmail(o);
  return true;
}

/* ----------------------------------------------------------------------------
   נתוני אתר: רשימות שגדלות (מיילים, מתי מש"קית הופיעה לראשונה). מאפיין מוגבל
   ל-9KB, ולכן הן בגיליון מוסתר "נתוני אתר", שורה לכל ערך. כך הן גם בתוך הגיבוי.
   עד הכתיבה הראשונה קוראים מהמאפיין הישן, והוא נשאר במקומו.
   ---------------------------------------------------------------------------- */
const W_KV = { SHEET: 'נתוני אתר', HEAD: ['סוג', 'מפתח', 'ערך', 'עודכן'] };
function wKvOld_(prop) {
  try { return JSON.parse(wProps_().getProperty(prop) || '{}') || {}; } catch (err) { return {}; }
}
function wKvRows_(kind) {
  const sh = SpreadsheetApp.getActive().getSheetByName(W_KV.SHEET);
  if (!sh || sh.getLastRow() < 2) return [];
  return sh.getRange(2, 1, sh.getLastRow() - 1, 3).getValues()
    .map(function (r, i) { return { row: i + 2, kind: wS_(r[0]), k: wS_(r[1]), v: wS_(r[2]) }; })
    .filter(function (x) { return x.kind === kind; });
}
function wKvGet_(kind, prop) {
  const at = wProps_().getProperty('W_KV_' + kind);
  if (!at) return wKvOld_(prop);
  const key = 'W2_KV_' + kind + '_' + at;
  const hit = wCacheGet_(key);
  if (hit !== null) return hit;
  const out = {};
  wKvRows_(kind).forEach(function (x) { if (x.k && x.v) out[x.k] = x.v; });
  wCachePut_(key, out);
  return out;
}
/** כותב ערכים. all = true: מה שלא ב-map מתרוקן. לקרוא רק בתוך wWrite_ או נעילה. */
function wKvPut_(kind, prop, map, all) {
  const p = wProps_(), ss = SpreadsheetApp.getActive();
  let sh = ss.getSheetByName(W_KV.SHEET);
  if (!sh) {
    sh = ss.insertSheet(W_KV.SHEET);
    sh.getRange(1, 1, 1, W_KV.HEAD.length).setValues([W_KV.HEAD]);
    try { sh.setRightToLeft(true); sh.setFrozenRows(1); sh.hideSheet(); } catch (err) {}
  }
  const want = p.getProperty('W_KV_' + kind) || all ? Object.assign({}, map) : Object.assign(wKvOld_(prop), map);
  const now = new Date(), have = {};
  wKvRows_(kind).forEach(function (x) {
    have[x.k] = true;
    const v = want[x.k] === undefined ? (all ? '' : x.v) : wS_(want[x.k]);
    if (v !== x.v) sh.getRange(x.row, 3, 1, 2).setValues([[wText_(v), now]]);
  });
  const add = Object.keys(want).filter(function (k) { return k && !have[k] && wS_(want[k]); })
    .map(function (k) { return [kind, wText_(k), wText_(want[k]), now]; });
  if (add.length) {
    const at = sh.getLastRow() + 1;
    if (at + add.length - 1 > sh.getMaxRows()) sh.insertRowsAfter(sh.getMaxRows(), at + add.length - 1 - sh.getMaxRows());
    sh.getRange(at, 1, add.length, 4).setValues(add);
  }
  SpreadsheetApp.flush();
  wSelfWrite_();
  p.setProperty('W_KV_' + kind, String(Date.now()) + '.' + wRandHex_(4));
}
function wCache_() {
  return CacheService.getDocumentCache() || CacheService.getScriptCache();
}

function wFresh_() {
  if (_W_FRESH) return _W_FRESH;
  const p = wProps_();
  let s = p.getProperty('WEB_STAMP');
  if (!s) { s = String(Date.now()); p.setProperty('WEB_STAMP', s); }
  // שאלה לדרייב עולה כחצי שנייה, ולכן התשובה נשמרת במטמון לדקה
  let f = null;
  const c = wCache_();
  try { f = c.get('W2_DRV'); } catch (err) {}
  if (!f) {
    try {
      f = String(DriveApp.getFileById(SpreadsheetApp.getActive().getId())
        .getLastUpdated().getTime());
    } catch (err) {
      // בלי גישה לדרייב: חלון זמן קבוע במקום חותם הקובץ
      f = 't' + Math.floor(Date.now() / (10 * 60000));
    }
    try { c.put('W2_DRV', f, WEB.DRIVE_CHECK_SEC); } catch (err) {}
  }
  _W_FRESH = s + '_' + wDrvBase_(p, f);
  return _W_FRESH;
}

/* "מתי הקובץ שונה" בדרייב משתנה גם כשהאתר עצמו כותב. אם השינוי קרה מיד אחרי
   כתיבה של האתר (W_SELF_T), החותם נשאר — את השינוי הזה כבר עדכנו במטמון.
   רק שינוי שלא בא מהאתר (עריכה ידנית בגיליון, הסקריפט היומי) מאפס את המטמון. */
const W_SELF_WINDOW = 20000;
function wDrvBase_(p, f) {
  let base = p.getProperty('W_DRV_BASE');
  if (base === f) return base;
  const ft = Number(f), self = Number(p.getProperty('W_SELF_T') || 0);
  if (base !== null && !isNaN(ft) && self && ft <= self + W_SELF_WINDOW && ft >= Number(p.getProperty('W_SELF_FROM') || 0)) return base;
  p.setProperty('W_DRV_BASE', f);
  return f;
}
function wSelfWrite_() {
  const p = wProps_(), now = Date.now();
  // תחילת רצף הכתיבות: מכאן ואילך שינוי בדרייב שייך לנו (עד 20 שניות אחרי הכתיבה האחרונה)
  if (now - Number(p.getProperty('W_SELF_T') || 0) > W_SELF_WINDOW) p.setProperty('W_SELF_FROM', String(now - 2000));
  p.setProperty('W_SELF_T', String(now));
}

function wBump_() {
  wSelfWrite_();
  const p = wProps_();
  p.setProperty('WEB_STAMP', String(Date.now()));
  p.setProperty('WEB_OSTAMP', String(Date.now()));
  _W_FRESH = null;
  try { clearObsCache_(); } catch (err) {}
  try { clearMappingCache_(); } catch (err) {}
}

/* חותם נפרד לתצפיות: כתיבת תצפית לא מאפסת את המשתמשים, השיוך והרשימות. */
function wObsStamp_() {
  const p = wProps_();
  let s = p.getProperty('WEB_OSTAMP');
  if (!s) { s = String(Date.now()); p.setProperty('WEB_OSTAMP', s); }
  return s;
}
function wStampAll_() { return wFresh_() + '_' + wObsStamp_(); }

/* אחרי כתיבת תצפית: מעדכנים במטמון רק את השורה שהשתנתה, במקום לקרוא את כל הגיליון.
   patch(list) מקבל את הרשימה ומחזיר אותה מעודכנת. רץ בתוך הנעילה של הכתיבה. */
function wObsChanged_(patch) {
  const oldKey = 'W2_OBS_' + wFresh_() + '_' + wObsStamp_();
  const list = wCacheGet_(oldKey);
  wSelfWrite_();
  wProps_().setProperty('WEB_OSTAMP', String(Date.now()) + 'o');
  try { clearObsCache_(); } catch (err) {}
  if (list) {
    wCachePut_('W2_OBS_' + wFresh_() + '_' + wObsStamp_(), patch(list));
  }
}
function wObsPut_(o) {
  const clean = {};
  Object.keys(o).forEach(function (k) { if (k !== 'e' && k !== 'x') clean[k] = o[k]; });
  return function (list) {
    const out = list.filter(function (x) { return x.r !== clean.r; });
    out.push(clean);
    out.sort(function (a, b) { return a.r - b.r; });
    return out;
  };
}

function wCacheGet_(key) {
  const cache = wCache_();
  try {
    const n = Number(cache.get(key + '_n') || 0);
    if (n > 0) {
      const keys = [];
      for (let i = 0; i < n; i++) keys.push(key + '_' + i);
      const got = cache.getAll(keys);
      let txt = '';
      for (let i = 0; i < n; i++) {
        if (got[keys[i]] === undefined || got[keys[i]] === null) return null;
        txt += got[keys[i]];
      }
      return JSON.parse(txt);
    }
  } catch (err) {}
  return null;
}
/* החלוקה לפי תווים, והמגבלה של Google היא 100KB לערך. אות עברית היא 2 בתים ותו
   מיוחד עד 3, ולכן 30,000 תווים הם לכל היותר 90KB. */
const W_CHUNK = 30000, W_CHUNKS = 120;
function wCachePut_(key, val) {
  try {
    const txt = JSON.stringify(val);
    const parts = {};
    let n = 0;
    for (let i = 0; i < txt.length; i += W_CHUNK) { parts[key + '_' + n] = txt.substr(i, W_CHUNK); n++; }
    if (n > W_CHUNKS) throw new Error('הנתונים גדולים מדי למטמון (' + txt.length + ')');
    parts[key + '_n'] = String(n);
    wCache_().putAll(parts, WEB.CACHE_MIN * 60);
    return true;
  } catch (err) {
    // בלי מטמון האתר עובד, רק לאט יותר. נרשם כדי שיופיע במסך המערכת
    wErr_('זיכרון מהיר', err);
    return false;
  }
}

function wCached_(name, fn) {
  const key = 'W2_' + name + '_' + wFresh_() + (name === 'OBS' ? '_' + wObsStamp_() : '');
  const hit = wCacheGet_(key);
  if (hit !== null) return hit;
  const val = fn();
  wCachePut_(key, val);
  return val;
}


/* ============================================================================
   זהות והרשאות
   ============================================================================ */

function wUsersMap_() {
  return wCached_('USERS', function () {
    const sh = SpreadsheetApp.getActive().getSheetByName(WEB.USERS_SHEET);
    const out = {};
    if (!sh || sh.getLastRow() < 2) return out;
    sh.getRange(2, 1, sh.getLastRow() - 1, WEB.USERS_HEAD.length).getValues()
      .forEach(function (r) {
        const email = wS_(r[0]).toLowerCase();
        if (!email) return;
        out[email] = { name: wS_(r[1]), role: wS_(r[2]), scope: wS_(r[3]) };
      });
    return out;
  });
}

/**
 * מי קורא עכשיו, ומה מותר לו.
 * הזהות מהסשן של Google בלבד. אם אין זהות — אין כניסה;
 * לעולם לא נופלים חזרה לזהות של בעל הסקריפט.
 */
function wUser_() {
  let email = '', via = 'google';
  try { email = wS_(Session.getActiveUser().getEmail()).toLowerCase(); }
  catch (err) {}
  // אין זהות מ-Google: זהות שאומתה בקוד שנשלח למייל (ראו apiAs), ורק היא
  if (!email && W_AUTH.email) { email = W_AUTH.email; via = 'code'; }

  const u = { email: email, name: '', role: '', scope: '', ok: false, why: '', via: via };
  const open = wOpen_();
  // בלי מייל אין כניסה, גם באתר הפתוח
  if (!email) { u.why = 'noid'; return u; }

  const admins = (WEB.ADMINS || [])
    .map(function (x) { return wS_(x).toLowerCase(); });
  const rec = email ? (wUsersMap_()[email] || null) : null;
  const inDomain = !!email && (WEB.DOMAINS || []).some(function (d) {
    return email.slice(-(d.length + 1)) === '@' + String(d).toLowerCase();
  });

  if (rec) { u.name = rec.name; u.scope = rec.scope; }

  if (email && admins.indexOf(email) !== -1) u.role = 'מנהל';
  else if (rec && rec.role !== 'מנהל' && WEB.ROLES.indexOf(rec.role) !== -1) u.role = rec.role;
  else if (open) u.role = WEB.OPEN_ROLE;
  else if (inDomain) u.role = WEB.DEFAULT_ROLE;
  else { u.why = 'domain'; return u; }

  u.ok = true;
  u.isAdmin = u.role === 'מנהל';
  u.seesAll = u.isAdmin || u.role === 'צופה' || u.role === WEB.OPEN_ROLE;
  u.canWrite = u.role !== 'צופה';
  // "משתמש" עורך רק את מה שהזין, אלא אם המנהל פתח עריכה לכולם (W_EDIT_ALL)
  u.editsAll = u.isAdmin || (u.role === WEB.OPEN_ROLE && wEditAll_());
  return u;
}

/** האם האתר פתוח לכולם (ברירת מחדל: WEB.OPEN, מאפיין W_OPEN גובר). */
function wOpen_() {
  let v = null;
  try { v = wProps_().getProperty('W_OPEN'); } catch (err) {}
  if (v === null || v === undefined || v === '') return !!WEB.OPEN;
  return !/^(0|false|לא)$/i.test(wS_(v));
}

/** איך המשתמש נרשם ביומן ובעמודת "הוזן באתר". */
function wWho_(u) { return u.email || WEB.GUEST_NAME; }

function wNeed_() {
  const u = wUser_();
  if (!u.ok) {
    throw new Error(u.why === 'noid'
      ? 'לא זוהה חשבון. היכנס עם החשבון הארגוני ונסה שוב.'
      : 'לחשבון ' + u.email + ' אין הרשאה לאתר. פנה למנהל המערכת.');
  }
  return u;
}

function wNeedAdmin_() {
  const u = wNeed_();
  if (!u.isAdmin) throw new Error('הפעולה הזו פתוחה למנהלי המערכת בלבד.');
  return u;
}


/* ============================================================================
   כניסה בקוד חד-פעמי (לכל מי ש-Google לא מזהה אוטומטית)
   ----------------------------------------------------------------------------
   Google מוסר לסקריפט את המייל רק של משתמשים מהארגון. כל השאר
   מקלידים מייל, מקבלים קוד חד-פעמי, ומקבלים אסימון כניסה.
   הדפדפן שולח את האסימון בכל קריאה דרך apiAs, והשרת מתרגם
   אותו בחזרה למייל. הדפדפן לא יכול לקבוע זהות בעצמו: בלי
   אסימון תקף שהשרת הנפיק — אין זהות.
   ============================================================================ */

/* W_TRUSTED נדלק רק מתוך הקוד: הרצה אוטומטית שאומתה, או פעולה של האתר
   שההרשאה שלה כבר נבדקה. guard_ בקוד הגיליון נשען עליו. בלי ערך
   התחלתי, כי גם קוד הגיליון מצהיר עליו. */
var W_TRUSTED;

function wTrusted_(fn) {
  const was = W_TRUSTED;
  W_TRUSTED = true;
  try { return fn(); } finally { W_TRUSTED = was; }
}

/* הרצה אוטומטית אמיתית מגיעה עם המזהה של הטריגר. */
function wNeedTrig_(e, name) {
  const id = e && typeof e.triggerUid !== 'object' ? wS_(e.triggerUid) : '';
  const ok = !!id && ScriptApp.getProjectTriggers().some(function (t) {
    return t.getHandlerFunction() === name && String(t.getUniqueId()) === id;
  });
  if (!ok) throw new Error('הפעולה הזו רצה רק באופן אוטומטי.');
  W_TRUSTED = true;
}

/* מונה לפעולות ששולחות מיילים. מחזיר false כשעברו את המגבלה לשעה או ליום.
   נשמר במאפיין ולא במטמון, כי מטמון יכול להתרוקן באמצע היום. */
function wRate_(key, perHour, perDay) {
  const lock = LockService.getDocumentLock();
  if (!lock.tryLock(15000)) throw new Error('המערכת עסוקה כרגע. נסה שוב בעוד רגע.');
  try {
    const p = wProps_();
    const h = Math.floor(Date.now() / 3600000), d = Math.floor(h / 24);
    let all = {};
    try { all = JSON.parse(p.getProperty('W_RATE') || '{}') || {}; } catch (err) {}
    Object.keys(all).forEach(function (k) { if (all[k][2] !== d) delete all[k]; });
    const x = all[key] || [h, 0, d, 0];
    if (x[0] !== h) { x[0] = h; x[1] = 0; }
    if (x[1] >= perHour || x[3] >= perDay) return false;
    x[1]++; x[3]++;
    all[key] = x;
    p.setProperty('W_RATE', JSON.stringify(all));
    return true;
  } finally {
    lock.releaseLock();
  }
}

/* מי שכבר נכנס פעם בקוד, רשום בניהול או הזין תצפית. המגבלה הכללית על
   קודי כניסה לא חלה עליו, כדי שהצפה של כתובות זרות לא תשאיר אותו בחוץ. */
function wKnownKey_(e) {
  let n = 5381;
  for (let i = 0; i < e.length; i++) n = ((n * 33) ^ e.charCodeAt(i)) >>> 0;
  return n.toString(36);
}

function wKnownList_() {
  try { return JSON.parse(wProps_().getProperty('W_KNOWN') || '[]') || []; } catch (err) { return []; }
}

function wKnownLogin_(e) {
  if (wUsersMap_()[e] || wKnownList_().indexOf(wKnownKey_(e)) !== -1) return true;
  try { return wObs_().some(function (o) { return wS_(o.by).toLowerCase() === e; }); }
  catch (err) { return false; }
}

function wKnownAdd_(e) {
  const l = wKnownList_(), k = wKnownKey_(e);
  if (l.indexOf(k) !== -1) return;
  l.push(k);
  try { wProps_().setProperty('W_KNOWN', JSON.stringify(l.slice(-800))); } catch (err) { wErr_('רשימת מי שנכנס', err); }
}

/* הזהות שאומתה בקריאה הנוכחית. כל קריאה ל-Apps Script היא הרצה נפרדת,
   ולכן זה מתאפס בכל קריאה. */
const W_AUTH = { email: '' };

/* הפונקציות שמותר להריץ דרך apiAs */
function wApiMap_() {
  return {
    apiInit: apiInit, apiRefresh: apiRefresh, apiObservation: apiObservation, apiSave: apiSave,
    apiSetFeedback: apiSetFeedback, apiDelete: apiDelete, apiDiscard: apiDiscard, apiLog: apiLog,
    apiBackups: apiBackups, apiBackupNow: apiBackupNow, apiBackupClean: apiBackupClean,
    apiBackupCheck: apiBackupCheck, apiBackupRestore: apiBackupRestore,
    apiHealth: apiHealth, apiErrClear: apiErrClear, apiSemSave: apiSemSave,
    apiTrash: apiTrash, apiTrashRestore: apiTrashRestore, apiUsers: apiUsers,
    apiUserSave: apiUserSave, apiUserDelete: apiUserDelete, apiSyncRoster: apiSyncRoster,
    apiPresentation: apiPresentation,
    apiFbDraft: apiFbDraft, apiFbOpened: apiFbOpened,
    apiAutoStatus: apiAutoStatus, apiAutoSet: apiAutoSet, apiAutoRun: apiAutoRun,
    apiRestore: apiRestore,
    apiUpdateCheck: apiUpdateCheck, apiUpdateApply: apiUpdateApply, apiUpdateRollback: apiUpdateRollback,
    apiManhadEmails: apiManhadEmails, apiManhadEmailsSave: apiManhadEmailsSave,
    apiBestList: apiBestList, apiBestAdd: apiBestAdd, apiBestDelete: apiBestDelete,
    apiPersonFile: apiPersonFile, apiSaveTalk: apiSaveTalk,
    apiDevices: apiDevices, apiDevicesOff: apiDevicesOff,
    apiPing: apiPing, apiEditAllSet: apiEditAllSet,
    apiReport: apiReport, apiReports: apiReports, apiReportSet: apiReportSet,
    apiKeepExamples: apiKeepExamples, apiUsage: apiUsage, apiListEdit: apiListEdit, apiMonthDeck: apiMonthDeck
  };
}

function wEmailOk_(e) {
  return /^[^@\s<>"',;]+@[^@\s<>"',;]+\.[a-z]{2,}$/i.test(e) && e.length <= 120;
}

function wInDomain_(e) {
  return (WEB.DOMAINS || []).some(function (d) {
    return e.slice(-(d.length + 1)) === '@' + String(d).toLowerCase();
  });
}

function wRandHex_(n) {
  let s = '';
  while (s.length < n) s += Utilities.getUuid().replace(/-/g, '');
  return s.slice(0, n);
}

/** שלב 1: שליחת קוד למייל. */
function apiLoginStart(email) {
  const e = wS_(email).toLowerCase();
  if (!wEmailOk_(e)) throw new Error('כתובת אימייל לא תקינה.');
  if (!wOpen_() && !wUsersMap_()[e] && !wInDomain_(e)) {
    throw new Error('לכתובת הזו אין הרשאה לאתר. פנה למנהל המערכת.');
  }
  const cache = CacheService.getScriptCache();
  const now = Date.now();
  let st = null;
  try { st = JSON.parse(cache.get('wotp_' + e) || 'null'); } catch (err) {}
  if (st && now - st.t < WEB.CODE_GAP_SEC * 1000) {
    throw new Error('קוד כבר נשלח. חכה דקה ונסה שוב.');
  }
  let sent = [];
  try { sent = JSON.parse(cache.get('wotpn_' + e) || '[]'); } catch (err) {}
  sent = sent.filter(function (t) { return now - t < 3600000; });
  if (sent.length >= WEB.CODE_PER_HOUR) {
    throw new Error('נשלחו יותר מדי קודים לכתובת הזו. נסה שוב בעוד שעה.');
  }
  const known = wKnownLogin_(e);
  // חלק מהמכסה שמור לסיכומים ולמי שכבר מוכר
  if (MailApp.getRemainingDailyQuota() < (known ? 1 : WEB.MAIL_RESERVE)) {
    throw new Error('מכסת המיילים היומית נגמרה. נסה שוב מחר.');
  }
  if (!known && !wRate_('login', WEB.CODE_ALL_HOUR, WEB.CODE_ALL_DAY)) {
    if (wRate_('loginAlert', 1, 1)) {
      try {
        wMail_({
          to: WEB.ADMINS.join(','), name: WEB.TITLE, subject: 'הרבה בקשות כניסה — ' + WEB.TITLE,
          htmlBody: '<div dir="rtl" style="font-family:Arial,sans-serif;font-size:14px">התקבלו הרבה בקשות לקוד כניסה מכתובות שלא נכנסו בעבר, ולכן קודים לכתובות חדשות נעצרו זמנית. מי שכבר נכנס בעבר לא מושפע. אם זה לא יום של הפצה, ייתכן שמישהו מנסה להציף את האתר.</div>'
        });
      } catch (err) {}
    }
    throw new Error('יש כרגע הרבה בקשות כניסה. נסה שוב בעוד שעה, או היכנס עם החשבון הארגוני.');
  }

  const code = String(parseInt(wRandHex_(8), 16) % 1000000);
  const pad = ('000000' + code).slice(-6);
  wMail_({
    to: e,
    name: WEB.TITLE,
    subject: 'קוד כניסה לאתר ' + WEB.TITLE + ': ' + pad,
    body: 'קוד הכניסה שלך: ' + pad + '\n\nהקוד תקף ל-' + WEB.CODE_MIN +
          ' דקות. אם לא ביקשת להיכנס, אפשר להתעלם מההודעה.',
    htmlBody: '<div dir="rtl" style="font-family:Arial,sans-serif;font-size:15px;color:#1b1b1b;line-height:1.6">' +
      'קוד הכניסה שלך לאתר ' + WEB.TITLE + ':<div style="font-size:28px;font-weight:bold;letter-spacing:6px;margin:12px 0" dir="ltr">' + pad + '</div>' +
      'הקוד תקף ל-' + WEB.CODE_MIN + ' דקות. אם לא ביקשת להיכנס, אפשר להתעלם מההודעה.</div>'
  }, true);
  sent.push(now);
  cache.put('wotp_' + e, JSON.stringify({ c: pad, t: now, n: 0 }), WEB.CODE_MIN * 60);
  cache.put('wotpn_' + e, JSON.stringify(sent), 3600);
  return { ok: true, email: e, minutes: WEB.CODE_MIN };
}

/** שלב 2: אימות הקוד. מחזיר אסימון כניסה. */
function apiLoginVerify(email, code, shared, dev) {
  const e = wS_(email).toLowerCase();
  const c = wS_(code).replace(/\D/g, '');
  const cache = CacheService.getScriptCache();
  let st = null;
  try { st = JSON.parse(cache.get('wotp_' + e) || 'null'); } catch (err) {}
  if (!st || Date.now() - st.t > WEB.CODE_MIN * 60000) {
    throw new Error('הקוד פג או לא נשלח. בקש קוד חדש.');
  }
  if (st.c !== c) {
    st.n++;
    if (st.n >= WEB.CODE_TRIES) {
      cache.remove('wotp_' + e);
      throw new Error('יותר מדי ניסיונות שגויים. בקש קוד חדש.');
    }
    cache.put('wotp_' + e, JSON.stringify(st), WEB.CODE_MIN * 60);
    throw new Error('הקוד שגוי. נשארו ' + (WEB.CODE_TRIES - st.n) + ' ניסיונות.');
  }
  cache.remove('wotp_' + e);
  wKnownAdd_(e);

  const props = wProps_();
  const now = Date.now();
  // ניקוי כניסות שפג תוקפן
  try {
    props.getKeys().forEach(function (k) {
      if (k.indexOf('wtok_') !== 0) return;
      let v = null;
      try { v = JSON.parse(props.getProperty(k)); } catch (err) {}
      if (!v || !(v.x > now)) props.deleteProperty(k);
    });
  } catch (err) {}
  const token = wRandHex_(48);
  props.setProperty('wtok_' + token, JSON.stringify({
    e: e, t: now, d: wS_(dev).slice(0, 40),
    x: now + (shared ? WEB.LOGIN_HOURS_SHARED * 3600000 : WEB.LOGIN_DAYS * 86400000)
  }));
  return { ok: true, token: token };
}

function wTokenEmail_(token) {
  const t = wS_(token);
  if (!/^[0-9a-f]{48}$/.test(t)) return '';
  let v = null;
  try { v = JSON.parse(wProps_().getProperty('wtok_' + t) || 'null'); } catch (err) {}
  if (!v || !(v.x > Date.now()) || !wEmailOk_(wS_(v.e))) return '';
  // כניסה מלפני קיצור התוקף: נספרת מחדש מהיום, לפי התוקף הנוכחי
  const max = Date.now() + WEB.LOGIN_DAYS * 86400000;
  if (v.x > max + 60000) { v.x = max; wProps_().setProperty('wtok_' + t, JSON.stringify(v)); }
  return wS_(v.e).toLowerCase();
}

/** כל קריאה של משתמש שנכנס בקוד עוברת כאן. */
function apiAs(token, fn, args) {
  const name = wS_(fn);
  const map = wApiMap_();
  if (!Object.prototype.hasOwnProperty.call(map, name)) throw new Error('פעולה לא מוכרת.');
  W_AUTH.email = wTokenEmail_(token);
  return map[name].apply(null, Array.isArray(args) ? args : []);
}

/** יציאה: האסימון נמחק בשרת. */
function apiLogout(token) {
  const t = wS_(token);
  if (/^[0-9a-f]{48}$/.test(t)) wProps_().deleteProperty('wtok_' + t);
  return { ok: true };
}


/** מי מחובר לדפדפן הזה דרך Google. קריאה קלה, לפני שמציגים נתונים שמורים. */
function apiWho() {
  let e = '';
  try { e = wS_(Session.getActiveUser().getEmail()).toLowerCase(); } catch (err) {}
  return { email: e };
}

/** מי מחובר עם קוד, ומכמה מכשירים. האסימונים עצמם לא יוצאים מהשרת. */
function apiDevices() {
  wNeedAdmin_();
  const tz = wTz_(), now = Date.now(), by = {}, all = wProps_().getProperties();
  Object.keys(all).forEach(function (k) {
    if (k.indexOf('wtok_') !== 0) return;
    let v = null;
    try { v = JSON.parse(all[k]); } catch (err) {}
    if (!v || !(v.x > now)) return;
    const x = by[v.e] || (by[v.e] = { email: v.e, n: 0, t: 0, dev: [] });
    x.n++;
    if (v.t > x.t) x.t = v.t;
    if (v.d && x.dev.indexOf(v.d) === -1) x.dev.push(v.d);
  });
  return Object.keys(by).map(function (k) { return by[k]; })
    .sort(function (a, b) { return b.t - a.t; })
    .map(function (x) {
      return { email: x.email, n: x.n, dev: x.dev.join(', '), at: x.t ? Utilities.formatDate(new Date(x.t), tz, 'dd/MM/yyyy HH:mm') : '' };
    });
}

/** ניתוק כל המכשירים של כתובת אחת. כדי להיכנס שוב צריך קוד חדש. */
function apiDevicesOff(email) {
  const u = wNeedAdmin_();
  const e = wS_(email).toLowerCase(), p = wProps_(), all = p.getProperties();
  let n = 0;
  Object.keys(all).forEach(function (k) {
    if (k.indexOf('wtok_') !== 0) return;
    let v = null;
    try { v = JSON.parse(all[k]); } catch (err) {}
    if (v && v.e === e) { p.deleteProperty(k); n++; }
  });
  if (!n) throw new Error('אין מכשירים מחוברים לכתובת הזו.');
  wLog_(u, '', [{ field: 'ניתוק מכשירים', oldV: e, newV: String(n) }]);
  return apiDevices();
}


/** שמות המש"קיות שבאחריות המשתמש, לפי טבלת השיוך. */
function wMineSet_(u, roster) {
  const set = {};
  if (u.seesAll) return set;
  roster.forEach(function (r) {
    if (u.role === 'מנה"ד' && u.name && wSame_(r.mn, u.name)) set[r.n] = true;
    else if (u.role === 'מפקדת' && u.name && wSame_(r.mf, u.name)) set[r.n] = true;
    else if (u.role === 'מנה"ד מחוזי' && u.scope && r.mz === u.scope) set[r.n] = true;
  });
  return set;
}

/* שם המתצפת: כך מתצפת רואה גם תצפית שמישהו אחר הזין בשבילו */
function wIsObs_(u, o) {
  return !!(u.name && wSame_(o.ob, u.name));
}

/* של מי התצפית, לעניין עריכה: מי שהזין, לפי המייל. השם קובע רק בתצפית
   ישנה שהוזנה ישר בגיליון, שבה לא רשום מי הזין. */
function wIsOwn_(u, o) {
  if (o.by) return wS_(o.by).toLowerCase() === u.email;
  return wIsObs_(u, o);
}

function wCanSee_(u, o, mine) {
  if (u.seesAll) return true;
  if (wIsOwn_(u, o) || wIsObs_(u, o)) return true;
  if (mine[o.m]) return true;
  if (u.name) {
    if (u.role === 'מנה"ד' && wSame_(o.mn, u.name)) return true;
    if (u.role === 'מפקדת' && wSame_(o.mf, u.name)) return true;
  }
  if (u.role === 'מנה"ד מחוזי' && u.scope && o.mz === u.scope) return true;
  return false;
}

function wCanEdit_(u, o) {
  if (u.isAdmin || u.editsAll) return true;
  if (!u.canWrite) return false;
  return wIsOwn_(u, o);
}


/* ============================================================================
   מבנה גיליון ההזנה
   ============================================================================ */

function wSheet_() {
  const sh = SpreadsheetApp.getActive().getSheetByName(CFG.SRC);
  if (!sh) throw new Error('לא נמצא גיליון הנתונים "' + CFG.SRC + '".');
  return sh;
}

/** מפת העמודות: מפתח -> אינדקס (מאפס), לפי שמות הכותרות. */
function wCols_(sh) {
  const width = sh.getLastColumn();
  const hdr = sh.getRange(CFG.HEADER_ROW, 1, 1, width).getValues()[0]
    .map(function (x) { return wS_(x); });
  const m = colMap_(sh);

  const F = {};
  W_FIELDS.forEach(function (p) { F[p[0]] = findCol_(m, p[1]); });
  if (F.started < 0) F.started = 1;           // עמודה B, כמו בקוד הגיליון

  const crit = CFG.CRITERIA.map(function (x) {
    const k = findCol_(m, x[0]);
    const d = (k >= 0 && wS_(hdr[k + 1]).indexOf('פירוט') === 0) ? k + 1 : -1;
    return { key: x[0], label: x[2], weight: x[1], k: k, d: d,
             title: k >= 0 ? hdr[k] : x[0] };
  });

  return { F: F, crit: crit, width: width, hdr: hdr };
}

/** שורת הנתונים האחרונה שיש בה משהו. */
function wLastUsed_(sh, C) {
  const maxR = sh.getMaxRows();
  const n = maxR - CFG.FIRST_ROW + 1;
  if (n < 1) return CFG.FIRST_ROW - 1;

  const col = function (i) {
    return i >= 0 ? sh.getRange(CFG.FIRST_ROW, i + 1, n, 1).getValues() : null;
  };
  const a = col(C.F.started), b = col(C.F.mashakit), d = col(C.F.date);

  for (let i = n - 1; i >= 0; i--) {
    if ((a && a[i][0] === true) ||
        (b && wS_(b[i][0]) !== '') ||
        (d && wS_(d[i][0]) !== '')) return CFG.FIRST_ROW + i;
  }
  return CFG.FIRST_ROW - 1;
}

/** ציון משוקלל מששת הקריטריונים, או null אם חסר אחד מהם. */
function wCalcScore_(vals) {
  let sum = 0;
  for (let i = 0; i < CFG.CRITERIA.length; i++) {
    const v = vals[i];
    if (typeof v !== 'number' || !isFinite(v)) return null;
    sum += (v / 5) * CFG.CRITERIA[i][1];
  }
  return Math.round(sum * 100);
}

/** שורת גיליון -> אובייקט תצפית קומפקטי. */
function wRowToObs_(r, C, rowNum, tz) {
  const F = C.F;
  const g = function (k) {
    const i = F[k];
    return (i < 0 || i >= r.length) ? '' : r[i];
  };

  const name = wS_(g('mashakit'));
  const dateRaw = g('date');
  const iso = wIso_(dateRaw, tz);
  if (!name && !iso && wS_(dateRaw) === '') return null;      // שורה פנויה

  const c = C.crit.map(function (x) {
    if (x.k < 0) return null;
    const v = r[x.k];
    if (typeof v === 'number' && isFinite(v)) return v;
    if (wS_(v) === '-') return '-';
    const n = Number(wS_(v));
    return (wS_(v) !== '' && isFinite(n)) ? n : null;
  });

  let s = null, sm = false;
  const sv = g('score');
  if (typeof sv === 'number' && isFinite(sv)) s = Math.round(sv * 10) / 10;
  else if (wS_(sv) === 'חסר ציון') sm = true;
  if (c.indexOf('-') !== -1) sm = true;
  if (s === null && !sm) s = wCalcScore_(c);

  // נוסחת הגיליון סופרת קריטריון ריק כאפס, ולכן תצפית שמולאה
  // בחלקה מקבלת שם ציון נמוך מדי. ציון קיים רק כשכל הקריטריונים מולאו.
  const allCols = C.crit.every(function (x) { return x.k >= 0; });
  if (allCols && (c.indexOf(null) !== -1 || sm)) s = null;

  const plugah = wS_(g('plugah'));

  return {
    r: rowNum,
    m: name,
    d: iso,
    ra: wS_(g('rashut')),
    sc: wS_(g('school')),
    k: wS_(g('klass')),
    sh: wS_(g('shift')),
    le: wS_(g('lesson')),
    ro: wS_(g('role')),
    ob: wS_(g('observer')),
    mz: wS_(g('mahoz')) || wMahoz_(plugah, ''),
    pl: plugah,
    mc: wS_(g('machzor')),
    mn: wS_(g('manhad')),
    mf: wS_(g('mefakedet')),
    bo: wS_(g('boost')),
    bf: wS_(g('boostFn')),
    bx: wBoostsParse_(g('boosts')).map(function (b) { return { n: b.n, f: b.f }; }),
    qn: wQuotesParse_(g('quotes')).length,
    qs: wQuotesParse_(g('quotes')).filter(function (q) { return q.s; }).map(function (q) { return q.t; }),
    fb: wS_(g('feedback')),
    c: c,
    s: s,
    sm: sm,
    st: g('started') === true,
    dn: g('done') === true,
    doc: wS_(g('docUrl')),
    by: wS_(g('by')).toLowerCase(),
    fo: wS_(g('follow')),
    fd: wIso_(g('fbDate'), tz)
  };
}

/** כל התצפיות. */
function wReadObs_() {
  const sh = wSheet_();
  const C = wCols_(sh);
  const last = wLastUsed_(sh, C);
  if (last < CFG.FIRST_ROW) return [];

  const tz = wTz_();
  const vals = sh.getRange(CFG.FIRST_ROW, 1, last - CFG.FIRST_ROW + 1, C.width)
    .getValues();
  const out = [];
  for (let i = 0; i < vals.length; i++) {
    const o = wRowToObs_(vals[i], C, CFG.FIRST_ROW + i, tz);
    if (o) out.push(o);
  }
  return out;
}

function wObs_() { return wCached_('OBS', wReadObs_); }


/* ============================================================================
   טבלאות העזר
   ============================================================================ */

/** טבלת השיוך: שורה לכל צירוף מש"קית + רשות. */
function wRoster_() {
  return wCached_('ROSTER', function () {
    const sh = SpreadsheetApp.getActive().getSheetByName(CFG.MAPPING_SHEET);
    if (!sh || sh.getLastRow() < 2) return [];

    const hdrRow = wS_(sh.getRange(1, 1).getValue()) === MAP_HEAD[0] ? 1 : 2;
    const first = hdrRow + 1;
    if (sh.getLastRow() < first) return [];

    let plug = {};
    try { plug = getPlugahByRashut_() || {}; } catch (err) {}

    // העמודות מאותרות לפי שם הכותרת (חוק 1). עמודה שלא נמצאה — לפי
    // המיקום הקבוע ב-MAP_HEAD, כמו שקוד הגיליון בונה את הגיליון.
    const width = Math.max(sh.getLastColumn(), MAP_HEAD.length);
    const hdr = sh.getRange(hdrRow, 1, 1, width).getValues()[0].map(function (x) { return wS_(x); });
    const ix = MAP_HEAD.map(function (h, i) {
      const at = hdr.indexOf(h);
      return at >= 0 ? at : i;
    });
    const out = [];
    sh.getRange(first, 1, sh.getLastRow() - hdrRow, width).getValues()
      .forEach(function (raw) {
        const r = ix.map(function (i) { return raw[i]; });
        const name = wS_(r[0]);
        if (!name) return;
        const rashut = wS_(r[5]);
        let plugah = wS_(r[3]);
        // שורה שהערכים בה נדחפו עמודה: פלוגה שאינה פלוגה, או רשות שהיא מספר
        const sus = (plugah !== '' && (CFG.PLUGAH_LIST || []).indexOf(plugah) === -1) ||
                    /^\d{5,}$/.test(rashut);
        if (!sus && rashut) {
          const byR = plug[normRashut_(rashut)];
          if (byR) plugah = byR;
        }
        out.push({
          n: name, pid: wS_(r[1]), mc: wS_(r[2]), pl: plugah,
          mz: sus ? wS_(r[4]) : wMahoz_(plugah, r[4]),
          ra: rashut, mf: wS_(r[6]), mfp: wS_(r[7]), mn: wS_(r[8]),
          x: wS_(r[9]), sus: sus,
          // סנכרון השיוך לא מוחק מי שירדה מ"כא גשרים", רק מסמן אותה
          gone: wS_(r[9]).indexOf('לא מופיעה בקובץ השיוך') !== -1
        });
      });
    return out;
  });
}


/* ---- מסלול: גשרים / גשרים מדמ"ח ----
   עמודת "מסלול" בגיליון "משקיות" שבקובץ "כא גשרים". קריאה בלבד, בלי כתיבה לקובץ.
   נשמר במאפיין W_TRACK (שמות ומספרים אישיים של מש"קיות מדמ"ח), ומתעדכן
   בסנכרון השיוך, בסיכום השבועי, ובפעם הראשונה שאין נתון (ניסיון אחד בשעה). */
const W_TRACK_MD = 'מדמ"ח', W_TRACK_REG = 'גשרים';
function wTrackRead_() {
  const id = wProps_().getProperty(CFG.ROSTER_PROP) || CFG.ROSTER_ID;
  const s = SpreadsheetApp.openById(id).getSheetByName(CFG.ROSTER_MASHAKIT);
  if (!s || s.getLastRow() < 2) return null;
  const w = s.getLastColumn();
  const hdr = s.getRange(1, 1, 1, w).getValues()[0].map(function (x) { return wS_(x); });
  const iT = hdr.indexOf('מסלול'), iN = hdr.indexOf('שם מלא'), iP = hdr.indexOf('מספר אישי');
  if (iT < 0 || iN < 0) return null;
  const out = { n: {}, p: {}, at: Utilities.formatDate(new Date(), wTz_(), 'yyyy-MM-dd') };
  s.getRange(2, 1, s.getLastRow() - 1, w).getValues().forEach(function (r) {
    if (!/מד["'״]?מ["'״]?ח/.test(wS_(r[iT]))) return;
    const n = wS_(r[iN]), p = iP < 0 ? '' : wS_(r[iP]);
    if (n) out.n[n] = 1;
    if (p) out.p[p] = 1;
  });
  return out;
}
function wTrackSync_() {
  const p = wProps_();
  p.setProperty('W_TRACK_TRY', String(Date.now()));
  try {
    const t = wTrackRead_();
    if (t) { p.setProperty('W_TRACK', JSON.stringify(t)); return t; }
  } catch (err) { wErr_('קריאת המסלולים מקובץ השיוך', err); }
  return null;
}
function wTrack_() {
  const p = wProps_();
  try { const t = JSON.parse(p.getProperty('W_TRACK') || 'null'); if (t && t.n) return t; } catch (err) {}
  if (Date.now() - Number(p.getProperty('W_TRACK_TRY') || 0) < 3600000) return null;
  return wTrackSync_();
}


const W_ROLE_COL = { 'משהד': 'ממשבות מהצבא', 'הכשרות': 'צוות הכשרות' };

/** הרשימות מגיליון "נתונים": שיפטים, שיעורים, תפקידים ומתצפתים. */
function wLists_() {
  return wCached_('LISTS', function () {
    const out = { shifts: [], roles: [], lessons: {}, observers: {}, extra: {}, machzorim: [] };
    const sh = SpreadsheetApp.getActive().getSheetByName(CFG.DATA_SHEET);
    if (!sh || sh.getLastRow() < 2) return out;

    const vals = sh.getRange(1, 1, sh.getLastRow(), sh.getLastColumn()).getValues();
    const hdr = vals[0].map(function (x) { return wS_(x); });

    const column = function (i) {
      const seen = {}, list = [];
      for (let r = 1; r < vals.length; r++) {
        const v = wS_(vals[r][i]);
        if (v && v !== '-' && !seen[v]) { seen[v] = true; list.push(v); }
      }
      return list;
    };
    const at = function (title) {
      for (let i = 0; i < hdr.length; i++) if (hdr[i] === title) return i;
      return -1;
    };
    const atNorm = function (title) {
      const t = wNorm_(title).replace(/\s/g, '');
      for (let i = 0; i < hdr.length; i++) {
        if (hdr[i] && wNorm_(hdr[i]).replace(/\s/g, '') === t) return i;
      }
      return -1;
    };

    let i = at('שם השיפט');
    if (i >= 0) out.shifts = column(i);
    i = at('תפקיד מתצפת');
    if (i >= 0) out.roles = column(i);
    i = at('מחזור');
    if (i >= 0) out.machzorim = column(i);

    out.shifts.forEach(function (s) {
      const j = at(s);
      if (j >= 0) out.lessons[s] = column(j);
    });
    out.roles.forEach(function (role) {
      const j = atNorm(role);
      if (j >= 0) out.observers[role] = column(j);
      // תפקיד שהשמות שלו יושבים בעמודה בשם אחר. בנפרד, כי מסך "רשימות" עורך רק עמודה בשם התפקיד
      const other = W_ROLE_COL[wNorm_(role)], k = other ? at(other) : -1;
      if (k >= 0) out.extra[role] = column(k);
    });
    return out;
  });
}


/** רשות -> בתי הספר שלה. */
function wSchools_(obs) {
  return wCached_('SCHOOLS', function () {
    const box = {};
    const add = function (rashut, school) {
      const r = wS_(rashut), s = wS_(school);
      if (!r || !s || s === '-') return;
      if (!box[r]) box[r] = {};
      box[r][s] = true;
    };

    const sh = SpreadsheetApp.getActive().getSheetByName(CFG.SCHOOLS_SHEET);
    if (sh && sh.getLastRow() > 1) {
      const width = Math.max(sh.getLastColumn(), 2);
      const top = sh.getRange(1, 1, Math.min(sh.getLastRow(), 4), width).getValues();
      let hRow = -1, iR = -1, iS = -1;
      for (let r = 0; r < top.length; r++) {
        const h = top[r].map(function (x) { return wS_(x); });
        if (h.indexOf('רשות') !== -1 && h.indexOf('בית ספר') !== -1) {
          hRow = r + 1; iR = h.indexOf('רשות'); iS = h.indexOf('בית ספר');
          break;
        }
      }
      if (hRow > 0 && sh.getLastRow() > hRow) {
        sh.getRange(hRow + 1, 1, sh.getLastRow() - hRow, width).getValues()
          .forEach(function (row) { add(row[iR], row[iS]); });
      }
    }

    (obs || []).forEach(function (o) { add(o.ra, o.sc); });

    const out = {};
    Object.keys(box).sort().forEach(function (r) {
      out[r] = Object.keys(box[r]).sort();
    });
    return out;
  });
}


/* ============================================================================
   השלמה אוטומטית
   ============================================================================
   אותה לוגיקה של הגיליון: המפקדת והמספרים האישיים נקבעים לפי
   המש"קית, המנה"ד לפי המש"קית והרשות, הפלוגה לפי הרשות,
   והמחוז לפי הפלוגה.
   ============================================================================ */

function wResolve_(mashakit, rashut) {
  const name = wS_(mashakit);
  let chosen = wS_(rashut);
  const out = { pid: '', machzor: '', manhad: '', mefakedet: '', mefPid: '',
                plugah: '', mahoz: '', rashut: chosen, known: false };

  let pool = wRoster_().filter(function (r) { return r.n === name && !r.sus; });
  if (pool.length) {
    out.known = true;
    const all = pool;
    if (chosen) {
      const narrowed = pool.filter(function (r) { return r.ra === chosen; });
      if (narrowed.length) pool = narrowed;
    }
    const uniq = function (list, f) {
      const s = [];
      list.forEach(function (r) { if (r[f] && s.indexOf(r[f]) === -1) s.push(r[f]); });
      return s.length === 1 ? s[0] : '';
    };
    out.pid = uniq(all, 'pid') || uniq(pool, 'pid');
    out.machzor = uniq(all, 'mc') || uniq(pool, 'mc');
    out.mefakedet = uniq(all, 'mf') || uniq(pool, 'mf');
    out.mefPid = uniq(all, 'mfp') || uniq(pool, 'mfp');
    out.manhad = uniq(pool, 'mn');
    if (!chosen) { chosen = uniq(pool, 'ra'); out.rashut = chosen; }
    out.mahoz = uniq(pool, 'mz');
  }

  if (chosen) {
    let tbl = {};
    try { tbl = getPlugahByRashut_() || {}; } catch (err) {}
    out.plugah = tbl[normRashut_(chosen)] || '';
  }
  out.mahoz = wMahoz_(out.plugah, out.mahoz);
  return out;
}


/* ============================================================================
   טעינת האתר
   ============================================================================ */

/* טעינה של מה שהשתנה בלבד. התצפיות מחולקות למקטעים לפי מספר השורה, ולכל מקטע
   יש סימן שנגזר מהתוכן שהמשתמש הזה רשאי לראות. הדפדפן שולח את הסימנים שקיבל
   בפעם הקודמת, ומקבל רק מקטעים שהסימן שלהם שונה. השרת לא זוכר דבר על הדפדפן. */
const W_BLK = 50;
function wHash_(s) {
  let a = 5381, b = 52711;
  for (let i = 0; i < s.length; i++) {
    const c = s.charCodeAt(i);
    a = ((a << 5) + a + c) | 0;
    b = (Math.imul(b, 31) ^ c) | 0;
  }
  return (a >>> 0).toString(36) + '.' + (b >>> 0).toString(36);
}
function wBlocks_(list, have) {
  const has = have && typeof have === 'object' && !Array.isArray(have);
  const by = {}, h = {};
  let out = [];
  list.forEach(function (o) {
    const k = String(Math.floor(o.r / W_BLK));
    (by[k] = by[k] || []).push(o);
  });
  Object.keys(by).forEach(function (k) {
    h[k] = wHash_(JSON.stringify(by[k]));
    if (!has || !Object.prototype.hasOwnProperty.call(have, k) || have[k] !== h[k]) out = out.concat(by[k]);
  });
  return { h: h, n: list.length, obs: out, part: !!has };
}

function apiInit(have) {
  const u = wUser_();
  if (!u.ok) return { ok: false, why: u.why, email: u.email };

  const tz = wTz_();
  const sh = wSheet_();
  const C = wCols_(sh);
  const all = wObs_();
  const roster = wRoster_();
  const lists = wLists_();
  const schools = wSchools_(all);
  const mine = wMineSet_(u, roster);
  const track = wTrack_();

  const obs = u.seesAll ? all
    : all.filter(function (o) { return wCanSee_(u, o, mine); });

  let plug = {};
  try { plug = getPlugahByRashut_() || {}; } catch (err) {}

  const rashuyot = {};
  roster.forEach(function (r) { if (r.ra && !r.sus) rashuyot[r.ra] = true; });
  Object.keys(schools).forEach(function (k) { rashuyot[k] = true; });

  const blk = wBlocks_(obs.map(function (o) {
    const x = {};
    Object.keys(o).forEach(function (k) { x[k] = o[k]; });
    x.e = wCanEdit_(u, o);
    return x;
  }), have);

  let sheetUrl = '';
  if (u.isAdmin) {
    try { sheetUrl = SpreadsheetApp.getActive().getUrl(); } catch (err) {}
  }

  return {
    ok: true,
    user: { email: u.email, name: u.name, role: u.role, scope: u.scope,
            isAdmin: u.isAdmin, seesAll: u.seesAll, canWrite: u.canWrite, via: u.via },
    cfg: {
      title: WEB.TITLE,
      version: WEB.VERSION,
      env: WEB.ENV,
      health: u.isAdmin ? wHealth_(false).filter(function (x) { return x.st === 'bad' || (x.st === 'warn' && x.home); }) : [],
      criteria: C.crit.map(function (x) {
        return { key: x.key, label: x.label, weight: x.weight, title: x.title,
                 rubric: (WEB.RUBRIC || {})[x.label] || null,
                 bank: (WEB.BANK || {})[x.label] || [],
                 bankKeep: (WEB.BANK_KEEP || {})[x.label] || [],
                 materials: (WEB.MATERIALS || {})[x.label] || [] };
      }),
      low: CFG.LOW_SCORE,
      feedbackDays: CFG.FEEDBACK_DAYS,
      staleDays: CFG.STALE_DAYS,
      a11y: WEB.A11Y,
      onboardDays: 21,     // מש"קית חדשה שלא נצפתה 21 יום — קריטי
      onboardWarn: 7,      // אחרי שבוע — "לטיפול"
      riskDrop: CFG.RISK_DROP,
      riskWeak: CFG.RISK_WEAK_CRIT,
      target: CFG.MASHAKIT_TARGET,
      weeklyTarget: CFG.WEEKLY_TARGET,
      semesters: wSem_(),
      schoolStart: CFG.SCHOOL_START,
      plugot: CFG.PLUGAH_LIST || [],
      madmach: CFG.MADMACH_SHIFTS || [],
      activityRoles: [CFG.ROLE_MANHAD, CFG.ROLE_MEFAKEDET],
      open: wOpen_(),
      feedback: WEB.FEEDBACK,
      follow: WEB.FOLLOW,
      editAll: wEditAll_(),
      boostFn: WEB.BOOST_FN,
      noBoost: WEB.NO_BOOST,
      noBoostFn: WEB.NO_BOOST_FN,
      userRoles: WEB.ROLES.filter(function (r) { return r !== 'מנהל'; }),
      finishRequired: WEB.FINISH_REQUIRED,
      labels: W_LABELS,
      sheetUrl: sheetUrl
    },
    lists: lists,
    roster: roster.map(function (r) {
      const x = { n: r.n, ra: r.ra, pl: r.pl, mz: r.mz, mc: r.mc,
                  mf: r.mf, mn: r.mn, sus: r.sus };
      if (r.gone) x.g = 1;
      if (track) x.tr = (track.n[r.n] || (r.pid && track.p[r.pid])) ? W_TRACK_MD : W_TRACK_REG;
      if (u.isAdmin) { x.pid = r.pid; x.x = r.x; }
      return x;
    }),
    mine: Object.keys(mine),
    schools: schools,
    plugahByRashut: plug,
    rashuyot: Object.keys(rashuyot).sort(),
    obs: blk.obs,
    obsH: blk.h,
    obsN: blk.n,
    obsPart: blk.part,
    today: Utilities.formatDate(new Date(), tz, 'yyyy-MM-dd'),
    newMash: wNewMash_(roster, tz),
    stamp: wStampAll_()
  };
}

/**
 * מש"קיות חדשות: מתי כל שם הופיע לראשונה בקובץ השיוך ("נתוני אתר", סוג seen).
 * בהפעלה הראשונה כל השמות הקיימים מסומנים "ותיקים", כדי שלא יקפצו
 * התראות על כולן. מוחזרות רק מש"קיות שהופיעו ב-90 הימים האחרונים.
 */
function wNewMash_(roster, tz) {
  const today = Utilities.formatDate(new Date(), tz, 'yyyy-MM-dd');
  let seen = wKvGet_('seen', 'W_SEEN');
  const first = !Object.keys(seen).length;
  const add = {};
  roster.forEach(function (r) {
    if (r.sus || r.gone || !r.n || seen[r.n]) return;
    seen[r.n] = add[r.n] = first ? 'base' : today;
  });
  if (Object.keys(add).length) {
    // פתיחת האתר לא מחכה לנעילה. אם היא תפוסה, הפתיחה הבאה תרשום
    const lock = LockService.getDocumentLock();
    if (lock.tryLock(500)) {
      try { wKvPut_('seen', 'W_SEEN', add); } catch (err) { wErr_('רישום מש"קיות חדשות', err); }
      finally { lock.releaseLock(); }
    }
  }
  const out = {};
  Object.keys(seen).forEach(function (n) {
    const d = seen[n];
    if (d !== 'base' && /^\d{4}-\d{2}-\d{2}$/.test(d) && wDays_(d, today) <= 90) out[n] = d;
  });
  return out;
}


/** רענון ביוזמת המשתמש: מאפס את המטמון וטוען מחדש. */
function apiRefresh(have) {
  wNeed_();
  wBump_();
  return apiInit(have);
}


/* ============================================================================
   תצפית בודדת
   ============================================================================ */

function wReadRow_(sh, C, row) {
  return sh.getRange(row, 1, 1, C.width).getValues()[0];
}

function wDetail_(r, C, o) {
  const F = C.F;
  const t = function (k) { return (F[k] >= 0) ? wS_(r[F[k]]) : ''; };
  return {
    details: C.crit.map(function (x) { return x.d >= 0 ? wS_(r[x.d]) : ''; }),
    keep: t('keep'),
    improve: t('improve'),
    personal: t('personal'),
    boostNote: t('boostNote'),
    docStatus: t('docStatus'),
    followNote: t('followNote'),
    goals: t('goals'),
    boosts: wBoostsParse_(F.boosts >= 0 ? r[F.boosts] : ''),
    quotes: wQuotesParse_(F.quotes >= 0 ? r[F.quotes] : ''),
    oid: t('oid')
  };
}

/**
 * "גרסה" של שורה: תקציר של כל התאים שאינם נוסחה. אם מישהו אחר שמר
 * שינוי בשורה מאז שהטופס נפתח, הגרסה משתנה והשמירה נעצרת.
 */
function wRowVer_(sh, C, row, r, full) {
  const fx = sh.getRange(row, 1, 1, C.width).getFormulas()[0];
  const a = r.map(function (v, i) {
    if (fx[i]) return '';
    return (v instanceof Date) ? v.getTime() : v;
  });
  // תאים ריקים בסוף לא נספרים: כשנוספת לגיליון עמודה, התצפית עצמה לא השתנתה
  if (!full) while (a.length && a[a.length - 1] === '') a.pop();
  const s = JSON.stringify(a);
  let h = 5381;
  for (let i = 0; i < s.length; i++) h = ((h << 5) + h + s.charCodeAt(i)) | 0;
  return (h >>> 0).toString(36) + '.' + s.length.toString(36);
}

/** מוסיף בסוף הגיליון את עמודות האתר שחסרות. מחזיר true אם נוספה עמודה. */
function wEnsureSiteCols_(sh, C) {
  const m = {};
  C.hdr.forEach(function (h) { if (h) m[h] = true; });
  const missing = WEB.SITE_COLS.filter(function (h) { return !m[h]; });
  if (!missing.length) return false;
  let col = sh.getLastColumn() + 1;
  const need = col + missing.length - 1;
  if (sh.getMaxColumns() < need) sh.insertColumnsAfter(sh.getMaxColumns(), need - sh.getMaxColumns());
  missing.forEach(function (h) { sh.getRange(CFG.HEADER_ROW, col).setValue(h); col++; });
  SpreadsheetApp.flush();
  return true;
}

/** מוודא שהשורה היא עדיין אותה תצפית שהדפדפן מחזיק. */
function wCheckFp_(o, fp) {
  if (fp === undefined || fp === null) return;
  const now = (o ? o.m : '') + '|' + (o ? o.d : '');
  if (now !== String(fp)) {
    throw new Error('השורה השתנתה בגיליון מאז שהנתונים נטענו. ' +
                    'רענן את האתר ונסה שוב.');
  }
}

function apiObservation(row, fp) {
  const u = wNeed_();
  const n = Number(row);
  if (!(n >= CFG.FIRST_ROW)) throw new Error('תצפית לא תקינה.');

  const sh = wSheet_();
  const C = wCols_(sh);
  const r = wReadRow_(sh, C, n);
  const o = wRowToObs_(r, C, n, wTz_());
  if (!o) throw new Error('התצפית לא נמצאה. ייתכן שנמחקה.');
  wCheckFp_(o, fp);

  const mine = wMineSet_(u, wRoster_());
  if (!wCanSee_(u, o, mine)) throw new Error('אין לך הרשאה לצפות בתצפית הזו.');

  o.e = wCanEdit_(u, o);
  o.x = wDetail_(r, C, o);
  o.x.v = wRowVer_(sh, C, n, r);
  return o;
}


/* ============================================================================
   יומן שינויים
   ============================================================================ */

function wLog_(u, row, entries) {
  try {
    if (!entries || !entries.length) return;
    const sh = SpreadsheetApp.getActive().getSheetByName(CFG.LOG_SHEET);
    if (!sh) return;
    const now = new Date();
    const rows = entries.map(function (e) {
      return [now, wWho_(u) + ' (אתר)', CFG.SRC,
              e.a1 || '', row, e.field || '', e.oldV || '', e.newV || ''];
    });
    sh.getRange(sh.getLastRow() + 1, 1, rows.length, LOG_HEAD.length).setValues(rows);

    // קודם מהסף של קוד הגיליון, כדי שהשורות הישנות יעברו לארכיון ולא יימחקו
    const n = sh.getLastRow() - 1;
    if (n > CFG.LOG_MAX + Math.floor((CFG.LOG_SLACK || 0) / 2)) wLogArchive_(sh, n - CFG.LOG_MAX);
  } catch (err) { wErr_('יומן שינויים', err); }
}

const W_LOGARC = 'יומן שינויים - ארכיון';
/** מעביר את k הרשומות הישנות לגיליון הארכיון. נמחקות מהיומן רק אחרי שהועתקו. */
function wLogArchive_(sh, k) {
  const ss = SpreadsheetApp.getActive();
  let arc = ss.getSheetByName(W_LOGARC);
  if (!arc) {
    arc = ss.insertSheet(W_LOGARC);
    arc.getRange(1, 1, 1, LOG_HEAD.length).setValues([LOG_HEAD]);
    try { arc.setRightToLeft(true); arc.setFrozenRows(1); arc.hideSheet(); } catch (err) {}
  }
  const old = sh.getRange(2, 1, k, LOG_HEAD.length).getValues().map(function (r) {
    return r.map(function (v) { return typeof v === 'string' ? wText_(v) : v; });
  });
  const at = arc.getLastRow() + 1;
  if (at + k - 1 > arc.getMaxRows()) arc.insertRowsAfter(arc.getMaxRows(), at + k - 1 - arc.getMaxRows());
  arc.getRange(at, 1, k, LOG_HEAD.length).setValues(old);
  SpreadsheetApp.flush();
  sh.deleteRows(2, k);
}


/* ============================================================================
   כלי הכתיבה
   ============================================================================ */

/** כל כתיבה: נעילה, ואז קריאה מחדש, בדיקת הרשאה, כתיבה ויומן — הכל בתוך fn. */
function wWrite_(fn) {
  const lock = LockService.getDocumentLock();
  if (!lock.tryLock(25000)) throw new Error('המערכת עסוקה כרגע. נסה שוב בעוד רגע.');
  try { return fn(); }
  finally {
    // גם אחרי שגיאה: מה שכבר נכתב נרשם לפני שמשתמש אחר נכנס
    try { SpreadsheetApp.flush(); } catch (err) {}
    lock.releaseLock();
  }
}

/** מזהה תקין (מהדפדפן או מהגיליון), או מחרוזת ריקה. */
function wId_(v) { const x = wS_(v); return /^[a-z][a-z0-9]{9,39}$/.test(x) ? x : ''; }

/** השורה של תצפית לפי המזהה הקבוע שלה, או 0. */
function wFindId_(sh, C, id) {
  if (!id || C.F.oid < 0) return 0;
  const n = sh.getLastRow() - CFG.FIRST_ROW + 1;
  if (n < 1) return 0;
  const col = sh.getRange(CFG.FIRST_ROW, C.F.oid + 1, n, 1).getValues();
  for (let i = 0; i < n; i++) {
    if (wS_(col[i][0]) !== id) continue;
    const row = CFG.FIRST_ROW + i;
    if (wRowToObs_(wReadRow_(sh, C, row), C, row, wTz_())) return row;
  }
  return 0;
}

/** השורה הפנויה הבאה. מרחיב את המאגר אם נגמר. */
function wFreeRow_(sh, C) {
  const row = Math.max(wLastUsed_(sh, C) + 1, CFG.FIRST_ROW);
  if (row > sh.getMaxRows()) {
    try { wTrusted_(topUpRowPool); } catch (err) {}
    if (row > sh.getMaxRows()) sh.insertRowsAfter(sh.getMaxRows(), 50);
  }
  return row;
}

/**
 * כותב תאים בשורה: קודם המזהה ומי הזין, אחר כך כל השאר, ו"סיום תצפית" אחרון.
 * תאים צמודים נכתבים בפעולה אחת. תא שלא ברשימה (ובו אולי נוסחה) לא נוגעים בו.
 */
function wPutCells_(sh, C, row, cells) {
  const F = C.F;
  const val = function (v) { return typeof v === 'string' ? wText_(v) : v; };
  const pick = function (i) { return cells.filter(function (c) { return c.idx === i; }); };
  const rest = cells.filter(function (c) { return c.idx !== F.oid && c.idx !== F.by && c.idx !== F.done; })
    .sort(function (a, b) { return a.idx - b.idx; });
  const runs = [];
  pick(F.oid).concat(pick(F.by)).forEach(function (c) { runs.push([c]); });
  let run = null;
  rest.forEach(function (c) {
    if (run && run[run.length - 1].idx === c.idx - 1) run.push(c);
    else { run = [c]; runs.push(run); }
  });
  pick(F.done).forEach(function (c) { runs.push([c]); });

  runs.forEach(function (g) {
    sh.getRange(row, g[0].idx + 1, 1, g.length).setValues([g.map(function (c) { return val(c.value); })]);
  });
}

/* מי שמר אחרון בשורה, מאיזו גרסה ולאיזו גרסה. כך שמירה חוזרת אחרי תשובה שאבדה
   מזוהה כהמשך של אותה שמירה, ולא כשינוי של מישהו אחר. */
function wMark_(oid) {
  try { return JSON.parse(wCache_().get('W2_SV_' + oid) || 'null'); } catch (err) { return null; }
}
function wMarkSet_(oid, sid, from, to) {
  try { wCache_().put('W2_SV_' + oid, JSON.stringify({ s: sid, b: from || '', a: to || '' }), 21600); } catch (err) {}
}

const W_TXT_SHORT = 300, W_TXT_LONG = 20000, W_DATE_MIN = '2020-01-01';
/** בדיקת הנתונים לפני כל כתיבה. ערך שכבר כתוב בתצפית (old) תמיד מותר. */
function wCheckInput_(f, old, tz) {
  const iso = wIso_(wDate_(f.date, tz), tz);
  if (!(old && old.d === iso)) {
    const max = (new Date().getFullYear() + 1) + '-12-31';
    if (iso < W_DATE_MIN || iso > max) throw new Error('התאריך ' + iso.split('-').reverse().join('/') + ' לא הגיוני. בדוק את השנה.');
  }
  [['mashakit', 'מש"קית'], ['rashut', 'רשות'], ['school', 'בית ספר'], ['klass', 'כיתה'], ['shift', 'שיפט'],
   ['lesson', 'שיעור'], ['role', 'תפקיד המתצפת'], ['observer', 'שם המתצפת'], ['boost', 'מש"קית מתגברת']].forEach(function (x) {
    if (wS_(f[x[0]]).length > W_TXT_SHORT) throw new Error('הטקסט ב"' + x[1] + '" ארוך מדי (עד ' + W_TXT_SHORT + ' תווים).');
  });
  const long = [['keep', 'נקודות לשימור'], ['improve', 'נקודות לשיפור'], ['personal', 'התייחסות אישית'],
    ['boostNote', 'הערות מתגברת'], ['followNote', 'הערת מעקב'], ['goals', 'יעדים למש"קית']]
    .map(function (x) { return [f[x[0]], x[1]]; });
  CFG.CRITERIA.forEach(function (c, i) { long.push([(f.details || [])[i], 'פירוט ' + c[2]]); });
  long.forEach(function (x) {
    if (wS_(x[0]).length > W_TXT_LONG) throw new Error('הטקסט ב"' + x[1] + '" ארוך מדי (עד 20,000 תווים).');
  });
  const inList = function (v, list, was, label) {
    const x = wS_(v);
    if (!x || x === was || !list || !list.length || list.indexOf(x) !== -1) return;
    throw new Error('הערך "' + x.slice(0, 60) + '" ב"' + label + '" לא נמצא ברשימה.');
  };
  inList(f.shift, wLists_().shifts, old && old.sh, 'שיפט');
  inList(f.feedback, WEB.FEEDBACK, old && old.fb, 'הועבר משוב');
  inList(f.boostFn, WEB.BOOST_FN, old && old.bf, 'תפקוד המתגברת');
}


/* ============================================================================
   שמירה
   ============================================================================
   הכתיבה היא לשורה במאגר השורות הקיים, תא אחרי תא ולפי שם
   הכותרת. נכתב רק מה שהשתנה, כך שנוסחה שמחזירה כבר את הערך
   הנכון נשארת נוסחה. נוסחת הציון אינה נדרסת לעולם.
   ============================================================================ */

function apiSave(p) {
  const u = wNeed_();
  if (!u.canWrite) throw new Error('לתפקיד "' + u.role + '" אין הרשאת הזנה.');

  p = p || {};
  const f = p.f || {};
  const finish = p.finish === true;

  const name = wS_(f.mashakit);
  const date = wDate_(f.date, wTz_());
  if (!name) throw new Error('חובה לבחור מש"קית.');
  if (!date) throw new Error('חובה למלא תאריך.');

  const scores = [];
  for (let i = 0; i < CFG.CRITERIA.length; i++) {
    const v = (f.scores || [])[i];
    if (v === '-' ) scores.push('-');
    else if (v === null || v === undefined || v === '') scores.push(null);
    else {
      const n = Number(v);
      if (!(n >= 1 && n <= 5) || n !== Math.round(n)) throw new Error('ציון לא תקין: "' + wS_(v).slice(0, 20) + '". אפשר 1 עד 5.');
      scores.push(n);
    }
  }

  if (finish) {
    const missing = [];
    WEB.FINISH_REQUIRED.forEach(function (k) {
      if (k === 'scores') {
        if (scores.indexOf(null) !== -1) missing.push(W_LABELS.scores);
      } else if (k === 'date') {
        // נבדק למעלה
      } else if (wS_(f[k]) === '') {
        missing.push(W_LABELS[k] || k);
      }
    });
    if (missing.length) {
      throw new Error('כדי לסיים את התצפית חסר: ' + missing.join(', ') + '.');
    }
  }

  const sid = wId_(p.id);

  return wWrite_(function () {
    const sh = wSheet_();
    let C = wCols_(sh);
    const tz = wTz_();

    // העמודות של האתר — נוצרות פעם אחת, בסוף הגיליון
    if (wEnsureSiteCols_(sh, C)) C = wCols_(sh);
    const F = C.F;

    // ---- איזו שורה: לפי המזהה הקבוע של התצפית, ואם אין — לפי מספר השורה ----
    let row = Number(p.row) >= CFG.FIRST_ROW ? Number(p.row) : 0;
    const poid = wId_(p.oid);
    let byId = false;
    if (poid && !(row && wS_(sh.getRange(row, F.oid + 1).getValue()) === poid)) {
      const at = wFindId_(sh, C, poid);
      if (!at && row) throw new Error('התצפית לא נמצאה. ייתכן שנמחקה.');
      row = at;
    }
    if (!row && sid) { row = wFindId_(sh, C, sid); byId = row > 0; }   // נשמרה כבר, והתשובה לא הגיעה לדפדפן
    const isNew = !row;

    let before = null, old = null, oid = '';

    if (isNew) {
      wCheckInput_(f, null, tz);
      // אותה תצפית בדיוק כבר קיימת? עוצרים לפני כפילות
      if (!p.force) {
        const iso = wIso_(date, tz);
        const dup = wObs_().filter(function (o) {
          return o.m === name && o.d === iso &&
                 wSame_(o.ob, f.observer) && o.le === wS_(f.lesson) &&
                 o.sc === wS_(f.school);
        })[0];
        if (dup) return { ok: false, dup: dup.r };
      }
      row = wFreeRow_(sh, C);
      before = wReadRow_(sh, C, row);
      oid = sid || wNewId_();
    } else {
      before = wReadRow_(sh, C, row);
      old = wRowToObs_(before, C, row, tz);
      if (!old) throw new Error('התצפית לא נמצאה. ייתכן שנמחקה.');
      oid = wId_(before[F.oid]) || wNewId_();
      const mark = wMark_(oid), now = wRowVer_(sh, C, row, before);
      // המשך של אותה שמירה: מאותו טופס, מאותה גרסה, ואף אחד לא כתב מאז
      const again = !!(sid && mark && mark.s === sid && mark.b === String(p.v || '') && (!mark.a || mark.a === now));
      if (!again && !byId && !poid) wCheckFp_(old, p.fp);
      if (!wCanEdit_(u, old)) throw new Error('אין לך הרשאה לערוך את התצפית הזו.');
      // full: טפסים שנפתחו לפני גרסה 3.18
      const other = p.v
        ? now !== String(p.v) && wRowVer_(sh, C, row, before, true) !== String(p.v)
        : byId && !!mark;
      if (other && !again) {
        throw new Error('מישהו אחר שמר שינויים בתצפית הזו בזמן שערכת אותה. ' +
                        'כדי לא לדרוס אותם, השמירה נעצרה. מה שמילאת נשאר בטופס — ' +
                        'העתק את השינויים שלך, רענן את האתר ונסה שוב.');
      }
      wCheckInput_(f, old, tz);
    }

    const formulas = sh.getRange(row, 1, 1, C.width).getFormulas()[0];
    const fill = wResolve_(name, f.rashut);
    const wasDone = old ? old.dn : false;
    const done = finish || wasDone;

    let boost = wS_(f.boost);
    let boostFn = wS_(f.boostFn);
    const details = C.crit.map(function (x, i) { return wS_((f.details || [])[i]); });
    let personal = wS_(f.personal);

    if (done) {
      if (!boost) boost = WEB.NO_BOOST;
      if (!boostFn && boost === WEB.NO_BOOST) boostFn = WEB.NO_BOOST_FN;
      if (WEB.FILL_EMPTY) {
        for (let i = 0; i < details.length; i++) {
          if (!details[i]) details[i] = WEB.FILL_EMPTY;
        }
        if (!personal) personal = WEB.FILL_EMPTY;
      }
    }

    // ---- מה צריך להיות בכל תא ----
    const want = [];
    const put = function (idx, value, label) {
      if (idx < 0 || value === undefined) return;
      want.push({ idx: idx, value: value, label: label });
    };

    put(F.started, true, 'תחילת תצפית');
    put(F.mashakit, name, 'מש"קית');
    put(F.rashut, fill.rashut, 'רשות');

    // שדות השיוך: נכתבים רק אם יש ערך. מש"קית שאינה בקובץ
    // השיוך לא מוחקת מה שכבר כתוב בשורה.
    [['pid', fill.pid, 'מ.א מש"קית'], ['machzor', fill.machzor, 'מחזור'],
     ['plugah', fill.plugah, 'פלוגה'], ['mahoz', fill.mahoz, 'מחוז'],
     ['manhad', fill.manhad, 'מנה"ד'], ['mefakedet', fill.mefakedet, 'מפקדת'],
     ['mefPid', fill.mefPid, 'מ.א מפקדת']].forEach(function (x) {
      if (x[1] !== '') put(F[x[0]], x[1], x[2]);
    });

    put(F.boost, boost, 'מש"קית מתגברת');
    put(F.school, wS_(f.school), 'בית ספר');
    put(F.klass, wS_(f.klass), 'כיתה');
    put(F.shift, wS_(f.shift), 'שיפט');
    put(F.lesson, wS_(f.lesson), 'שיעור');
    put(F.role, wS_(f.role), 'תפקיד המתצפת');
    put(F.observer, wS_(f.observer), 'שם המתצפת');
    put(F.date, date, 'תאריך');

    C.crit.forEach(function (x, i) {
      put(x.k, scores[i] === null ? '' : scores[i], x.label);
      put(x.d, details[i], 'פירוט ' + x.label);
    });

    put(F.keep, wS_(f.keep), 'נקודות לשימור');
    put(F.improve, wS_(f.improve), 'נקודות לשיפור');
    put(F.personal, personal, 'התייחסות אישית');
    put(F.boostFn, boostFn, 'תפקוד המתגברת');
    put(F.boostNote, wS_(f.boostNote), 'הערות מתגברת');
    put(F.feedback, wS_(f.feedback), 'הועבר משוב');
    const follow = wS_(f.follow);
    if (follow && WEB.FOLLOW.indexOf(follow) === -1) throw new Error('ערך מעקב לא תקין.');
    if (f.follow !== undefined) put(F.follow, follow, 'מעקב שיפור');
    if (f.followNote !== undefined) put(F.followNote, wS_(f.followNote), 'הערת מעקב');
    if (f.goals !== undefined) put(F.goals, wS_(f.goals), 'יעדים למש"קית');
    if (f.boosts !== undefined) put(F.boosts, wBoostsText_(f.boosts), 'מתגברות נוספות');
    if (f.quotes !== undefined) put(F.quotes, wQuotesText_(f.quotes), 'ציטוטים מהשיעור');
    if (f.fbDate !== undefined) {
      const fd = wS_(f.fbDate) ? wDate_(f.fbDate, tz) : '';
      if (fd === null) throw new Error('תאריך שיחת המשוב לא תקין.');
      put(F.fbDate, fd, 'תאריך שיחת משוב');
    }
    put(F.done, done, 'סיום תצפית');
    if (isNew) put(F.by, wWho_(u), WEB.BY_COL);
    put(F.oid, oid, 'מזהה');

    // ---- כתיבת ההבדלים בלבד ----
    const log = [], cells = [];
    want.forEach(function (w) {
      const cur = before[w.idx];
      let same;
      if (w.value instanceof Date) {
        same = (cur instanceof Date) && wIso_(cur, tz) === wIso_(w.value, tz);
      } else if (typeof w.value === 'boolean') {
        same = (cur === true) === w.value;
      } else if (typeof w.value === 'number') {
        same = (typeof cur === 'number' && cur === w.value);
      } else {
        same = wS_(cur) === w.value;
      }
      if (same) return;

      cells.push(w);
      if (!isNew && w.idx !== F.started && w.idx !== F.oid) {
        log.push({ a1: colLetter_(w.idx) + row, field: w.label,
                   oldV: wShow_(cur, tz), newV: wShow_(w.value, tz) });
      }
    });

    // ---- הציון: רק אם אין שם נוסחה ----
    if (F.score >= 0 && !formulas[F.score]) {
      const calc = wCalcScore_(scores);
      const sv = (scores.indexOf('-') !== -1) ? 'חסר ציון' : (calc === null ? '' : calc);
      if (wS_(before[F.score]) !== String(sv)) {
        cells.push({ idx: F.score, value: sv });
      }
    }

    if (cells.length) {
      wMarkSet_(oid, sid, p.v, '');
      wPutCells_(sh, C, row, cells);
      SpreadsheetApp.flush();
    }

    // טיוטה של מי שכותב אותה נשמרת כל כמה שניות, ולכן ביומן רק היצירה וההגשה שלה.
    // כל שינוי בתצפית שהוגשה, או בטיוטה של מישהו אחר, נרשם.
    const what = name + ' — ' + wShow_(date, tz);
    if (isNew) wLog_(u, row, [{ a1: 'שורה ' + row, field: 'תצפית חדשה', oldV: '', newV: what }]);
    else if (wasDone || !wIsOwn_(u, old)) wLog_(u, row, log);
    if (done && !wasDone) wLog_(u, row, [{ a1: 'שורה ' + row, field: 'תצפית הוגשה', oldV: '', newV: what }]);

    const after = wReadRow_(sh, C, row);
    const o = wRowToObs_(after, C, row, tz);
    o.e = true;
    o.x = wDetail_(after, C, o);
    wObsChanged_(wObsPut_(o));
    try { wLowTwiceAlert_(o); } catch (err) { wErr_('התראה על ציון נמוך', err); }
    o.x.v = wRowVer_(sh, C, row, after);
    wMarkSet_(oid, sid, p.v, o.x.v);
    return { ok: true, isNew: isNew, obs: o, stamp: wStampAll_() };
  });
}

function wNewId_() { return 'o' + wRandHex_(17); }


/** סימון "הועבר משוב" בלחיצה אחת. */
function apiSetFeedback(row, fp, value) {
  const u = wNeed_();
  const v = wS_(value);
  if (WEB.FEEDBACK.indexOf(v) === -1) throw new Error('ערך משוב לא תקין.');

  return wWrite_(function () {
    const n = Number(row);
    const sh = wSheet_();
    const C = wCols_(sh);
    const tz = wTz_();
    const r = wReadRow_(sh, C, n);
    const o = wRowToObs_(r, C, n, tz);
    if (!o) throw new Error('התצפית לא נמצאה.');
    wCheckFp_(o, fp);

    const mine = wMineSet_(u, wRoster_());
    const allowed = wCanEdit_(u, o) ||
      (u.canWrite && !u.seesAll && wCanSee_(u, o, mine));
    if (!allowed) throw new Error('אין לך הרשאה לעדכן את התצפית הזו.');
    if (C.F.feedback < 0) throw new Error('לא נמצאה עמודת המשוב בגיליון.');

    let fd = o.fd;
    let C2 = C;
    if (wEnsureSiteCols_(sh, C)) C2 = wCols_(sh);
    sh.getRange(n, C2.F.feedback + 1).setValue(v);
    const log = [{ a1: colLetter_(C2.F.feedback) + n, field: 'הועבר משוב', oldV: o.fb, newV: v }];
    // "כן" בלי תאריך שיחה — התאריך של היום
    if (v === 'כן' && !o.fd && C2.F.fbDate >= 0) {
      fd = Utilities.formatDate(new Date(), tz, 'yyyy-MM-dd');
      sh.getRange(n, C2.F.fbDate + 1).setValue(wDate_(fd, tz));
      log.push({ a1: colLetter_(C2.F.fbDate) + n, field: 'תאריך שיחת משוב', oldV: '', newV: fd });
    }
    SpreadsheetApp.flush();
    wLog_(u, n, log);
    wObsChanged_(function (list) { list.forEach(function (x) { if (x.r === n) { x.fb = v; if (fd) x.fd = fd; } }); return list; });
    return { ok: true, row: n, fb: v, fd: fd, stamp: wStampAll_() };
  });
}


/**
 * מחיקת תצפית — מנהלים בלבד.
 * מתרוקנים רק התאים שהאתר כותב אליהם. הנוסחאות שבשורה
 * נשארות, והשורה חוזרת להיות שורה פנויה במאגר.
 */
function apiDelete(row, fp) {
  return wClearObs_(wNeedAdmin_(), row, fp, 'תצפית נמחקה', null);
}

/**
 * ביטול טיוטה מהטופס ("ביטול" ← "מחק את הטיוטה").
 * מותר רק על טיוטה (תצפית שלא הוגשה), ורק למי שהזין אותה או למנהל.
 */
function apiDiscard(row, fp, id) {
  const u = wNeed_();
  if (!u.canWrite) throw new Error('לתפקיד "' + u.role + '" אין הרשאת הזנה.');
  return wClearObs_(u, row, fp, 'טיוטה בוטלה', function (o) {
    if (o.dn) throw new Error('התצפית כבר הוגשה, ולכן אי אפשר למחוק אותה מכאן. אפשר לפנות למנהל המערכת.');
    if (!u.isAdmin && !wIsOwn_(u, o)) throw new Error('אפשר לבטל רק טיוטה שהזנת בעצמך.');
  }, id);
}

/** מרוקן את התאים שהאתר כותב אליהם בשורה. check(o) זורק שגיאה אם אסור. */
function wClearObs_(u, row, fp, what, check, id) {
  return wWrite_(function () {
    const sh = wSheet_();
    const C = wCols_(sh);
    const tz = wTz_();
    let n = Number(row);
    if (!(n >= CFG.FIRST_ROW)) {
      if (!wId_(id)) throw new Error('שורה לא תקינה.');
      n = wFindId_(sh, C, wId_(id));
      if (!n) return { ok: true, row: null, stamp: wStampAll_() };   // מעולם לא הגיעה לגיליון
    }
    const r = wReadRow_(sh, C, n);
    const o = wRowToObs_(r, C, n, tz);
    if (!o) throw new Error('התצפית לא נמצאה.');
    if (fp !== null || !wId_(id)) wCheckFp_(o, fp);
    if (check) check(o);

    const formulas = sh.getRange(n, 1, 1, C.width).getFormulas()[0];
    const F = C.F;
    const own = wOwnCells_(C).filter(function (c) {
      return !formulas[c.idx] && wS_(r[c.idx]) !== '';             // נוסחה נשארת
    });

    wTrashPut_(u, what, o, own, r, tz);                            // קודם גיבוי, ורק אז מרוקנים

    own.forEach(function (c) { sh.getRange(n, c.idx + 1).clearContent(); });
    if (F.score >= 0 && !formulas[F.score]) sh.getRange(n, F.score + 1).clearContent();
    if (F.started >= 0) sh.getRange(n, F.started + 1).setValue(false);
    if (F.done >= 0) sh.getRange(n, F.done + 1).setValue(false);

    SpreadsheetApp.flush();
    wLog_(u, n, [{ a1: 'שורה ' + n, field: what,
                   oldV: o.m + ' — ' + o.d + ' — ' + o.ob, newV: '' }]);
    wObsChanged_(function (list) { return list.filter(function (x) { return x.r !== n; }); });
    return { ok: true, row: n, stamp: wStampAll_() };
  });
}

/** התאים שהאתר כותב אליהם בתצפית, עם שם קבוע לכל אחד (בלי ציון, תחילה וסיום). */
function wOwnCells_(C) {
  const out = [];
  ['mashakit', 'pid', 'mahoz', 'machzor', 'plugah', 'manhad', 'mefakedet',
   'mefPid', 'boost', 'rashut', 'school', 'klass', 'shift', 'lesson', 'role',
   'observer', 'date', 'keep', 'improve', 'personal', 'boostFn', 'boostNote',
   'feedback', 'by', 'follow', 'followNote', 'fbDate', 'goals', 'boosts', 'quotes', 'oid'
  ].forEach(function (k) { if (C.F[k] >= 0) out.push({ key: k, idx: C.F[k] }); });
  C.crit.forEach(function (x, i) {
    if (x.k >= 0) out.push({ key: 'k' + i, idx: x.k });
    if (x.d >= 0) out.push({ key: 'd' + i, idx: x.d });
  });
  return out;
}


/* ============================================================================
   סל מחזור
   ============================================================================
   כל תצפית שנמחקת נשמרת קודם בגיליון "סל מחזור", ומנהל יכול לשחזר אותה.
   הגיבוי הוא JSON לפי שמות השדות, מחולק לתאים (תא מכיל עד 50,000 תווים).
   ============================================================================ */
const W_TRASH = { SHEET: 'סל מחזור', PART: 40000, VIEW: 200,
  HEAD: ['מזהה', 'נמחק', 'מי מחק', 'פעולה', 'מש"קית', 'תאריך התצפית', 'מתצפת', 'שורה', 'שוחזר', 'גיבוי'] };

/** תצפית כחבילה לפי שמות שדות, בלי תלות במיקום העמודות. */
function wPack_(o, own, r, tz) {
  const f = {};
  own.forEach(function (c) {
    const v = r[c.idx];
    if (v !== '' && v !== null) f[c.key] = v instanceof Date ? { d: wIso_(v, tz) } : v;
  });
  return { done: o.dn, f: f };
}

function wTrashPut_(u, what, o, own, r, tz) {
  const ss = SpreadsheetApp.getActive();
  let sh = ss.getSheetByName(W_TRASH.SHEET);
  if (!sh) {
    sh = ss.insertSheet(W_TRASH.SHEET);
    sh.getRange(1, 1, 1, W_TRASH.HEAD.length).setValues([W_TRASH.HEAD]);
    try { sh.setRightToLeft(true); sh.setFrozenRows(1); sh.getRange(1, 1, 1, W_TRASH.HEAD.length).setFontWeight('bold'); } catch (err) {}
  }
  const txt = JSON.stringify(wPack_(o, own, r, tz));
  const line = [wNewId_(), new Date(), wWho_(u), what, wText_(o.m), o.d ? wDate_(o.d, tz) || o.d : '', wText_(o.ob), o.r, ''];
  for (let i = 0; i < txt.length; i += W_TRASH.PART) line.push('|' + txt.substr(i, W_TRASH.PART));
  const at = sh.getLastRow() + 1;
  if (at > sh.getMaxRows()) sh.insertRowsAfter(sh.getMaxRows(), 100);
  if (line.length > sh.getMaxColumns()) sh.insertColumnsAfter(sh.getMaxColumns(), line.length - sh.getMaxColumns());
  sh.getRange(at, 1, 1, line.length).setValues([line]);
  SpreadsheetApp.flush();
}

function apiTrash() {
  wNeedAdmin_();
  const sh = SpreadsheetApp.getActive().getSheetByName(W_TRASH.SHEET);
  if (!sh || sh.getLastRow() < 2) return [];
  const tz = wTz_(), last = sh.getLastRow(), from = Math.max(2, last - W_TRASH.VIEW + 1);
  return sh.getRange(from, 1, last - from + 1, 9).getValues()
    .filter(function (r) { return wId_(r[0]); })
    .map(function (r) {
      return { id: wS_(r[0]), t: r[1] instanceof Date ? Utilities.formatDate(r[1], tz, 'dd/MM/yyyy HH:mm') : wS_(r[1]),
               who: wS_(r[2]), what: wS_(r[3]), m: wS_(r[4]), d: wIso_(r[5], tz), ob: wS_(r[6]),
               r: Number(r[7]) || null, back: wS_(r[8]) };
    }).reverse();
}

function apiTrashRestore(id) {
  const u = wNeedAdmin_();
  const key = wId_(id);
  return wWrite_(function () {
    const bin = SpreadsheetApp.getActive().getSheetByName(W_TRASH.SHEET);
    const last = bin ? bin.getLastRow() : 0;
    let at = 0;
    if (key && last >= 2) {
      bin.getRange(2, 1, last - 1, 1).getValues().forEach(function (r, i) { if (wS_(r[0]) === key) at = i + 2; });
    }
    if (!at) throw new Error('הרשומה לא נמצאה בסל המחזור.');
    const line = bin.getRange(at, 1, 1, bin.getLastColumn()).getValues()[0];
    if (wS_(line[8])) throw new Error('התצפית הזו כבר שוחזרה.');
    let data = null;
    try { data = JSON.parse(line.slice(9).filter(function (x) { return wS_(x); }).map(function (x) { return String(x).slice(1); }).join('')); } catch (err) {}
    if (!data || !data.f) throw new Error('הגיבוי של התצפית הזו לא תקין.');

    const res = wPutBack_(u, data, Number(line[7]), 'תצפית שוחזרה מסל המחזור');
    bin.getRange(at, 9).setValue(Utilities.formatDate(new Date(), wTz_(), 'dd/MM/yyyy HH:mm') + ' · שורה ' + res.row);
    return res;
  });
}

/** כותב חבילה (wPack_) כתצפית: לשורה at אם היא פנויה, אחרת לשורה הפנויה הבאה. בתוך wWrite_. */
function wPutBack_(u, data, at, what) {
  const sh = wSheet_();
  let C = wCols_(sh);
  if (wEnsureSiteCols_(sh, C)) C = wCols_(sh);
  const tz = wTz_(), F = C.F;
  if (wId_(data.f.oid) && wFindId_(sh, C, data.f.oid)) throw new Error('התצפית הזו כבר נמצאת בגיליון.');

  // השורה המקורית אם היא עדיין פנויה, אחרת השורה הפנויה הבאה
  let row = Number(at);
  const free = row >= CFG.FIRST_ROW && row <= sh.getMaxRows() &&
    !wRowToObs_(wReadRow_(sh, C, row), C, row, tz) && sh.getRange(row, F.started + 1).getValue() !== true;
  if (!free) row = wFreeRow_(sh, C);

  const cells = [];
  const scores = C.crit.map(function (x, i) { const v = data.f['k' + i]; return v === undefined || v === '' ? null : v; });
  wOwnCells_(C).forEach(function (c) {
    const v = data.f[c.key];
    if (v === undefined) return;
    cells.push({ idx: c.idx, value: v && typeof v === 'object' ? wDate_(v.d, tz) || '' : v });
  });
  if (F.oid >= 0 && !wId_(data.f.oid)) cells.push({ idx: F.oid, value: wNewId_() });
  if (F.score >= 0 && !sh.getRange(row, F.score + 1).getFormula()) {
    const calc = wCalcScore_(scores);
    cells.push({ idx: F.score, value: scores.indexOf('-') !== -1 ? 'חסר ציון' : (calc === null ? '' : calc) });
  }
  cells.push({ idx: F.started, value: true });
  if (F.done >= 0) cells.push({ idx: F.done, value: data.done === true });
  wPutCells_(sh, C, row, cells);
  SpreadsheetApp.flush();

  const o = wRowToObs_(wReadRow_(sh, C, row), C, row, tz);
  wLog_(u, row, [{ a1: 'שורה ' + row, field: what, oldV: '', newV: o.m + ' — ' + o.d + ' — ' + o.ob }]);
  wObsChanged_(wObsPut_(o));
  return { ok: true, row: row, stamp: wStampAll_() };
}


/* ============================================================================
   ניהול
   ============================================================================ */

function apiLog() {
  wNeedAdmin_();
  const sh = SpreadsheetApp.getActive().getSheetByName(CFG.LOG_SHEET);
  if (!sh || sh.getLastRow() < 2) return [];

  const tz = wTz_();
  const last = sh.getLastRow();
  const from = Math.max(2, last - WEB.LOG_VIEW + 1);
  return sh.getRange(from, 1, last - from + 1, LOG_HEAD.length).getValues()
    .map(function (r, i) { return { r: r, lr: from + i }; })
    .filter(function (x) { return x.r[0] instanceof Date; })
    .map(function (x) {
      const r = x.r;
      return {
        lr: x.lr,
        t: Utilities.formatDate(r[0], tz, 'dd/MM/yyyy HH:mm'),
        who: wS_(r[1]), cell: wS_(r[3]), row: wS_(r[4]),
        field: wS_(r[5]), oldV: wShow_(r[6], tz), newV: wShow_(r[7], tz),
        undo: wS_(r[2]) === CFG.SRC && /^[A-Z]{1,3}\d+$/.test(wS_(r[3]))
      };
    })
    .reverse();
}


function wUsersSheet_() {
  const ss = SpreadsheetApp.getActive();
  let sh = ss.getSheetByName(WEB.USERS_SHEET);
  if (!sh) {
    sh = ss.insertSheet(WEB.USERS_SHEET);
    sh.getRange(1, 1, 1, WEB.USERS_HEAD.length).setValues([WEB.USERS_HEAD]);
    try {
      sh.setRightToLeft(true);
      sh.setFrozenRows(1);
      sh.getRange(1, 1, 1, WEB.USERS_HEAD.length).setFontWeight('bold');
      sh.setColumnWidth(1, 240);
    } catch (err) {}
  }
  return sh;
}

function apiUsers() {
  wNeedAdmin_();
  const map = wUsersMap_();
  const admins = (WEB.ADMINS || [])
    .map(function (x) { return wS_(x).toLowerCase(); });

  const users = Object.keys(map).sort().map(function (email) {
    return { email: email, name: map[email].name, role: map[email].role,
             scope: map[email].scope, fixed: admins.indexOf(email) !== -1 };
  });
  admins.forEach(function (a) {
    if (!map[a]) users.unshift({ email: a, name: '', role: 'מנהל', scope: '', fixed: true });
  });

  // שמות מוכרים, כדי שהשם ייבחר מרשימה ולא יוקלד עם שגיאה
  const names = {};
  wRoster_().forEach(function (r) {
    if (r.sus) return;
    if (r.mn) names[r.mn] = true;
    if (r.mf) names[r.mf] = true;
  });
  const lists = wLists_();
  Object.keys(lists.observers || {}).forEach(function (k) {
    lists.observers[k].forEach(function (n) { names[n] = true; });
  });

  return { users: users, names: Object.keys(names).sort(),
           mehozot: ['צפון', 'דרום'] };
}

function apiUserSave(rec) {
  wNeedAdmin_();
  rec = rec || {};
  const email = wS_(rec.email).toLowerCase();
  const role = wS_(rec.role);
  if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) throw new Error('כתובת אימייל לא תקינה.');
  if (WEB.ROLES.indexOf(role) === -1) throw new Error('תפקיד לא תקין.');
  if (role === 'מנהל') throw new Error('מנהלי האתר מוגדרים בקוד (WEB.ADMINS), לא במסך הזה.');
  if ((role === 'מנה"ד' || role === 'מפקדת') && !wS_(rec.name)) {
    throw new Error('לתפקיד הזה חובה לבחור שם — לפיו נקבע מה המשתמש רואה.');
  }
  if (role === 'מנה"ד מחוזי' && !wS_(rec.scope)) {
    throw new Error('למנה"ד מחוזי חובה לבחור מחוז.');
  }

  return wWrite_(function () {
    const sh = wUsersSheet_();
    const last = sh.getLastRow();
    const line = [wText_(email), wText_(rec.name), role,
                  role === 'מנה"ד מחוזי' ? wText_(rec.scope) : '', new Date()];
    let at = -1;
    if (last >= 2) {
      const col = sh.getRange(2, 1, last - 1, 1).getValues();
      for (let i = 0; i < col.length; i++) {
        if (wS_(col[i][0]).toLowerCase() === email) { at = i + 2; break; }
      }
    }
    if (at < 0) at = last + 1;
    sh.getRange(at, 1, 1, line.length).setValues([line]);
    SpreadsheetApp.flush();
    wBump_();
    return apiUsers();
  });
}

function apiUserDelete(email) {
  wNeedAdmin_();
  const e = wS_(email).toLowerCase();
  return wWrite_(function () {
    const sh = SpreadsheetApp.getActive().getSheetByName(WEB.USERS_SHEET);
    if (sh && sh.getLastRow() >= 2) {
      const col = sh.getRange(2, 1, sh.getLastRow() - 1, 1).getValues();
      for (let i = col.length - 1; i >= 0; i--) {
        if (wS_(col[i][0]).toLowerCase() === e) sh.deleteRow(i + 2);
      }
      SpreadsheetApp.flush();
    }
    wBump_();
    return apiUsers();
  });
}


/** סנכרון טבלת השיוך מקובץ "כא גשרים". */
function apiSyncRoster() {
  wNeedAdmin_();
  let err = '';
  try { wTrusted_(function () { syncRosterFromFile(true); }); }
  catch (e) { err = (e && e.message) ? e.message : String(e); }
  wTrackSync_();
  wBump_();

  const roster = wRoster_();
  const names = {};
  roster.forEach(function (r) { names[r.n] = true; });
  if (!roster.length && err) throw new Error('הסנכרון נכשל: ' + err);

  return {
    ok: true,
    mashakiot: Object.keys(names).length,
    rows: roster.length,
    incomplete: roster.filter(function (r) { return r.x; }).length
  };
}

/** הפקת המצגת החודשית. */
function apiPresentation() {
  wNeedAdmin_();
  let url = '';
  try { url = wTrusted_(buildMonthlyPresentation) || ''; }
  catch (e) {
    throw new Error('הפקת המצגת נכשלה: ' + ((e && e.message) ? e.message : e));
  }
  if (!url) {
    throw new Error('המצגת לא נוצרה. היא נבנית מהגרפים שבגיליון "דשבורד" — ' +
                    'ודא שהוא קיים, או הרץ "רענן הכול" בגיליון.');
  }
  return { ok: true, url: url };
}



/* ============================================================================
   המשוב למש"קית במייל, מהתיבה של מי שצפה
   ----------------------------------------------------------------------------
   האתר רץ בתור בעל הסקריפט, ולכן מייל שהשרת שולח יוצא תמיד מהכתובת שלו.
   לכן השרת לא שולח את המשוב. הוא מכין נושא ותוכן, והדפדפן פותח מייל חדש
   בתיבה של המשתמש. השליחה עצמה נעשית משם.

   בקובץ השיוך אין מיילים של מש"קיות. כתובת שהמנהל הזין (W_MEMAIL) מוצעת
   לכולם. כתובת שמשתמש אחר הזין נשמרת רק בשבילו (W_MTO_*).
   ============================================================================ */

function wMashEmails_() { return wKvGet_('mail', 'W_MEMAIL'); }

function wEsc_(v) {
  return wS_(v).replace(/[&<>"']/g, function (c) {
    return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
  });
}

/** המשוב המעוצב: מועתק ללוח ומודבק בגוף המייל. */
function wFeedbackHtml_(o, x, C, tz) {
  const row = function (k, v) {
    return v ? '<tr><td style="padding:4px 10px;color:#465763;white-space:nowrap">' + wEsc_(k) +
      '</td><td style="padding:4px 10px">' + wEsc_(v) + '</td></tr>' : '';
  };
  const block = function (t, v) {
    return v && v !== '-' ? '<h3 style="font-size:15px;margin:18px 0 4px;color:#4A6A45">' + wEsc_(t) + '</h3>' +
      '<div style="white-space:pre-wrap">' + wEsc_(v) + '</div>' : '';
  };
  let crit = '';
  C.crit.forEach(function (c, i) {
    const v = o.c[i];
    crit += '<tr><td style="padding:4px 10px">' + wEsc_(c.label) + '</td><td style="padding:4px 10px;text-align:center;font-weight:bold">' +
      (typeof v === 'number' ? v : (v === '-' ? 'לא נצפה' : '—')) + '</td><td style="padding:4px 10px;color:#465763">' +
      wEsc_(x.details[i] && x.details[i] !== '-' ? x.details[i] : '') + '</td></tr>';
  });
  return '<div dir="rtl" style="font-family:Arial,sans-serif;font-size:14px;color:#17252F;line-height:1.55;max-width:680px">' +
    '<div style="color:#4A6A45;font-size:13px">תוכנית גשרים</div>' +
    '<h2 style="font-size:22px;margin:4px 0 12px">משוב תצפית — ' + wEsc_(o.m) + '</h2>' +
    '<table style="border-collapse:collapse;margin-bottom:8px">' +
    row('תאריך', o.d ? Utilities.formatDate(wDate_(o.d, tz), tz, 'dd/MM/yyyy') : '') +
    row('בית ספר', [o.sc, o.ra].filter(Boolean).join(', ')) + row('כיתה', o.k) +
    row('שיעור', [o.sh, o.le].filter(Boolean).join(' · ')) + row('מתצפת', o.ob) +
    row('ציון', o.s === null ? '' : String(o.s)) + '</table>' +
    '<h3 style="font-size:15px;margin:18px 0 4px;color:#4A6A45">ציונים (1 עד 5)</h3>' +
    '<table style="border-collapse:collapse;border:1px solid #D9E0DE">' + crit + '</table>' +
    block('נקודות לשימור', x.keep) + block('נקודות לשיפור', x.improve) +
    block('יעדים שסוכמו', x.goals) + block('התייחסות אישית', x.personal) +
    '</div>';
}

/** אותו תוכן כטקסט פשוט, למייל שנפתח עם הטקסט כבר בפנים. */
function wFeedbackText_(o, x, C, tz) {
  const out = ['משוב תצפית — ' + o.m, ''];
  const row = function (k, v) { if (v) out.push(k + ': ' + v); };
  const block = function (t, v) { if (v && v !== '-') out.push('', t + ':', wS_(v)); };
  row('תאריך', o.d ? Utilities.formatDate(wDate_(o.d, tz), tz, 'dd/MM/yyyy') : '');
  row('בית ספר', [o.sc, o.ra].filter(Boolean).join(', '));
  row('כיתה', o.k);
  row('שיעור', [o.sh, o.le].filter(Boolean).join(' · '));
  row('מתצפת', o.ob);
  row('ציון', o.s === null ? '' : String(o.s));
  out.push('', 'ציונים (1 עד 5):');
  C.crit.forEach(function (c, i) {
    const v = o.c[i], t = wS_(x.details[i]);
    out.push('• ' + c.label + ': ' + (typeof v === 'number' ? v : 'לא נצפה') + (t && t !== '-' ? ' — ' + t : ''));
  });
  block('נקודות לשימור', x.keep);
  block('נקודות לשיפור', x.improve);
  block('יעדים שסוכמו', x.goals);
  block('התייחסות אישית', x.personal);
  return out.join('\n');
}

function wMyTo_(u) { return wKvGet_('to_' + wKnownKey_(u.email), 'W_MTO_' + wKnownKey_(u.email)); }

/** התצפית, אחרי בדיקה שמותר למשתמש לשלוח את המשוב שלה. */
function wFbObs_(u, row, fp) {
  if (!u.canWrite) throw new Error('אין לך הרשאה לשלוח משוב.');
  const n = Number(row);
  const sh = wSheet_();
  const C = wCols_(sh);
  const tz = wTz_();
  const r = wReadRow_(sh, C, n);
  const o = wRowToObs_(r, C, n, tz);
  if (!o) throw new Error('התצפית לא נמצאה.');
  wCheckFp_(o, fp);
  if (!o.dn) throw new Error('אפשר לשלוח משוב רק על תצפית שהסתיימה.');
  const mine = wMineSet_(u, wRoster_());
  if (!wCanSee_(u, o, mine)) throw new Error('אין לך הרשאה לתצפית הזו.');
  // משוב נשלח בשם מי שצפה: רק מי שהזין את התצפית (או מנהל)
  if (!(wCanEdit_(u, o) || (u.canWrite && !u.seesAll))) throw new Error('רק מי שהזין את התצפית יכול לשלוח את המשוב.');
  return { n: n, C: C, tz: tz, r: r, o: o };
}

/** המשוב מוכן למייל, עם הכתובת השמורה. נמסר רק למי שמותר לו לשלוח אותו. */
function apiFbDraft(row, fp) {
  const u = wNeed_();
  const q = wFbObs_(u, row, fp), o = q.o;
  const x = wDetail_(q.r, q.C, o);
  return {
    to: wS_(wMyTo_(u)[o.m] || wMashEmails_()[o.m]),
    subject: 'משוב תצפית — ' + o.m + (o.d ? ' — ' + Utilities.formatDate(wDate_(o.d, q.tz), q.tz, 'dd/MM/yyyy') : ''),
    html: wFeedbackHtml_(o, x, q.C, q.tz),
    text: wFeedbackText_(o, x, q.C, q.tz)
  };
}

/** המשוב נפתח בתיבה של המשתמש: שומרים את הכתובת לפעם הבאה ורושמים ביומן. */
function apiFbOpened(row, fp, to) {
  const u = wNeed_();
  const email = wS_(to).toLowerCase();
  if (!wEmailOk_(email)) throw new Error('כתובת המייל של המש"קית לא תקינה.');
  const q = wFbObs_(u, row, fp);
  const map = u.isAdmin ? wMashEmails_() : wMyTo_(u);
  if (map[q.o.m] !== email) {
    const one = {}, h = wKnownKey_(u.email);
    one[q.o.m] = email;
    try { wWrite_(function () { u.isAdmin ? wKvPut_('mail', 'W_MEMAIL', one) : wKvPut_('to_' + h, 'W_MTO_' + h, one); }); }
    catch (err) { wErr_('שמירת מייל של מש"קית', err); }
  }
  wLog_(u, q.n, [{ a1: 'שורה ' + q.n, field: 'משוב נפתח לשליחה במייל', oldV: '', newV: email }]);
  return { ok: true };
}



/* ============================================================================
   אוטומציות
   ----------------------------------------------------------------------------
   שלוש הרצות מתוזמנות, שהמנהל מפעיל בלחיצה במסך הניהול (האתר רץ בתור
   בעל הסקריפט, ולכן הן נוצרות בחשבון שלו):

     wJobWarm    כל 10 דקות   מחמם את המטמון, כדי שהפתיחה תהיה מהירה
     wJobDaily   כל יום 07:00  גיבוי. ביום חמישי גם הסיכום השבועי, מייל אחד לכל אחד
     wJobWeekly  ראשון 07:00   גיבוי וסנכרון מסלולים, בלי מיילים

   הן לא נוגעות בשום הרצה מתוזמנת אחרת (הטריגר היומי של 05:00 וטריגר
   העריכה נשארים כמו שהם). כיבוי מוחק רק את שלוש אלה, לפי שם הפונקציה.
   ============================================================================ */

const W_JOBS = [
  ['wJobWarm', 'חימום נתונים', 'כל 10 דקות'],
  ['wJobDaily', 'גיבוי יומי, ובחמישי סיכום שבועי', 'כל יום ב-07:00'],
  ['wJobWeekly', 'גיבוי וסנכרון שבועי', 'כל יום ראשון ב-07:00']
];
/* הסיכום השבועי: DAY = היום בשבוע (0 ראשון, 4 חמישי). DRAFT / FB = כמה ימים אחרי התצפית
   טיוטה פתוחה או משוב שלא סומן נחשבים פער. MAX = כמה שורות ברשימה אחת */
const W_DIGEST = { DAY: 4, DRAFT: 1, FB: 3, MAX: 15 };
const W_BACKUP_FOLDER = 'גיבויים — ניטור תצפיות';

function wJobMark_(name, info) {
  try {
    wProps_().setProperty('W_JOB_' + name, JSON.stringify({
      t: Utilities.formatDate(new Date(), wTz_(), 'yyyy-MM-dd HH:mm'), info: info || '' }));
  } catch (err) {}
}

function wJobLast_(name) {
  try { return JSON.parse(wProps_().getProperty('W_JOB_' + name) || 'null'); } catch (err) { return null; }
}

function wSiteUrl_() {
  try { return ScriptApp.getService().getUrl() || ''; } catch (err) { return ''; }
}

function wDays_(fromIso, toIso) {
  const a = Date.UTC(+fromIso.slice(0, 4), +fromIso.slice(5, 7) - 1, +fromIso.slice(8, 10));
  const b = Date.UTC(+toIso.slice(0, 4), +toIso.slice(5, 7) - 1, +toIso.slice(8, 10));
  return Math.round((b - a) / 86400000);
}

/** היום בשבוע לפי שעון הגיליון: 0 ראשון עד 6 שבת. */
function wDow_() {
  const d = Utilities.formatDate(new Date(), wTz_(), 'yyyy-MM-dd');
  return new Date(Date.UTC(+d.slice(0, 4), +d.slice(5, 7) - 1, +d.slice(8, 10))).getUTCDay();
}

/* ---- חימום ---- */
function wJobWarm(e) {
  wNeedTrig_(e, 'wJobWarm');
  wJobTry_('חימום נתונים', function () { wObs_(); wRoster_(); wLists_(); wUsersMap_(); });
  wJobMark_('wJobWarm', '');
}
/** מריץ חלק מהרצה אוטומטית. כישלון נרשם, והחלקים האחרים ממשיכים. */
function wJobTry_(what, fn) {
  try { return fn(); } catch (err) { wErr_(what, err); return null; }
}

/* ---- הרצה יומית ---- */
function wJobDaily(e) {
  wNeedTrig_(e, 'wJobDaily');
  wRunDaily_(true);
}

/** auto: ההרצה המתוזמנת. רק היא שולחת את הסיכום השבועי, ורק ביום שלו. */
function wRunDaily_(auto) {
  wJobTry_('מייל על פניות חדשות', wReportsDigest_);
  const bk = wJobTry_('גיבוי יומי', function () { return wBackup_('changed'); });
  const d = auto && wDow_() === W_DIGEST.DAY ? wJobTry_('סיכום שבועי', wDigestOnce_) : null;
  if (!bk || !bk.ok) wJobTry_('הודעה על גיבוי שנכשל', wBackupAlert_);
  wJobMark_('wJobDaily', (!bk || !bk.ok ? 'הגיבוי נכשל' : bk.skipped ? 'אין שינוי מאז הגיבוי האחרון' : 'גיבוי נשמר') + (d ? ' · נשלחו ' + d.sent + ' סיכומים' : ''));
  return { backup: bk, digest: d };
}

/** פעם אחת ביום, גם אם ההרצה חוזרת. מסומן לפני השליחה, כדי שאיש לא יקבל פעמיים. */
function wDigestOnce_() {
  const today = Utilities.formatDate(new Date(), wTz_(), 'yyyy-MM-dd');
  if (wProps_().getProperty('W_DIGEST_DAY') === today) return null;
  wProps_().setProperty('W_DIGEST_DAY', today);
  const r = wDigests_(true);
  wJobMark_('digest', r.sent + ' נמענים');
  return r;
}

/* ---- סיכום שבועי וגיבוי ---- */
function wWeekly_(only) {
  const tz = wTz_();
  const today = Utilities.formatDate(new Date(), tz, 'yyyy-MM-dd');
  const all = wReadObs_().filter(function (o) { return !only || only[o.m]; });
  const week = all.filter(function (o) { return o.d && wDays_(o.d, today) >= 0 && wDays_(o.d, today) < 7; });
  const scored = week.filter(function (o) { return o.s !== null; });
  const avg = scored.length ? Math.round(scored.reduce(function (a, o) { return a + o.s; }, 0) / scored.length * 10) / 10 : null;
  const low = scored.filter(function (o) { return o.s < CFG.LOW_SCORE; });
  const lateFb = all.filter(function (o) { return o.dn && o.fb !== 'כן' && o.d && wDays_(o.d, today) > CFG.FEEDBACK_DAYS; });
  const drafts = all.filter(function (o) { return !o.dn && o.d && wDays_(o.d, today) >= 3; });
  const last = {};
  all.forEach(function (o) { if (o.m && o.d && (!last[o.m] || o.d > last[o.m])) last[o.m] = o.d; });
  const names = {};
  wRoster_().forEach(function (r) { if (!r.sus && !r.gone && (!only || only[r.n])) names[r.n] = true; });
  const stale = Object.keys(names).filter(function (n) { return !last[n] || wDays_(last[n], today) > CFG.STALE_DAYS; });
  const obsv = {};
  week.forEach(function (o) { if (o.ob) obsv[o.ob] = (obsv[o.ob] || 0) + 1; });
  const top = Object.keys(obsv).sort(function (a, b) { return obsv[b] - obsv[a]; }).slice(0, 5);
  return { week: week.length, done: week.filter(function (o) { return o.dn; }).length, avg: avg, low: low,
           lateFb: lateFb.length, drafts: drafts.length, stale: stale, top: top.map(function (n) { return [n, obsv[n]]; }) };
}

/* ---- גיבוי ----
   עותק מלא של הקובץ בתיקייה בדרייב. כל עותק נפתח מיד ונבדק מול המקור: אותו מספר
   תצפיות ואותו תוכן. שום גיבוי לא נמחק לבד: המנהל רואה מה מיותר ומאשר בלחיצה. */
const W_BK_KEEP = { DAYS: 14, WEEKS: 12 };

/** טביעת אצבע של התצפיות בקובץ: כמה יש, ומה כתוב בהן (בלי תאי נוסחה). */
function wBkSig_(ss) {
  const sh = ss.getSheetByName(CFG.SRC);
  if (!sh) throw new Error('בעותק אין את הגיליון "' + CFG.SRC + '".');
  const l = wBkObs_(ss, sh);
  let h = 5381;
  const s = JSON.stringify(l.map(function (x) { return [x.o.m, x.o.d, x.o.ob, x.o.by, x.o.c, x.o.dn, x.x.keep, x.x.improve, x.x.details]; }));
  for (let i = 0; i < s.length; i++) h = ((h << 5) + h + s.charCodeAt(i)) | 0;
  return { n: l.length, sig: (h >>> 0).toString(36) + '.' + s.length.toString(36) };
}
function wBkObs_(ss, sh) {
  sh = sh || ss.getSheetByName(CFG.SRC);
  const C = wCols_(sh), last = wLastUsed_(sh, C), tz = ss.getSpreadsheetTimeZone() || wTz_();
  if (last < CFG.FIRST_ROW) return [];
  const vals = sh.getRange(CFG.FIRST_ROW, 1, last - CFG.FIRST_ROW + 1, C.width).getValues();
  const out = [];
  vals.forEach(function (r, i) {
    const o = wRowToObs_(r, C, CFG.FIRST_ROW + i, tz);
    if (o) out.push({ o: o, x: wDetail_(r, C, o), r: r, C: C, tz: tz });
  });
  return out;
}
function wBkLast_() {
  try { return JSON.parse(wProps_().getProperty('W_BK') || 'null'); } catch (err) { return null; }
}
function wBkFolder_(create) {
  const it = DriveApp.getFoldersByName(W_BACKUP_FOLDER);
  return it.hasNext() ? it.next() : (create ? DriveApp.createFolder(W_BACKUP_FOLDER) : null);
}
/** mode: 'changed' = רק אם יש שינוי או שעבר שבוע, 'day' = פעם ביום, 'now' = תמיד. */
function wBackup_(mode) {
  const ss = SpreadsheetApp.getActive(), tz = wTz_();
  SpreadsheetApp.flush();
  const today = Utilities.formatDate(new Date(), tz, 'yyyy-MM-dd');
  const last = wBkLast_(), before = wBkSig_(ss);
  if (last && last.ok && mode !== 'now') {
    if (last.d === today && (mode === 'day' || last.sig === before.sig)) return Object.assign({ skipped: true }, last);
    if (mode === 'changed' && last.sig === before.sig && wDays_(last.d, today) < 7) return Object.assign({ skipped: true }, last);
  }
  const name = ss.getName() + ' — גיבוי ' + today;
  const copy = DriveApp.getFileById(ss.getId()).makeCopy(name, wBkFolder_(true));
  const rec = { d: today, t: Utilities.formatDate(new Date(), tz, 'yyyy-MM-dd HH:mm'), name: name, url: copy.getUrl(), id: copy.getId(), ok: false };
  try {
    const got = wBkSig_(SpreadsheetApp.openById(rec.id));
    rec.n = got.n; rec.sig = got.sig;
    // מישהו יכול לשמור תצפית בזמן ההעתקה: מספיק שהעותק זהה למצב שלפני או אחרי
    rec.ok = got.sig === before.sig || got.sig === wBkSig_(ss).sig;
    if (!rec.ok) rec.err = 'העותק לא זהה למקור (' + got.n + ' תצפיות בעותק, ' + before.n + ' במקור)';
  } catch (err) { rec.err = 'העותק לא נפתח לבדיקה: ' + ((err && err.message) || err); }
  // גיבוי שנכשל לא מוחק את הרישום של האחרון שהצליח
  wProps_().setProperty(rec.ok ? 'W_BK' : 'W_BK_BAD', JSON.stringify(rec));
  if (rec.ok) wProps_().deleteProperty('W_BK_BAD'); else wErr_('גיבוי', rec.err);
  return rec;
}
function wBackupAlert_() {
  const last = wBkLast_(), url = wSiteUrl_();
  wMail_({ to: WEB.ADMINS.join(','), name: WEB.TITLE, subject: 'הגיבוי היומי נכשל — ניטור תצפיות',
    htmlBody: '<div dir="rtl" style="font-family:Arial,sans-serif;font-size:14px;color:#17252F;line-height:1.6">הגיבוי של היום לא הושלם. הנתונים בגיליון לא נפגעו.<br>' +
      'הגיבוי התקין האחרון: ' + wEsc_(last ? last.t : 'אין') + '.<br>הסיבה מופיעה באתר: ניהול ← מערכת ← תקינות.' +
      (url ? '<br><br><a href="' + wEsc_(url) + '" style="color:#1C5CAB">לאתר ניטור התצפיות</a>' : '') + '</div>' });
}
/** הגיבויים שבתיקייה, מהחדש לישן, עם סימון מה כבר מיותר. רק קבצים בשם שהאתר נותן. */
function wBkList_() {
  const folder = wBkFolder_(false), out = [];
  if (!folder) return out;
  const pre = SpreadsheetApp.getActive().getName() + ' — גיבוי ';
  const it = folder.getFiles();
  while (it.hasNext()) {
    const f = it.next(), nm = f.getName();
    if (f.isTrashed() || nm.indexOf(pre) !== 0 || !/^\d{4}-\d{2}-\d{2}$/.test(nm.slice(pre.length))) continue;
    out.push({ id: f.getId(), name: nm, d: nm.slice(pre.length), url: f.getUrl(), c: f.getDateCreated().getTime() });
  }
  out.sort(function (a, b) { return a.d < b.d ? 1 : (a.d > b.d ? -1 : b.c - a.c); });
  const days = {}, weeks = {}, last = wBkLast_();
  let nd = 0, nw = 0;
  out.forEach(function (x) {
    const sun = Math.floor((Date.UTC(+x.d.slice(0, 4), +x.d.slice(5, 7) - 1, +x.d.slice(8, 10)) / 86400000 + 4) / 7);   // שבוע שמתחיל בראשון
    x.keep = !!(last && last.id === x.id);
    if (!days[x.d]) { days[x.d] = true; if (nd++ < W_BK_KEEP.DAYS) x.keep = true; }
    if (!weeks[sun]) { weeks[sun] = true; if (nw++ < W_BK_KEEP.WEEKS) x.keep = true; }
  });
  return out;
}
function wBkOpen_(id) {
  const f = wBkList_().filter(function (x) { return x.id === id; })[0];
  if (!f) throw new Error('הגיבוי לא נמצא בתיקייה.');
  return { f: f, ss: SpreadsheetApp.openById(f.id) };
}
function wBkKey_(o) { return [o.m, o.d, wNorm_(o.ob), o.sc, o.le].join('|'); }

function apiBackups() {
  wNeedAdmin_();
  const folder = wBkFolder_(false);
  return { last: wBkLast_(), folder: folder ? folder.getUrl() : '',
    list: wBkList_().map(function (x) { return { id: x.id, name: x.name, d: x.d, url: x.url, keep: x.keep }; }) };
}
function apiBackupNow() {
  wNeedAdmin_();
  const r = wBackup_('now');
  if (!r.ok) throw new Error('הגיבוי נשמר אבל לא עבר את הבדיקה: ' + r.err);
  return apiBackups();
}
/** מעביר לאשפה של הדרייב רק גיבויים שהמנהל אישר, ושהשרת עצמו חישב שהם מיותרים. */
function apiBackupClean(ids) {
  wNeedAdmin_();
  let n = 0;
  wBkList_().forEach(function (x) {
    if (x.keep || (ids || []).indexOf(x.id) === -1) return;
    DriveApp.getFileById(x.id).setTrashed(true);
    n++;
  });
  return Object.assign({ removed: n }, apiBackups());
}
/** תרגול שחזור: פותח גיבוי, ומראה אילו תצפיות יש בו ואין עכשיו. קריאה בלבד. */
function apiBackupCheck(id) {
  wNeedAdmin_();
  const b = wBkOpen_(id), old = wBkObs_(b.ss), now = wReadObs_(), oids = {}, keys = {};
  wBkObs_(SpreadsheetApp.getActive()).forEach(function (x) { if (x.x.oid) oids[x.x.oid] = true; keys[wBkKey_(x.o)] = true; });
  return { id: b.f.id, name: b.f.name, n: old.length, now: now.length,
    missing: old.filter(function (x) { return !(x.x.oid && oids[x.x.oid]) && !keys[wBkKey_(x.o)]; })
      .map(function (x) { return { r: x.o.r, m: x.o.m, d: x.o.d, ob: x.o.ob, dn: x.o.dn }; }) };
}
/** מחזיר תצפית אחת מתוך גיבוי לגיליון. */
function apiBackupRestore(id, row, m, d) {
  const u = wNeedAdmin_();
  const b = wBkOpen_(id);
  const it = wBkObs_(b.ss).filter(function (x) { return x.o.r === Number(row) && x.o.m === wS_(m) && x.o.d === wS_(d); })[0];
  if (!it) throw new Error('התצפית לא נמצאה בגיבוי.');
  return wWrite_(function () {
    const here = wBkObs_(SpreadsheetApp.getActive());
    if (here.some(function (x) { return (it.x.oid && x.x.oid === it.x.oid) || wBkKey_(x.o) === wBkKey_(it.o); })) throw new Error('התצפית הזו כבר נמצאת בגיליון.');
    return wPutBack_(u, wPack_(it.o, wOwnCells_(it.C), it.r, it.tz), it.o.r, 'תצפית שוחזרה מגיבוי ' + b.f.d);
  });
}


/* ============================================================================
   תקינות
   ============================================================================ */
/** st: ok / warn / bad. home = להציג למנהל גם במסך הבית. full = כולל בדיקות איטיות. */
function wHealth_(full) {
  const out = [], tz = wTz_(), now = new Date();
  const today = Utilities.formatDate(now, tz, 'yyyy-MM-dd');
  const add = function (k, label, st, text, home) { out.push({ k: k, label: label, st: st, text: text, home: !!home }); };
  const nice = function (s) { return s.slice(0, 10).split('-').reverse().join('/') + s.slice(10); };
  const days = function (s) { return s ? wDays_(s.slice(0, 10), today) : null; };

  const last = wBkLast_();
  let bad = null;
  try { bad = JSON.parse(wProps_().getProperty('W_BK_BAD') || 'null'); } catch (err) {}
  if (!last) add('backup', 'גיבוי', bad ? 'bad' : 'warn', bad ? 'הגיבוי נכשל: ' + bad.err : 'עוד לא נעשה גיבוי שנבדק');
  else if (bad) add('backup', 'גיבוי', 'bad', 'הגיבוי האחרון נכשל. התקין האחרון: ' + nice(last.t));
  else add('backup', 'גיבוי', days(last.d) > 8 ? 'bad' : 'ok', nice(last.t) + ' · ' + last.n + ' תצפיות, נבדק מול המקור');

  const errs = wErrs_().filter(function (x) { return Date.now() - x.t < 7 * 86400000; });
  if (errs.length) {
    const e = errs[errs.length - 1];
    add('errs', 'תקלות ב-7 ימים', 'bad', (errs.length > 1 ? errs.length + ' שונות. האחרונה: ' : '') + e.w + ' — ' + e.m);
  } else add('errs', 'תקלות ב-7 ימים', 'ok', 'אין');

  const S = wSem_(), end = S.length ? S[S.length - 1][2] : null;
  if (end) {
    const iso = end[0] + '-' + ('0' + (end[1] + 1)).slice(-2) + '-' + ('0' + end[2]).slice(-2), left = wDays_(today, iso);
    const txt = S[S.length - 1][0] + ' מסתיים ב-' + nice(iso);
    add('sem', 'סמסטרים', left < 0 ? 'bad' : left <= 30 ? 'warn' : 'ok',
      left < 0 ? 'הסמסטר האחרון שמוגדר הסתיים. בלי תאריכים חדשים יעדי הכיסוי לא נכונים' : left <= 30 ? txt + '. כדאי להוסיף את הסמסטר הבא' : txt, true);
  }
  if (!full) return out;

  const on = {};
  ScriptApp.getProjectTriggers().forEach(function (t) { on[t.getHandlerFunction()] = true; });
  W_JOBS.forEach(function (j) {
    const l = wJobLast_(j[0]), age = l ? days(l.t) : null, max = j[0] === 'wJobWeekly' ? 8 : 1;
    if (!on[j[0]]) add(j[0], j[1], 'warn', 'כבוי');
    else if (!l) add(j[0], j[1], 'ok', 'פעיל, עוד לא רץ');
    else add(j[0], j[1], age > max ? 'bad' : 'ok', 'רץ לאחרונה: ' + nice(l.t) + (l.info ? ' · ' + l.info : ''));
  });
  const q = MailApp.getRemainingDailyQuota();
  add('mail', 'מיילים שנשארו היום', q < 1 ? 'bad' : q < WEB.MAIL_RESERVE ? 'warn' : 'ok', String(q));
  return out;
}
function apiHealth() {
  wNeedAdmin_();
  const tz = wTz_();
  return { items: wHealth_(true), errs: wErrs_().slice().reverse().map(function (x) {
    return { t: Utilities.formatDate(new Date(x.t), tz, 'dd/MM/yyyy HH:mm'), w: x.w, m: x.m, n: x.n }; }) };
}
function apiErrClear() {
  wNeedAdmin_();
  wProps_().deleteProperty('W_ERR');
  return apiHealth();
}


/* ============================================================================
   סמסטרים: ברירת המחדל ב-CFG.SEMESTERS. מה שהמנהל שמר באתר (W_SEM) גובר, באתר בלבד.
   ============================================================================ */
function wSem_() {
  try { const l = JSON.parse(wProps_().getProperty('W_SEM') || 'null'); if (l && l.length) return l; } catch (err) {}
  return CFG.SEMESTERS;
}
function apiSemSave(list) {
  wNeedAdmin_();
  const tz = wTz_();
  const l = (list || []).filter(function (x) { return x && (wS_(x.n) || wS_(x.a) || wS_(x.b)); }).map(function (x) {
    const n = wS_(x.n);
    if (!n || n.length > 40) throw new Error('לכל סמסטר צריך שם (עד 40 תווים).');
    if (!wDate_(x.a, tz) || !wDate_(x.b, tz)) throw new Error('חסר תאריך תקין ב"' + n + '".');
    if (!(x.a < x.b)) throw new Error('ב"' + n + '" תאריך הסיום צריך להיות אחרי ההתחלה.');
    return { n: n, a: wS_(x.a), b: wS_(x.b) };
  }).sort(function (a, b) { return a.a < b.a ? -1 : 1; });
  if (!l.length || l.length > 12) throw new Error('צריך בין סמסטר אחד ל-12.');
  l.forEach(function (x, i) {
    if (i && x.a <= l[i - 1].b) throw new Error('"' + l[i - 1].n + '" ו"' + x.n + '" חופפים.');
    if (l.some(function (y, j) { return j !== i && y.n === x.n; })) throw new Error('השם "' + x.n + '" מופיע פעמיים.');
  });
  const p = function (s) { return [+s.slice(0, 4), +s.slice(5, 7) - 1, +s.slice(8, 10)]; };
  wProps_().setProperty('W_SEM', JSON.stringify(l.map(function (x) { return [x.n, p(x.a), p(x.b)]; })));
  wBump_();
  return { ok: true, semesters: wSem_() };
}

function wJobWeekly(e) {
  wNeedTrig_(e, 'wJobWeekly');
  wTrackSync_();
  const bk = wJobTry_('גיבוי', function () { return wBackup_('day'); });
  wJobMark_('wJobWeekly', bk && bk.ok ? 'גיבוי נשמר' : 'הגיבוי נכשל');
}

/* ---- הסיכום השבועי: מייל אחד לכל אחד, עם כל הפערים שלו ----
   מתצפת: טיוטות ומשובים של תצפיות שהזין. מנה"ד (לפי המייל שהוזן לו): גם המש"קיות שלו.
   מי שאין לו פערים לא מקבל מייל. המנהל מקבל תמיד, יחד עם נתוני התוכנית. */
function wDigestGaps_() {
  const tz = wTz_(), today = Utilities.formatDate(new Date(), tz, 'yyyy-MM-dd'), by = {};
  wReadObs_().forEach(function (o) {
    if (!o.by || o.by.indexOf('@') < 0 || !o.d) return;
    const e = o.by.toLowerCase(), age = wDays_(o.d, today), b = by[e] = by[e] || { dr: [], fb: [] };
    if (!o.dn) { if (age >= W_DIGEST.DRAFT) b.dr.push({ o: o, age: age }); }
    else if (o.fb !== 'כן' && age >= W_DIGEST.FB) b.fb.push({ o: o, age: age });
  });
  return by;
}
/** מש"קיות ששתי התצפיות האחרונות עליהן נמוכות. */
function wLowTwo_(only) {
  const by = {};
  wReadObs_().forEach(function (o) { if (only[o.m] && o.dn && o.d && o.s !== null) (by[o.m] = by[o.m] || []).push(o); });
  return Object.keys(by).map(function (n) {
    const l = by[n].sort(function (a, b) { return a.d < b.d ? -1 : a.d > b.d ? 1 : a.r - b.r; }).slice(-2);
    return l.length === 2 && l[0].s < CFG.LOW_SCORE && l[1].s < CFG.LOW_SCORE ? { m: n, a: l[0].s, b: l[1].s } : null;
  }).filter(Boolean);
}
function wDgList_(title, items) {
  if (!items.length) return '';
  return '<h3 style="font-size:15px;margin:16px 0 4px">' + wEsc_(title) + ' (' + items.length + ')</h3><ul style="margin:0;padding-right:20px">' +
    items.slice(0, W_DIGEST.MAX).map(function (t) { return '<li>' + t + '</li>'; }).join('') +
    (items.length > W_DIGEST.MAX ? '<li>ועוד ' + (items.length - W_DIGEST.MAX) + ', באתר</li>' : '') + '</ul>';
}
/** הפערים של נמען אחד. מחרוזת ריקה = אין פערים. */
function wDgBody_(gaps, mns, roster) {
  const tz = wTz_();
  const one = function (x) {
    return '<b>' + wEsc_(x.o.m) + '</b>, ' + wEsc_(Utilities.formatDate(wDate_(x.o.d, tz), tz, 'dd/MM/yyyy')) + ' (לפני ' + (x.age === 1 ? 'יום' : x.age + ' ימים') + ')';
  };
  const old = function (a, b) { return b.age - a.age; };
  let h = gaps ? wDgList_('תצפיות שהתחלת ולא הגשת', gaps.dr.sort(old).map(one)) + wDgList_('משובים שעוד לא סומנו כהועברו', gaps.fb.sort(old).map(one)) : '';
  mns.forEach(function (mn) {
    // active = מי שעדיין בקובץ השיוך; only כולל גם מי שירדה, בשביל התצפיות שכבר נעשו עליה
    const only = {}, active = {};
    roster.forEach(function (r) { if (r.mn === mn && !r.sus) { only[r.n] = true; if (!r.gone) active[r.n] = true; } });
    const n = Object.keys(active).length;
    if (!n) return;
    const w = wWeekly_(only);
    const s = wDgList_('ציון נמוך בשתי התצפיות האחרונות', wLowTwo_(active).map(function (x) { return '<b>' + wEsc_(x.m) + '</b>: ' + x.a + ' ואז ' + x.b; })) +
      wDgList_('ציונים מתחת ל-' + CFG.LOW_SCORE + ' השבוע', w.low.map(function (o) { return '<b>' + wEsc_(o.m) + '</b>: ' + o.s; })) +
      wDgList_('עוד לא נצפו, או לא נצפו מעל ' + CFG.STALE_DAYS + ' ימים', w.stale.map(wEsc_)) +
      (w.lateFb ? '<p style="margin:12px 0 0">משובים באיחור על המש"קיות שלך, מכל המתצפתים: <b>' + w.lateFb + '</b></p>' : '');
    if (s) h += '<h2 style="font-size:16px;margin:22px 0 0">המש"קיות באחריותך' + (mns.length > 1 ? ', ' + wEsc_(mn) : '') + ' (' + n + ')</h2>' +
      '<div style="color:#465763">השבוע: ' + (w.week === 1 ? 'תצפית אחת' : w.week + ' תצפיות') + (w.avg === null ? '' : ', ממוצע ' + w.avg) + '</div>' + s;
  });
  return h;
}
/** נתוני התוכנית, למנהל בלבד. */
function wDgAdmin_(bk, bkErr) {
  const ill = wHealth_(false).filter(function (x) { return x.st === 'bad' || (x.st === 'warn' && x.home); });
  const w = wWeekly_();
  const row = function (k, v, bad) {
    return '<tr><td style="padding:5px 12px;color:#465763">' + wEsc_(k) + '</td><td style="padding:5px 12px;font-weight:bold' +
      (bad ? ';color:#B42828' : '') + '">' + wEsc_(v) + '</td></tr>';
  };
  return '<table style="border-collapse:collapse;border:1px solid #D9E0DE">' +
    row('תצפיות ב-7 הימים האחרונים', String(w.week)) +
    row('מתוכן הסתיימו', String(w.done)) +
    row('ממוצע ציונים השבוע', w.avg === null ? '—' : String(w.avg)) +
    row('ציונים מתחת ל-' + CFG.LOW_SCORE, String(w.low.length), w.low.length > 0) +
    row('משובים באיחור (מעל ' + CFG.FEEDBACK_DAYS + ' ימים)', String(w.lateFb), w.lateFb > 0) +
    row('טיוטות פתוחות מעל 3 ימים', String(w.drafts), w.drafts > 0) +
    row('מש"קיות שלא נצפו מעל ' + CFG.STALE_DAYS + ' ימים', String(w.stale.length), w.stale.length > 0) + '</table>' +
    wDgList_('ציונים נמוכים השבוע', w.low.map(function (o) { return wEsc_(o.m) + ': ' + o.s + (o.ob ? ' (' + wEsc_(o.ob) + ')' : ''); })) +
    wDgList_('המתצפתים הפעילים השבוע', w.top.map(function (t) { return wEsc_(t[0]) + ': ' + t[1]; })) +
    wDgList_('לא נצפו זמן רב', w.stale.map(wEsc_)) +
    wDgList_('תקינות המערכת', ill.map(function (x) { return wEsc_(x.label) + ': ' + wEsc_(x.text); })) +
    '<p style="margin-top:16px">' + (bk ? 'הגיבוי נשמר ונבדק: <a href="' + wEsc_(bk.url) + '">' + wEsc_(bk.name) + '</a>' : 'הגיבוי נכשל: ' + wEsc_(bkErr)) + '</p>';
}
/** all = לכולם (רק מההרצה של יום חמישי). בלי all: רק למנהל. */
function wDigests_(all) {
  let bk = null, bkErr = '';
  try { bk = wBackup_('day'); if (!bk.ok) { bkErr = bk.err; bk = null; } }
  catch (err) { bkErr = (err && err.message) || String(err); wErr_('גיבוי', err); }
  const gaps = wDigestGaps_(), map = wManhadMap_(), roster = wRoster_(), url = wSiteUrl_(), mns = {}, to = {};
  Object.keys(map).forEach(function (mn) { const e = String(map[mn]).toLowerCase(); (mns[e] = mns[e] || []).push(mn); });
  WEB.ADMINS.forEach(function (e) { to[e] = true; });
  if (all) { Object.keys(mns).forEach(function (e) { to[e] = true; }); Object.keys(gaps).forEach(function (e) { to[e] = true; }); }
  let sent = 0, skipped = 0;
  Object.keys(to).forEach(function (e) {
    wJobTry_('סיכום שבועי', function () {
      const admin = WEB.ADMINS.indexOf(e) !== -1, body = wDgBody_(gaps[e], mns[e] || [], roster);
      if (!admin && !body) return;
      if (MailApp.getRemainingDailyQuota() < 1) { skipped++; return; }
      if (wMail_({ to: e, name: WEB.TITLE, subject: 'הסיכום השבועי שלך — ניטור תצפיות',
        htmlBody: '<div dir="rtl" style="font-family:Arial,sans-serif;font-size:14px;color:#17252F;line-height:1.6;max-width:640px">' +
          '<div style="color:#4A6A45;font-size:13px">תוכנית גשרים</div><h2 style="margin:4px 0 12px">הסיכום השבועי שלך</h2>' +
          (admin ? wDgAdmin_(bk, bkErr) : '<div>אלה הדברים שמחכים לך:</div>') + body +
          (url ? '<p style="margin-top:20px"><a href="' + wEsc_(url) + '" style="color:#1C5CAB">לאתר ניטור התצפיות</a></p>' : '') +
          '<p style="color:#6B7985;font-size:12px">מייל אחד בשבוע, ביום חמישי.</p></div>' })) sent++;
    });
  });
  if (skipped) wErr_('סיכום שבועי', 'מכסת המיילים היומית נגמרה, ' + skipped + ' לא קיבלו');
  return { sent: sent, backup: bk, backupError: bkErr };
}

/* ---- ניהול מהאתר (מנהל בלבד) ---- */
function apiAutoStatus() {
  wNeedAdmin_();
  const have = {};
  ScriptApp.getProjectTriggers().forEach(function (t) { have[t.getHandlerFunction()] = true; });
  return {
    jobs: W_JOBS.map(function (j) { return { name: j[0], label: j[1], when: j[2], on: !!have[j[0]], last: wJobLast_(j[0]) }; }),
    digest: wJobLast_('digest'),
    admins: WEB.ADMINS
  };
}

function apiAutoSet(on) {
  wNeedAdmin_();
  const mine = {};
  W_JOBS.forEach(function (j) { mine[j[0]] = true; });
  // מוחקים רק את ההרצות של האתר, לפי שם הפונקציה. שום הרצה אחרת לא נוגעים בה.
  ScriptApp.getProjectTriggers().forEach(function (t) {
    if (mine[t.getHandlerFunction()]) ScriptApp.deleteTrigger(t);
  });
  if (on) {
    const tz = wTz_();
    ScriptApp.newTrigger('wJobWarm').timeBased().everyMinutes(10).create();
    ScriptApp.newTrigger('wJobDaily').timeBased().atHour(7).everyDays(1).inTimezone(tz).create();
    ScriptApp.newTrigger('wJobWeekly').timeBased().onWeekDay(ScriptApp.WeekDay.SUNDAY).atHour(7).inTimezone(tz).create();
  }
  return apiAutoStatus();
}

function apiAutoRun(name) {
  wNeedAdmin_();
  if (name === 'wJobDaily') return { ok: true, result: wRunDaily_(false) };
  if (name === 'digest') return { ok: true, result: wDigests_(false) };
  throw new Error('הרצה לא מוכרת.');
}



/* ============================================================================
   שחזור מיומן השינויים (מנהל בלבד)
   ----------------------------------------------------------------------------
   מחזיר תא אחד לערך הקודם שלו. משחזרים רק אם התא עדיין מכיל את הערך
   שנרשם ביומן — אחרת מישהו שינה אותו מאז, ושחזור היה דורס את השינוי.
   תא עם נוסחה לא משוחזר לעולם.
   ============================================================================ */

function wColIndex_(letters) {
  let n = 0;
  for (let i = 0; i < letters.length; i++) n = n * 26 + (letters.charCodeAt(i) - 64);
  return n;
}

function apiRestore(logRow, sig) {
  const u = wNeedAdmin_();
  return wWrite_(function () {
    const lr = Number(logRow);
    const log = SpreadsheetApp.getActive().getSheetByName(CFG.LOG_SHEET);
    if (!log || !(lr >= 2) || lr > log.getLastRow()) throw new Error('הרשומה לא נמצאה ביומן.');
    const e = log.getRange(lr, 1, 1, LOG_HEAD.length).getValues()[0];
    const a1 = wS_(e[3]);
    // היומן זז כשרשומות ישנות עוברות לארכיון: מוודאים שזו אותה רשומה
    if (sig !== undefined && sig !== null && String(sig) !== wLogSig_(e, wTz_())) {
      throw new Error('היומן התעדכן בינתיים. טען אותו מחדש ונסה שוב.');
    }
    const m = a1.match(/^([A-Z]{1,3})(\d+)$/);
    if (wS_(e[2]) !== CFG.SRC || !m) throw new Error('את הרשומה הזו אי אפשר לשחזר אוטומטית.');
    const col = wColIndex_(m[1]), row = Number(m[2]);
    if (row < CFG.FIRST_ROW) throw new Error('את הרשומה הזו אי אפשר לשחזר אוטומטית.');

    const sh = wSheet_();
    const tz = wTz_();
    const cell = sh.getRange(row, col);
    if (cell.getFormula()) throw new Error('בתא יש נוסחה — לא משחזרים אותו.');
    const cur = cell.getValue();
    if (wShow_(cur, tz) !== wShow_(e[7], tz)) {
      throw new Error('התא השתנה מאז הרשומה הזו (עכשיו: "' + wShow_(cur, tz) + '"). כדי לא לדרוס שינוי מאוחר יותר, לא שוחזר.');
    }
    const old = e[6];
    if (old === '' || old === null) cell.clearContent();
    else cell.setValue(typeof old === 'string' ? wText_(old) : old);
    SpreadsheetApp.flush();
    wLog_(u, row, [{ a1: a1, field: 'שחזור: ' + wS_(e[5]), oldV: cur, newV: old }]);
    wBump_();
    return { ok: true, row: row };
  });
}
/** סימן של רשומה ביומן, כמו שהדפדפן מרכיב אותו (מתי | תא | שדה). */
function wLogSig_(e, tz) {
  return (e[0] instanceof Date ? Utilities.formatDate(e[0], tz, 'dd/MM/yyyy HH:mm') : '') + '|' + wS_(e[3]) + '|' + wS_(e[5]);
}



/* ============================================================================
   עדכון גרסה בלחיצה (מנהל בלבד)
   ----------------------------------------------------------------------------
   מושך את WebApp.gs ואת WebAppUI.html מ-GitHub, מחליף אותם בפרויקט
   (Apps Script API), יוצר גרסה חדשה ומעביר אליה את פריסת האתר.
   שאר הקבצים בפרויקט (קוד הגיליון, importByMatch, ההגדרות) לא משתנים.

   הקמה, פעם אחת:
     1. script.google.com/home/usersettings  ← להפעיל "Google Apps Script API".
     2. ב-appsscript.json, ב-oauthScopes, להוסיף:
          "https://www.googleapis.com/auth/script.projects"
          "https://www.googleapis.com/auth/script.deployments"
     3. בעורך: להריץ פעם אחת את wUpdateAuthorize, ולאשר את ההרשאות.
   מאגר פרטי: מאפיין סקריפט W_GH_TOKEN עם מפתח גישה לקריאה בלבד.
   ענף אחר: מאפיין סקריפט W_UPD_REF.
   ============================================================================ */

const W_UPD = {
  REPO: 'Almogtzr/test1',
  REF: 'claude/affectionate-maxwell-lyf33a',
  FILES: [
    // שם הקובץ בעורך, הסוג, והנתיב במאגר
    ['WebApp', 'SERVER_JS', 'nitur-site/gas/WebApp.gs'],
    ['WebAppUI', 'HTML', 'nitur-site/dist/WebAppUI.html']
  ]
};

/** להרצה ידנית מהעורך, פעם אחת: מבקש את ההרשאות החדשות. */
function wUpdateAuthorize() {
  const r = UrlFetchApp.fetch('https://script.googleapis.com/v1/projects/' + ScriptApp.getScriptId() + '/content',
    { headers: { Authorization: 'Bearer ' + ScriptApp.getOAuthToken() }, muteHttpExceptions: true });
  const code = r.getResponseCode();
  let msg = '';
  try { msg = (JSON.parse(r.getContentText() || '{}').error || {}).message || ''; } catch (err) {}
  const out = code === 200
    ? 'מוכן ✓ — העדכון בלחיצה יעבוד. עכשיו: פריסה ← נהל פריסות ← עריכה ← גרסה חדשה ← פרוס.'
    : 'עדיין לא מוכן (' + code + '): ' + wUpdHint_(msg) + (msg ? '\nהודעת Google: ' + msg : '');
  console.log(out);
  return out;
}

/** הסבר בעברית לשגיאת הרשאה של Apps Script API, לפי ההודעה של Google. */
function wUpdHint_(msg) {
  const m = wS_(msg);
  if (/has not been used|is disabled|SERVICE_DISABLED|accessNotConfigured/i.test(m)) {
    return 'ה-API כבוי. היכנס ל-script.google.com/home/usersettings, הפעל את "Google Apps Script API", חכה כמה דקות ונסה שוב.';
  }
  if (/insufficient|scope/i.test(m)) {
    return 'חסרות הרשאות. ודא שב-appsscript.json יש את script.projects ואת script.deployments, הרץ בעורך את wUpdateAuthorize ואשר, ואז צור גרסה חדשה בפריסה (פריסה ← נהל פריסות ← עריכה ← גרסה חדשה).';
  }
  return 'צריך להפעיל את "Google Apps Script API" (script.google.com/home/usersettings), להוסיף את ההרשאות script.projects ו-script.deployments ל-appsscript.json, ' +
    'להריץ פעם אחת את wUpdateAuthorize בעורך, ואז ליצור גרסה חדשה בפריסה.';
}

function wUpdRef_() {
  let v = null;
  try { v = wProps_().getProperty('W_UPD_REF'); } catch (err) {}
  return wS_(v) || W_UPD.REF;
}

function wGhGet_(path) {
  let tok = null;
  try { tok = PropertiesService.getScriptProperties().getProperty('W_GH_TOKEN'); } catch (err) {}
  const enc = path.split('/').map(encodeURIComponent).join('/');
  let url, headers = {};
  if (tok) {
    // מאגר פרטי: דרך ה-API, עם מפתח גישה (5,000 בקשות בשעה)
    url = 'https://api.github.com/repos/' + W_UPD.REPO + '/contents/' + enc + '?ref=' + encodeURIComponent(wUpdRef_());
    headers = { Accept: 'application/vnd.github.raw', Authorization: 'Bearer ' + tok };
  } else {
    // מאגר ציבורי: הורדה ישירה. ה-API בלי מפתח מוגבל ל-60 בקשות בשעה לכתובת,
    // והשרתים של Google משותפים — ולכן הוא נחסם (שגיאה 403).
    // הפרמטר בסוף עוקף את המטמון של GitHub, כדי לקבל את הגרסה העדכנית.
    url = 'https://raw.githubusercontent.com/' + W_UPD.REPO + '/refs/heads/' +
      wUpdRef_().split('/').map(encodeURIComponent).join('/') + '/' + enc + '?t=' + Date.now();
  }
  const r = UrlFetchApp.fetch(url, { headers: headers, muteHttpExceptions: true });
  const code = r.getResponseCode();
  if (code === 404) throw new Error('הקובץ ' + path + ' לא נמצא ב-GitHub (ענף ' + wUpdRef_() + '). אם המאגר פרטי — חסר מפתח גישה.');
  if (code === 403 || code === 429) throw new Error('GitHub חסם זמנית את הבקשה (שגיאה ' + code + ', עומס). נסה שוב בעוד כמה דקות.');
  if (code !== 200) throw new Error('GitHub החזיר שגיאה ' + code + ' בקריאת ' + path + '.');
  return r.getContentText();
}

function wGasApi_(method, path, body) {
  const opt = {
    method: method, muteHttpExceptions: true, contentType: 'application/json',
    headers: { Authorization: 'Bearer ' + ScriptApp.getOAuthToken() }
  };
  if (body) opt.payload = JSON.stringify(body);
  const r = UrlFetchApp.fetch('https://script.googleapis.com/v1/projects/' + ScriptApp.getScriptId() + path, opt);
  const code = r.getResponseCode();
  let data = {};
  try { data = JSON.parse(r.getContentText() || '{}'); } catch (err) {}
  if (code === 403 || code === 401) {
    const gm = (data.error && data.error.message) ? data.error.message : '';
    throw new Error('אין הרשאה לעדכן את הפרויקט (' + code + '). ' + wUpdHint_(gm) + (gm ? ' | הודעת Google: ' + gm : ''));
  }
  if (code < 200 || code >= 300) {
    throw new Error('Apps Script API החזיר שגיאה ' + code + ((data.error && data.error.message) ? ': ' + data.error.message : '') + '.');
  }
  return data;
}

/** גרסה וחותמת בנייה מתוך הקבצים, לבדיקה שהם מאותה מסירה. */
function wUpdInfo_(gs, html) {
  const gv = (gs.match(/VERSION:\s*'([^']+)'/) || [])[1] || '';
  const uv = (html.match(/UI_VERSION\s*=\s*'([^']+)'/) || [])[1] || '';
  const b = (html.match(/BUILD\s*=\s*'([^']+)'/) || [])[1] || '';
  return { server: gv, ui: uv, build: b };
}

function wUpdFetch_() {
  const src = {};
  W_UPD.FILES.forEach(function (f) { src[f[0]] = wGhGet_(f[2]); });
  const gs = src.WebApp, html = src.WebAppUI;
  const info = wUpdInfo_(gs, html);
  // בדיקות שפיות לפני שנוגעים בפרויקט
  if (gs.indexOf('const WEB = {') === -1 || gs.indexOf('function doGet(') === -1) throw new Error('קובץ השרת שהתקבל לא נראה תקין. העדכון בוטל.');
  if (html.indexOf('<!DOCTYPE html>') !== 0 || html.indexOf('<' + '?') !== -1) throw new Error('קובץ הממשק שהתקבל לא נראה תקין. העדכון בוטל.');
  if (!info.server || info.server !== info.ui) throw new Error('הקבצים ב-GitHub לא מאותה גרסה (שרת ' + (info.server || '?') + ', ממשק ' + (info.ui || '?') + '). העדכון בוטל.');
  return { src: src, info: info };
}

function apiUpdateCheck() {
  wNeedAdmin_();
  const f = wUpdFetch_();
  let last = null;
  try { last = JSON.parse(wProps_().getProperty('W_UPD_LAST') || 'null'); } catch (err) {}
  return { ok: true, current: WEB.VERSION, available: f.info.server, build: f.info.build, ref: wUpdRef_(), last: last };
}

function wWebDeployment_() {
  const list = (wGasApi_('get', '/deployments').deployments || []).filter(function (d) {
    const cfg = d.deploymentConfig || {};
    return d.deploymentId && cfg.versionNumber && (d.entryPoints || []).some(function (e) { return e.entryPointType === 'WEB_APP'; });
  });
  if (!list.length) throw new Error('לא נמצאה פריסה של האתר. צור פריסה ראשונה בעורך (פריסה ← פריסה חדשה).');
  if (list.length > 1) {
    // כמה פריסות: זו שמגישה את הכתובת הנוכחית
    const url = wSiteUrl_();
    const hit = list.filter(function (d) { return (d.entryPoints || []).some(function (e) { return e.webApp && e.webApp.url === url; }); })[0];
    if (hit) return hit;
  }
  return list[0];
}

function apiUpdateApply() {
  const u = wNeedAdmin_();
  const lock = LockService.getDocumentLock();
  if (!lock.tryLock(25000)) throw new Error('המערכת עסוקה כרגע. נסה שוב בעוד רגע.');
  try {
    const f = wUpdFetch_();
    const dep = wWebDeployment_();
    const prevVersion = dep.deploymentConfig.versionNumber;

    // תוכן הפרויקט: מחליפים רק את שני הקבצים, כל השאר נשאר כמו שהוא
    const content = wGasApi_('get', '/content');
    const files = (content.files || []).slice();
    if (!files.some(function (x) { return x.name === 'appsscript'; })) throw new Error('לא התקבל תוכן הפרויקט. העדכון בוטל.');
    W_UPD.FILES.forEach(function (d) {
      const at = files.findIndex(function (x) { return x.name === d[0]; });
      const file = { name: d[0], type: d[1], source: f.src[d[0]] };
      if (at >= 0) files[at] = file; else files.push(file);
    });
    wGasApi_('put', '/content', { files: files });

    const desc = 'אתר ' + f.info.server + ' · ' + f.info.build + ' · עודכן מהאתר על ידי ' + u.email;
    const ver = wGasApi_('post', '/versions', { description: desc });
    wGasApi_('put', '/deployments/' + dep.deploymentId, {
      deploymentConfig: { scriptId: ScriptApp.getScriptId(), versionNumber: ver.versionNumber, manifestFileName: 'appsscript', description: desc }
    });
    const rec = { t: Utilities.formatDate(new Date(), wTz_(), 'yyyy-MM-dd HH:mm'), from: WEB.VERSION, to: f.info.server,
                  build: f.info.build, version: ver.versionNumber, prev: prevVersion, by: u.email };
    wProps_().setProperty('W_UPD_LAST', JSON.stringify(rec));
    wLog_(u, '', [{ a1: '', field: 'עדכון גרסת האתר', oldV: 'גרסה ' + prevVersion, newV: 'גרסה ' + ver.versionNumber + ' (' + f.info.server + ', ' + f.info.build + ')' }]);
    return { ok: true, version: ver.versionNumber, prev: prevVersion, info: f.info };
  } finally {
    lock.releaseLock();
  }
}

/** חזרה לגרסה שהייתה פרוסה לפני העדכון האחרון. */
function apiUpdateRollback() {
  const u = wNeedAdmin_();
  let last = null;
  try { last = JSON.parse(wProps_().getProperty('W_UPD_LAST') || 'null'); } catch (err) {}
  if (!last || !last.prev) throw new Error('אין עדכון קודם לחזור ממנו.');
  const dep = wWebDeployment_();
  wGasApi_('put', '/deployments/' + dep.deploymentId, {
    deploymentConfig: { scriptId: ScriptApp.getScriptId(), versionNumber: last.prev, manifestFileName: 'appsscript',
                        description: 'חזרה לגרסה ' + last.prev + ' על ידי ' + u.email }
  });
  wLog_(u, '', [{ a1: '', field: 'חזרה לגרסה קודמת', oldV: 'גרסה ' + last.version, newV: 'גרסה ' + last.prev }]);
  wProps_().setProperty('W_UPD_LAST', JSON.stringify(Object.assign({}, last, { rolledBack: true })));
  return { ok: true, version: last.prev };
}



/* ============================================================================
   מנה"דים: מיילים, התראה על ציון נמוך פעמיים ברצף, וסיכום שבועי אישי
   ----------------------------------------------------------------------------
   בקובץ השיוך יש שמות מנה"דים בלי מיילים. המנהל מזין את המיילים פעם
   אחת במסך הניהול (מאפיין המסמך W_MNEMAIL: שם -> מייל).
   ============================================================================ */

function wManhadMap_() { return wKvGet_('mn', 'W_MNEMAIL'); }

function apiManhadEmails() {
  wNeedAdmin_();
  const map = wManhadMap_();
  const count = {};
  wRoster_().forEach(function (r) { if (r.mn && !r.sus && !r.gone) count[r.mn] = (count[r.mn] || 0) + 1; });
  return Object.keys(count).sort(function (a, b) { return a.localeCompare(b, 'he'); }).map(function (n) {
    return { name: n, email: map[n] || '', n: count[n] };
  });
}

function apiManhadEmailsSave(list) {
  wNeedAdmin_();
  const map = {};
  (list || []).forEach(function (x) {
    const n = wS_(x && x.name), e = wS_(x && x.email).toLowerCase();
    if (!n || !e) return;
    if (!wEmailOk_(e)) throw new Error('המייל של ' + n + ' לא תקין: ' + e);
    map[n] = e;
  });
  wWrite_(function () { wKvPut_('mn', 'W_MNEMAIL', map, true); });
  return apiManhadEmails();
}

/** המנה"ד של מש"קית, לפי קובץ השיוך. */
function wManhadOf_(name) {
  const r = wRoster_().filter(function (x) { return x.n === name && x.mn && !x.sus; })[0];
  return r ? r.mn : '';
}

/**
 * תצפית שהסתיימה עם ציון נמוך, כשגם התצפית הקודמת על אותה מש"קית הייתה
 * נמוכה: מייל מיד למנהל בלבד. המנה"ד רואה את זה בסיכום השבועי. נשלח פעם אחת לכל תצפית.
 */
function wLowTwiceAlert_(o) {
  if (!o || !o.dn || o.s === null || o.s >= CFG.LOW_SCORE || !o.d) return false;
  const prev = wObs_().filter(function (x) {
    return x.m === o.m && x.dn && x.d && x.r !== o.r && x.s !== null && (x.d < o.d || (x.d === o.d && x.r < o.r));
  }).sort(function (a, b) { return a.d < b.d ? 1 : (a.d > b.d ? -1 : b.r - a.r); })[0];
  if (!prev || prev.s >= CFG.LOW_SCORE) return false;

  const key = o.r + '|' + o.m + '|' + o.d;
  let sent = [];
  try { sent = JSON.parse(wProps_().getProperty('W_LOW2') || '[]'); } catch (err) {}
  if (sent.indexOf(key) !== -1) return false;

  const mn = wManhadOf_(o.m);
  const to = WEB.ADMINS;
  if (!to.length || MailApp.getRemainingDailyQuota() < 1) return false;

  const tz = wTz_(), url = wSiteUrl_();
  const d = function (iso) { return Utilities.formatDate(wDate_(iso, tz), tz, 'dd/MM/yyyy'); };
  wMail_({
    to: to.join(','), name: WEB.TITLE,
    subject: 'התראה: ציון נמוך פעמיים ברצף — ' + o.m,
    htmlBody: '<div dir="rtl" style="font-family:Arial,sans-serif;font-size:14px;color:#17252F;line-height:1.6">' +
      '<b>' + wEsc_(o.m) + '</b> קיבלה ציון מתחת ל-' + CFG.LOW_SCORE + ' בשתי תצפיות רצופות:<ul>' +
      '<li>' + d(prev.d) + ' — ' + prev.s + (prev.ob ? ' (' + wEsc_(prev.ob) + ')' : '') + '</li>' +
      '<li>' + d(o.d) + ' — ' + o.s + (o.ob ? ' (' + wEsc_(o.ob) + ')' : '') + '</li></ul>' +
      (mn ? 'מנה"ד: ' + wEsc_(mn) + '<br>' : '') +
      'מומלץ לתאם שיחת משוב ותצפית מלווה בקרוב.<br><br>' +
      (url ? '<a href="' + wEsc_(url) + '" style="color:#1C5CAB">לאתר ניטור התצפיות</a>' : '') + '</div>'
  });
  sent.push(key);
  if (sent.length > 80) sent = sent.slice(-80);     // מאפיין מוגבל ל-9KB
  try { wProps_().setProperty('W_LOW2', JSON.stringify(sent)); } catch (err) { wErr_('התראה על ציון נמוך', err); }
  return true;
}




/* ============================================================================
   ספריית שיטות מוצלחות
   ----------------------------------------------------------------------------
   נקודות לשימור בולטות מתצפיות נאספות לגיליון "שיטות מוצלחות", כדי
   ללמוד מהן ולשתף. כל משתמש מוסיף; רק מנהל מוחק.
   ============================================================================ */

const W_BEST = { SHEET: 'שיטות מוצלחות',
  HEAD: ['נוסף', 'מש"קית', 'תאריך התצפית', 'קריטריון', 'השיטה', 'נוסף על ידי', 'שורת התצפית'] };

function wBestSheet_(create) {
  const ss = SpreadsheetApp.getActive();
  let sh = ss.getSheetByName(W_BEST.SHEET);
  if (!sh && create) {
    sh = ss.insertSheet(W_BEST.SHEET);
    sh.getRange(1, 1, 1, W_BEST.HEAD.length).setValues([W_BEST.HEAD]);
    try { sh.setRightToLeft(true); sh.setFrozenRows(1); sh.getRange(1, 1, 1, W_BEST.HEAD.length).setFontWeight('bold'); } catch (err) {}
  }
  return sh;
}

function apiBestList() {
  const u = wNeed_();
  // הספרייה משותפת. מי שלא רואה את התצפית מקבל את השיטה בלי שם ובלי קישור
  let can = null;
  if (!u.seesAll) {
    const mine = wMineSet_(u, wRoster_());
    can = {};
    wObs_().forEach(function (o) { if (wCanSee_(u, o, mine)) can[o.r + '|' + o.m] = true; });
  }
  const sh = wBestSheet_(false);
  if (!sh || sh.getLastRow() < 2) return [];
  const tz = wTz_();
  return sh.getRange(2, 1, sh.getLastRow() - 1, W_BEST.HEAD.length).getValues()
    .map(function (r, i) {
      return { id: i + 2, at: wIso_(r[0], tz), m: wS_(r[1]), d: wIso_(r[2], tz), c: wS_(r[3]), t: wS_(r[4]),
               by: wS_(r[5]), r: Number(r[6]) || null };
    })
    .filter(function (x) { return x.t; })
    .map(function (x) {
      if (can && !can[x.r + '|' + x.m]) { x.m = ''; x.d = ''; x.by = ''; x.r = null; }
      return x;
    })
    .reverse();
}

function apiBestAdd(row, fp, text, crit) {
  const u = wNeed_();
  if (!u.canWrite) throw new Error('אין לך הרשאה להוסיף.');
  const t = wS_(text);
  if (t.length < 10) throw new Error('תאר את השיטה במשפט או שניים.');
  if (t.length > 600) throw new Error('הטקסט ארוך מדי (עד 600 תווים).');
  const c = wS_(crit);
  const sh0 = wSheet_(), C = wCols_(sh0), tz = wTz_();
  const n = Number(row);
  const o = wRowToObs_(wReadRow_(sh0, C, n), C, n, tz);
  if (!o) throw new Error('התצפית לא נמצאה.');
  if (!wCanSee_(u, o, wMineSet_(u, wRoster_()))) throw new Error('אין לך הרשאה לתצפית הזו.');
  wCheckFp_(o, fp);
  if (c && !C.crit.some(function (x) { return x.label === c; })) throw new Error('קריטריון לא מוכר.');
  const lock = LockService.getDocumentLock();
  if (!lock.tryLock(25000)) throw new Error('המערכת עסוקה כרגע. נסה שוב בעוד רגע.');
  try {
    const sh = wBestSheet_(true);
    const exists = sh.getLastRow() >= 2 && sh.getRange(2, 1, sh.getLastRow() - 1, W_BEST.HEAD.length).getValues()
      .some(function (r) { return Number(r[6]) === n && wS_(r[4]) === t; });
    if (exists) throw new Error('השיטה הזו כבר בספרייה.');
    sh.appendRow([new Date(), wText_(o.m), o.d ? wDate_(o.d, tz) : '', c, wText_(t), wWho_(u), n]);
    SpreadsheetApp.flush();
  } finally {
    lock.releaseLock();
  }
  return apiBestList();
}

function apiBestDelete(id, text) {
  wNeedAdmin_();
  return wWrite_(function () {
    const sh = wBestSheet_(false);
    const n = Number(id);
    if (!sh || !(n >= 2) || n > sh.getLastRow()) throw new Error('הרשומה לא נמצאה.');
    // השורות זזות אחרי כל מחיקה: מוודאים שזו אותה שיטה
    if (text !== undefined && text !== null && wS_(sh.getRange(n, 5).getValue()) !== wS_(text)) throw new Error('הספרייה התעדכנה בינתיים. רענן ונסה שוב.');
    sh.deleteRow(n);
    return apiBestList();
  });
}



/* ============================================================================
   תיק אישי למש"קית: כל התצפיות עליה עם המשוב המילולי, היעדים והמעקב,
   בקריאה אחת (במקום קריאה לכל תצפית).
   ============================================================================ */
function apiPersonFile(name) {
  const u = wNeed_();
  const n = wS_(name);
  if (!n) throw new Error('חסר שם מש"קית.');
  const sh = wSheet_(), C = wCols_(sh), tz = wTz_();
  const mine = wMineSet_(u, wRoster_());
  const rows = wObs_().filter(function (o) { return o.m === n && wCanSee_(u, o, mine); });
  if (!rows.length) return { name: n, items: [] };
  const first = Math.min.apply(null, rows.map(function (o) { return o.r; }));
  const last = Math.max.apply(null, rows.map(function (o) { return o.r; }));
  const vals = sh.getRange(first, 1, last - first + 1, C.width).getValues();
  const items = rows.map(function (o) {
    const r = vals[o.r - first];
    const cur = wRowToObs_(r, C, o.r, tz);
    if (!cur || cur.m !== n) return null;
    const x = wDetail_(r, C, cur);
    return { r: cur.r, d: cur.d, ob: cur.ob, s: cur.s, sm: cur.sm, c: cur.c, dn: cur.dn, fo: cur.fo, fd: cur.fd,
             keep: x.keep, improve: x.improve, goals: x.goals, followNote: x.followNote };
  }).filter(Boolean).sort(function (a, b) { return a.d < b.d ? -1 : (a.d > b.d ? 1 : a.r - b.r); });
  return { name: n, items: items };
}


/* ===================== שיחת משוב: יעדים + סימון שהועבר ===================== */
function apiSaveTalk(row, fp, goals, mark) {
  const u = wNeed_();
  return wWrite_(function () {
    const n = Number(row);
    const sh = wSheet_();
    const C = wCols_(sh);
    const tz = wTz_();
    const r = wReadRow_(sh, C, n);
    const o = wRowToObs_(r, C, n, tz);
    if (!o) throw new Error('התצפית לא נמצאה.');
    wCheckFp_(o, fp);
    const mine = wMineSet_(u, wRoster_());
    const allowed = wCanEdit_(u, o) || (u.canWrite && wCanSee_(u, o, mine));
    if (!allowed) throw new Error('אין לך הרשאה לעדכן את התצפית הזו.');
    const g = wS_(goals).slice(0, 2000);
    let fb = o.fb, fd = o.fd;
    wEnsureSiteCols_(sh, C);
    const C2 = wCols_(sh);
    const log = [];
    const old = C2.F.goals >= 0 ? wS_(sh.getRange(n, C2.F.goals + 1).getValue()) : '';
    if (C2.F.goals >= 0 && old !== g) {
      sh.getRange(n, C2.F.goals + 1).setValue(wText_(g));
      log.push({ a1: colLetter_(C2.F.goals) + n, field: 'יעדים למש"קית', oldV: old, newV: g });
    }
    if (mark === true && o.fb !== 'כן' && C2.F.feedback >= 0) {
      fb = 'כן';
      sh.getRange(n, C2.F.feedback + 1).setValue(fb);
      log.push({ a1: colLetter_(C2.F.feedback) + n, field: 'הועבר משוב', oldV: o.fb, newV: fb });
      if (!o.fd && C2.F.fbDate >= 0) {
        fd = Utilities.formatDate(new Date(), tz, 'yyyy-MM-dd');
        sh.getRange(n, C2.F.fbDate + 1).setValue(wDate_(fd, tz));
        log.push({ a1: colLetter_(C2.F.fbDate) + n, field: 'תאריך שיחת משוב', oldV: '', newV: fd });
      }
    }
    SpreadsheetApp.flush();
    if (log.length) { wLog_(u, n, log); wObsChanged_(function (list) { list.forEach(function (x) { if (x.r === n) { x.fb = fb; if (fd) x.fd = fd; } }); return list; }); }
    return { ok: true, row: n, goals: g, fb: fb, fd: fd, stamp: wStampAll_() };
  });
}


/* ===================== סטטיסטיקת שימוש =====================
   כל כניסה לאתר נספרת: ליום, למשתמש ולסוג מכשיר. נשמר במאפייני המסמך
   (W_USE_yyyy-MM-dd), ונמחק אחרי 60 יום. בלי תוכן — רק מי ומתי. */
const W_USE_DAYS = 60;
function apiPing(dev) {
  const u = wUser_();
  if (!u.ok) return { ok: false };
  // בלי נעילה: ספירה היא סטטיסטיקה, ואסור לה לעכב שמירה של תצפית.
  // במקרה נדיר של שתי כניסות באותו רגע אחת עלולה לא להיספר.
  {
    const p = wProps_(), tz = wTz_();
    const day = Utilities.formatDate(new Date(), tz, 'yyyy-MM-dd');
    const key = 'W_USE_' + day;
    let rec = null;
    try { rec = JSON.parse(p.getProperty(key) || 'null'); } catch (err) {}
    const fresh = !rec;
    rec = rec || { n: 0, u: {}, m: 0, w: 0 };
    const e = u.email || '?';
    rec.n++; rec.u[e] = (rec.u[e] || 0) + 1;
    if (dev === 'm') rec.m++; else rec.w++;
    p.setProperty(key, JSON.stringify(rec));
    if (fresh) {
      const cut = Utilities.formatDate(new Date(Date.now() - W_USE_DAYS * 86400000), tz, 'yyyy-MM-dd');
      p.getKeys().forEach(function (k) { if (k.indexOf('W_USE_') === 0 && k.slice(6) < cut) p.deleteProperty(k); });
    }
  }
  return { ok: true };
}
function apiUsage() {
  wNeedAdmin_();
  const p = wProps_();
  const days = p.getKeys().filter(function (k) { return k.indexOf('W_USE_') === 0; }).sort().map(function (k) {
    let r = {};
    try { r = JSON.parse(p.getProperty(k) || '{}') || {}; } catch (err) {}
    return { d: k.slice(6), n: r.n || 0, m: r.m || 0, w: r.w || 0, u: r.u || {} };
  });
  return { ok: true, days: days };
}


/* ===================== ניהול רשימות (גיליון "נתונים") =====================
   השיפטים, השיעורים של כל שיפט, תפקידי המתצפתים, המתצפתים בכל תפקיד והמחזורים.
   כל רשימה היא עמודה בגיליון "נתונים" לפי הכותרת שלה. שיפט חדש או תפקיד חדש
   מקבלים גם עמודה משלהם (לשיעורים / למתצפתים). */
function apiListEdit(kind, key, op, value) {
  wNeedAdmin_();
  const v = wS_(value);
  if (!v) throw new Error('הערך ריק.');
  if (v.length > 120) throw new Error('הערך ארוך מדי.');
  if (op !== 'add' && op !== 'del') throw new Error('פעולה לא מוכרת.');
  const TITLES = { shifts: 'שם השיפט', roles: 'תפקיד מתצפת', machzorim: 'מחזור' };
  let title = TITLES[kind];
  if (kind === 'lessons' || kind === 'observers') title = wS_(key);
  if (!title) throw new Error('רשימה לא מוכרת.');
  const sh = SpreadsheetApp.getActive().getSheetByName(CFG.DATA_SHEET);
  if (!sh) throw new Error('לא נמצא הגיליון "' + CFG.DATA_SHEET + '".');
  const lock = LockService.getDocumentLock();
  if (!lock.tryLock(25000)) throw new Error('המערכת עסוקה כרגע. נסה שוב בעוד רגע.');
  try {
    const lastCol = sh.getLastColumn();
    const hdr = sh.getRange(1, 1, 1, lastCol).getValues()[0].map(function (x) { return wS_(x); });
    const norm = function (s) { return wNorm_(s).replace(/\s/g, ''); };
    const find = function (t) {
      let i = hdr.indexOf(t);
      if (i < 0 && kind === 'observers') { for (let j = 0; j < hdr.length; j++) if (hdr[j] && norm(hdr[j]) === norm(t)) return j; }
      return i;
    };
    const addCol = function (t) {
      if (find(t) >= 0) return;
      let at = hdr.length;
      while (at > 0 && !hdr[at - 1]) at--;
      if (at + 1 > sh.getMaxColumns()) sh.insertColumnsAfter(sh.getMaxColumns(), 1);
      sh.getRange(1, at + 1).setValue(t);
      hdr[at] = t;
    };
    let ci = find(title);
    if (ci < 0) {
      if (kind === 'lessons' || kind === 'observers') { addCol(title); ci = find(title); }
      else throw new Error('לא נמצאה בגיליון עמודה בשם "' + title + '".');
    }
    const last = Math.max(sh.getLastRow(), 1);
    const raw = last > 1 ? sh.getRange(2, ci + 1, last - 1, 1).getValues().map(function (r) { return wS_(r[0]); }).filter(function (x) { return x; }) : [];
    let list;
    if (op === 'add') {
      if (raw.indexOf(v) >= 0) throw new Error('"' + v + '" כבר ברשימה.');
      list = raw.concat([v]);
      if (kind === 'shifts' || kind === 'roles') addCol(v);
    } else {
      if (raw.indexOf(v) < 0) throw new Error('"' + v + '" לא נמצא ברשימה.');
      list = raw.filter(function (x) { return x !== v; });
    }
    const rows = Math.max(raw.length, list.length);
    if (rows + 1 > sh.getMaxRows()) sh.insertRowsAfter(sh.getMaxRows(), rows + 1 - sh.getMaxRows());
    if (rows) {
      const out = [];
      for (let i = 0; i < rows; i++) out.push([i < list.length ? list[i] : '']);
      sh.getRange(2, ci + 1, rows, 1).setValues(out);
    }
    SpreadsheetApp.flush();
    wBump_();
  } finally {
    lock.releaseLock();
  }
  return { ok: true, lists: wLists_() };
}


/* ===================== מצגת חודשית מנתוני האתר =====================
   נבנית ישירות מהתצפיות (לא מגיליון הדשבורד): כותרת, מדדים מול החודש הקודם,
   ממוצע לכל קריטריון, רשויות בולטות, מגמת חצי שנה וציונים נמוכים החודש.
   הגרפים הם צורות של Slides — אפשר לערוך אותם במצגת. */
function apiMonthDeck(month) {
  wNeedAdmin_();
  const tz = wTz_();
  const C = wCols_(wSheet_());
  const low = CFG.LOW_SCORE;
  const all = wObs_().filter(function (o) { return o.m && o.d; });
  const mk = (month && /^\d{4}-\d{2}$/.test(month)) ? month : Utilities.formatDate(new Date(), tz, 'yyyy-MM');
  const prevKey = function (k) { const y = +k.slice(0, 4), m = +k.slice(5, 7); return m === 1 ? (y - 1) + '-12' : y + '-' + ('0' + (m - 1)).slice(-2); };
  const pk = prevKey(mk);
  const inM = function (k) { return all.filter(function (o) { return o.d.slice(0, 7) === k; }); };
  const cur = inM(mk), prev = inM(pk);
  if (!cur.length) throw new Error('אין תצפיות בחודש הזה.');
  const MONTHS = ['ינואר', 'פברואר', 'מרץ', 'אפריל', 'מאי', 'יוני', 'יולי', 'אוגוסט', 'ספטמבר', 'אוקטובר', 'נובמבר', 'דצמבר'];
  const lbl = function (k) { return MONTHS[+k.slice(5, 7) - 1] + ' ' + k.slice(0, 4); };
  const agg = function (l) {
    const sc = l.filter(function (o) { return o.s !== null && o.s !== undefined; });
    const ca = C.crit.map(function (x, i) {
      const v = l.map(function (o) { return o.c[i]; }).filter(function (x) { return typeof x === 'number'; });
      return v.length ? v.reduce(function (a, b) { return a + b; }, 0) / v.length : null;
    });
    const ms = {}; l.forEach(function (o) { ms[o.m] = 1; });
    return { n: l.length, mash: Object.keys(ms).length, avg: sc.length ? sc.reduce(function (a, o) { return a + o.s; }, 0) / sc.length : null,
             low: sc.filter(function (o) { return o.s < low; }).length, cnt: sc.length, fb: l.filter(function (o) { return o.fb === 'כן'; }).length, ca: ca };
  };
  const a = agg(cur), b = agg(prev);
  const r1 = function (x) { return x === null ? '—' : String(Math.round(x * 10) / 10); };
  const dl = function (x, y) { if (x === null || y === null) return ''; const d = Math.round((x - y) * 10) / 10; return (d > 0 ? '+' : '') + d + ' מהחודש הקודם'; };

  const GREEN = '#6C9066', CYAN = '#00AEEF', INK = '#17252F', GREY = '#5F6C78', WASH = '#EEF4EC', RED = '#D03B3B';
  const pres = SlidesApp.create('ניטור תצפיות — ' + lbl(mk));
  try { pres.getSlides()[0].remove(); } catch (err) {}
  const W = 720, H = 405;
  const box = function (s, text, x, y, w, h, size, color, bold) {
    const t = s.insertTextBox(String(text), x, y, w, h);
    const st = t.getText().getTextStyle();
    st.setFontSize(size || 14); st.setForegroundColor(color || INK); st.setBold(!!bold); st.setFontFamily('Heebo');
    try { t.getText().getParagraphStyle().setParagraphAlignment(SlidesApp.ParagraphAlignment.END); } catch (err) {}
    return t;
  };
  const rect = function (s, x, y, w, h, color) {
    const r = s.insertShape(SlidesApp.ShapeType.RECTANGLE, x, y, Math.max(1, w), h);
    r.getFill().setSolidFill(color); r.getBorder().setTransparent();
    return r;
  };
  const slide = function (title) {
    const s = pres.appendSlide(SlidesApp.PredefinedLayout.BLANK);
    rect(s, 0, 0, W, 6, GREEN);
    if (title) box(s, title, 30, 18, W - 60, 40, 24, INK, true);
    box(s, 'ניטור תצפיות · תוכנית גשרים · ' + lbl(mk), 30, H - 30, W - 60, 20, 9, GREY);
    return s;
  };
  const bars = function (s, items, max, x0, y0, w, rowH, fmt) {
    items.forEach(function (it, i) {
      const y = y0 + i * rowH;
      box(s, it.l, x0 + w * 0.62, y, w * 0.38, rowH - 4, 12, INK);
      rect(s, x0 + w * 0.12, y + 6, w * 0.48, rowH - 16, '#ECF0EF');
      if (it.v !== null) rect(s, x0 + w * 0.12 + w * 0.48 * (1 - Math.min(1, it.v / max)), y + 6, w * 0.48 * Math.min(1, it.v / max), rowH - 16, it.c || CYAN);
      box(s, it.v === null ? '—' : fmt(it.v), x0, y, w * 0.11, rowH - 4, 12, INK, true);
    });
  };

  // 1. שער
  let s = pres.appendSlide(SlidesApp.PredefinedLayout.BLANK);
  rect(s, 0, 0, W, H, WASH);
  rect(s, W - 230, 150, 200, 4, CYAN);
  box(s, 'ניטור תצפיות', 30, 90, W - 60, 60, 40, INK, true);
  box(s, 'תמונת מצב — ' + lbl(mk), 30, 165, W - 60, 40, 22, GREEN, true);
  box(s, 'תוכנית גשרים · הופק ' + Utilities.formatDate(new Date(), tz, 'dd/MM/yyyy'), 30, 215, W - 60, 24, 12, GREY);

  // 2. מדדים
  s = slide('החודש במספרים');
  const kp = [
    ['תצפיות', String(a.n), prev.length ? (a.n - b.n >= 0 ? '+' : '') + (a.n - b.n) + ' מהחודש הקודם' : ''],
    ['מש"קיות שנצפו', String(a.mash), ''],
    ['ממוצע ציונים', r1(a.avg), dl(a.avg, b.avg)],
    ['ציונים מתחת ל-' + low, String(a.low), a.cnt ? Math.round(a.low / a.cnt * 100) + '% מהתצפיות' : ''],
    ['משוב הועבר', a.n ? Math.round(a.fb / a.n * 100) + '%' : '—', '']
  ];
  kp.forEach(function (k, i) {
    const x = W - 30 - (i + 1) * 132;
    rect(s, x, 90, 124, 150, '#F6F8F7');
    box(s, k[0], x + 6, 100, 112, 24, 12, GREY);
    box(s, k[1], x + 6, 128, 112, 50, 34, INK, true);
    box(s, k[2], x + 6, 190, 112, 40, 10, GREY);
  });

  // 3. קריטריונים
  s = slide('ממוצע לכל קריטריון (1–5)');
  bars(s, C.crit.map(function (c, i) { return { l: c.label, v: a.ca[i], c: GREEN }; }), 5, 30, 80, W - 60, 44, function (v) { return (Math.round(v * 100) / 100).toFixed(2); });

  // 4. רשויות
  const byRa = {};
  cur.forEach(function (o) { if (o.ra && o.s !== null && o.s !== undefined) (byRa[o.ra] = byRa[o.ra] || []).push(o.s); });
  const ras = Object.keys(byRa).filter(function (k) { return byRa[k].length >= 2; })
    .map(function (k) { return { l: k + ' (' + byRa[k].length + ')', v: byRa[k].reduce(function (x, y) { return x + y; }, 0) / byRa[k].length }; })
    .sort(function (x, y) { return y.v - x.v; });
  if (ras.length) {
    s = slide('רשויות — הגבוהות והנמוכות החודש');
    const top = ras.slice(0, 5), bot = ras.length > 5 ? ras.slice(-Math.min(5, ras.length - 5)).reverse() : [];
    box(s, 'הגבוהות', W / 2 + 10, 64, W / 2 - 40, 20, 12, GREEN, true);
    bars(s, top.map(function (x) { return { l: x.l, v: x.v, c: GREEN }; }), 100, W / 2 + 10, 88, W / 2 - 40, 40, r1);
    if (bot.length) {
      box(s, 'הנמוכות', 30, 64, W / 2 - 40, 20, 12, RED, true);
      bars(s, bot.map(function (x) { return { l: x.l, v: x.v, c: x.v < low ? RED : '#EC835A' }; }), 100, 30, 88, W / 2 - 40, 40, r1);
    }
  }

  // 5. מגמה — שישה חודשים
  const keys = [mk]; for (let i = 0; i < 5; i++) keys.unshift(prevKey(keys[0]));
  const tr = keys.map(function (k) { const g = agg(inM(k)); return { k: k, v: g.avg, n: g.n }; }).filter(function (x) { return x.n; });
  if (tr.length >= 2) {
    s = slide('מגמת הממוצע — חצי שנה');
    const lo = 40, hi = 100, gx = 60, gy = 80, gw = W - 120, gh = 230, bw = gw / tr.length;
    rect(s, gx, gy + gh * (1 - (low - lo) / (hi - lo)), gw, 1.5, RED);
    box(s, 'סף ' + low, gx - 50, gy + gh * (1 - (low - lo) / (hi - lo)) - 10, 46, 18, 9, RED);
    tr.forEach(function (t, i) {
      const x = gx + gw - (i + 1) * bw + bw * 0.2, v = t.v === null ? lo : Math.max(lo, t.v), h = gh * (v - lo) / (hi - lo);
      rect(s, x, gy + gh - h, bw * 0.6, h, t.k === mk ? CYAN : '#9FD4E9');
      box(s, r1(t.v), x - 6, gy + gh - h - 22, bw * 0.6 + 12, 20, 11, INK, true);
      box(s, lbl(t.k) + ' · ' + t.n, x - 14, gy + gh + 6, bw * 0.6 + 28, 30, 9, GREY);
    });
  }

  // 6. ציונים נמוכים
  const lows = cur.filter(function (o) { return o.s !== null && o.s !== undefined && o.s < low; }).sort(function (x, y) { return x.s - y.s; });
  s = slide('ציונים נמוכים החודש');
  if (!lows.length) box(s, 'אין החודש ציונים מתחת ל-' + low + '.', 30, 90, W - 60, 30, 16, GREEN, true);
  else {
    box(s, lows.length + ' תצפיות מתחת ל-' + low + '. כדאי לוודא שלכל אחת נקבעו שיחת משוב ותצפית חוזרת.', 30, 64, W - 60, 24, 12, GREY);
    lows.slice(0, 8).forEach(function (o, i) {
      const y = 96 + i * 32;
      rect(s, 30, y, W - 60, 28, i % 2 ? '#FFFFFF' : '#F6F8F7');
      box(s, o.m + ' · ' + (o.ra || '') + (o.sc ? ', ' + o.sc : ''), 200, y + 2, W - 240, 24, 12, INK);
      box(s, String(o.s), 40, y + 2, 60, 24, 12, RED, true);
      box(s, o.fb === 'כן' ? 'משוב הועבר' : 'משוב לא סומן', 100, y + 2, 100, 24, 10, GREY);
    });
  }

  pres.saveAndClose();
  const id = pres.getId();
  try {
    const parent = DriveApp.getFileById(SpreadsheetApp.getActive().getId()).getParents();
    if (parent.hasNext()) DriveApp.getFileById(id).moveTo(parent.next());
  } catch (err) {}
  return { ok: true, url: pres.getUrl(), slides: pres.getSlides().length, month: mk };
}


/* ===================== מי עורך תצפיות =====================
   ברירת מחדל: כל "משתמש" עורך רק תצפיות שהוא הזין. המנהל יכול לפתוח עריכה לכולם. */
function wEditAll_() {
  try { return wProps_().getProperty('W_EDIT_ALL') === '1'; } catch (err) { return false; }
}
function apiEditAllSet(on) {
  wNeedAdmin_();
  wProps_().setProperty('W_EDIT_ALL', on === true ? '1' : '0');
  wBump_();
  return { ok: true, editAll: wEditAll_() };
}


/* ===================== תקלות והצעות =====================
   כל משתמש יכול לדווח על תקלה או להציע שיפור מהאתר. בנוסף, שגיאה לא צפויה
   בדפדפן או בשרת נרשמת אוטומטית ("שגיאה אוטומטית"). הכל בגיליון "תקלות והצעות".
   המנהל רואה ומטפל בלשונית "פניות", ומקבל מייל יומי כשיש חדשות. */
const W_REP = {
  SHEET: 'תקלות והצעות',
  HEAD: ['מתי', 'מי', 'סוג', 'מסך', 'תיאור', 'פרטים טכניים', 'מכשיר', 'גרסה', 'סטטוס', 'תגובת המנהל'],
  KINDS: ['תקלה', 'הצעה לשיפור', 'שגיאה אוטומטית'],
  STATUS: ['חדש', 'בטיפול', 'טופל', 'לא יטופל']
};
function wRepSheet_(create) {
  const ss = SpreadsheetApp.getActive();
  let sh = ss.getSheetByName(W_REP.SHEET);
  if (!sh && create) {
    sh = ss.insertSheet(W_REP.SHEET);
    sh.getRange(1, 1, 1, W_REP.HEAD.length).setValues([W_REP.HEAD]);
    try { sh.setFrozenRows(1); } catch (err) {}
  }
  return sh;
}
function apiReport(kind, text, view, tech, dev) {
  const u = wNeed_();
  const k = wS_(kind);
  if (W_REP.KINDS.indexOf(k) < 0) throw new Error('סוג פנייה לא מוכר.');
  const auto = k === 'שגיאה אוטומטית';
  const t = wS_(text).slice(0, 2000);
  if (!auto && t.length < 5) throw new Error('כתוב כמה מילים על מה קרה או מה כדאי לשפר.');
  // הגבלה: עד 10 פניות ו-20 שגיאות אוטומטיות לשעה לכל משתמש; שגיאה זהה נרשמת פעם בשעה
  const c = wCache_();
  const nk = 'W_REPN_' + (auto ? 'a_' : 'u_') + u.email;
  const n = Number(c.get(nk) || 0);
  if (n >= (auto ? 20 : 10)) { if (auto) return { ok: false }; throw new Error('נשלחו הרבה פניות בשעה האחרונה. נסה שוב מאוחר יותר.'); }
  if (auto) {
    let hsh = 5381; const src = u.email + '|' + t.slice(0, 300);
    for (let i = 0; i < src.length; i++) hsh = ((hsh * 33) ^ src.charCodeAt(i)) >>> 0;
    const dk = 'W_REPD_' + hsh;
    if (c.get(dk)) return { ok: false, dup: true };
    c.put(dk, '1', 3600);
  }
  c.put(nk, String(n + 1), 3600);
  const lock = LockService.getDocumentLock();
  if (!lock.tryLock(auto ? 5000 : 20000)) { if (auto) return { ok: false }; throw new Error('המערכת עסוקה כרגע. נסה שוב בעוד רגע.'); }
  try {
    const sh = wRepSheet_(true);
    sh.appendRow([new Date(), wWho_(u), k, wText_(wS_(view).slice(0, 60)), wText_(t), wText_(wS_(tech).slice(0, 1500)),
                  wText_(wS_(dev).slice(0, 200)), wText_(WEB.VERSION), 'חדש', '']);
    SpreadsheetApp.flush();
  } finally {
    lock.releaseLock();
  }
  return { ok: true };
}
function apiReports() {
  wNeedAdmin_();
  const sh = wRepSheet_(false);
  if (!sh || sh.getLastRow() < 2) return { ok: true, items: [] };
  const tz = wTz_();
  const vals = sh.getRange(2, 1, sh.getLastRow() - 1, W_REP.HEAD.length).getValues();
  const items = vals.map(function (r, i) {
    const when = r[0] instanceof Date ? Utilities.formatDate(r[0], tz, 'yyyy-MM-dd HH:mm') : wS_(r[0]);
    return { row: i + 2, t: when, who: wS_(r[1]), kind: wS_(r[2]), view: wS_(r[3]), text: wS_(r[4]), tech: wS_(r[5]),
             dev: wS_(r[6]), ver: wS_(r[7]), st: wS_(r[8]) || 'חדש', note: wS_(r[9]) };
  }).filter(function (x) { return x.kind; }).reverse().slice(0, 500);
  return { ok: true, items: items, statuses: W_REP.STATUS };
}
function apiReportSet(row, st, note) {
  wNeedAdmin_();
  const n = Number(row);
  const s = wS_(st);
  if (W_REP.STATUS.indexOf(s) < 0) throw new Error('סטטוס לא מוכר.');
  return wWrite_(function () {
    const sh = wRepSheet_(false);
    if (!sh || !(n >= 2) || n > sh.getLastRow()) throw new Error('הפנייה לא נמצאה.');
    sh.getRange(n, 9).setValue(s);
    if (note !== undefined && note !== null) sh.getRange(n, 10).setValue(wText_(wS_(note).slice(0, 1000)));
    SpreadsheetApp.flush();
    return apiReports();
  });
}
/* מייל יומי למנהל — רק אם נוספו פניות ב-24 השעות האחרונות */
function wReportsDigest_() {
  const sh = wRepSheet_(false);
  if (!sh || sh.getLastRow() < 2) return 0;
  const since = Date.now() - 86400000;
  const rows = sh.getRange(2, 1, sh.getLastRow() - 1, W_REP.HEAD.length).getValues()
    .filter(function (r) { return r[0] instanceof Date && r[0].getTime() >= since; });
  if (!rows.length || MailApp.getRemainingDailyQuota() < 1) return 0;
  const by = {};
  rows.forEach(function (r) { by[r[2]] = (by[r[2]] || 0) + 1; });
  const url = wSiteUrl_();
  const li = rows.slice(-15).reverse().map(function (r) {
    return '<li><b>' + wEsc_(r[2]) + '</b> · ' + wEsc_(r[1]) + (r[3] ? ' · ' + wEsc_(r[3]) : '') + '<br>' + wEsc_(wS_(r[4]).slice(0, 300)) + '</li>';
  }).join('');
  wMail_({
    to: WEB.ADMINS.join(','), name: WEB.TITLE,
    subject: 'פניות חדשות באתר: ' + Object.keys(by).map(function (k) { return by[k] + ' ' + k; }).join(', '),
    htmlBody: '<div dir="rtl" style="font-family:Arial,sans-serif;font-size:14px;color:#17252F;line-height:1.6">' +
      'ב-24 השעות האחרונות נוספו ' + rows.length + ' פניות:<ul>' + li + '</ul>' +
      (url ? '<a href="' + wEsc_(url) + '" style="color:#1C5CAB">לטיפול באתר: ניהול ← פניות</a>' : '') + '</div>'
  });
  return rows.length;
}


/* ===================== דוגמאות לנקודות לשימור מתוך התצפיות =====================
   מה שמתצפתים כבר כתבו: הפירוט של כל קריטריון שקיבל 4 או 5, ונקודות לשימור
   מתצפיות עם ציון גבוה. בלי כפילויות, החדשות קודם. נשמר במטמון. */
function wKeepClean_(t) {
  t = wS_(t).replace(/^[\s•\-–*·]+/, '').replace(/\s+/g, ' ').trim();
  if (t.length < 12 || t.length > 220 || t === '-') return '';
  if (/^הערה על /.test(t)) return '';
  return t;
}
function wKeepExamples_(keep) {
  const sh = wSheet_(), C = wCols_(sh), tz = wTz_();
  const last = wLastUsed_(sh, C);
  const out = { crit: C.crit.map(function () { return []; }), general: [] };
  if (last < CFG.FIRST_ROW) return out;
  const vals = sh.getRange(CFG.FIRST_ROW, 1, last - CFG.FIRST_ROW + 1, C.width).getValues();
  const seen = {};
  const add = function (list, t, max) {
    const k = t.replace(/[^֐-׿a-zA-Z0-9]/g, '');
    if (!t || seen[k] || list.length >= max) return;
    seen[k] = 1; list.push(t);
  };
  const rows = [];
  for (let i = 0; i < vals.length; i++) {
    const o = wRowToObs_(vals[i], C, CFG.FIRST_ROW + i, tz);
    if (o && o.dn && (typeof keep !== 'function' || keep(o))) rows.push({ o: o, r: vals[i] });
  }
  rows.sort(function (a, b) { return (b.o.d || '') < (a.o.d || '') ? -1 : 1; });
  rows.forEach(function (x) {
    const d = wDetail_(x.r, C, x.o);
    C.crit.forEach(function (c, i) {
      if (typeof x.o.c[i] === 'number' && x.o.c[i] >= 4) add(out.crit[i], wKeepClean_(d.details[i]), 12);
    });
    if (x.o.s !== null && x.o.s >= 85) {
      wS_(d.keep).split(/\n|•|;|\. (?=[֐-׿])/).forEach(function (p) { add(out.general, wKeepClean_(p), 20); });
    }
  });
  return out;
}
function apiKeepExamples() {
  const u = wNeed_();
  const mine = u.seesAll ? null : wMineSet_(u, wRoster_());
  const ex = u.seesAll ? wCached_('KEEPEX', wKeepExamples_)
    : wKeepExamples_(function (o) { return wCanSee_(u, o, mine); });
  return { ok: true, crit: ex.crit, general: ex.general };
}


/* ===================== מתגברות נוספות וציטוטים מהשיעור =====================
   המתגברת הראשונה נשארת בעמודות הקיימות (מש"קית מתגברת / תפקוד / הערות).
   מתגברות נוספות: עמודת האתר "אתר: מתגברות נוספות", שורה לכל אחת: שם | תפקוד | הערה.
   ציטוטים: עמודת האתר "אתר: ציטוטים מהשיעור", שורה לכל ציטוט; ★ בתחילת שורה = ראוי להפצה. */
function wBoostsParse_(v) {
  return wS_(v).split(/\n+/).map(function (l) {
    const p = l.split('|').map(function (x) { return x.trim(); });
    return { n: p[0] || '', f: p[1] || '', note: p.slice(2).join(' | ') };
  }).filter(function (b) { return b.n; }).slice(0, 10);
}
function wBoostsText_(list) {
  if (!Array.isArray(list)) return '';
  return list.slice(0, 10).map(function (b) {
    const n = wS_(b && b.n).replace(/[|\n]/g, ' ').trim(), f = wS_(b && b.f).replace(/[|\n]/g, ' ').trim();
    const note = wS_(b && b.note).replace(/\n+/g, ' ').trim();
    if (!n) return '';
    if (f && WEB.BOOST_FN.indexOf(f) === -1) throw new Error('תפקוד מתגברת לא תקין: ' + f);
    return n + ' | ' + f + (note ? ' | ' + note : '');
  }).filter(Boolean).join('\n');
}
function wQuotesParse_(v) {
  return wS_(v).split(/\n+/).map(function (l) {
    l = l.trim();
    const star = l.charAt(0) === '★';
    return { t: (star ? l.slice(1) : l).trim(), s: star };
  }).filter(function (q) { return q.t; }).slice(0, 20);
}
function wQuotesText_(list) {
  if (!Array.isArray(list)) return '';
  return list.slice(0, 20).map(function (q) {
    const t = wS_(q && q.t).replace(/\n+/g, ' ').replace(/^★\s*/, '').trim().slice(0, 400);
    return t ? (q.s ? '★ ' : '') + t : '';
  }).filter(Boolean).join('\n');
}
