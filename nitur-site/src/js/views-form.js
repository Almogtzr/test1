/* ==========================================================================
   טופס התצפית
   ========================================================================== */
var FORM = null;
/* הטיוטה שבמכשיר שייכת למשתמש אחד. במחשב משותף, מי שנכנס אחריו לא רואה אותה
   ולא דורס אותה: המפתח כולל סימן של המייל. */
var DRAFT_BASE = 'obs_draft_v2', DRAFT_KEY = DRAFT_BASE;
function draftSig(e) {
  var n = 5381, i; e = String(e || '');
  for (i = 0; i < e.length; i++) n = ((n * 33) ^ e.charCodeAt(i)) >>> 0;
  return '_' + n.toString(36);
}
/* טיוטה מגרסה קודמת, בלי סימן: עוברת למי שהיה מחובר כאן קודם. נקרא גם לפני
   שמוחקים את הנתונים השמורים, כי רק בהם רשום מי זה היה. */
function draftMigrate(email) {
  var old = lsGet(DRAFT_BASE);
  if (!old) return;
  var last = lsGet('niturSnap'), who = (last && last.data && last.data.user && last.data.user.email) || email;
  if (!who) return;
  var k = DRAFT_BASE + draftSig(who);
  if (!lsGet(k)) lsSet(k, old);
  if (lsGet(k)) lsDel(DRAFT_BASE);
}
function draftOwner(email) {
  draftMigrate(email);
  DRAFT_KEY = DRAFT_BASE + draftSig(email);
  HERE_KEY = HERE_BASE + draftSig(email);
}

function formBlank() {
  var n = D.cfg.criteria.length, sc = [], de = [];
  for (var i = 0; i < n; i++) { sc.push(null); de.push(''); }
  return { mashakit: '', rashut: '', school: '', klass: '', shift: '', lesson: '', boost: '', boostFn: '', boostNote: '',
    role: '', observer: '', date: D.today, scores: sc, details: de, keep: '', improve: '', personal: '', feedback: '',
    follow: '', followNote: '', goals: '', fbDate: '', boosts: [], quotes: [] };
}
/* ---------- תפקידים ושמות ----------
   הרשימות נבנות ממה שהמערכת יודעת: העמודות בגיליון "נתונים", קובץ השיוך (מנה"דים
   ומפקדות), ומי שכבר צפו באותו תפקיד. לכן תפקיד או שם חדש מופיע לכולם אחרי שנשמר בתצפית. */
function cleanNames(list) {
  var seen = {};
  return list.filter(function (n) {
    var k = norm(n);
    if (!k || k === 'אין' || k === '-' || /^\d+$/.test(k) || k.indexOf(',') !== -1 || seen[k]) return false;
    return (seen[k] = true);
  });
}
function roleList() { return cleanNames((D.lists.roles || []).concat(D.obs.map(function (o) { return o.ro; }))); }
function roleNames(role) {
  if (!role) return [];
  var by = D.lists.observers || {}, k = norm(role), out = [];
  [by, D.lists.extra || {}].forEach(function (b) { Object.keys(b).forEach(function (r) { if (same(r, role)) out = out.concat(b[r]); }); });
  var f = k === 'מנהד אזורי' || k === 'מנהד' ? 'mn' : k === 'מפקדת' ? 'mf' : '';
  if (f) D.roster.forEach(function (r) { if (!r.sus && !r.g) out.push(r[f]); });
  D.obs.forEach(function (o) { if (same(o.ro, role)) out.push(o.ob); });
  return heSort(cleanNames(out));
}
function guessRole() {
  var saved = lsGet('my_role'), roles = roleList();
  if (saved && roles.indexOf(saved) !== -1) return saved;
  var mine = X.valid.filter(isMine)[0];
  if (mine && mine.ro) return mine.ro;
  var want = { 'מנה"ד': 'מנהד אזורי', 'מפקדת': 'מפקדת', 'מנה"ד מחוזי': 'מנה"ד מחוזי' }[D.user.role];
  return (want && roles.indexOf(want) !== -1) ? want : '';
}
function guessName() {
  if (D.user.name) return D.user.name;
  var saved = lsGet('my_name'); if (saved) return saved;
  var mine = D.user.email ? D.obs.filter(function (o) { return o.by === D.user.email && o.ob; })[0] : null;
  return mine ? mine.ob : '';
}
/* מזהה קבוע לתצפית, נוצר כשפותחים טופס ונשמר גם בטיוטה שבמכשיר. אם התשובה של השרת
   אבדה בדרך, השמירה הבאה עם אותו מזהה ממשיכה את אותה שורה ולא פותחת חדשה. */
function newId() {
  var a = [], out = 'f';
  try { a = Array.prototype.slice.call(crypto.getRandomValues(new Uint8Array(19))); } catch (e) { for (var i = 0; i < 19; i++) a.push(Math.floor(Math.random() * 256)); }
  a.forEach(function (x) { out += (x % 36).toString(36); });
  return out;
}
function savePayload(F, finish, force) {
  F.sent = true;
  if (FORM === F || !FORM) draftWrite(F);      // המזהה חייב להיות במכשיר לפני שהשמירה יוצאת
  return { id: F.id, oid: F.oid || null, row: F.row, fp: F.fp, v: F.v, finish: finish, force: force, f: F.f };
}
function formInit() {
  var key = ST.p.r ? 'r' + ST.p.r : 'new' + (ST.p.n || '');
  if (FORM && FORM.key === key) return;
  FORM = { key: key, id: newId(), row: null, fp: null, f: formBlank(), open: {}, miss: {}, dirty: false, loading: false, wasDone: false, saving: false };
  if (ST.p.r) {
    var o = X.byRow[ST.p.r];
    if (!o) { FORM.gone = true; return; }
    FORM.row = o.r; FORM.fp = fpOf(o); FORM.wasDone = o.dn;
    var f = FORM.f;
    f.mashakit = o.m; f.rashut = o.ra; f.school = o.sc; f.klass = o.k; f.shift = o.sh; f.lesson = o.le;
    f.boost = o.bo; f.boostFn = o.bf; f.role = o.ro; f.observer = o.ob; f.date = o.d || D.today; f.feedback = o.fb;
    f.follow = o.fo || ''; f.fbDate = o.fd || '';
    f.scores = o.c.slice();
    var fillTexts = function (x) {
      FORM.v = x.v || null; FORM.oid = x.oid || null;
      f.details = (x.details || []).map(function (t) { return t === '-' ? '' : t; });
      f.keep = x.keep || ''; f.improve = x.improve || '';
      f.personal = x.personal === '-' ? '' : (x.personal || ''); f.boostNote = x.boostNote || '';
      f.followNote = x.followNote || ''; f.goals = x.goals || '';
      f.boosts = (x.boosts || []).map(function (b) { return { n: b.n, f: b.f, note: b.note || '' }; });
      f.quotes = (x.quotes || []).map(function (q) { return { t: q.t, s: !!q.s }; });
      f.details.forEach(function (t, i) { if (t) FORM.open[i] = true; });
    };
    // שינויים מהמכשיר הזה שעוד לא הגיעו לשרת (למשל: הדף התרענן באמצע) — חוזרים לטופס
    var loc = draftLive();
    var restore = function () {
      if (loc && loc.dirty && (loc.row === o.r || (FORM.oid && loc.id === FORM.oid))) { var id = FORM.oid; draftApply(loc); FORM.oid = id; }
    };
    if (DETAIL[o.r] && !DETAIL[o.r].err) { fillTexts(DETAIL[o.r]); restore(); }
    else {
      FORM.loading = true;
      call('apiObservation', o.r, FORM.fp).then(function (full) {
        DETAIL[o.r] = full.x;
        if (FORM && FORM.key === key) { fillTexts(full.x); restore(); FORM.loading = false; if (ST.view === 'form') render(); }
      }).catch(function (e) { if (FORM && FORM.key === key) { FORM.loading = false; if (loc && loc.row === o.r && loc.dirty) { FORM.v = loc.v || null; restore(); } else FORM.loadErr = cleanErr(e); if (ST.view === 'form') render(); } });
    }
  } else {
    FORM.isNew = true;
    FORM.f.role = guessRole();
    FORM.f.observer = guessName();
    if (ST.p.n) formSetMash(ST.p.n, true);
    var d = draftLive();
    if (d && !d.row && ST.p.resume) draftApply(d);
    else if (d && !ST.p.n) FORM.offer = d;
  }
}
/* הטיוטה שבמכשיר — רק אם יש בה תוכן, ועדיין רלוונטית */
function draftHasContent(f) {
  if (!f) return false;
  // תפקיד, שם המתצפת ותאריך מתמלאים לבד — לא נחשבים תוכן
  if (['mashakit', 'rashut', 'school', 'klass', 'shift', 'lesson', 'boost', 'boostNote', 'keep', 'improve', 'personal', 'goals', 'feedback', 'followNote']
    .some(function (k) { return String(f[k] || '').trim(); })) return true;
  return (f.boosts || []).length > 0 || (f.scores || []).some(function (x) { return x !== null && x !== undefined; }) || (f.details || []).some(function (t) { return String(t || '').trim(); }) || (f.quotes || []).length > 0;
}
function draftLive() {
  var d = lsGet(DRAFT_KEY);
  if (!d || !draftHasContent(d.f)) return null;
  if (d.dirty === undefined) d.dirty = true;   // טיוטה מגרסה קודמת: נשמרה במכשיר רק כשהיו שינויים
  if (d.row) {
    var o = X && X.byRow[d.row];
    // לא מוחקים כאן כלום: ייתכן שהנתונים שעל המסך עוד ישנים (פתיחה מהירה מהמכשיר)
    if (!o || o.m !== d.f.mashakit) {           // הטיוטה בגיליון לא נמצאה
      if (!d.dirty) return null;
      d.row = null; d.fp = null; d.done = false;
    } else if (o.dn && !d.done) return null;   // הוגשה ממקום אחר
  }
  return d;
}
function draftApply(d) {
  var blank = formBlank();
  Object.keys(blank).forEach(function (k) { if (d.f[k] !== undefined) blank[k] = d.f[k]; });
  if (d.id) { FORM.id = d.id; FORM.sent = !!d.sent; FORM.oid = d.oid || FORM.oid || null; }
  FORM.f = blank; FORM.offer = null; FORM.dirty = true; FORM.restored = true;
  FORM.ver = (FORM.ver || 0) + 1; FORM.dirtyAt = Date.now();
  blank.details.forEach(function (t, i) { if (t) FORM.open[i] = true; });
  clearTimeout(_srvT); _srvT = setTimeout(function () { autoSave(); }, SAVE_IDLE);
}
/* מסך הבית: "יש לך תצפית באמצע" */
function resumeCardHtml() {
  if (!D.user.canWrite) return '';
  var d = draftLive(); if (!d) return '';
  var o = d.row && X.byRow[d.row];
  var when = new Date(d.t).toLocaleString('he-IL', { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' });
  return '<div class="resume" role="region" aria-label="תצפית שלא הסתיימה"><div class="x"><b>' + (d.done ? 'יש שינויים שלא נשמרו בתצפית' : 'יש לך תצפית באמצע') + '</b>' +
    '<span>' + esc(d.f.mashakit || 'עוד לא נבחרה מש"קית') + (o && !d.done ? ' · שמורה כטיוטה' : ' · שמורה במכשיר הזה') + ' · עודכנה ' + esc(when) + '</span></div>' +
    '<button type="button" class="btn pri" data-act="resumeDraft">' + ic('edit') + 'המשך מאיפה שעצרת</button></div>';
}
ACT.resumeDraft = function () {
  if (_leaveP) { _leaveP.then(function () { ACT.resumeDraft(); }); return; }
  var d = draftLive(); if (!d) return render();
  if (d.row && X.byRow[d.row]) go('form', { r: d.row });
  else go('form', { resume: 1 });
};
function formSetMash(name, quiet) {
  var f = FORM.f;
  f.mashakit = name;
  var res = resolveLocal(name, '');
  if (res.rashuyot.length === 1) { if (f.rashut !== res.rashuyot[0]) { f.rashut = res.rashuyot[0]; f.school = ''; } }
  else if (res.rashuyot.length > 1 && res.rashuyot.indexOf(f.rashut) === -1) { f.rashut = ''; f.school = ''; }
  if (!quiet) formTouch();
}
/* ---------- שמירה: אף פעם לא מאבדים נתונים ----------
   1. כל שינוי נשמר במכשיר (localStorage) כמעט מיד.
   2. מרגע שנבחרה מש"קית, התצפית נשמרת בשרת כטיוטה: 3 שניות אחרי
      שמפסיקים להקליד, ולפחות כל 20 שניות בזמן הקלדה רצופה.
   3. העותק במכשיר נמחק רק כשהתצפית הוגשה, נשמרה ונסגרה, או בוטלה.
      אחרי רענון, סגירת דפדפן או ניתוק — מסך הבית מציע להמשיך. */
var _draftT = null, _srvT = null, _leaveP = null;   // _leaveP: שמירה של טופס שיצאו ממנו, עדיין בדרך
var SAVE_IDLE = window.__SAVE_IDLE_MS || 3000, SAVE_MAX = window.__SAVE_MAX_MS || 20000;
function draftWrite(F) {
  F = F || FORM;
  if (!F || F.saved || F.loading || F.loadErr) return;   // בלי הטקסטים הקיימים אין מה לשמור
  lsSet(DRAFT_KEY, { id: F.id, oid: F.oid || null, sent: !!F.sent, f: F.f, row: F.row, fp: F.fp, v: F.v, t: Date.now(), dirty: !!F.dirty, done: !!F.wasDone });
  if (F === FORM) hereSave();
}
function formTouch() {
  if (!FORM) return;
  FORM.dirty = true;
  FORM.ver = (FORM.ver || 0) + 1;
  if (!FORM.dirtyAt) FORM.dirtyAt = Date.now();
  updSteps();
  clearTimeout(_draftT);
  _draftT = setTimeout(function () { if (FORM && FORM.dirty) draftWrite(); }, 300);
  autoStatus();
  clearTimeout(_srvT);
  if (Date.now() - FORM.dirtyAt >= SAVE_MAX) autoSave();
  else _srvT = setTimeout(function () { autoSave(); }, SAVE_IDLE);
}
/* יש בטופס משהו ששווה להזהיר לפני שיוצאים ממנו? */
function formHasWork(F) {
  if (!F || F.saved) return false;
  // תצפית שהוגשה: רק שינויים. טיוטה: כל טיוטה שכבר קיימת, או טופס חדש שהתחילו למלא
  return F.wasDone ? !!F.dirty : !!(F.dirty || F.autoBusy || F.row || (F.restored && draftHasContent(F.f)));
}
/* יציאה מהתצפית בתוך האתר: חלון אישור. מחזיר true אם היציאה נעצרה לטובת החלון */
function formLeaveAsk(view, p, o) {
  if (!formHasWork(FORM)) return false;
  var F = FORM;
  var text = F.wasDone
    ? 'השינויים שעשית עוד לא נשמרו בתצפית. הם יישמרו במכשיר הזה, ואפשר להמשיך אותם ממסך הבית.'
    : (F.f.mashakit
      ? 'התצפית נשמרת כטיוטה. אפשר להמשיך אותה בכל רגע ממסך הבית, מאותה נקודה.'
      : 'מה שכתבת נשמר במכשיר הזה. אפשר להמשיך ממסך הבית, מאותה נקודה.');
  confirmBox({ title: 'לצאת מהתצפית?', text: text, ok: F.wasDone ? 'צא בינתיים' : 'צא ושמור כטיוטה', cancel: 'הישאר בתצפית' })
    .then(function (yes) {
      if (FORM !== F || ST.view !== 'form') return;
      if (yes) go(view, p, Object.assign({}, o || {}, { force: true }));
      else if (o && o.silent) { try { google.script.history.push({ v: 'form', p: ST.p }); } catch (e) {} }   // כפתור "חזרה" של הדפדפן
    });
  return true;
}
/* איפה הייתי: אם הדף מתרענן באמצע תצפית, חוזרים ישר אליה ולאותו מקום בדף */
var HERE_BASE = 'nitur_inform', HERE_KEY = HERE_BASE, HERE_HOURS = 12, _hereT = null;
var _hereLock = 0;   // בזמן סגירת הדף הפריסה עלולה לזוז; המיקום שנשמר ברגע הסגירה הוא הנכון
function hereSave() {
  if (Date.now() < _hereLock) return;
  if (ST.view !== 'form' || !FORM || FORM.saved || FORM.gone) return;
  lsSet(HERE_KEY, { r: FORM.row || null, n: (!FORM.row && ST.p.n) || '', y: Math.round(window.scrollY || 0), t: Date.now() });
}
function hereClear() { lsDel(HERE_KEY); }
window.addEventListener('scroll', function () {
  if (ST.view !== 'form') return;
  clearTimeout(_hereT); _hereT = setTimeout(hereSave, 400);
}, { passive: true });
/* בפתיחת האתר: לאן לחזור. null = לא חוזרים לטופס; 'wait' = לחכות לנתונים מהשרת */
function hereTarget(fromSnap) {
  var h = lsGet(HERE_KEY);
  if (!h || !h.t || Date.now() - h.t > HERE_HOURS * 3600000) { if (h) hereClear(); return null; }
  if (!D.user.canWrite) return null;
  var d = draftLive();
  if (h.r) {
    if (X.byRow[h.r]) return { p: { r: h.r }, y: h.y };
    if (fromSnap) return 'wait';                       // ייתכן שהתצפית נוצרה אחרי הנתונים השמורים במכשיר
    return d && !d.row ? { p: { resume: 1 }, y: h.y } : null;
  }
  if (d && d.row) {
    if (X.byRow[d.row]) return { p: { r: d.row }, y: h.y };
    if (fromSnap) return 'wait';
  }
  if (d && !d.row) return { p: { resume: 1 }, y: h.y };
  return { p: h.n ? { n: h.n } : {}, y: h.y };   // טופס ריק — חוזרים אליו
}
function hereGo(t) {
  ST.view = 'form'; ST.p = t.p;
  render();
  try { google.script.history.replace({ v: 'form', p: ST.p }); } catch (e) {}
  var y = t.y || 0;
  if (y) (function sc(n) { setTimeout(function () { if (FORM && FORM.loading && n) sc(n - 1); else window.scrollTo(0, y); }, 60); })(300);
  toast('חזרת לתצפית — מאותה נקודה');
}
function formLeave() {
  var F = FORM;
  hereClear();
  FORM = null;
  if (F && F.dirty && !F.saved) {
    draftWrite(F);
    var srv = canAutoSave(F);
    if (srv) { _leaveP = autoSave(F); if (_leaveP) _leaveP.then(function () { _leaveP = null; }); }
    toast(srv ? 'התצפית נשמרת כטיוטה. אפשר להמשיך אותה ממסך הבית.' : 'מה שמילאת נשמר במכשיר הזה. אפשר להמשיך ממסך הבית.');
  }
}
/* לפני רענון או סגירה: שומרים במכשיר, ומזהירים אם יש שינויים שעוד לא הגיעו לשרת */
window.addEventListener('beforeunload', function (ev) {
  if (ST.view !== 'form' || !formHasWork(FORM)) return;
  if (FORM.dirty) draftWrite();
  hereSave(); _hereLock = Date.now() + 1500;
  ev.preventDefault(); ev.returnValue = '';
  return '';
});
document.addEventListener('visibilitychange', function () {
  if (document.visibilityState !== 'hidden' || !FORM || FORM.saved || !FORM.dirty) return;
  draftWrite(); autoSave();
});
function calcScore(sc) {
  var sum = 0, cr = D.cfg.criteria;
  if (sc.indexOf('-') !== -1) return { miss: true, v: null, n: sc.filter(function (x) { return x !== null; }).length };
  var n = 0;
  for (var i = 0; i < cr.length; i++) { if (typeof sc[i] === 'number') { sum += sc[i] / 5 * cr[i].weight; n++; } }
  return { v: n === cr.length ? Math.round(sum * 100) : null, n: n, miss: false };
}
function pickBtn(act, val, placeholder, cls) {
  return '<button type="button" class="in' + (cls || '') + '" data-act="' + act + '"><span class="v' + (val ? '' : ' ph-t') + '">' + esc(val || placeholder) + '</span>' + ic('down') + '</button>';
}
function scoreBar() {
  var s = calcScore(FORM.f.scores), n = D.cfg.criteria.length;
  if (s.miss) return '<b>חסר ציון</b><span>קריטריון שסומן "לא נצפה" מבטל את הציון המשוקלל</span>';
  if (s.v === null) return '<b>—</b><span>מולאו ' + s.n + ' מתוך ' + n + ' קריטריונים</span>';
  return '<b style="color:' + (s.v < D.cfg.low ? 'var(--red)' : 'inherit') + '">' + s.v + '</b><span>ציון משוקלל' + (s.v < D.cfg.low ? ' · מתחת לסף ' + D.cfg.low : '') + '</span>';
}

VIEWS.form = function () {
  formInit();
  if (!D.user.canWrite) return '<div class="sheet"><div class="empty"><b>אין הרשאת הזנה</b>התפקיד שלך מאפשר צפייה בלבד.</div></div>';
  if (FORM.gone) return '<div class="sheet"><div class="empty"><b>התצפית לא נמצאה</b><button type="button" class="btn" data-act="go" data-v="list">לכל התצפיות</button></div></div>';
  var f = FORM.f, cfg = D.cfg, L = D.lists, edit = !!FORM.row && !FORM.isNew, M = FORM.miss;
  var h = '<div class="form">';
  h += '<button type="button" class="back" data-act="go" data-v="' + (edit ? 'obs' : 'home') + '"' + (edit ? ' data-r="' + FORM.row + '"' : '') + '>' + ic('back') + (edit ? 'חזרה לתצפית' : 'חזרה') + '</button>';
  h += '<div class="fhero">' + ph(FORM.wasDone ? 'עריכת תצפית' : (edit ? 'המשך טיוטה' : 'תצפית חדשה'), '') + '<div class="fh" id="fHead">' + formHead() + '</div></div>';

  if (FORM.offer) {
    var d = FORM.offer;
    h += '<div class="callout"><div class="x"><b>יש לך תצפית שלא הסתיימה</b><br>' + esc(d.f.mashakit || 'עוד לא נבחרה מש"קית') + ' · עודכנה ' + esc(new Date(d.t).toLocaleString('he-IL', { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' })) +
      (d.row && !d.dirty ? ' · שמורה ב"הטיוטות שלי"' : ' · שמורה במכשיר הזה') +
      '<div class="row-btns"><button type="button" class="btn sm pri" data-act="draftUse">המשך ממנה</button><button type="button" class="btn sm" data-act="draftDrop">התחל תצפית חדשה</button></div></div></div>';
  }
  // עד שהטקסטים הקיימים מגיעים אין טופס: אחרת שמירה הייתה מחליפה אותם בריקים
  if (FORM.loading) return h + '<div class="sheet"><div class="bd">' + skel('text', 'טוען את התצפית…') + '</div></div></div>';
  if (FORM.loadErr) return h + '<div class="sheet"><div class="empty"><b>התצפית לא נטענה</b>' + esc(FORM.loadErr) + '<br>מה שכתוב בה שמור. נסה לטעון שוב.<br><button type="button" class="btn pri" data-act="fReload">' + ic('refresh') + 'טען שוב</button></div></div></div>';

  /* 1 — מי נצפתה */
  var res = resolveLocal(f.mashakit, f.rashut);
  h += stepperHtml();
  h += '<div class="fwrap"><div class="fgrid"><div class="sheet" id="st1"><div class="hd"><span class="step" aria-hidden="true">' + ic('user') + '<i>1</i></span><h2>מי נצפתה</h2><span class="st-state" id="ss1"></span><button type="button" class="st-x" id="sx1" data-act="fFold" data-s="1" aria-controls="sb1" hidden>' + ic('down') + '</button></div><div class="bd" id="sb1">';
  h += '<div class="fld"><span class="lb">מש"קית</span>' + pickBtn('pkMash', f.mashakit, 'בחר מש"קית', M.mashakit ? ' err' : '') + '</div>';
  h += '<div class="g2"><div class="fld"><span class="lb">רשות</span>' + pickBtn('pkRashut', f.rashut, res.rashuyot.length > 1 ? 'היא משובצת בכמה רשויות — בחר' : 'בחר רשות', M.rashut ? ' err' : '') + '</div>' +
    '<div class="fld"><span class="lb">בית ספר</span>' + pickBtn('pkSchool', f.school, f.rashut ? 'בחר בית ספר' : 'בחר רשות קודם', M.school ? ' err' : '') + '</div></div>';
  if (f.mashakit) {
    if (!res.known) {
      h += '<div class="auto warn"><div class="h">לא נמצאה בקובץ השיוך</div>השם "' + esc(f.mashakit) + '" אינו מופיע בטבלת המש"קיות, ולכן המפקדת, המנה"ד והמחזור לא יושלמו. אפשר לשמור בכל זאת; מנהל המערכת יראה את זה בבקרת הנתונים.</div>';
    } else {
      var auto = [['מנה"ד', res.manhad], ['מפקדת', res.mefakedet], ['מחזור', res.machzor], ['פלוגה', res.plugah], ['מחוז', res.mahoz]].filter(function (p) { return p[1]; });
      if (auto.length) h += '<div class="auto"><div class="h">הושלם אוטומטית מקובץ השיוך</div><div class="g">' +
        auto.map(function (p) { return '<div><span>' + esc(p[0]) + ': </span><b>' + esc(p[1]) + '</b></div>'; }).join('') + '</div></div>';
    }
  }
  h += '</div></div>';

  h += followPanel(f);

  /* 2 — השיעור */
  var hasBoost = f.boost && f.boost !== cfg.noBoost;
  h += '<div class="sheet" id="st2"><div class="hd"><span class="step" aria-hidden="true">' + ic('book') + '<i>2</i></span><h2>השיעור</h2><span class="st-state" id="ss2"></span><button type="button" class="st-x" id="sx2" data-act="fFold" data-s="2" aria-controls="sb2" hidden>' + ic('down') + '</button></div><div class="bd" id="sb2"><div class="g2">';
  h += '<div class="fld"><label for="fDate">תאריך</label><input id="fDate" class="in' + (M.date ? ' err' : '') + '" type="date" data-f="date" value="' + esc(f.date) + '" max="' + esc(D.today) + '"></div>';
  h += '<div class="fld"><label for="fKlass">כיתה</label><input id="fKlass" class="in' + (M.klass ? ' err' : '') + '" data-f="klass" value="' + esc(f.klass) + '" placeholder="לדוגמה ז\'2" autocomplete="off"></div>';
  h += '<div class="fld"><label for="fShift">שיפט</label><select id="fShift" class="in' + (M.shift ? ' err' : '') + '" data-ch="fShift"><option value="">בחר שיפט</option>' +
    uniq((L.shifts || []).concat(f.shift ? [f.shift] : [])).map(function (s) { return '<option' + (s === f.shift ? ' selected' : '') + '>' + esc(s) + '</option>'; }).join('') + '</select></div>';
  h += '<div class="fld"><span class="lb">שיעור</span>' + pickBtn('pkLesson', f.lesson, f.shift ? 'בחר שיעור' : 'בחר שיפט קודם', M.lesson ? ' err' : '') + '</div>';
  h += '</div><div class="fld"><span class="lb">מש"קית מתגברת <span class="opt">אם הייתה בשיעור</span></span>' + pickBtn('pkBoost', f.boost === cfg.noBoost ? 'אין מתגברת' : f.boost, 'אין מתגברת') + '</div>';
  if (hasBoost) {
    h += '<div class="fld"><span class="lb">תפקוד המתגברת</span><div class="seg" role="group">' +
      cfg.boostFn.filter(function (x) { return x !== cfg.noBoostFn; }).map(function (x) { return '<button type="button" class="' + (f.boostFn === x ? 'on' : '') + '" data-act="fSeg" data-k="boostFn" data-val="' + esc(x) + '" aria-pressed="' + (f.boostFn === x) + '">' + esc(x) + '</button>'; }).join('') + '</div></div>' +
      '<div class="fld"><label for="fBn">הערות על המתגברת <span class="opt">רשות</span></label><textarea id="fBn" class="in" data-f="boostNote">' + esc(f.boostNote) + '</textarea></div>';
    h += boostsExtraHtml(f);
  }
  h += '</div></div>';

  /* 3 — המתצפת */
  h += '<div class="sheet" id="st3"><div class="hd"><span class="step" aria-hidden="true">' + ic('eye') + '<i>3</i></span><h2>מי צפה</h2><span class="st-state" id="ss3"></span><button type="button" class="st-x" id="sx3" data-act="fFold" data-s="3" aria-controls="sb3" hidden>' + ic('down') + '</button></div><div class="bd" id="sb3"><div class="g2">';
  h += '<div class="fld"><span class="lb">התפקיד שלך</span>' + pickBtn('pkRole', f.role, 'בחר תפקיד', M.role ? ' err' : '') + '</div>';
  h += '<div class="fld"><span class="lb">השם שלך</span>' + pickBtn('pkObserver', f.observer, 'בחר שם', M.observer ? ' err' : '') + '</div>';
  h += '</div></div></div>';

  /* 4 — ציונים */
  h += '<div class="sheet" id="st4"><div class="hd"><span class="step" aria-hidden="true">' + ic('star') + '<i>4</i></span><h2>ציונים</h2><span class="note">1 הנמוך, 5 הגבוה. "מה כל ציון אומר?" מתחת לכל קריטריון</span><span class="st-state" id="ss4"></span><button type="button" class="st-x" id="sx4" data-act="fFold" data-s="4" aria-controls="sb4" hidden>' + ic('down') + '</button></div><div class="bd" id="sb4">';
  cfg.criteria.forEach(function (c, i) {
    var v = f.scores[i];
    var t = c.title || c.label, par = t.indexOf('('), main = par > 0 ? t.slice(0, par).trim() : t, sub = par > 0 ? t.slice(par).replace(/^\(|\)$/g, '').trim() : '';
    var isFocus = (FORM.focus || []).indexOf(i) !== -1;
    h += '<div class="rub' + (M.scores && v === null ? ' miss' : '') + (isFocus ? ' in-focus' : '') + (typeof v === 'number' ? ' sv' + v : '') + '" data-rub="' + i + '"><div class="rb-a"><div class="q">' + esc(main) + (isFocus ? ' <span class="focus-tag">🎯 במעקב</span>' : '') + '</div>' +
      '<div class="w">' + (sub ? esc(sub) + ' · ' : '') + 'משקל ' + Math.round(c.weight * 100) + '%' +
      (prevScore(i) !== null ? ' · <span class="prev-sc" title="הציון בתצפית הקודמת">בפעם הקודמת: <b>' + prevScore(i) + '</b></span>' : '') + '</div>' +
      '<div class="rate" role="group" aria-label="' + esc(c.label) + '">';
    for (var k = 1; k <= 5; k++) h += '<button type="button" class="rv' + k + (v === k ? ' on' : '') + '" data-act="fRate" data-i="' + i + '" data-val="' + k + '" aria-pressed="' + (v === k) + '"' + (prevScore(i) === k ? ' data-was="1" aria-label="' + k + ', הציון בפעם הקודמת"' : '') + '>' + k + '</button>';
    h += '<button type="button" class="na' + (v === '-' ? ' on' : '') + '" data-act="fRate" data-i="' + i + '" data-val="-" aria-pressed="' + (v === '-') + '">לא נצפה</button></div>';
    h += '<div class="rate-ends" aria-hidden="true"><span>1 · חלש</span><span>5 · מצוין</span></div>';
    h += rubricHtml(c, i, v);
    h += '</div><div class="rb-b"><label class="det-l" for="fDet' + i + '">פירוט <span class="opt">מה ראית בשיעור? דוגמה אחת מספיקה</span></label>' +
      '<textarea class="in det" id="fDet' + i + '" data-d="' + i + '" rows="2" placeholder="מה בדיוק ראית? רגע או דוגמה מהשיעור">' + esc(f.details[i]) + '</textarea>';
    h += '</div></div>';
  });
  h += '</div></div>';

  /* 5 — סיכום */
  h += '<div class="sheet" id="st5"><div class="hd"><span class="step" aria-hidden="true">' + ic('talk') + '<i>5</i></span><h2>סיכום ומשוב</h2><span class="st-state" id="ss5"></span><button type="button" class="st-x" id="sx5" data-act="fFold" data-s="5" aria-controls="sb5" hidden>' + ic('down') + '</button></div><div class="bd" id="sb5">';
  h += '<div class="fld tone g"><div class="lbl-row"><label for="fKeep">נקודות לשימור</label><button type="button" class="btn ghost sm" data-act="bankOpen" data-f="keep">' + ic('list') + 'בנק ניסוחים</button></div><textarea id="fKeep" class="in' + (M.keep ? ' err' : '') + '" data-f="keep" placeholder="מה עבד טוב ושווה שתמשיך לעשות">' + esc(f.keep) + '</textarea></div>';
  h += '<div class="fld tone o"><div class="lbl-row"><label for="fImp">נקודות לשיפור</label><button type="button" class="btn ghost sm" data-act="bankOpen" data-f="improve">' + ic('list') + 'בנק המלצות</button></div><textarea id="fImp" class="in' + (M.improve ? ' err' : '') + '" data-f="improve" placeholder="מה כדאי לעשות אחרת בשיעור הבא">' + esc(f.improve) + '</textarea></div>';
  h += '<div class="fld"><label for="fPers">התייחסות אישית <span class="opt">רשות</span></label><textarea id="fPers" class="in" data-f="personal">' + esc(f.personal) + '</textarea></div>';
  h += quotesHtml(f);
  h += '<div class="fld"><span class="lb">המשוב הועבר למש"קית?</span><div class="seg" role="group">' +
    cfg.feedback.map(function (x) { return '<button type="button" class="' + (f.feedback === x ? 'on' : '') + '" data-act="fSeg" data-k="feedback" data-val="' + esc(x) + '" aria-pressed="' + (f.feedback === x) + '">' + esc(x) + '</button>'; }).join('') + '</div></div>';
  h += '<div class="g2"><div class="fld"><label for="fFbDate">תאריך שיחת המשוב <span class="opt">רשות</span></label><input id="fFbDate" class="in" type="date" data-f="fbDate" value="' + esc(f.fbDate) + '" max="' + esc(D.today) + '"></div></div>';
  h += '<div class="fld tone c"><label for="fGoals">יעדים שסוכמו עם המש"קית <span class="opt">יוצגו בתצפית הבאה עליה</span></label><textarea id="fGoals" class="in" data-f="goals" placeholder="1–2 יעדים ממוקדים לתקופה הקרובה">' + esc(f.goals) + '</textarea></div>';
  h += '</div></div>';
  h += '<div class="pv-row"><p>רוצה לראות איך המשוב ייראה אצל המש"קית לפני ההגשה?</p><button type="button" class="btn" data-act="fPreview">' + ic('eye') + 'תצוגה מקדימה</button></div></div>';

  var dis = FORM.saving ? ' disabled' : '';
  h += '<div class="savebar" role="region" aria-label="שמירה והגשה"><div class="gauge" id="fGauge" aria-hidden="true">' + gaugeSvg() + '</div><div class="s"><div id="fScore">' + scoreBar() + '</div><div class="miss-line" id="fMissing" aria-live="polite"></div>' +
    '<div class="auto-st" id="fAuto" role="status" aria-live="polite">' + autoLine() + '</div></div>' +
    '<div class="cbs" id="fBars" role="group" aria-label="הציון בכל קריטריון">' + critBars() + '</div>' +
    (FORM.prevR ? '<button type="button" class="btn sb-prev" data-act="rdToggle" data-r="' + FORM.prevR + '" aria-expanded="false" aria-label="התצפית הקודמת">' + ic('book') + '<span>התצפית הקודמת</span></button>' : '') +
    '<button type="button" class="btn sb-pv" data-act="fPreview">' + ic('eye') + 'תצוגה מקדימה</button><div class="sb-btns"><button type="button" class="btn" data-act="fCancel"' + dis + '>ביטול</button>' +
    (FORM.wasDone
      ? '<button type="button" class="btn pri" data-act="fSave" data-fin="1"' + dis + '>שמור שינויים</button>'
      : '<button type="button" class="btn pri" data-act="fSave" data-fin="1"' + dis + '>הגש תצפית</button>') +
    '</div></div></div></div>';
  setTimeout(hereSave, 0);
  return h;
};

/* ---------- ביטול ----------
   טיוטה: לשמור ולצאת (ממשיכים אחר כך מהבית), או למחוק (באישור נוסף).
   תצפית שהוגשה: לבטל את השינויים שלא נשמרו. */
ACT.fCancel = function () {
  if (!FORM || FORM.saving) return;
  if (FORM.wasDone) {
    var back = function () { lsDel(DRAFT_KEY); FORM.saved = true; go('obs', { r: FORM.row }); };
    if (!FORM.dirty) return back();
    return confirmBox({ title: 'לבטל את השינויים?', text: 'השינויים שעשית עכשיו לא יישמרו. התצפית תישאר כמו שהייתה.', ok: 'בטל את השינויים', cancel: 'חזור לטופס', danger: true })
      .then(function (yes) { if (yes) back(); });
  }
  var who = FORM.f.mashakit ? ' על ' + FORM.f.mashakit : '';
  openDlg({
    title: 'לצאת מהתצפית?',
    html: '<div class="db"><p class="txt">' + (FORM.f.mashakit
        ? 'כל מה שכתבת נשמר כטיוטה. אפשר להמשיך אותה בכל רגע ממסך הבית.'
        : 'מה שכתבת נשמר במכשיר הזה. אפשר להמשיך ממסך הבית.') + '</p></div>' +
      '<div class="df col"><button type="button" class="btn pri" data-act="fKeepExit" data-focus>' + ic('check') + 'שמור כטיוטה וצא</button>' +
      '<button type="button" class="btn danger" data-act="fDiscard">' + ic('x') + 'מחק את התצפית' + esc(who) + '</button>' +
      '<button type="button" class="btn" data-act="dlgClose">חזור לטופס</button></div>'
  });
};
ACT.fKeepExit = function () {
  closeDlg(null);
  if (!FORM) return;
  if (FORM.f.mashakit && FORM.f.date) { FORM.miss = {}; formSend(false, false); return; }
  go('home', {}, { force: true });   // בלי מש"קית: נשמר במכשיר (formLeave), וממשיכים מהבית
};
ACT.fDiscard = function () {
  closeDlg(null);
  var F = FORM; if (!F) return;
  confirmBox({ title: 'למחוק את התצפית?', text: 'כל מה שנכתב בתצפית' + (F.f.mashakit ? ' על ' + F.f.mashakit : '') + ' יימחק.' + (F.row || F.sent ? ' אם זו תהיה טעות, מנהל המערכת יוכל לשחזר מסל המחזור.' : ' אי אפשר יהיה לשחזר אותו.'), ok: 'כן, מחק', cancel: 'לא, חזור לטופס', danger: true })
    .then(function (yes) {
      if (!yes || FORM !== F) return;
      clearTimeout(_srvT);
      var done = function () {
        lsDel(DRAFT_KEY); F.saved = true; ST.trash = null;
        go('home'); toast('התצפית נמחקה');
      };
      var del = function () {
        if (!F.row && !F.sent) return done();
        F.saving = true;
        call('apiDiscard', F.row, F.row ? F.fp : null, F.oid || F.id).then(function () {
          D.obs = D.obs.filter(function (x) { return x.r !== F.row; });
          delete DETAIL[F.row];
          recompute(); done();
        }).catch(function (e) { F.saving = false; fail(e); });
      };
      if (F.autoP) F.autoP.then(del); else del();
    });
};

/* שדות טקסט: מעדכנים את המצב בלי לצייר מחדש, כדי לא לאבד מיקוד */
document.addEventListener('input', function (ev) {
  var el = ev.target;
  if (!FORM || ST.view !== 'form' || !el.dataset) return;
  if (el.dataset.f) { FORM.f[el.dataset.f] = el.value; if (FORM.miss[el.dataset.f] && el.value.trim()) { delete FORM.miss[el.dataset.f]; el.classList.remove('err'); } formTouch(); }
  else if (el.dataset.d !== undefined) { FORM.f.details[+el.dataset.d] = el.value; formTouch(); }
  else if (el.dataset.bxn !== undefined) { var b = FORM.f.boosts[+el.dataset.bxn]; if (b) { b.note = el.value; formTouch(); } }
  else if (el.dataset.qt !== undefined) { var q = FORM.f.quotes[+el.dataset.qt]; if (q) { q.t = el.value; formTouch(); } }
});
CH.fShift = function (el) {
  var f = FORM.f;
  if (f.shift !== el.value) { f.shift = el.value; f.lesson = ''; }
  delete FORM.miss.shift; formTouch(); render();
};
ACT.pkRole = function () {
  pick({ title: 'התפקיד שלך', ph: 'חיפוש תפקיד', items: roleList().map(function (r) { return { v: r, t: r }; }), cur: FORM.f.role,
    custom: true, customLabel: 'הוסף תפקיד:', addNew: 'הוסף תפקיד חדש', newPh: 'שם התפקיד החדש' }).then(function (v) {
    if (v === null) return;
    var f = FORM.f, list = roleNames(v);
    if (v !== f.role && f.observer && list.length && !list.some(function (n) { return same(n, f.observer); }) && !same(f.observer, D.user.name)) f.observer = '';
    f.role = v;
    delete FORM.miss.role; formTouch(); render();
  });
};
ACT.fSeg = function (el) {
  var k = el.dataset.k, v = el.dataset.val;
  FORM.f[k] = FORM.f[k] === v ? '' : v;
  formTouch();
  $$('button', el.parentNode).forEach(function (b) { var on = FORM.f[k] === b.dataset.val; b.classList.toggle('on', on); b.setAttribute('aria-pressed', on); });
};
ACT.fRate = function (el) {
  var i = +el.dataset.i, raw = el.dataset.val, v = raw === '-' ? '-' : +raw;
  FORM.f.scores[i] = FORM.f.scores[i] === v ? null : v;
  formTouch();
  var box = el.closest('.rub'), cur = FORM.f.scores[i];
  $$('.rate button', box).forEach(function (b) {
    var bv = b.dataset.val === '-' ? '-' : +b.dataset.val, on = cur === bv;
    b.className = (b.dataset.val === '-' ? 'na' : 'rv' + bv) + (on ? ' on' : '');
    b.setAttribute('aria-pressed', on);
  });
  if (cur !== null) box.classList.remove('miss');
  for (var k = 1; k <= 5; k++) box.classList.toggle('sv' + k, cur === k);
  // המחוון מתעדכן לציון שנבחר, בלי לצייר את כל הטופס
  var rb = $('.rubric', box);
  if (rb) { var tmp = document.createElement('div'); tmp.innerHTML = rubricHtml(D.cfg.criteria[i], i, cur); if (tmp.firstChild) rb.parentNode.replaceChild(tmp.firstChild, rb); }
  $('#fScore').innerHTML = scoreBar();
  updSteps();
};
ACT.fOpen = function (el) {
  var i = +el.dataset.i; FORM.open[i] = true; render();
  var t = $('[data-d="' + i + '"]'); if (t) t.focus();
};
ACT.draftUse = function () {
  // הטיוטה עוד בדרך לשרת (יצאו מהטופס לפני רגע)? מחכים, כדי לא ליצור שורה כפולה
  if (_leaveP) { _leaveP.then(function () { if (FORM) { FORM.offer = draftLive(); ACT.draftUse(); } }); return; }
  var d = FORM.offer; if (!d) return;
  if (d.row && X.byRow[d.row]) { FORM = null; go('form', { r: d.row }); return; }
  draftApply(d);
  render();
};
ACT.draftDrop = function () {
  var d = FORM.offer; if (!d) return;
  var drop = function () { lsDel(DRAFT_KEY); if (FORM) FORM.offer = null; render(); };
  if (d.row && !d.dirty) return drop();   // שמורה בגיליון — נשארת ב"הטיוטות שלי"
  confirmBox({ title: 'להתחיל תצפית חדשה?', text: 'התצפית הקודמת' + (d.f.mashakit ? ' על ' + d.f.mashakit : '') + ' שמורה רק במכשיר הזה, ותימחק.', ok: 'כן, התחל חדשה', cancel: 'חזור', danger: true })
    .then(function (yes) { if (yes) drop(); });
};

/* מי שירדה מקובץ השיוך: בסוף הרשימה, כדי שעדיין אפשר יהיה להשלים תצפית שכבר נעשתה */
function activeFirst() {
  var on = [], off = [];
  heSort(Object.keys(X.people)).forEach(function (n) { (X.people[n].gone ? off : on).push(n); });
  return on.concat(off);
}
ACT.pkMash = function () {
  var items = [], scoped = X.scoped && X.universe.length;
  if (scoped) X.universe.forEach(function (n) { items.push({ v: n, t: n, s: X.people[n].ra.join(' / '), g: 'באחריותך' }); });
  activeFirst().forEach(function (n) {
    if (scoped && X.inUni[n]) return;
    if (X.people[n].gone) { items.push({ v: n, t: n, s: X.people[n].ra.join(' / '), g: 'לא בקובץ השיוך' }); return; }
    items.push({ v: n, t: n, s: X.people[n].ra.join(' / '), g: scoped ? 'שאר המש"קיות' : '' });
  });
  pick({ title: 'בחירת מש"קית', ph: 'הקלד שם או רשות', items: items, cur: FORM.f.mashakit, custom: true, customLabel: 'מש"קית שאינה ברשימה:' })
    .then(function (v) { if (v === null) return; formSetMash(v); delete FORM.miss.mashakit; render(); });
};
ACT.pkRashut = function () {
  var p = X.people[FORM.f.mashakit], hers = p ? p.ra : [], items = [];
  hers.forEach(function (r) { items.push({ v: r, t: r, g: 'הרשויות שלה' }); });
  (D.rashuyot || []).forEach(function (r) { if (hers.indexOf(r) === -1) items.push({ v: r, t: r, g: hers.length ? 'רשויות אחרות' : '' }); });
  pick({ title: 'בחירת רשות', items: items, cur: FORM.f.rashut, custom: true, customLabel: 'רשות שאינה ברשימה:' }).then(function (v) {
    if (v === null) return;
    if (FORM.f.rashut !== v) { FORM.f.rashut = v; FORM.f.school = ''; }
    delete FORM.miss.rashut; formTouch(); render();
  });
};
ACT.pkSchool = function () {
  if (!FORM.f.rashut) { toast('בחר רשות קודם — רשימת בתי הספר תלויה בה.'); return; }
  var list = (D.schools || {})[FORM.f.rashut] || [];
  pick({ title: 'בית ספר ב' + FORM.f.rashut, items: list.map(function (s) { return { v: s, t: s }; }), cur: FORM.f.school, custom: true, customLabel: 'בית ספר שאינו ברשימה:' })
    .then(function (v) { if (v === null) return; FORM.f.school = v; delete FORM.miss.school; formTouch(); render(); });
};
ACT.pkLesson = function () {
  if (!FORM.f.shift) { toast('בחר שיפט קודם — רשימת השיעורים תלויה בו.'); return; }
  var list = (D.lists.lessons || {})[FORM.f.shift] || [];
  pick({ title: 'שיעור ב-' + FORM.f.shift, items: list.map(function (s) { return { v: s, t: s }; }), cur: FORM.f.lesson, custom: true, customLabel: 'שיעור שאינו ברשימה:' })
    .then(function (v) { if (v === null) return; FORM.f.lesson = v; delete FORM.miss.lesson; formTouch(); render(); });
};
ACT.pkBoost = function () {
  var cfg = D.cfg, items = [{ v: cfg.noBoost, t: 'אין מתגברת' }];
  activeFirst().forEach(function (n) { if (n !== FORM.f.mashakit) items.push({ v: n, t: n, s: X.people[n].ra.join(' / ') }); });
  pick({ title: 'מש"קית מתגברת', items: items, cur: FORM.f.boost, custom: true, customLabel: 'שם שאינו ברשימה:' }).then(function (v) {
    if (v === null) return;
    FORM.f.boost = v;
    if (v === cfg.noBoost) { FORM.f.boostFn = cfg.noBoostFn; FORM.f.boostNote = ''; }
    else if (FORM.f.boostFn === cfg.noBoostFn) FORM.f.boostFn = '';
    formTouch(); render();
  });
};
ACT.pkObserver = function () {
  var role = FORM.f.role, list = roleNames(role), items = [], used = {};
  var add = function (n, g, s) { if (used[norm(n)]) return; used[norm(n)] = 1; items.push({ v: n, t: n, g: g, s: s }); };
  if (D.user.name) add(D.user.name, 'אני', 'את/ה');
  list.forEach(function (n) { add(n, role); });
  // כל שאר השמות, לפי תפקיד. כשאין שמות לתפקיד שנבחר, זו הרשימה כולה
  var by = D.lists.observers || {};
  cleanNames(roleList().concat(Object.keys(by))).forEach(function (r) { roleNames(r).forEach(function (n) { add(n, (list.length ? 'תפקידים אחרים: ' : '') + r); }); });
  D.obs.forEach(function (o) { if (o.ob) add(o.ob, 'שמות נוספים'); });
  pick({ title: 'שם המתצפת', ph: 'חיפוש שם', items: items, cur: FORM.f.observer, custom: true, customLabel: 'הוסף שם:', addNew: 'הוסף שם חדש', newPh: 'שם מלא' })
    .then(function (v) { if (v === null) return; FORM.f.observer = v; delete FORM.miss.observer; formTouch(); render(); });
};

ACT.fReload = function () { FORM = null; render(); };
ACT.fSave = function (el) {
  if (FORM.saving || FORM.loading || FORM.loadErr) return;
  var finish = el.dataset.fin === '1', f = FORM.f, miss = {};
  if (!f.mashakit) miss.mashakit = 1;
  if (!f.date) miss.date = 1;
  if (finish) {
    (D.cfg.finishRequired || []).forEach(function (k) {
      if (k === 'scores') { if (f.scores.indexOf(null) !== -1) miss.scores = 1; }
      else if (!String(f[k] || '').trim()) miss[k] = 1;
    });
  }
  FORM.miss = miss;
  var keys = Object.keys(miss);
  if (keys.length) {
    render();
    var names = keys.map(function (k) { return (D.cfg.labels || {})[k] || k; });
    toast((finish ? 'כדי לסיים חסר: ' : 'חסר: ') + names.join(', '), 'err');
    var firstErr = $('.form .err, .form .rub.miss');
    if (firstErr) firstErr.scrollIntoView({ block: 'center', behavior: 'smooth' });
    return;
  }
  // בדיקת איכות: לא חוסמת, רק מזכירה לפני הסיום
  var warn = (finish && !FORM.wasDone) ? qualityWarnings(f) : [];
  if (warn.length) {
    confirmBox({ title: 'רגע לפני שמסיימים', text: warn.map(function (w) { return '• ' + w; }).join('\n') + '\n\nמשוב מפורט עוזר למש"קית להשתפר.',
      ok: 'חזור ותקן', cancel: 'סיים בכל זאת' })
      .then(function (fix) { if (!fix) formSend(finish, false); });
    return;
  }
  formSend(finish, false);
};

/* ---------- בדיקת איכות המשוב ---------- */
var Q_MIN = 20;   // תווים מינימליים לנקודות לשימור ולשיפור
function qualityWarnings(f) {
  var out = [], cr = D.cfg.criteria, sc = f.scores;
  var s = calcScore(sc).v;
  var imp = String(f.improve || '').trim(), keep = String(f.keep || '').trim();
  if (s !== null && s < D.cfg.low && imp.length < 40) out.push('הציון ' + s + ' נמוך מ-' + D.cfg.low + ', אבל הנקודות לשיפור קצרות. כדאי לפרט מה בדיוק לשפר ואיך.');
  else if (imp.length < Q_MIN) out.push('הנקודות לשיפור קצרות מאוד.');
  if (keep.length < Q_MIN) out.push('הנקודות לשימור קצרות מאוד.');
  var low = [];
  cr.forEach(function (c, i) {
    if (typeof sc[i] === 'number' && sc[i] <= 2 && !String(f.details[i] || '').trim()) low.push(c.label + ' (' + sc[i] + ')');
  });
  if (low.length) out.push('ציון נמוך בלי פירוט: ' + low.join(', ') + '. הוסף דוגמה מהשיעור.');
  var nums = sc.filter(function (x) { return typeof x === 'number'; });
  if (nums.length === cr.length && nums.every(function (x) { return x === nums[0]; })) out.push('כל הקריטריונים קיבלו אותו ציון (' + nums[0] + '). האם זה משקף את השיעור?');
  return out;
}
function formSend(finish, force) {
  clearTimeout(_srvT);
  if (FORM.autoP) {   // שמירה אוטומטית באמצע — מחכים לה, כדי לא ליצור שורה כפולה
    var F0 = FORM;
    F0.saving = true;
    $$('.savebar .btn').forEach(function (b) { b.disabled = true; });
    F0.autoP.then(function () { if (FORM === F0) { F0.saving = false; formSend(finish, force); } });
    return;
  }
  FORM.saving = true;
  $$('.savebar .btn').forEach(function (b) { b.disabled = true; });
  call('apiSave', savePayload(FORM, finish, force)).then(function (res) {
    if (res && res.dup) {
      FORM.saving = false; render();
      return confirmBox({ title: 'תצפית זהה כבר קיימת', text: 'כבר נשמרה תצפית על ' + FORM.f.mashakit + ' באותו תאריך, באותו שיעור ועל ידי אותו מתצפת.\nלשמור תצפית נוספת בכל זאת?', ok: 'שמור בכל זאת', cancel: 'פתח את הקיימת' })
        .then(function (yes) { if (yes) formSend(finish, true); else { FORM.saved = true; go('obs', { r: res.dup }); } });
    }
    var o = res.obs;
    DETAIL[o.r] = o.x; delete o.x;
    var at = -1;
    D.obs.forEach(function (x, i) { if (x.r === o.r) at = i; });
    if (at >= 0) D.obs[at] = o; else D.obs.push(o);
    if (FORM.f.observer && !D.user.name) lsSet('my_name', FORM.f.observer);
    if (FORM.f.role) lsSet('my_role', FORM.f.role);
    lsDel(DRAFT_KEY);
    FORM.saved = true;
    recompute();
    var first = !FORM.wasDone;
    ST.done = finish && o.dn && first ? o.r : null;
    go('obs', { r: o.r });
    toast(o.dn ? (first ? 'התצפית הוגשה' : 'השינויים נשמרו') : 'הטיוטה נשמרה');
  }).catch(function (e) {
    FORM.saving = false;
    $$('.savebar .btn').forEach(function (b) { b.disabled = false; });
    draftWrite();
    fail(e);
  });
}


/* ---------- מעקב מהתצפית הקודמת ----------
   כשבוחרים מש"קית, מוצגות הנקודות לשיפור והיעדים מהתצפית האחרונה שהסתיימה
   עליה, עם שאלה אם ניכר שיפור. כך תצפיות בודדות הופכות לתהליך ליווי. */
function prevList(f) {
  if (!f || !f.mashakit) return [];
  var upTo = f.date || D.today;
  return X.valid.filter(function (o) {
    return o.m === f.mashakit && o.dn && o.d && o.r !== FORM.row && o.d <= upTo;
  }).sort(function (a, b) { return a.d < b.d ? 1 : (a.d > b.d ? -1 : b.r - a.r); });
}
function prevObs(f) { return prevList(f)[0] || null; }
function prevScore(i) {
  var p = FORM && prevObs(FORM.f);
  return p && typeof p.c[i] === 'number' ? p.c[i] : null;
}
function prevHtml(x, focus) {
  var h = '';
  if (!x) h += skel('para', 'טוען את המשוב מהתצפית הקודמת…');
  else if (x.err) h += '<div class="muted">' + esc(x.err) + '</div>';
  else {
    var has = function (t) { return t && t !== '-' ? t : ''; }, imp = has(x.improve), keep = has(x.keep), goals = x.goals || '';
    var lines = function (t) { return String(t).split(/\n+/).map(function (l) { return l.replace(/^[\s•\-–*·\d.)]+/, '').trim(); }).filter(function (l) { return l; }); };
    if (goals) h += '<div class="fc-goals"><h3>היעדים שסוכמו איתה</h3><ul>' + lines(goals).map(function (l) { return '<li>' + esc(l) + '</li>'; }).join('') + '</ul></div>';
    if (focus.length) h += '<div class="fc-crit"><h3>קריטריונים במעקב</h3><div class="fc-chips">' + focus.map(function (c) {
      return '<button type="button" class="fc-chip" data-act="fJumpCrit" data-i="' + c.i + '">' + esc(D.cfg.criteria[c.i].label) + ' <span>' + esc(c.why) + '</span></button>';
    }).join('') + '</div><p class="sub">מסומנים 🎯 גם בשלב הציונים.</p></div>';
    if (imp || keep) h += '<div class="lp-t">' +
      (imp ? '<div class="lp-i"><h3>נקודות לשיפור</h3><div class="txt">' + esc(imp) + '</div></div>' : '') +
      (keep ? '<div class="lp-k"><h3>נקודות לשימור</h3><div class="txt">' + esc(keep) + '</div></div>' : '') + '</div>';
    if (!imp && !keep && !goals && !focus.length) h += '<div class="muted">בתצפית הקודמת לא נכתב משוב מילולי.</div>';
  }
  return h;
}
/* תצפית קודמת הגיעה מהשרת: מעדכנים רק את החלק שלה. ציור של כל הטופס היה זורק את הסמן באמצע הקלדה */
function prevUpd(r) {
  var el = document.getElementById('fPrev');
  if (el && FORM && String(FORM.prevR) === String(r)) el.innerHTML = prevHtml(DETAIL[r], focusCrit(FORM.f.mashakit));
  if (RD && String(RD.r) === String(r)) rdFill();
}
/* הציון בכל קריטריון בתצפית הקודמת. לחיצה פותחת את מה שנכתב עליו */
function prevCrits(p) {
  var pp = prevOf(p);
  return '<div class="lp-c" role="group" aria-label="הציון בכל קריטריון בתצפית הקודמת">' + D.cfg.criteria.map(function (c, i) {
    var v = p.c[i], num = typeof v === 'number', w = pp && typeof pp.c[i] === 'number' ? pp.c[i] : null, up = num && w !== null ? v - w : 0;
    return '<button type="button" class="lp-b' + (num ? ' sv' + v : '') + '" data-act="rdOpen" data-r="' + p.r + '" data-i="' + i + '"><span>' + esc(c.label) + '</span><b class="num">' + (num ? v : v === '-' ? 'לא נצפה' : '—') + '</b>' +
      (up ? '<small>' + (up > 0 ? 'עלה' : 'ירד') + ' מ-' + w + '</small>' : '') + '</button>';
  }).join('') + '</div>';
}
function followPanel(f) {
  var L = prevList(f), p = L[0];
  if (!p) { FORM.focus = []; FORM.prevR = null; return ''; }
  var x = DETAIL[p.r], pp = prevOf(p);
  FORM.prevR = p.r;
  if (!x) loadDetail(p.r);
  var focus = focusCrit(f.mashakit);
  FORM.focus = focus.map(function (x) { return x.i; });
  var d = pp && pp.s !== null && p.s !== null ? r1(p.s - pp.s) : null;
  var meta = [[p.sc, p.ra].filter(Boolean).join(', '), [p.sh, p.k && 'כיתה ' + p.k].filter(Boolean).join(', '), p.le, p.ob && 'צפה: ' + p.ob].filter(Boolean);
  var h = '<div class="sheet follow focus"><div class="hd"><h2>🎯 מה לבדוק היום</h2>' +
    '<span class="note">לפי התצפית הקודמת: ' + fmtD(p.d) + ' · ' + esc(ago(p.d)) + '</span><span class="sp"></span>' +
    scHtml(p.s, { miss: p.sm }) + '</div><div class="bd">' +
    '<div class="lp-m"><p>' + meta.map(esc).join(' · ') + (d === null ? '' : '<br>' + (d ? dltHtml(d) + ' מהתצפית שלפניה (' + f1(pp.s) + ')' : 'אותו ציון כמו בתצפית שלפניה')) + (p.fo ? '<br>בתצפית ההיא נכתב: ' + esc(p.fo) : '') + '</p>' +
    '<button type="button" class="btn lp-open" data-act="rdOpen" data-r="' + p.r + '">' + ic('book') + 'קרא את התצפית הקודמת</button></div>' +
    prevCrits(p) + '<div id="fPrev">' + prevHtml(x, focus) + '</div>';
  h += '<div class="fld" style="margin-top:12px"><span class="lb">בסוף השיעור: האם ניכר שיפור בנקודות האלה?</span><div class="seg" role="group">' +
    D.cfg.follow.map(function (v) { return '<button type="button" class="' + (f.follow === v ? 'on' : '') + '" data-act="fSeg" data-k="follow" data-val="' + esc(v) + '" aria-pressed="' + (f.follow === v) + '">' + esc(v) + '</button>'; }).join('') +
    '</div></div>' +
    '<div class="fld"><label for="fFollowNote">במה ראית שיפור, ומה עדיין דורש עבודה? <span class="opt">רשות</span></label>' +
    '<textarea id="fFollowNote" class="in" data-f="followNote">' + esc(f.followNote) + '</textarea></div>';
  return h + '</div></div>';
}


/* ---------- חלונית "התצפית הקודמת" ----------
   נפתחת לצד הטופס (בטלפון: מלמטה), בלי לצאת ממנו: קוראים וממלאים יחד.
   יושבת מחוץ ל-#main, ולכן ציור מחדש של הטופס לא סוגר אותה ולא מזיז את הגלילה בה. */
var RD = null;
function rdNarrow() { return window.innerWidth < 960; }
/* הטופס נעשה צר או רחב: מה שהיה מול העיניים נשאר במקום */
function rdLayout(on) {
  var a = null, at = 0;
  if (!rdNarrow()) $$('#main .rub, #main .fld, #main .lp-c').some(function (e) { var t = e.getBoundingClientRect().top; if (t > 60) { a = e; at = t; return true; } return false; });
  document.body.classList.toggle('rd-on', on);
  if (a) window.scrollBy(0, a.getBoundingClientRect().top - at);
}
function rdHtml(o) {
  var x = DETAIL[o.r], pv = prevOf(o);
  var h = '<p class="rd-m">' + [[o.sc, o.ra].filter(Boolean).join(', '), [o.sh, o.k && 'כיתה ' + o.k].filter(Boolean).join(', '), o.le, o.ob && 'צפה: ' + o.ob].filter(Boolean).map(esc).join(' · ') + '</p>';
  var texts = '';
  if (!x) texts = skel('text', 'טוען את התצפית…');
  else if (x.err) texts = '<div class="empty">' + esc(x.err) + '<br><button type="button" class="btn sm" data-act="rdRetry">' + ic('refresh') + 'נסה שוב</button></div>';
  else {
    var parts = obsParts(o, x);
    texts = (parts.length ? parts.map(function (p) { return '<div class="txt-b"><h3>' + esc(p[0]) + '</h3><div class="txt">' + esc(p[1]) + '</div></div>'; }).join('') : '<div class="muted">לא נכתב משוב מילולי.</div>') + quotesRead(x);
    if (o.fo || x.followNote) texts += '<div class="txt-b"><h3>מעקב מהתצפית שלפניה</h3><div class="txt">' + esc([o.fo, x.followNote].filter(Boolean).join('\n')) + '</div></div>';
  }
  h += '<h3 class="rd-h">ציון בכל קריטריון</h3>' + (pv ? '<p class="sub">הקו בפס: הציון בתצפית שלפניה</p>' : '');
  D.cfg.criteria.forEach(function (c, i) { h += '<div data-rdc="' + i + '">' + critRow(o, c, i, x && x.details ? x.details[i] : '', pv) + '</div>'; });
  return h + '<h3 class="rd-h">משוב מילולי</h3>' + texts;
}
function rdFill() {
  var el = $('#rdB'), o = RD && X.byRow[RD.r]; if (!el || !o) return;
  var keep = el.dataset.r === String(RD.r) ? el.scrollTop : 0;
  el.dataset.r = RD.r;
  $('#rdS').innerHTML = scHtml(o.s, { miss: o.sm });
  $('#rdL').innerHTML = RD.l.length < 2 ? '<span class="rd-d">' + fmtD(o.d) + ', ' + esc(ago(o.d)) + '</span>' : RD.l.map(function (y) {
    var on = y.r === o.r;
    return '<button type="button" class="' + (on ? 'on' : '') + '" data-act="rdPick" data-r="' + y.r + '" aria-pressed="' + on + '">' + fmtD(y.d) + (y.s === null ? '' : ' <b>' + f1(y.s) + '</b>') + '</button>';
  }).join('');
  el.innerHTML = rdHtml(o);
  el.scrollTop = keep;
  if (RD.i !== null) {
    var row = $('[data-rdc="' + RD.i + '"]', el);
    if (row) { el.scrollTop += row.getBoundingClientRect().top - el.getBoundingClientRect().top - 8; row.classList.add('rd-at'); }
    if (DETAIL[o.r]) RD.i = null;
  }
  if (!DETAIL[o.r]) loadDetail(o.r);
}
ACT.rdOpen = function (el) {
  if (!FORM) return;
  var l = prevList(FORM.f), r = +el.dataset.r || (l[0] && l[0].r); if (!r) return;
  var was = RD;
  RD = { r: r, l: l.slice(0, 8), m: FORM.f.mashakit, i: el.dataset.i === undefined ? null : +el.dataset.i };
  if (!was) {
    var d = document.createElement('aside');
    d.id = 'rd'; d.className = 'rd no-print'; d.setAttribute('aria-label', 'התצפית הקודמת, לקריאה');
    d.innerHTML = '<div class="rd-hd"><h2 id="rdT" tabindex="-1">תצפיות קודמות</h2><span id="rdS"></span><button type="button" class="rd-x" data-act="rdClose" aria-label="סגור את התצפית הקודמת">' + ic('x') + '</button></div>' +
      '<div class="rd-l" id="rdL" role="group" aria-label="בחירת תצפית"></div><div class="rd-b" id="rdB" tabindex="0" role="region" aria-label="תוכן התצפית הקודמת"></div>';
    document.body.appendChild(d);
    rdLayout(true);
  }
  $('#rdT').textContent = FORM.f.mashakit;
  rdFill(); rdBtns();
  $('#rdT').focus({ preventScroll: true });
};
ACT.rdPick = function (el) { if (RD) { RD.r = +el.dataset.r; RD.i = null; rdFill(); var b = $('#rdL .on'); if (b) b.focus({ preventScroll: true }); } };
ACT.rdRetry = function () { if (RD) { delete DETAIL[RD.r]; rdFill(); if (FORM && FORM.prevR === RD.r) prevUpd(RD.r); } };
ACT.rdClose = function () {
  var d = $('#rd'), inside = d && d.contains(document.activeElement); RD = null;
  if (d) { d.parentNode.removeChild(d); rdLayout(false); }
  rdBtns();
  var b = inside && $$('.sb-prev,.lp-open').filter(function (x) { return x.offsetParent; }).pop(); if (b) b.focus({ preventScroll: true });
};
ACT.rdToggle = function (el) { if (RD) ACT.rdClose(); else ACT.rdOpen(el); };
function rdBtns() { $$('.sb-prev').forEach(function (b) { b.setAttribute('aria-expanded', !!RD); }); }
/* אחרי כל ציור: החלונית נסגרת כשיצאו מהטופס או כשנבחרה מש"קית אחרת */
function rdSync() { if (RD && (ST.view !== 'form' || !FORM || FORM.f.mashakit !== RD.m)) ACT.rdClose(); else rdBtns(); }
document.addEventListener('keydown', function (ev) { if (ev.key === 'Escape' && RD && !_dlg) { ev.preventDefault(); ACT.rdClose(); } }, true);
/* בטלפון המקלדת והחלונית לא נכנסות יחד: כשמתחילים לכתוב היא נסגרת, והכפתור שלה נשאר למטה */
document.addEventListener('focusin', function (ev) {
  if (RD && rdNarrow() && ev.target.closest && ev.target.closest('#main') && /^(TEXTAREA|INPUT|SELECT)$/.test(ev.target.tagName)) ACT.rdClose();
});


/* ---------- מחוון: מה אומר כל ציון ----------
   הסבר קצר לציונים 1, 3 ו-5 (2 ו-4 — בין לבין), כדי שכל המתצפתים
   יפרשו את הסולם אותו דבר. התוכן מוגדר בשרת, ב-WEB.RUBRIC. */
function rubricHtml(c, i, v) {
  var R = c.rubric;
  if (!R || !R.length) return '';
  var open = FORM.rub && FORM.rub[i];
  var at = { 1: 0, 3: 1, 5: 2 }[v];
  var h = '<div class="rubric">';
  if (at !== undefined && !open) h += '<div class="rb-now"><b>' + v + ':</b> ' + esc(R[at]) + '</div>';
  h += '<button type="button" class="rb-t" data-act="fRub" data-i="' + i + '" aria-expanded="' + (open ? 'true' : 'false') + '">' + (open ? 'הסתר מחוון' : 'מה כל ציון אומר?') + '</button>';
  if (open) h += '<dl class="rb">' + [[1, 0], [3, 1], [5, 2]].map(function (p) {
    return '<dt class="r' + p[0] + (v === p[0] ? ' on' : '') + '">' + p[0] + '</dt><dd' + (v === p[0] ? ' class="on"' : '') + '>' + esc(R[p[1]]) + '</dd>';
  }).join('') + '<dt class="mid">2 או 4</dt><dd class="mid">בין לבין</dd></dl>';
  return h + '</div>';
}
ACT.fRub = function (el) { FORM.rub = FORM.rub || {}; var i = el.dataset.i; FORM.rub[i] = !FORM.rub[i]; render(); };


/* ---------- בנק המלצות ----------
   המלצות מוכנות לנקודות לשיפור, לפי קריטריון. הקריטריונים עם הציון הנמוך
   מוצגים ראשונים. לחיצה מוסיפה את ההמלצה לסוף הטקסט. */
var KEEPEX = null;   // דוגמאות מהתצפיות, נטען פעם אחת בכל טעינת דף
ACT.bankOpen = function (el) {
  var fld = (el && el.dataset && el.dataset.f) === 'keep' ? 'keep' : 'improve', bk = fld === 'keep' ? 'bankKeep' : 'bank';
  var cr = D.cfg.criteria, sc = FORM.f.scores;
  if (fld === 'keep' && !KEEPEX) {
    KEEPEX = 'loading';
    call('apiKeepExamples').then(function (r) { KEEPEX = r; }).catch(function () { KEEPEX = { crit: [], general: [] }; })
      .then(function () { if (_dlg && $('.bank.keep')) ACT.bankOpen({ dataset: { f: 'keep' } }); });
  }
  var ex = fld === 'keep' && KEEPEX && KEEPEX !== 'loading' ? KEEPEX : null;
  var order = cr.map(function (c, i) { return i; }).filter(function (i) { return (cr[i][bk] || []).length || (ex && (ex.crit[i] || []).length); });
  // לשיפור: הציון הנמוך קודם. לשימור: הציון הגבוה קודם.
  order.sort(function (a, b) {
    var x = typeof sc[a] === 'number' ? sc[a] : (fld === 'keep' ? -9 : 9), y = typeof sc[b] === 'number' ? sc[b] : (fld === 'keep' ? -9 : 9);
    return (fld === 'keep' ? y - x : x - y) || a - b;
  });
  var h = '<div class="db bank' + (fld === 'keep' ? ' keep' : '') + '">';
  if (!order.length) h += '<div class="callout warn"><div class="x"><b>הבנק עדיין ריק</b><br>' +
    (fld === 'keep' ? 'הניסוחים לשימור מגיעים מהשרת. כנראה שהקובץ WebApp בעורך לא עודכן לגרסה ' + esc(UI_VERSION) + ' (או שלא נוצרה גרסה חדשה בפריסה).' : 'אין המלצות מוגדרות.') + '</div></div>';
  if (fld === 'keep') h += '<p class="sub bank-lead">ניסוחים מוכנים לכל קריטריון, ודוגמאות אמיתיות שמתצפתים כתבו בתוכנית על ציונים גבוהים. לחיצה מוסיפה לטקסט, ואפשר לערוך אחר כך.' +
    (KEEPEX === 'loading' ? ' <span class="muted">טוען דוגמאות מהתצפיות…</span>' : '') + '</p>';
  order.forEach(function (i) {
    var c = cr[i], v = sc[i];
    h += '<h3>' + esc(c.label) + (typeof v === 'number' ? ' <span class="chip ' + (v <= 2 ? 'red' : v === 3 ? 'yellow' : v >= 4 ? 'green' : 'plain') + '">ציון ' + v + '</span>' : '') + '</h3><div class="opts">' +
      (c[bk] || []).map(function (t, k) { var used = String(FORM.f[fld] || '').indexOf(t) !== -1; return '<button type="button" class="opt' + (used ? ' used' : '') + '" data-act="bankAdd" data-f="' + fld + '" data-i="' + i + '" data-k="' + k + '"' + (used ? ' disabled' : '') + '><b>' + esc(t) + '</b></button>'; }).join('') + '</div>';
    if (ex && (ex.crit[i] || []).length) {
      h += '<details class="bank-ex"' + ((c[bk] || []).length ? '' : ' open') + '><summary>' + ex.crit[i].length + ' דוגמאות מתצפיות בתוכנית</summary><div class="opts">' +
        ex.crit[i].map(function (t, k) { var used = String(FORM.f.keep || '').indexOf(t) !== -1; return '<button type="button" class="opt ex' + (used ? ' used' : '') + '" data-act="bankAdd" data-f="keep" data-x="' + i + '" data-k="' + k + '"' + (used ? ' disabled' : '') + '><b>' + esc(t) + '</b><span>מתוך תצפית</span></button>'; }).join('') + '</div></details>';
    }
    if (fld === 'improve' && (c.materials || []).length) h += '<div class="mat">חומרי הדרכה: ' + c.materials.map(function (m) { return '<a href="' + esc(m[1]) + '" target="_blank" rel="noopener">' + esc(m[0]) + '</a>'; }).join(' · ') + '</div>';
  });
  if (ex && (ex.general || []).length) {
    h += '<h3>מתוך תצפיות מצטיינות (85 ומעלה)</h3><div class="opts">' + ex.general.map(function (t, k) {
      var used = String(FORM.f.keep || '').indexOf(t) !== -1;
      return '<button type="button" class="opt ex' + (used ? ' used' : '') + '" data-act="bankAdd" data-f="keep" data-x="g" data-k="' + k + '"' + (used ? ' disabled' : '') + '><b>' + esc(t) + '</b><span>מתוך תצפית</span></button>';
    }).join('') + '</div>';
  }
  h += '</div><div class="df"><button type="button" class="btn" data-act="dlgClose">סגור</button></div>';
  var keepScroll = _dlg && $('.dlg .bank') ? $('.dlg .bank').scrollTop : 0;
  if (_dlg) closeDlg(null);
  openDlg({ title: fld === 'keep' ? 'בנק ניסוחים לנקודות לשימור' : 'בנק המלצות לנקודות לשיפור', html: h });
  if (keepScroll) { var b = $('.dlg .bank'); if (b) b.scrollTop = keepScroll; }
};
ACT.bankAdd = function (el) {
  var fld = el.dataset.f === 'keep' ? 'keep' : 'improve', t;
  if (el.dataset.x !== undefined) t = el.dataset.x === 'g' ? KEEPEX.general[+el.dataset.k] : KEEPEX.crit[+el.dataset.x][+el.dataset.k];
  else t = D.cfg.criteria[+el.dataset.i][fld === 'keep' ? 'bankKeep' : 'bank'][+el.dataset.k];
  var cur = String(FORM.f[fld] || '').replace(/\s+$/, '');
  if (cur.indexOf(t) === -1) FORM.f[fld] = (cur ? cur + '\n' : '') + '• ' + t;
  formTouch();
  var ta = $(fld === 'keep' ? '#fKeep' : '#fImp'); if (ta) { ta.value = FORM.f[fld]; ta.classList.remove('err'); }
  delete FORM.miss[fld];
  el.classList.add('used'); el.disabled = true;
  toast(fld === 'keep' ? 'נוסף לנקודות לשימור' : 'נוסף לנקודות לשיפור');
};


/* ---------- שלבי הטופס: סרגל התקדמות וסטטוס חי ---------- */
var STEPS = [
  { t: 'מי נצפתה', k: ['mashakit', 'rashut', 'school'] },
  { t: 'השיעור', k: ['date', 'klass', 'shift', 'lesson'] },
  { t: 'מי צפה', k: ['role', 'observer'] },
  { t: 'ציונים', k: ['scores'] },
  { t: 'סיכום ומשוב', k: ['keep', 'improve'] }
];
function stepState(f) {
  var L = D.cfg.labels || {};
  return STEPS.map(function (st) {
    var miss = [], filled = 0, total = 0;
    st.k.forEach(function (k) {
      if (k === 'scores') {
        var n = f.scores.filter(function (x) { return x !== null; }).length;
        total += f.scores.length; filled += n;
        if (n < f.scores.length) miss.push((f.scores.length - n) + ' ציונים');
      } else {
        total++;
        if (String(f[k] || '').trim()) filled++; else miss.push(L[k] || k);
      }
    });
    return { t: st.t, done: !miss.length, some: filled > 0, miss: miss };
  });
}
/* כרטיס התצפית בראש הטופס: מתמלא תוך כדי ההזנה */
function formHead() {
  var f = FORM.f, n = f.mashakit;
  var it = function (icon, v, ph) { return '<span class="fh-i' + (v ? ' on' : '') + '">' + ic(icon) + esc(v || ph) + '</span>'; };
  return '<span class="fh-av' + (n ? ' on' : '') + '" aria-hidden="true">' + (n ? esc(n.split(/\s+/).map(function (w) { return w.charAt(0); }).slice(0, 2).join('')) : ic('user')) + '</span>' +
    '<div class="fh-t"><b>' + esc(n || 'עוד לא נבחרה מש"קית') + '</b><div class="fh-l">' +
    it('home', [f.school, f.rashut].filter(Boolean).join(', '), 'בית ספר') + it('book', [f.shift, f.klass && 'כיתה ' + f.klass].filter(Boolean).join(', '), 'שיעור') +
    it('list', f.date ? fmtD(f.date) : '', 'תאריך') + it('eye', f.observer, 'מתצפת') + '</div></div>';
}
/* מד הציון: קשת כמו בלוגו. עד שיש ציון היא מראה כמה קריטריונים מולאו */
function gaugeState() {
  var s = calcScore(FORM.f.scores), has = !s.miss && s.v !== null;
  return { p: has ? s.v : s.n / D.cfg.criteria.length * 100, cls: 'gv ' + (!has ? 'wait' : s.v < D.cfg.low ? 'low' : s.v >= 85 ? 'high' : 'mid') };
}
function gaugeSvg(g) {
  g = g || gaugeState();
  var a = Math.PI * (1 - D.cfg.low / 100);
  return '<svg viewBox="0 0 220 118" class="' + g.cls + '"><path class="g-bg" d="M18 110A92 92 0 0 1 202 110"/>' +
    '<path class="g-v" pathLength="100" style="stroke-dasharray:' + g.p.toFixed(1) + ' 200" d="M18 110A92 92 0 0 1 202 110"/>' +
    '<path class="g-t" d="M' + [79, 105].map(function (r) { return (110 + r * Math.cos(a)).toFixed(1) + ' ' + (110 - r * Math.sin(a)).toFixed(1); }).join('L') + '"/></svg>';
}
/* במקום, בלי לצייר מחדש, כדי שהקשת תנוע אל הציון החדש */
function gaugeUpd() {
  var s = document.querySelector('#fGauge svg'); if (!s) return;
  var g = gaugeState(); s.setAttribute('class', g.cls); s.querySelector('.g-v').style.strokeDasharray = g.p.toFixed(1) + ' 200';
}
function critBars() {
  return D.cfg.criteria.map(function (c, i) {
    var v = FORM.f.scores[i], num = typeof v === 'number';
    return '<button type="button" class="cb' + (num ? ' sv' + v : '') + '" data-act="fJumpCrit" data-i="' + i + '" aria-label="' + esc(c.label + ': ' + (num ? v + ' מתוך 5' : v === '-' ? 'לא נצפה' : 'עוד לא דורג')) + '"><span class="l">' + esc(c.label) + '</span>' +
      '<span class="tr"><i style="width:' + (num ? v * 20 : 0) + '%"></i></span><span class="v">' + (num ? v : v === '-' ? '✕' : '·') + '</span></button>';
  }).join('');
}
function stepperHtml() {
  return '<nav class="stepper no-print" aria-label="שלבי הטופס"><ol>' + STEPS.map(function (st, i) {
    return '<li><button type="button" data-act="fJump" data-s="' + (i + 1) + '" id="sp' + (i + 1) + '"><span class="n">' + (i + 1) + '</span><span class="t">' + esc(st.t) + '</span></button></li>';
  }).join('') + '</ol></nav>';
}
function updSteps() {
  if (!FORM || ST.view !== 'form') return;
  var S = stepState(FORM.f), done = 0, all = [];
  S.forEach(function (x, i) {
    if (x.done) done++; else all = all.concat(x.miss);
    var b = document.getElementById('sp' + (i + 1));
    if (b) {
      b.className = x.done ? 'done' : (x.some ? 'some' : '');
      b.setAttribute('aria-label', 'שלב ' + (i + 1) + ': ' + x.t + (x.done ? ', הושלם' : ', חסר: ' + x.miss.join(', ')));
      b.querySelector('.n').textContent = x.done ? '✓' : String(i + 1);
    }
    var sh = document.getElementById('st' + (i + 1));
    if (sh) sh.classList.toggle('ok', x.done);
    var hd = document.getElementById('ss' + (i + 1));
    if (hd) {
      hd.className = 'st-state' + (x.done ? ' ok' : '');
      hd.textContent = x.done ? '✓ הושלם' : (x.some ? 'חסר: ' + x.miss.join(', ') : '');
    }
  });
  var el = document.getElementById('fHead'); if (el) el.innerHTML = formHead();
  foldApply(S);
  gaugeUpd();
  el = document.getElementById('fBars'); if (el) el.innerHTML = critBars();
  var m = document.getElementById('fMissing');
  if (m) m.textContent = done === S.length ? '✓ הכל מוכן לסיום' : done + ' מתוך ' + S.length + ' שלבים הושלמו';
}
ACT.fJump = function (el) {
  var t = document.getElementById('st' + el.dataset.s);
  if (!t) return;
  foldOpen(+el.dataset.s);
  t.scrollIntoView({ behavior: 'smooth', block: 'start' });
  var f = t.querySelector('button.in,input,select,textarea,.rate button');
  if (f) setTimeout(function () { try { f.focus({ preventScroll: true }); } catch (e) {} }, 350);
};


/* ---------- שמירה אוטומטית לשרת ----------
   טיוטה בגיליון, בשקט, בלי לצאת מהטופס (ראו "שמירה" למעלה).
   תצפית שכבר הוגשה לא נשמרת אוטומטית: עריכה שלה נשמרת במכשיר עד "שמור שינויים". */
var AUTO_MS = window.__AUTOSAVE_MS || 30000;   // ניסיון חוזר, למשל אחרי ניתוק
function hhmm() { var d = new Date(); return ('0' + d.getHours()).slice(-2) + ':' + ('0' + d.getMinutes()).slice(-2); }
function canAutoSave(F) { return !!(F && !F.wasDone && !F.noAuto && F.f.mashakit && F.f.date); }
function autoLine() {
  var F = FORM;
  if (!F) return '';
  if (F.wasDone) return F.dirty ? 'יש שינויים שעוד לא נשמרו — הם שמורים במכשיר עד "שמור שינויים"' : '';
  if (F.autoBusy) return 'שומר…';
  if (F.autoErr) return /[א-ת]/.test(F.autoErr) && !/^אין חיבור/.test(F.autoErr)
    ? '⚠ עוד לא נשמר בגיליון (שמור במכשיר): ' + F.autoErr
    : '⚠ אין חיבור לשרת — הכל שמור במכשיר, וננסה שוב בעוד רגע';
  if (!F.f.mashakit) return F.dirty ? 'נשמר במכשיר · ייכנס לגיליון כטיוטה מרגע שתבחר מש"קית' : 'בחר מש"קית, ומאותו רגע כל מה שתכתוב יישמר כטיוטה';
  if (F.noAuto) return 'נשמר במכשיר (תצפית דומה כבר קיימת — ההחלטה בהגשה)';
  if (F.dirty) return F.autoAt ? 'נשמר כטיוטה ב-' + F.autoAt + ' · שומר את השינויים האחרונים…' : 'שומר כטיוטה…';
  return F.autoAt ? '✓ נשמר כטיוטה ב-' + F.autoAt : '';
}
function autoStatus() {
  var el = document.getElementById('fAuto');
  if (!el || !FORM) return;
  el.textContent = autoLine();
  el.className = 'auto-st' + (FORM.autoErr ? ' bad' : (!FORM.dirty && FORM.autoAt ? ' good' : ''));
}
function autoSave(Fx) {
  var F = Fx || FORM;
  if (!F || !F.dirty || F.saving || F.loading || F.loadErr || F.saved || F.autoBusy || !canAutoSave(F)) return null;
  if (!Fx && ST.view !== 'form') return null;
  var ver = F.ver;
  F.autoBusy = true;
  autoStatus();
  F.autoP = call('apiSave', savePayload(F, false, false)).then(function (res) {
    F.autoBusy = false; F.autoP = null;
    if (res && res.dup) { F.noAuto = true; autoStatus(); return; }
    var o = res.obs;
    DETAIL[o.r] = o.x;
    F.v = o.x && o.x.v || null; F.oid = o.x && o.x.oid || null; delete o.x;
    var at = -1;
    D.obs.forEach(function (x, i) { if (x.r === o.r) at = i; });
    if (at >= 0) D.obs[at] = o; else D.obs.push(o);
    F.row = o.r; F.fp = fpOf(o); F.key = 'r' + o.r; F.autoErr = false;
    // הטופס עובר להיות עריכה של הטיוטה. בלי זה, ציור מחדש של המסך היה פותח טופס ריק
    if (FORM === F && ST.view === 'form') ST.p = { r: o.r };
    if (F.ver === ver) { F.dirty = false; F.dirtyAt = 0; }
    if (FORM === F || !FORM) draftWrite(F);
    F.autoAt = hhmm();
    recompute();
    autoStatus();
    if (F.dirty && FORM === F) { clearTimeout(_srvT); _srvT = setTimeout(function () { autoSave(); }, SAVE_IDLE); }
  }).catch(function (e) {
    F.autoBusy = false; F.autoP = null; F.autoErr = cleanErr(e);
    autoStatus();
  });
  return F.autoP;
}
setInterval(function () { autoSave(); }, AUTO_MS);


/* ---------- מה לבדוק היום: הקריטריונים החלשים שלה ----------
   עד 2 קריטריונים: ממוצע 3 התצפיות האחרונות שהסתיימו (או הציון בתצפית הקודמת) 3 ומטה. */
function focusCrit(name) {
  var list = X.valid.filter(function (o) { return o.m === name && o.dn && (!FORM || o.r !== FORM.row); })
    .sort(function (a, b) { return a.d < b.d ? 1 : -1; }).slice(0, 3);
  if (!list.length) return [];
  return D.cfg.criteria.map(function (c, i) {
    var v = list.map(function (o) { return o.c[i]; }).filter(function (x) { return typeof x === 'number'; });
    if (!v.length) return null;
    var avg = v.reduce(function (a, b) { return a + b; }, 0) / v.length, last = typeof list[0].c[i] === 'number' ? list[0].c[i] : null;
    var why = v.length >= 2 ? 'ממוצע ' + (Math.round(avg * 10) / 10) + ' ב-' + v.length + ' תצפיות' : 'קיבלה ' + last + ' בפעם הקודמת';
    return { i: i, avg: avg, last: last, why: why };
  }).filter(function (x) { return x && (x.avg <= 3 || (x.last !== null && x.last <= 2)); })
    .sort(function (a, b) { return a.avg - b.avg || a.i - b.i; }).slice(0, 2);
}
ACT.fJumpCrit = function (el) {
  var r = $('.rub[data-rub="' + el.dataset.i + '"]');
  foldOpen(4);
  if (r) { r.scrollIntoView({ block: 'center', behavior: 'smooth' }); r.classList.add('flash'); setTimeout(function () { r.classList.remove('flash'); }, 1600); }
};


/* ---------- מתגברות נוספות: תפקוד והערה לכל אחת ---------- */
function boostsExtraHtml(f) {
  var cfg = D.cfg, fns = cfg.boostFn.filter(function (x) { return x !== cfg.noBoostFn; });
  var h = '<div class="bx-list">';
  (f.boosts || []).forEach(function (b, i) {
    h += '<div class="bx" data-bx="' + i + '"><div class="bx-hd"><b>מתגברת נוספת: ' + esc(b.n) + '</b>' +
      '<button type="button" class="btn ghost sm" data-act="bxDel" data-i="' + i + '" aria-label="הסר את ' + esc(b.n) + '">' + ic('x') + 'הסר</button></div>' +
      '<div class="fld"><span class="lb" id="bxl' + i + '">התפקוד של ' + esc(b.n) + '</span><div class="seg" role="group" aria-labelledby="bxl' + i + '">' +
      fns.map(function (x) { return '<button type="button" class="' + (b.f === x ? 'on' : '') + '" data-act="bxFn" data-i="' + i + '" data-val="' + esc(x) + '" aria-pressed="' + (b.f === x) + '">' + esc(x) + '</button>'; }).join('') + '</div></div>' +
      '<div class="fld"><label for="bxn' + i + '">הערות על ' + esc(b.n) + ' <span class="opt">רשות</span></label><textarea id="bxn' + i + '" class="in" data-bxn="' + i + '">' + esc(b.note || '') + '</textarea></div></div>';
  });
  if ((f.boosts || []).length < 10) h += '<button type="button" class="btn ghost sm bx-add" data-act="bxAdd">' + ic('plus') + 'הוסף מתגברת נוספת</button>';
  return h + '</div>';
}
ACT.bxAdd = function () {
  var f = FORM.f, taken = [f.mashakit, f.boost].concat((f.boosts || []).map(function (b) { return b.n; })), items = [];
  activeFirst().forEach(function (n) { if (taken.indexOf(n) === -1) items.push({ v: n, t: n, s: X.people[n].ra.join(' / ') }); });
  pick({ title: 'מתגברת נוספת', items: items, cur: '', custom: true, customLabel: 'שם שאינו ברשימה:' }).then(function (v) {
    if (v === null || !v || taken.indexOf(v) !== -1) return;
    (f.boosts = f.boosts || []).push({ n: v, f: '', note: '' });
    formTouch(); render();
  });
};
ACT.bxDel = function (el) { FORM.f.boosts.splice(+el.dataset.i, 1); formTouch(); render(); };
ACT.bxFn = function (el) {
  var b = FORM.f.boosts[+el.dataset.i]; if (!b) return;
  b.f = b.f === el.dataset.val ? '' : el.dataset.val;
  formTouch();
  $$('button', el.parentNode).forEach(function (x) { var on = b.f === x.dataset.val; x.classList.toggle('on', on); x.setAttribute('aria-pressed', on); });
};

/* ---------- ציטוטים נבחרים מהשיעור ---------- */
function quotesHtml(f) {
  var q = f.quotes || [];
  var h = '<div class="fld qs"><div class="lbl-row"><span class="lb">ציטוטים נבחרים מהשיעור <span class="opt">רשות · מה נאמר בכיתה, על ידי המש"קית או התלמידים</span></span></div>';
  q.forEach(function (x, i) {
    h += '<div class="q-row"><input class="in" id="qt' + i + '" data-qt="' + i + '" value="' + esc(x.t) + '" maxlength="400" aria-label="ציטוט ' + (i + 1) + '" placeholder="לדוגמה: &quot;אני רוצה לנסות לבד&quot; — תלמיד, אחרי המשימה">' +
      '<button type="button" class="btn sm q-star' + (x.s ? ' on' : '') + '" data-act="qStar" data-i="' + i + '" aria-pressed="' + !!x.s + '" title="ראוי להפצה לכל המנה&quot;דים והמפקדות">' + (x.s ? '★ להפצה' : '☆ להפצה') + '</button>' +
      '<button type="button" class="btn ghost sm" data-act="qDel" data-i="' + i + '" aria-label="מחק ציטוט ' + (i + 1) + '">' + ic('x') + '</button></div>';
  });
  if (q.length < 20) h += '<button type="button" class="btn ghost sm" data-act="qAdd">' + ic('plus') + 'הוסף ציטוט</button>';
  return h + '</div>';
}
ACT.qAdd = function () {
  (FORM.f.quotes = FORM.f.quotes || []).push({ t: '', s: false });
  formTouch(); render();
  var i = FORM.f.quotes.length - 1, el = document.getElementById('qt' + i); if (el) el.focus();
};
ACT.qDel = function (el) { FORM.f.quotes.splice(+el.dataset.i, 1); formTouch(); render(); };
ACT.qStar = function (el) {
  var q = FORM.f.quotes[+el.dataset.i]; if (!q) return;
  q.s = !q.s; formTouch();
  el.classList.toggle('on', q.s); el.setAttribute('aria-pressed', q.s); el.textContent = q.s ? '★ להפצה' : '☆ להפצה';
};

/* ---------- טלפון: יותר מקום לכתיבה ----------
   בזמן הקלדה או גלילה למטה סרגל ההגשה מצטמצם לשורה אחת והתפריט התחתון מוסתר.
   חוזרים כשגוללים למעלה, כשמפסיקים להקליד או בסוף הטופס. */
var _fsT = null, _fsY = 0, _fsU = 0;
// רק גלילה של האצבע מצמצמת, לא קפיצה של האתר עצמו (חזרה למקום, מעבר לשלב)
['touchmove', 'wheel'].forEach(function (e) { document.addEventListener(e, function () { _fsU = Date.now(); }, { passive: true }); });
function fSlim(on) { document.body.classList.toggle('fslim', !!on && ST.view === 'form' && !isWide()); }
function fTyping() { var a = document.activeElement; return !!a && /^(TEXTAREA|INPUT)$/.test(a.tagName) && !/^(checkbox|radio|date|button)$/.test(a.type) && !!$('#main') && $('#main').contains(a); }
document.addEventListener('focusin', function () { if (ST.view === 'form' && fTyping()) { clearTimeout(_fsT); fSlim(true); } });
// השהיה: אחרת הסרגל זז מתחת לאצבע באמצע לחיצה על "הגש"
document.addEventListener('focusout', function () { clearTimeout(_fsT); _fsT = setTimeout(function () { if (!fTyping()) fSlim(false); }, 450); });
window.addEventListener('scroll', function () {
  if (ST.view !== 'form') { if (document.body.classList.contains('fslim')) fSlim(false); return; }
  var y = window.scrollY, dy = y - _fsY, left = document.documentElement.scrollHeight - innerHeight - y;
  if (Math.abs(dy) < 8) return;
  _fsY = y;
  if (fTyping()) return;
  if (dy > 0 && Date.now() - _fsU > 1500) return;
  fSlim(dy > 0 && y > 200 && left > 160);
}, { passive: true });

/* קיפול שלב שהושלם, בטלפון. מתקפל לבד רק שלב מלא שכבר עלה מעל המסך, כשממשיכים
   לשלב הבא, והגלילה מתוקנת כך ששום דבר לא זז מתחת לאצבע. הנתונים ב-FORM ולא נוגעים בהם.
   שלב שהמשתמש פתח בעצמו נשאר פתוח. */
function foldApply(S) {
  var F = FORM.fold || (FORM.fold = {});
  (S || stepState(FORM.f)).forEach(function (x, i) {
    var k = i + 1, sh = document.getElementById('st' + k), b = document.getElementById('sx' + k);
    if (!sh || !b) return;
    if (!x.done) delete F[k];
    var on = !!F[k] && !isWide();
    sh.classList.toggle('folded', on);
    b.hidden = !x.done || isWide();
    b.setAttribute('aria-expanded', String(!on));
    b.setAttribute('aria-label', (on ? 'פתח את השלב ' : 'קפל את השלב ') + x.t);
  });
}
function foldOpen(k) { if (!FORM) return; (FORM.foldNo || (FORM.foldNo = {}))[k] = 1; if (FORM.fold) delete FORM.fold[k]; foldApply(); }
ACT.fFold = function (el) {
  var k = +el.dataset.s;
  if ((FORM.fold || {})[k]) { foldOpen(k); return; }
  FORM.fold[k] = 1; if (FORM.foldNo) delete FORM.foldNo[k];
  foldApply();
};
function foldPast(ev) {
  if (ST.view !== 'form' || !FORM || isWide() || !ev.target.closest) return;
  var sh = ev.target.closest('.form [id^=st]'), k = sh ? +sh.id.slice(2) : 0;
  if (!(k > 1)) return;
  var S = stepState(FORM.f), cur = document.getElementById('st' + k), any = false;
  if (!cur) return;
  for (var i = 1; i < k; i++) {
    var e = document.getElementById('st' + i);
    if (S[i - 1].done && !(FORM.fold || {})[i] && !(FORM.foldNo || {})[i] && e && e.getBoundingClientRect().bottom < 0) { (FORM.fold || (FORM.fold = {}))[i] = 1; any = true; }
  }
  if (!any) return;
  var y = cur.getBoundingClientRect().top;
  foldApply(S);
  window.scrollBy(0, cur.getBoundingClientRect().top - y);
  _fsY = window.scrollY;
}
document.addEventListener('focusin', foldPast);
document.addEventListener('click', foldPast);
window.addEventListener('resize', function () { if (ST.view === 'form' && FORM && document.getElementById('st1')) foldApply(); });
