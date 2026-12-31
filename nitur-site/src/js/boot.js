/* ==========================================================================
   הפעלה
   ========================================================================== */
var _loadedAt = 0;
var NAV = [
  ['home', 'בית', 'home'], ['list', 'תצפיות', 'list'], ['mash', 'מש"קיות', 'people'],
  ['rep', 'דוחות', 'chart'], ['concl', 'מסקנות', 'bulb'], ['care', 'טיפול', 'care'], ['adm', 'ניהול', 'gear']
];
/* הלוגו נטמע פעם אחת בדף (במסך הכניסה) ומשם משוכפל */
function logoSrc() { var i = document.getElementById('logoSrc'); return i ? i.getAttribute('src') : ''; }
function logoImg(cls) { var s = logoSrc(); return s ? '<img class="' + cls + '" src="' + s + '" alt="גשרים">' : ''; }
function madLogo() { var i = document.getElementById('logoMadSrc'); return i ? '<img class="mad-logo" src="' + i.getAttribute('src') + '" alt="גשרים מדעי המחשב">' : ''; }
function navItems() { return NAV.filter(function (n) { return (n[0] !== 'adm' && n[0] !== 'concl') || D.user.isAdmin; }); }

function buildChrome() {
  var u = D.user, who = u.name || (u.email ? u.email.split('@')[0] : 'אורח');
  var rail = '<div class="rail-top">' + logoImg('rail-logo') + '<div class="brand">' + esc(D.cfg.title) + '</div></div>' +
    '<button type="button" class="gsearch" data-act="gSearch">' + ic('search') + '<span>חיפוש</span><kbd>/</kbd></button><nav aria-label="ניווט ראשי">';
  if (u.canWrite) rail += '<button type="button" class="new" data-act="newObs">' + ic('plus') + 'תצפית חדשה</button>';
  navItems().forEach(function (n) {
    if (n[0] === 'adm') rail += '<div class="gap"></div>';
    rail += '<button type="button" data-nav="' + n[0] + '" data-act="' + (n[0] === 'rep' ? 'repHub' : 'go') + '" data-v="' + n[0] + '">' + ic(n[2]) + '<span>' + esc(n[1]) + '</span>' + (n[0] === 'care' ? '<span class="n" id="railN" hidden></span>' : '') + '</button>';
  });
  rail += '</nav><div class="me"><b title="' + esc(u.email) + '">' + esc(who) + '</b>' + esc(u.role) + (u.role === 'מנה"ד מחוזי' && u.scope ? ', ' + esc(u.scope) : '') +
    '<br><button type="button" data-act="refresh">רענן נתונים</button>' +
    (u.via === 'code' ? ' · <button type="button" data-act="logout">יציאה</button>' : '') +
    '<br><button type="button" data-act="tour">סיור קצר במערכת</button>' +
    '<br><button type="button" data-act="reportOpen">דיווח על תקלה / הצעה</button>' +
    '<br><button type="button" data-act="go" data-v="a11y">הצהרת נגישות</button>' +
    '<br><button type="button" class="theme-t" data-act="theme" aria-pressed="' + isDark() + '">' + ic(isDark() ? 'sun' : 'moon') + (isDark() ? 'מצב בהיר' : 'מצב כהה') + '</button></div>';
  $('#rail').innerHTML = rail;

  $('#topbar').innerHTML = logoImg('top-logo') + '<div class="brand">' + esc(D.cfg.title) + '</div>' +
    '<button type="button" class="top-search" data-act="gSearch" aria-label="חיפוש">' + ic('search') + '</button><div class="me"><b>' + esc(who) + '</b>' + esc(u.role) + '</div>';

  var tb = '<button type="button" data-nav="home" data-act="go" data-v="home">' + ic('home') + 'בית</button>' +
    '<button type="button" data-nav="list" data-act="go" data-v="list">' + ic('list') + 'תצפיות</button>';
  if (u.canWrite) tb += '<button type="button" class="plus" data-nav="form" data-act="newObs" aria-label="תצפית חדשה"><span class="c">' + ic('plus') + '</span></button>';
  tb += '<button type="button" data-nav="mash" data-act="go" data-v="mash">' + ic('people') + 'מש"קיות</button>' +
    '<button type="button" data-nav="more" data-act="moreMenu">' + ic('more') + 'עוד<span class="dot" id="tabN" hidden></span></button>';
  $('#tabbar').innerHTML = tb;
}
/* סביבת ניסיון: פס קבוע מעל התוכן, כדי שאף אחד לא יטעה בינה לבין האתר */
function envBar() {
  if (!D || D.cfg.env !== 'test' || $('#envbar')) return;
  var e = document.createElement('div');
  e.id = 'envbar'; e.className = 'envbar'; e.setAttribute('role', 'note');
  e.textContent = 'סביבת ניסיון. מה שמזינים כאן לא מגיע לאתר האמיתי.';
  $('#main').parentNode.insertBefore(e, $('#main'));
}
function afterRender() {
  if (ST.view !== 'obs') ST.done = null;
  if (typeof fltPlace === 'function') { fltPlace(); cpPlace(); colPlace(); imgPlace(); thumbPlace(); }
  envBar();
  chartsFit();
  twInit();
  printHead();
  $$('.tabs').forEach(function (t) { var on = t.querySelector('.on'); if (on && t.scrollWidth > t.clientWidth + 2) t.scrollLeft += on.getBoundingClientRect().left + on.offsetWidth / 2 - t.getBoundingClientRect().left - t.clientWidth / 2; });
  if (ST.view === 'form' && typeof updSteps === 'function') updSteps();
  if (typeof rdSync === 'function') rdSync();
  if (ST.view !== 'form') document.body.classList.remove('fslim');
  if (!X) return;
  // בתפריט: למנהל הכל, ולכל אחד אחר רק משובים שהוא עצמו צריך לסמן
  var crit = X.alerts.filter(function (a) { return a.sev === 1 && (D.user.isAdmin || (a.kind === 'fb' && isMine(a.o))); }).length;
  ['#railN', '#tabN'].forEach(function (id) {
    var el = $(id); if (!el) return;
    el.hidden = !crit; el.textContent = crit || '';
  });
  var more = $('[data-nav=more]');
  if (more) more.classList.toggle('on', ['rep', 'concl', 'care', 'adm'].indexOf(ST.view) !== -1);
}
ACT.moreMenu = function () {
  var crit = X.alerts.filter(function (a) { return a.sev === 1; }).length;
  var rows = [['rep', 'דוחות', 'תמונת מצב, פילוחים, אחריות, מתצפתים'], ['care', 'טיפול', crit ? crit + ' התראות קריטיות' : 'התראות, המלצות, בקרת נתונים']];
  if (D.user.isAdmin) rows.splice(1, 0, ['concl', 'מסקנות', 'דגלים אדומים, מסקנות ונקודות להפצה']);
  if (D.user.isAdmin) rows.push(['adm', 'ניהול', 'משתמשים, סנכרון שיוך, מצגת']);
  openDlg({
    title: 'עוד',
    html: '<div class="opts">' + rows.map(function (r) { return '<button type="button" class="opt" data-act="' + (r[0] === 'rep' ? 'repHub' : 'go') + '" data-v="' + r[0] + '"><b>' + esc(r[1]) + '</b><span>' + esc(r[2]) + '</span></button>'; }).join('') +
      '<button type="button" class="opt" data-act="refresh"><b>רענן נתונים</b><span>טוען מחדש מהגיליון</span></button>' +
      (D.user.via === 'code' ? '<button type="button" class="opt" data-act="logout"><b>יציאה</b><span>' + esc(D.user.email) + '</span></button>' : '') +
      '<button type="button" class="opt" data-act="reportOpen"><b>דיווח על תקלה / הצעה לשיפור</b><span>נשלח ישירות למנהל המערכת</span></button>' +
      '<button type="button" class="opt" data-act="tour"><b>סיור קצר במערכת</b><span>ארבעה צעדים, פחות מדקה</span></button>' +
      '<button type="button" class="opt" data-act="appHow"><b>התקנה כאפליקציה</b><span>אייקון במסך הבית של הטלפון</span></button>' +
      '<button type="button" class="opt" data-act="theme" aria-pressed="' + isDark() + '"><b>' + (isDark() ? 'מצב בהיר' : 'מצב כהה') + '</b><span>' + (isDark() ? 'חזרה לרקע לבן' : 'רקע כהה, נוח בערב ובחושך') + '</span></button>' +
      '<button type="button" class="opt" data-act="go" data-v="a11y"><b>הצהרת נגישות</b><span>נגישות האתר ופנייה בנושא</span></button></div>' +
      '<div class="df"><span class="sub">' + esc(D.user.email || 'אורח') + ' · ' + esc(D.user.role) + ' · גרסה ' + esc(UI_VERSION) + '</span></div>'
  });
};

function showGate(html) {
  $('#app').hidden = true;
  var g = $('#gate'); g.hidden = false;
  $('#gateMsg').innerHTML = html;
}
function gateFor(res) {
  if (res && res.why === 'noid') return 'לא זוהה חשבון Google.<br>היכנס עם החשבון הארגוני שלך ורענן את הדף.';
  if (res && res.why === 'domain') return 'לחשבון <span dir="ltr">' + esc(res.email) + '</span> אין הרשאה לאתר.<br>פנה למנהל המערכת.' +
    (TOK ? '<br><br><button type="button" class="btn" data-act="logout">כניסה עם כתובת אחרת</button>' : '');
  return 'האתר לא נטען. נסה לרענן את הדף.';
}
/* מסך כניסה: מי ש-Google לא מזהה (כל מי שאינו cyber.org.il) מאמת את המייל שלו
   בקוד חד-פעמי. בלי מייל מאומת אין כניסה, כדי שכל תצפית תירשם על שם מישהו. */
var LOGIN = { email: '' };
function showLogin(note) {
  showGate('');
  var m = $('#gateMsg');
  if (!LOGIN.email) {
    m.innerHTML = (note ? '<span class="lg-note">' + esc(note) + '</span><br>' : '') +
      '<b class="lg-h">כניסה לאתר</b>הקלד את כתובת המייל שלך, ונשלח אליה קוד כניסה.' +
      '<span class="lg"><input class="in" id="lgEmail" type="email" dir="ltr" autocomplete="email" inputmode="email" placeholder="name@gmail.com" aria-label="כתובת מייל">' +
      '<button type="button" class="btn pri wide" data-act="loginSend">שלח לי קוד</button></span>' +
      '<span class="lg-foot">עם חשבון cyber.org.il? היכנס ל-Google עם החשבון הארגוני ורענן את הדף.</span>';
    setTimeout(function () { var i = $('#lgEmail'); if (i) i.focus(); }, 0);
  } else {
    m.innerHTML = (note ? '<span class="lg-note">' + esc(note) + '</span><br>' : '') +
      'שלחנו קוד בן 6 ספרות אל <b dir="ltr">' + esc(LOGIN.email) + '</b>.<br>הקוד תקף ל-10 דקות. אם הוא לא הגיע, בדוק גם בספאם.' +
      '<span class="lg"><input class="in" id="lgCode" type="text" dir="ltr" inputmode="numeric" autocomplete="one-time-code" maxlength="6" placeholder="••••••" aria-label="קוד כניסה">' +
      '<label class="chk"><input type="checkbox" id="lgKeep"' + (LOGIN.shared ? '' : ' checked') + '> לזכור אותי במכשיר הזה ל-30 יום</label>' +
      '<span class="sub">במחשב משותף, בטל את הסימון.</span>' +
      '<button type="button" class="btn pri wide" data-act="loginVerify">כניסה</button>' +
      '<button type="button" class="btn ghost" data-act="loginBack">כתובת אחרת</button></span>';
    setTimeout(function () { var i = $('#lgCode'); if (i) i.focus(); }, 0);
  }
}
ACT.loginSend = function () {
  var e = ($('#lgEmail') || {}).value || '';
  e = e.trim().toLowerCase();
  if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(e)) { toast('כתובת המייל לא תקינה.', 'err'); return; }
  call('apiLoginStart', e).then(function () { LOGIN.email = e; showLogin(); }).catch(fail);
};
ACT.loginVerify = function () {
  var c = (($('#lgCode') || {}).value || '').replace(/\D/g, '');
  if (c.length !== 6) { toast('הקוד הוא 6 ספרות.', 'err'); return; }
  var shared = !(($('#lgKeep') || {}).checked);
  LOGIN.shared = shared;
  call('apiLoginVerify', LOGIN.email, c, shared, devName()).then(function (r) {
    setTok(r.token, shared); LOGIN.email = ''; start();
  }).catch(fail);
};
/* שם כללי של המכשיר, כדי שהמנהל ידע מה הוא מנתק */
function devName() {
  var u = navigator.userAgent || '';
  return /iPhone/.test(u) ? 'אייפון' : /iPad/.test(u) ? 'אייפד' : /Android/.test(u) ? 'אנדרואיד' : /Windows/.test(u) ? 'מחשב Windows' : /Macintosh/.test(u) ? 'מק' : 'מכשיר אחר';
}
ACT.loginBack = function () { LOGIN.email = ''; showLogin(); };
ACT.logout = function () {
  var t = TOK, d = typeof DRAFT_KEY === 'string' && lsGet(DRAFT_KEY);
  // מה שכבר נשמר בשרת לא נשאר במכשיר. מה שלא נשמר מחכה לאותו משתמש
  if (d && d.dirty === false) lsDel(DRAFT_KEY);
  snapClear();
  if (_dlg) closeDlg(null);
  setTok(''); LOGIN.email = '';
  call('apiLogout', t).catch(function () {}).then(function () { D = null; X = null; showLogin(); });
};
document.addEventListener('keydown', function (ev) {
  if (ev.key !== 'Enter' || !ev.target || !ev.target.id) return;
  if (ev.target.id === 'lgEmail') { ev.preventDefault(); ACT.loginSend(); }
  if (ev.target.id === 'lgCode') { ev.preventDefault(); ACT.loginVerify(); }
});
/* כשאין זהות: אם היה אסימון, הוא פג. בכל מקרה מציעים כניסה בקוד. */
function noAccess(res) {
  snapClear();
  $('#app').hidden = true;
  if (res && res.why === 'noid') {
    var had = !!TOK;
    setTok('');
    showLogin(had ? 'הכניסה הקודמת פגה. היכנס מחדש.' : '');
    return;
  }
  showGate(gateFor(res));
}
function applyData(res) {
  D = res; DETAIL = {}; ST.log = null; ST.users = null; ST.devs = null;
  draftOwner(res.user.email);
  // לפני recompute, שמוסיף לתצפיות שדות מחושבים
  baseSet(res);
  snapSave(res);
  recompute();
  _loadedAt = Date.now();
}

/* ---------- פתיחה מהירה: הנתונים מהביקור הקודם מוצגים מיד ----------
   Apps Script "מתעורר" לאט בפתיחה הראשונה. במקום מסך ריק, מציגים את מה
   שנטען בפעם הקודמת במכשיר הזה, ומעדכנים ברקע כשהשרת עונה.
   מוצג רק לאותה זהות: אסימון זהה, או משתמש Google שהשרת אישר שהוא אותו אחד. */
var SNAP_KEY = 'niturSnap', SNAP_DAYS = 7;
/* ---------- טעינה של מה שהשתנה בלבד ----------
   BASE הוא התצפיות בדיוק כפי שהשרת שלח, כטקסט, כי D.obs משתנה בזמן העבודה.
   השרת מקבל את הסימנים (h) ומחזיר רק מקטעים שהשתנו (wBlocks_). אם אחרי החיבור
   המספר לא תואם, מבקשים הכל מחדש. */
var BASE = null, BLK = 50;
function baseSet(res) { BASE = res && res.obsH ? { h: res.obsH, txt: JSON.stringify(res.obs) } : null; }
function baseJoin(res, base) {
  if (!res || !res.ok || !res.obsPart) return res;
  var got = {};
  res.obs.forEach(function (o) { got[Math.floor(o.r / BLK)] = 1; });
  var kept = JSON.parse(base.txt).filter(function (o) {
    var k = Math.floor(o.r / BLK);
    return !got[k] && res.obsH[k] !== undefined && res.obsH[k] === base.h[k];
  });
  res.obs = kept.concat(res.obs).sort(function (a, b) { return a.r - b.r; });
  res.obsPart = false;
  return res.obs.length === res.obsN ? res : null;
}
function loadData(fn) {
  var base = BASE;
  if (!base) return call(fn);
  return call(fn, base.h).then(function (res) { return baseJoin(res, base) || call('apiInit'); });
}
function snapSave(res) {
  try {
    if (!res || !res.ok || !res.user) return;
    if (SHARED) { snapClear(); return; }
    localStorage.setItem(SNAP_KEY, JSON.stringify({ t: Date.now(), tok: TOK, via: res.user.via, data: res }));
  } catch (e) { try { localStorage.removeItem(SNAP_KEY); } catch (e2) {} }
}
function snapLoad() {
  try {
    var s = JSON.parse(localStorage.getItem(SNAP_KEY) || 'null');
    if (!s || !s.data || Date.now() - s.t > SNAP_DAYS * 86400000) return null;
    if (s.via === 'code' ? (s.tok && s.tok === TOK) : !TOK) return { data: s.data, google: s.via !== 'code' };
  } catch (e) {}
  return null;
}
function snapClear() { draftMigrate(''); try { localStorage.removeItem(SNAP_KEY); } catch (e) {} }
function showApp() {
  buildChrome();
  $('#gate').hidden = true;
  $('#app').hidden = false;
  render();
}
function reloadData(force) {
  return loadData(force ? 'apiRefresh' : 'apiInit').then(function (res) {
    if (!res || !res.ok) { noAccess(res); return; }
    applyData(res); buildChrome(); render();
  });
}
ACT.refresh = function () {
  if (_dlg) closeDlg(null);
  if (ST.view === 'form' && FORM && FORM.dirty) { toast('שמור קודם את התצפית שבמילוי, ואז רענן.', 'err'); return; }
  reloadData(true).then(function () { toast('הנתונים עודכנו'); }).catch(fail);
};
ACT.retry = function () { start(); };

function start() {
  var snap = snapLoad(), fromSnap = false, hereWait = false;
  if (snap) baseSet(snap.data);
  // הדף התרענן באמצע תצפית? חוזרים ישר אליה
  var here = function (fs) {
    if (typeof hereTarget !== 'function') return;
    var t = hereTarget(fs);
    hereWait = t === 'wait';
    if (t && !hereWait) hereGo(t);
  };
  // מציגים מיד, ומסמנים שמתעדכן
  var useSnap = function () {
    D = snap.data; D.fromSnap = true; DETAIL = {}; draftOwner(D.user.email); recompute(); fromSnap = true;
    showApp(); here(true);
    document.body.classList.add('stale');
  };
  var answered = false;
  if (snap && !snap.google) useSnap();
  else {
    showGate(gateLoad());
    // מחשב משותף: קודם שואלים מי מחובר עכשיו ל-Google, ורק אז מציגים מה ששמור
    if (snap) call('apiWho').then(function (w) {
      if (answered) return;
      if (w && w.email && w.email === snap.data.user.email) useSnap();
      else snapClear();
    }).catch(function () {});
  }
  loadData('apiInit').then(function (res) {
    answered = true;
    document.body.classList.remove('stale');
    if (!res || !res.ok) { noAccess(res); return; }
    var same = fromSnap && D && D.fromSnap && D.stamp === res.stamp && D.user.email === res.user.email;
    applyData(res);
    call('apiPing', isWide() ? 'w' : 'm').catch(function () { });
    if (!fromSnap) { showApp(); here(false); tourMaybe(); }
    else if (!same) {
      // הגיעו נתונים חדשים: מציירים מחדש, אבל לא באמצע טופס או חלון
      buildChrome();
      if (ST.view !== 'form' && !_dlg) render();
    }
    if (fromSnap && hereWait && ST.view === 'home' && !_dlg) here(false);
    try {
      google.script.history.setChangeHandler(function (e) {
        var s = e && e.state;
        if (_dlg) closeDlg(null);
        if (s && s.v) go(s.v, s.p || {}, { silent: true });
        else go('home', {}, { silent: true });
      });
    } catch (err) {}
  }).catch(function (e) {
    answered = true;
    document.body.classList.remove('stale');
    if (fromSnap) { toast('לא הצלחנו לעדכן מהשרת. מוצגים הנתונים מהביקור הקודם.', 'err'); return; }
    showGate(esc(cleanErr(e)) + '<br><br><button type="button" class="btn pri" data-act="retry">נסה שוב</button>');
  });
}

/* חזרה ללשונית אחרי זמן: טוענים מחדש בשקט, אבל לא באמצע מילוי טופס */
document.addEventListener('visibilitychange', function () {
  if (document.hidden || !D || _dlg || ST.view === 'form') return;
  if (Date.now() - _loadedAt < 4 * 60000) return;
  _loadedAt = Date.now();
  loadData('apiInit').then(function (res) {
    if (res && res.ok && res.stamp !== D.stamp && ST.view !== 'form' && !_dlg) { applyData(res); render(); }
  }).catch(function () {});
});
var _wide = null, _rsT = null;
window.addEventListener('resize', function () {
  clearTimeout(_rsT);
  _rsT = setTimeout(function () {
    var w = isWide();
    if (_wide !== null && w !== _wide && D && ST.view !== 'form' && !_dlg) render();
    _wide = w;
    chartsFit();
  }, 150);
});
_wide = isWide();
start();


/* ---------- התקנה כאפליקציה בטלפון ----------
   אתר של Apps Script לא יכול להירשם כאפליקציה מלאה, אבל אפשר להוסיף אותו
   למסך הבית ולפתוח אותו בלחיצה. מוצגות ההוראות המתאימות לטלפון. */
function phoneKind() {
  var ua = navigator.userAgent || '';
  if (/iPhone|iPad|iPod/i.test(ua)) return 'ios';
  if (/Android/i.test(ua)) return 'android';
  return '';
}
ACT.appHow = function () {
  if (_dlg) closeDlg(null);
  var k = phoneKind();
  var ios = '<h3>באייפון (Safari)</h3><ol><li>פתחו את האתר בדפדפן <b>Safari</b>.</li><li>לחצו על כפתור השיתוף <span aria-hidden="true">⬆️</span> (ריבוע עם חץ, בתחתית המסך).</li>' +
    '<li>גללו ובחרו <b>"הוספה למסך הבית"</b>.</li><li>לחצו <b>"הוסף"</b>.</li></ol>';
  var and = '<h3>באנדרואיד (Chrome)</h3><ol><li>פתחו את האתר בדפדפן <b>Chrome</b>.</li><li>לחצו על התפריט <b>⋮</b> (שלוש נקודות, למעלה).</li>' +
    '<li>בחרו <b>"הוספה למסך הבית"</b> או <b>"התקנת אפליקציה"</b>.</li><li>לחצו <b>"הוספה"</b>.</li></ol>';
  openDlg({
    title: 'התקנה כאפליקציה בטלפון',
    html: '<div class="db apphow"><p>אחרי ההתקנה יופיע אייקון של ניטור תצפיות במסך הבית, ולחיצה עליו תפתח את האתר ישירות.</p>' +
      (k === 'ios' ? ios + and : and + ios) +
      '<p class="sub">אם האתר מבקש כניסה בקוד אחרי ההתקנה — זה קורה פעם אחת, והמכשיר יזכור אתכם.</p></div>' +
      '<div class="df"><button type="button" class="btn pri" data-act="dlgClose">הבנתי</button></div>'
  });
  try { localStorage.setItem('niturAppTip', '1'); } catch (e) {}
  var tip = $('.apptip'); if (tip && tip.parentNode) tip.parentNode.removeChild(tip);
};
ACT.appTipClose = function () { try { localStorage.setItem('niturAppTip', '1'); } catch (e) {} render(); };
/* תזכורת חד-פעמית במסך הבית, רק בטלפון */
function appTipHtml() {
  var seen = false;
  try { seen = !!localStorage.getItem('niturAppTip'); } catch (e) {}
  if (seen || isWide() || !phoneKind()) return '';
  return '<div class="callout apptip no-print"><div class="x"><b>רוצים את ניטור התצפיות כאפליקציה בטלפון?</b><br>אפשר להוסיף אייקון למסך הבית ולפתוח בלחיצה אחת.' +
    '<div class="row-btns"><button type="button" class="btn sm pri" data-act="appHow">איך מוסיפים</button><button type="button" class="btn sm" data-act="appTipClose">לא עכשיו</button></div></div></div>';
}


/* ---------- כותרת להדפסה: לוגו, שם הדוח, מסננים, תאריך ומי הפיק ---------- */
function printHead() {
  var el = document.getElementById('printHead');
  if (!el || !D) return;
  // לדף הסיכום יש כותרת משלו
  el.className = ST.view === 'sum' ? '' : 'print-head print-only';
  if (ST.view === 'sum') { el.innerHTML = ''; return; }
  var h1 = $('#main h1, #main .name');
  var title = h1 ? h1.textContent.trim() : '';
  var tab = $('#main .tabs button.on');
  var filt = $$('#main .bar select').map(function (s) { var o = s.options[s.selectedIndex]; return o && o.value ? o.textContent.trim() : ''; })
    .concat($$('#main .bar .seg button.on').map(function (b) { return b.textContent.trim(); }))
    .filter(function (x) { return x; });
  el.innerHTML = logoImg('ph-logo') + '<div><b>' + esc(title + (tab ? ' — ' + tab.textContent.trim() : '')) + '</b>' +
    '<span>ניטור תצפיות · תוכנית גשרים · הופק ' + fmtD(D.today) + (D.user.email ? ' · ' + esc(D.user.email) : '') +
    (filt.length ? ' · ' + esc(filt.join(' · ')) : '') + '</span></div>';
}


/* ---------- חיפוש גלובלי: מש"קית, בית ספר, רשות, מתצפת, מנה"ד או תצפית ---------- */
ACT.gSearch = function () {
  openDlg({
    title: 'חיפוש',
    html: '<div class="search"><input class="in" type="search" id="gsQ" data-focus placeholder="שם מש&quot;קית, בית ספר, רשות, מתצפת, מנה&quot;ד…" autocomplete="off" aria-label="חיפוש"></div>' +
      '<div class="opts gs-res" id="gsRes" role="list"><div class="muted gs-hint">הקלד לפחות 2 אותיות</div></div>'
  });
  var inp = document.getElementById('gsQ');
  if (inp) inp.addEventListener('input', function () { gsRun(inp.value); });
};
function gsRun(q) {
  var box = document.getElementById('gsRes'); if (!box) return;
  q = norm(q).toLowerCase();
  if (q.length < 2) { box.innerHTML = '<div class="muted gs-hint">הקלד לפחות 2 אותיות</div>'; return; }
  var hit = function (s) { return s && norm(s).toLowerCase().indexOf(q) !== -1; };
  var out = [];
  var seen = {};
  var add = function (g, t, s, attrs) { var k = g + '|' + t; if (seen[k]) return; seen[k] = 1; out.push({ g: g, t: t, s: s, a: attrs }); };
  Object.keys(X.people || {}).concat(Object.keys(X.byMash || {})).forEach(function (n) {
    if (hit(n)) { var p = person(n); add('מש"קיות', n, (p.ra || []).join(' / '), 'data-act="go" data-v="card" data-n="' + esc(n) + '"'); }
  });
  X.valid.forEach(function (o) {
    if (hit(o.sc)) add('בתי ספר', o.sc, o.ra || '', 'data-act="gsList" data-q="' + esc(o.sc) + '"');
    if (hit(o.ra)) add('רשויות', o.ra, '', 'data-act="gsList" data-q="' + esc(o.ra) + '"');
    if (hit(o.ob)) add('מתצפתים', o.ob, o.ro || '', 'data-act="gsList" data-q="' + esc(o.ob) + '"');
    if (hit(o.mn)) add('מנה"דים', o.mn, '', 'data-act="gsList" data-q="' + esc(o.mn) + '"');
  });
  X.valid.filter(function (o) { return hit(o.m) || hit(o.sc) || hit(o.ob); }).slice(0, 8).forEach(function (o) {
    add('תצפיות', o.m + ' · ' + fmtD(o.d), [o.sc, o.ob].filter(Boolean).join(' · '), 'data-act="go" data-v="obs" data-r="' + o.r + '"');
  });
  if (!out.length) { box.innerHTML = '<div class="muted gs-hint">לא נמצא דבר</div>'; return; }
  var order = ['מש"קיות', 'בתי ספר', 'רשויות', 'מנה"דים', 'מתצפתים', 'תצפיות'], h = '';
  order.forEach(function (g) {
    var l = out.filter(function (x) { return x.g === g; }).slice(0, 6);
    if (!l.length) return;
    h += '<div class="gs-g">' + esc(g) + '</div>' + l.map(function (x) {
      return '<button type="button" class="opt" role="listitem" ' + x.a + '><b>' + esc(x.t) + '</b>' + (x.s ? '<span>' + esc(x.s) + '</span>' : '') + '</button>';
    }).join('');
  });
  box.innerHTML = h;
}
ACT.gsList = function (el) {
  closeDlg(null);
  ST.list = { q: el.dataset.q, ra: '', pl: '', sh: '', st: '', when: '', ob: '', limit: 50 };
  go('list');
};
document.addEventListener('keydown', function (ev) {
  if (ev.key !== '/' || _dlg || !D) return;
  var t = ev.target && ev.target.tagName;
  if (t === 'INPUT' || t === 'TEXTAREA' || t === 'SELECT') return;
  ev.preventDefault(); ACT.gSearch();
});


/* ---------- מצב כהה: בחירה אישית, נשמרת במכשיר ---------- */
function isDark() { return document.documentElement.getAttribute('data-theme') === 'dark'; }
function applyTheme(t) {
  if (t === 'dark') document.documentElement.setAttribute('data-theme', 'dark');
  else document.documentElement.removeAttribute('data-theme');
  var m = document.querySelector('meta[name="theme-color"]');
  if (m) m.setAttribute('content', t === 'dark' ? '#0F171D' : '#6C9066');
}
try { applyTheme(localStorage.getItem('nitur_theme')); } catch (e) { }
ACT.theme = function () {
  var t = isDark() ? 'light' : 'dark';
  applyTheme(t);
  try { localStorage.setItem('nitur_theme', t); } catch (e) { }
  if (_dlg) closeDlg(null);
  buildChrome(); render();
};


/* ---------- דיווח על תקלה / הצעה לשיפור ---------- */
var REP_VIEW = { home: 'בית', list: 'תצפיות', obs: 'תצפית', form: 'טופס', mash: 'מש"קיות', card: 'כרטיס מש"קית', rep: 'דוחות', care: 'טיפול', adm: 'ניהול', talk: 'שיחת משוב', a11y: 'נגישות' };
ACT.reportOpen = function (el) {
  var from = ST.view, kind = (el && el.dataset.k) || 'תקלה';
  if (_dlg) closeDlg(null);
  openDlg({
    title: 'דיווח על תקלה / הצעה לשיפור',
    html: '<div class="db"><div class="fld"><span class="lb" id="rpKl">מה תרצה לשלוח?</span><div class="seg" role="group" aria-labelledby="rpKl">' +
      ['תקלה', 'הצעה לשיפור'].map(function (k) { return '<button type="button" class="' + (k === kind ? 'on' : '') + '" data-act="rpKind" data-val="' + k + '" aria-pressed="' + (k === kind) + '">' + k + '</button>'; }).join('') + '</div></div>' +
      '<div class="fld"><label for="rpT">' + (kind === 'תקלה' ? 'מה קרה? מה ניסית לעשות?' : 'מה כדאי לשפר או להוסיף?') + '</label><textarea id="rpT" class="in" rows="5" maxlength="2000" data-focus></textarea></div>' +
      '<p class="sub">יצורפו אוטומטית: המסך שהיית בו (' + esc(REP_VIEW[from] || from) + '), סוג המכשיר וגרסת האתר.</p></div>' +
      '<div class="df"><button type="button" class="btn pri" data-act="reportSend" data-v="' + esc(from) + '" data-k="' + esc(kind) + '">' + ic('send') + 'שלח</button><button type="button" class="btn" data-act="dlgClose">ביטול</button></div>'
  });
};
ACT.rpKind = function (el) {
  var t = ($('#rpT') || {}).value || '';
  ACT.reportOpen({ dataset: { k: el.dataset.val } });
  var a = $('#rpT'); if (a) a.value = t;
};
ACT.reportSend = function (el) {
  var t = (($('#rpT') || {}).value || '').trim();
  if (t.length < 5) { toast('כתוב כמה מילים על מה קרה או מה כדאי לשפר.', 'err'); return; }
  var v = el.dataset.v;
  el.disabled = true;
  call('apiReport', el.dataset.k, t, REP_VIEW[v] || v, (ST.p && ST.p.r ? 'שורה ' + ST.p.r : '') + ' · גרסה ' + UI_VERSION, devInfo()).then(function () {
    closeDlg(null); toast('תודה! הפנייה נשלחה למנהל המערכת.');
  }).catch(function (e) { el.disabled = false; fail(e); });
};
