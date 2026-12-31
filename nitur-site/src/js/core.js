'use strict';
/* ==========================================================================
   ליבה: מצב, עזרים, קריאות לשרת, ניווט, חלונות
   ========================================================================== */
var D = null;          // הנתונים מהשרת
var X = null;          // מה שמחושב מהם
var ST = {
  view: 'home', p: {},
  sort: {},
  list: { q: '', ra: '', pl: '', sh: '', st: '', when: '', ob: '', limit: 50 },
  mash: { q: '', ra: '', who: '', st: '', limit: 60 },
  tab: { rep: 'hub', care: 'alerts', adm: 'users' },
  rep: { dim: 'ra', resp: 'mn', role: '' },
  reco: { who: '' },
  log: null, users: null
};
var ACT = {}, VIEWS = {}, CH = {}, INP = {};
/* גרסת הממשק — חייבת להיות זהה ל-WEB.VERSION בשרת. BUILD נכתב בזמן הבנייה. */
var UI_VERSION = '3.30', BUILD = '%%BUILD%%';

function $(s, el) { return (el || document).querySelector(s); }
function $$(s, el) { return Array.prototype.slice.call((el || document).querySelectorAll(s)); }
function esc(s) {
  return String(s === null || s === undefined ? '' : s).replace(/[&<>"']/g, function (c) {
    return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
  });
}
function norm(v) {
  return String(v === null || v === undefined ? '' : v)
    .replace(/[׳״‘’“”"'`]/g, '').replace(/\s+/g, ' ').trim();
}
function same(a, b) { var x = norm(a); return x !== '' && x === norm(b); }
function uniq(a) { var s = {}, o = []; a.forEach(function (x) { if (x && !s[x]) { s[x] = 1; o.push(x); } }); return o; }
function heSort(a) { return a.slice().sort(function (x, y) { return String(x).localeCompare(String(y), 'he'); }); }

/* ---------- תאריכים ---------- */
var MONTHS = ['ינואר', 'פברואר', 'מרץ', 'אפריל', 'מאי', 'יוני', 'יולי', 'אוגוסט', 'ספטמבר', 'אוקטובר', 'נובמבר', 'דצמבר'];
function toD(iso) { var p = String(iso).split('-'); return new Date(+p[0], +p[1] - 1, +p[2]); }
function isoOf(d) { return d.getFullYear() + '-' + ('0' + (d.getMonth() + 1)).slice(-2) + '-' + ('0' + d.getDate()).slice(-2); }
function fmtD(iso) { if (!iso) return '—'; var p = iso.split('-'); return p[2] + '/' + p[1] + '/' + p[0]; }
function fmtS(iso) { if (!iso) return '—'; var p = iso.split('-'); return p[2] + '/' + p[1]; }
function daysAgo(iso) { if (!iso) return null; return Math.round((toD(D.today) - toD(iso)) / 86400000); }
function ago(iso) {
  var n = daysAgo(iso);
  if (n === null) return '';
  if (n === 0) return 'היום';
  if (n === 1) return 'אתמול';
  if (n < 0) return 'בעוד ' + (-n) + ' ימים';
  return 'לפני ' + n + ' ימים';
}
function monthLabel(key) { var p = key.split('-'); return MONTHS[+p[1] - 1] + ' ' + p[0]; }
function monthShort(key) { var p = key.split('-'); return p[1] + '/' + p[0].slice(2); }
function f1(x) { return (x === null || x === undefined || isNaN(x)) ? '—' : String(Math.round(x * 10) / 10); }
function f2(x) { return (x === null || x === undefined || isNaN(x)) ? '—' : (Math.round(x * 100) / 100).toFixed(2); }
function sg(x) { return (x === null || x === undefined) ? '—' : '<span dir="ltr">' + (x > 0 ? '+' : '') + x + '</span>'; }
function pct(x) { return (x === null || x === undefined || isNaN(x)) ? '—' : Math.round(x * 100) + '%'; }

/* ---------- אייקונים ---------- */
var IC = {
  home: '<path d="M3 11.5 12 4l9 7.5"/><path d="M5.5 10v9.5h13V10"/>',
  list: '<path d="M8 6h12M8 12h12M8 18h12"/><path d="M4 6h.01M4 12h.01M4 18h.01"/>',
  plus: '<path d="M12 5v14M5 12h14"/>',
  people: '<circle cx="9" cy="8" r="3.2"/><path d="M3 19c.6-3.2 3-5 6-5s5.4 1.8 6 5"/><path d="M16 5.2a3.2 3.2 0 0 1 0 5.6M21 19c-.3-2-1.300-3.5-3-4.300"/>',
  chart: '<path d="M4 20V4"/><path d="M4 20h16"/><path d="M8 16v-5M12 16V8M16 16v-3"/>',
  care: '<path d="M12 3.5 21 19H3z"/><path d="M12 10v4M12 16.500v.01"/>',
  gear: '<circle cx="12" cy="12" r="3"/><path d="M12 3v2.500M12 18.500V21M3 12h2.500M18.5 12H21M5.600 5.600l1.800 1.800M16.600 16.600l1.800 1.800M5.600 18.400l1.800-1.800M16.600 7.400l1.800-1.800"/>',
  more: '<circle cx="5" cy="12" r="1.300"/><circle cx="12" cy="12" r="1.300"/><circle cx="19" cy="12" r="1.300"/>',
  back: '<path d="M9 6l6 6-6 6"/>',
  search: '<circle cx="11" cy="11" r="6.5"/><path d="M20 20l-4.2-4.2"/>',
  bulb: '<path d="M9 18h6M10 21h4"/><path d="M12 3a6 6 0 0 0-3.5 10.9c.6.5 1 1.2 1 2.1h5c0-.9.4-1.6 1-2.1A6 6 0 0 0 12 3z"/>',
  moon: '<path d="M20 14.5A8 8 0 0 1 9.5 4a8 8 0 1 0 10.5 10.5z"/>',
  sun: '<circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/>',
  talk: '<path d="M4 5h16v10H9l-5 4z"/><path d="M8 9h8M8 12h5"/>',
  send: '<path d="M21 3 10 14"/><path d="M21 3 14.5 21l-4.5-7-7-4.5z"/>',
  x: '<path d="M6 6l12 12M18 6 6 18"/>',
  refresh: '<path d="M20 11a8 8 0 1 0-2.300 6.300"/><path d="M20 5v6h-6"/>',
  up: '<path d="M4 17l5.5-5.5 4 4L20 9"/><path d="M14.5 8.500H20V14"/>',
  dn: '<path d="M4 7l5.5 5.5 4-4L20 15"/><path d="M14.5 15.500H20V10"/>',
  copy: '<rect x="9" y="9" width="11" height="11" rx="2"/><path d="M5 15H4V4h11v1"/>',
  book: '<path d="M12 6.500C10 5 7 4.5 4 5v13c3-.5 6 0 8 1.5 2-1.5 5-2 8-1.500V5c-3-.5-6 0-8 1.500z"/><path d="M12 6.500v13"/>',
  eye: '<path d="M2.5 12S6 5.5 12 5.5 21.5 12 21.5 12 18 18.5 12 18.5 2.5 12 2.5 12z"/><circle cx="12" cy="12" r="2.800"/>',
  star: '<path d="M12 3.500l2.600 5.400 5.900.8-4.300 4.100 1 5.900L12 16.900l-5.200 2.800 1-5.900L3.5 9.700l5.900-.8z"/>',
  user: '<circle cx="12" cy="8" r="3.600"/><path d="M5 20c.7-4 3.5-6 7-6s6.300 2 7 6"/>',
  target: '<circle cx="12" cy="12" r="8.5"/><circle cx="12" cy="12" r="4.5"/><path d="M12 12h.01"/>',
  down: '<path d="M6 9l6 6 6-6"/>',
  print: '<path d="M7 8V4h10v4"/><rect x="4" y="8" width="16" height="8" rx="1.5"/><path d="M7 14h10v6H7z"/>',
  edit: '<path d="M4 20h4L19 9l-4-4L4 16z"/><path d="M13.5 6.500l4 4"/>',
  trash: '<path d="M4 7h16M9 7V4h6v3M6.5 7l1 13h9l1-13"/>',
  check: '<path d="M5 12.500l4.5 4.500L19 7.5"/>',
  dl: '<path d="M12 4v11M7.5 11l4.5 4.5 4.5-4.500M5 20h14"/>',
  doc: '<path d="M7 3h7l4 4v14H7z"/><path d="M14 3v4h4M10 12h5M10 16h5"/>',
  pin: '<path d="M12 21s-6.500-6-6.500-11a6.500 6.500 0 0 1 13 0c0 5-6.500 11-6.500 11z"/><circle cx="12" cy="10" r="2.300"/>',
  filter: '<path d="M4 6h16M7 12h10M10 18h4"/>',
  grid: '<rect x="4" y="4" width="6.5" height="6.5" rx="1.5"/><rect x="13.5" y="4" width="6.5" height="6.5" rx="1.5"/><rect x="4" y="13.5" width="6.5" height="6.5" rx="1.5"/><rect x="13.5" y="13.5" width="6.5" height="6.5" rx="1.5"/>',
  cols: '<rect x="4" y="5" width="16" height="14" rx="1.5"/><path d="M9.5 5v14M14.5 5v14"/>',
  cmp: '<rect x="4" y="5" width="6.5" height="14" rx="1.5"/><rect x="13.5" y="5" width="6.5" height="14" rx="1.5"/><path d="M7.2 12v3M16.800 9v6"/>',
  img: '<rect x="4" y="5" width="16" height="14" rx="1.5"/><path d="M4 16l4.5-4.5 4 4 2.5-2.500L20 18"/><circle cx="15.500" cy="9" r="1.300"/>',
  ext: '<path d="M14 5h5v5M19 5l-8 8"/><path d="M18 14v5H5V6h5"/>'
};
function ic(n) {
  return '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.800" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + IC[n] + '</svg>';
}

/* ---------- קריאה לשרת ---------- */
var _pending = 0;
function busy(n) {
  _pending = Math.max(0, _pending + n);
  var b = $('#busy');
  if (b) b.className = 'busy' + (_pending ? ' on' : '');
}
function cleanErr(e) {
  var m = (e && e.message) ? e.message : String(e || '');
  m = m.replace(/^(Exception|Error|ScriptError):\s*/i, '').replace(/^(Exception|Error):\s*/i, '');
  if (/NetworkError|Failed to fetch|התחברות|network/i.test(m)) m = 'אין חיבור לשרת. בדוק את החיבור לרשת ונסה שוב.';
  if (/Authorization|PERMISSION_DENIED/i.test(m)) m = 'ההרשאה פגה. רענן את הדף והיכנס מחדש.';
  return m || 'שגיאה לא צפויה.';
}
/* כניסה בקוד (למי ש-Google לא מזהה אוטומטית): האסימון שהשרת הנפיק נשמר
   בדפדפן ונשלח בכל קריאה דרך apiAs. השרת מאמת אותו בכל פעם. */
var TOK = (function () { try { return sessionStorage.getItem('niturTok') || localStorage.getItem('niturTok') || ''; } catch (e) { return ''; } })();
/* מחשב משותף: האסימון נשמר רק עד סגירת הלשונית, ושום נתון לא נשמר לפתיחה מהירה */
var SHARED = (function () { try { return !!sessionStorage.getItem('niturTok'); } catch (e) { return false; } })();
function setTok(t, shared) {
  TOK = t || '';
  SHARED = !!(TOK && shared);
  try {
    sessionStorage.removeItem('niturTok');
    if (SHARED) { localStorage.removeItem('niturTok'); sessionStorage.setItem('niturTok', TOK); return; }
  } catch (e) {}
  try { if (TOK) localStorage.setItem('niturTok', TOK); else localStorage.removeItem('niturTok'); } catch (e) {}
}
var NO_TOK = { apiLoginStart: 1, apiLoginVerify: 1, apiLogout: 1, apiWho: 1 };
/* ---------- כשהשרת לא עונה ----------
   אחרי 20 שניות מופיעה הודעה. קריאה שרק מביאה נתונים נשלחת פעם נוספת, והתשובה
   הראשונה קובעת. פעולה שכותבת לא נשלחת שוב לבד. שמירת תצפית נעצרת אחרי 90 שניות
   ומותר לנסות שוב: המזהה הקבוע (FORM.id) מונע כפילות. */
var READS = { apiInit: 1, apiObservation: 1, apiPersonFile: 1, apiLog: 1, apiTrash: 1, apiRefresh: 1, apiBestList: 1, apiKeepExamples: 1, apiReports: 1, apiUsage: 1, apiUsers: 1, apiDevices: 1, apiManhadEmails: 1, apiAutoStatus: 1, apiHealth: 1, apiBackups: 1, apiFbDraft: 1 };
var QUIET = { apiPing: 1, apiWho: 1, apiReport: 1 };
var _slow = [];
function slowDraw() {
  var el = $('#slow');
  if (!_slow.length) { if (el) el.hidden = true; return; }
  if (!el) { el = document.createElement('div'); el.id = 'slow'; el.className = 'slow no-print'; el.setAttribute('role', 'status'); document.body.appendChild(el); }
  var w = _slow.some(function (x) { return !READS[x.fn]; });
  el.textContent = w ? 'השרת עונה לאט. הפעולה עוד לא הסתיימה, לא לסגור את הדף.' : 'השרת עונה לאט. מנסים שוב, אפשר להמשיך לחכות.';
  el.hidden = false;
}
function call(fn) {
  var args = Array.prototype.slice.call(arguments, 1), read = !!READS[fn], unit = window.__SLOW_MS || 20000;
  busy(1);
  return new Promise(function (res, rej) {
    var over = false, me = { fn: fn }, t1, t2;
    var end = function (f, v) {
      if (over) return;
      over = true; clearTimeout(t1); clearTimeout(t2); busy(-1);
      var i = _slow.indexOf(me); if (i >= 0) { _slow.splice(i, 1); slowDraw(); }
      f(v);
    };
    var send = function (again) {
      try {
        var r = google.script.run
          .withSuccessHandler(function (v) { end(res, v); })
          .withFailureHandler(function (e) { if (!again) end(rej, new Error(cleanErr(e))); });
        if (TOK && !NO_TOK[fn]) r.apiAs(TOK, fn, args);
        else r[fn].apply(r, args);
      } catch (e) { if (!again) end(rej, new Error(cleanErr(e))); }
    };
    send(false);
    if (QUIET[fn] || over) return;
    t1 = setTimeout(function () { _slow.push(me); slowDraw(); if (read) send(true); }, unit);
    t2 = setTimeout(function () {
      end(rej, new Error(read ? 'השרת לא ענה. בדוק את החיבור לרשת ונסה שוב.'
        : fn === 'apiSave' ? 'השרת לא אישר את השמירה. מה שכתבת נשמר במכשיר, ואפשר לנסות שוב בלי חשש לכפילות.'
        : 'לא התקבלה תשובה מהשרת. רענן את הדף ובדוק אם הפעולה בוצעה, לפני שמנסים שוב.'));
    }, unit * (read ? 3 : fn === 'apiSave' ? 4.5 : 19));
  });
}

/* ---------- הודעות ---------- */
function toast(msg, kind) {
  var box = $('#toasts');
  var t = document.createElement('div');
  t.className = 'toast' + (kind === 'err' ? ' err' : '');
  t.setAttribute('role', kind === 'err' ? 'alert' : 'status');
  t.textContent = msg;
  box.appendChild(t);
  setTimeout(function () { if (t.parentNode) t.parentNode.removeChild(t); }, window.__TOAST_MS || (kind === 'err' ? 7000 : 3200));
}
function fail(e) {
  var m = cleanErr(e);
  toast(m, 'err');
  // שגיאה של המערכת (לא הודעה שלנו בעברית) — נרשמת אוטומטית לבדיקת המנהל
  if (!/[א-ת]/.test(m)) autoReport('שרת: ' + m, (e && e.stack) || '');
}

/* ---------- חלונות ---------- */
var _dlg = null;
function closeDlg(val) {
  if (!_dlg) return;
  var d = _dlg; _dlg = null;
  if (d.el.parentNode) d.el.parentNode.removeChild(d.el);
  (d.off || []).forEach(function (e) { e.inert = false; });
  // המיקוד חוזר לכפתור שפתח את החלון. אם המסך צויר מחדש בינתיים: לאותו כפתור במסך החדש, ואם אין כזה, לתוכן
  var p = d.prev;
  if (p && !document.contains(p) && p.dataset && p.dataset.act) {
    p = $$('[data-act="' + p.dataset.act + '"]').filter(function (b) { return Object.keys(d.prev.dataset).every(function (k) { return b.dataset[k] === d.prev.dataset[k]; }); })[0];
  }
  if (!p || p === document.body || !document.contains(p)) p = $('#main');
  if (p) { try { p.focus({ preventScroll: true }); } catch (e) {} }
  if (d.done) d.done(val === undefined ? null : val);
}
function openDlg(o) {
  if (_dlg) closeDlg(null);
  var ov = document.createElement('div');
  ov.className = 'ov';
  ov.innerHTML = '<div class="dlg' + (o.cls ? ' ' + o.cls : '') + '" role="dialog" aria-modal="true" aria-label="' + esc(o.title) + '">' +
    '<div class="dh"><h2>' + esc(o.title) + '</h2><button type="button" data-act="dlgClose" aria-label="סגור">' + ic('x') + '</button></div>' +
    (o.html || '') + '</div>';
  ov.addEventListener('mousedown', function (ev) { if (ev.target === ov) closeDlg(null); });
  var prev = document.activeElement;
  // הדף שמאחור מנוטרל: לא מגיעים אליו ב-Tab, ולא קורא מסך
  var off = Array.prototype.filter.call(document.body.children, function (e) { return e.id !== 'toasts' && e.id !== 'slow' && !e.inert && e.tagName !== 'SCRIPT'; });
  off.forEach(function (e) { e.inert = true; });
  document.body.appendChild(ov);
  _dlg = { el: ov, done: o.done, prev: prev, onAct: o.onAct, off: off };
  var f = $('[data-focus]', ov) || $('input,select,textarea,button.btn', ov);
  if (f) setTimeout(function () { try { f.focus(); } catch (e) {} }, 30);
  return ov;
}
ACT.dlgClose = function () { closeDlg(null); };
document.addEventListener('keydown', function (ev) { if (ev.key === 'Escape' && _dlg) closeDlg(null); });
/* Tab מסתובב בתוך החלון הפתוח */
document.addEventListener('keydown', function (ev) {
  if (ev.key !== 'Tab' || !_dlg) return;
  var l = $$('a[href],button,input,select,textarea,summary,[tabindex]', _dlg.el).filter(function (e) { return !e.disabled && e.tabIndex >= 0 && e.offsetParent !== null; });
  if (!l.length) { ev.preventDefault(); return; }
  var a = document.activeElement, inside = _dlg.el.contains(a);
  if (!inside || (ev.shiftKey ? a === l[0] : a === l[l.length - 1])) { ev.preventDefault(); (ev.shiftKey ? l[l.length - 1] : l[0]).focus(); }
});

function confirmBox(o) {
  return new Promise(function (res) {
    openDlg({
      title: o.title,
      html: '<div class="db"><p class="txt">' + esc(o.text) + '</p></div>' +
        '<div class="df"><button type="button" class="btn ' + (o.danger ? 'danger' : 'pri') + '" data-act="dlgOk" data-focus>' + esc(o.ok || 'אישור') + '</button>' +
        '<button type="button" class="btn" data-act="dlgClose">' + esc(o.cancel || 'ביטול') + '</button></div>',
      done: function (v) { res(v === true); }
    });
  });
}
ACT.dlgOk = function () { closeDlg(true); };

/* בוחר עם חיפוש. items: [{v, t, s, g}] — ערך, כותרת, משנה, קבוצה */
function pick(o) {
  return new Promise(function (res) {
    var ov = openDlg({
      title: o.title,
      html: '<div class="search"><input class="in" type="search" data-focus placeholder="' + esc(o.ph || 'חיפוש') + '" autocomplete="off"></div><div class="opts"></div>',
      done: res
    });
    var input = $('input', ov), box = $('.opts', ov), adding = false;
    function draw() {
      var q = norm(input.value).toLowerCase();
      var h = '', n = 0, grp = null, exact = false;
      o.items.forEach(function (it, i) {
        var hay = norm(it.t + ' ' + (it.s || '')).toLowerCase();
        if (q && hay.indexOf(q) === -1) return;
        if (norm(it.t).toLowerCase() === q) exact = true;
        if (n >= 250) return;
        if (it.g && it.g !== grp) { grp = it.g; h += '<div class="grp">' + esc(grp) + '</div>'; }
        h += '<button type="button" class="opt' + (it.v === o.cur ? ' cur' : '') + '" data-i="' + i + '"><b>' + esc(it.t) + '</b>' +
          (it.s ? '<span>' + esc(it.s) + '</span>' : '') + '</button>';
        n++;
      });
      if (o.custom && q && !exact) {
        h += '<button type="button" class="opt add" data-custom="1"><b>' + esc(o.customLabel || 'השתמש ב') + ' "' + esc(input.value.trim()) + '"</b>' +
          '<span>לא ברשימה</span></button>';
      }
      // addNew: כפתור גלוי להוספת ערך חדש, בלי לנחש שאפשר פשוט להקליד
      if (o.addNew && !q) h = '<button type="button" class="opt add" data-new="1"><b>' + ic('plus') + esc(o.addNew) + '</b>' + (adding ? '<span>כתוב למעלה ולחץ על השורה שתופיע</span>' : '') + '</button>' + h;
      if (!h) h = '<div class="empty">לא נמצא דבר' + (o.custom ? '' : '. נסה חיפוש אחר') + '</div>';
      if (o.clear && !q) h = '<button type="button" class="opt" data-clear="1"><span>' + esc(o.clear) + '</span></button>' + h;
      box.innerHTML = h;
    }
    input.addEventListener('input', draw);
    input.addEventListener('keydown', function (ev) {
      if (ev.key === 'Enter') { var first = $('.opt:not([data-new])', box); if (first) first.click(); ev.preventDefault(); }
    });
    box.addEventListener('click', function (ev) {
      var b = ev.target.closest('.opt');
      if (!b) return;
      if (b.dataset.new) { adding = true; input.placeholder = o.newPh || 'כתוב כאן'; draw(); input.focus(); }
      else if (b.dataset.clear) closeDlg('');
      else if (b.dataset.custom) closeDlg(input.value.trim());
      else closeDlg(o.items[+b.dataset.i].v);
    });
    draw();
  });
}

/* ---------- טבלה עם מיון ---------- */
/* cols: [{k, t, n(מספרי), f(פורמט -> html), v(ערך למיון), c(מחלקה)}] */
/* כל טבלה שמוצגת נרשמת כאן (כל השורות, לפי המיון), כדי שאפשר יהיה להעתיק אותה (copy.js).
   עמודה עם only מופיעה רק בהעתקה; x = הטקסט להעתקה, אם הוא שונה מהתצוגה. */
var TBLS = [];
function tblSort(id, cols, rows, o) {
  o = o || {};
  var s = ST.sort[id] || o.sort || null;
  var data = rows.slice();
  if (s) {
    var col = cols.filter(function (c) { return c.k === s.k; })[0];
    if (col) {
      var val = col.v || function (r) { return r[col.k]; };
      data.sort(function (a, b) {
        var x = val(a), y = val(b);
        var ex = (x === null || x === undefined || x === ''), ey = (y === null || y === undefined || y === '');
        if (ex && ey) return 0; if (ex) return 1; if (ey) return -1;
        var r = (typeof x === 'number' && typeof y === 'number') ? x - y : String(x).localeCompare(String(y), 'he');
        return s.d === 'd' ? -r : r;
      });
    }
  }
  TBLS.push({ id: id, cols: colsVis(id, cols), all: cols, data: data, pick: cols.length >= 6 && !o.foot });
  return data;
}
function table(id, cols, rows, o) {
  o = o || {};
  var data = tblSort(id, cols, rows, o), s = ST.sort[id] || o.sort || null, no = TBLS.length - 1;
  cols = TBLS[no].cols.filter(function (c) { return !c.only; });
  if (o.foot) cols = TBLS[no].all;
  var lim = o.limit || data.length;
  var h = '<div class="twrap" data-tbl="' + no + '"><div class="tw"><table class="t"><thead><tr>';
  cols.forEach(function (c) {
    var on = s && s.k === c.k;
    if (!c.t) { h += '<th><span class="sro">פעולות</span></th>'; return; }
    h += '<th class="s' + (c.n ? ' n' : '') + '" data-act="sort" data-id="' + esc(id) + '" data-k="' + esc(c.k) + '" data-num="' + (c.n ? 1 : 0) + '"' +
      (on ? ' aria-sort="' + (s.d === 'd' ? 'descending' : 'ascending') + '"' : '') + ' tabindex="0">' + esc(c.t) +
      (on ? '<span class="ar">' + (s.d === 'd' ? '▼' : '▲') + '</span>' : '') + '</th>';
  });
  h += '</tr></thead><tbody>';
  data.slice(0, lim).forEach(function (r) {
    var attr = o.row ? o.row(r) : '';
    h += '<tr' + (attr ? ' class="tap" ' + attr : '') + '>';
    cols.forEach(function (c) {
      var v = c.f ? c.f(r) : esc(r[c.k] === null || r[c.k] === undefined ? '—' : r[c.k]);
      h += '<td class="' + (c.n ? 'n ' : '') + (c.c || '') + '">' + v + '</td>';
    });
    h += '</tr>';
  });
  h += '</tbody>' + (o.foot ? '<tfoot>' + o.foot + '</tfoot>' : '') + '</table></div></div>';
  if (!data.length) h = '<div class="empty">' + (o.empty || 'אין נתונים להצגה') + '</div>';
  else if (data.length > lim) h += '<div class="more"><button type="button" class="btn sm" data-act="' + esc(o.moreAct || 'more') + '">הצג עוד ' + Math.min(data.length - lim, 60) + ' מתוך ' + (data.length - lim) + '</button></div>';
  return h;
}
ACT.sort = function (el) {
  var id = el.dataset.id, k = el.dataset.k, cur = ST.sort[id];
  var first = el.dataset.num === '1' ? 'd' : 'a';
  ST.sort[id] = (cur && cur.k === k) ? { k: k, d: cur.d === 'd' ? 'a' : 'd' } : { k: k, d: first };
  render();
};

/* ---------- ציון ---------- */
function scHtml(v, o) {
  if (v === null || v === undefined || v === '') return '<span class="sc none' + (o && o.big ? ' big' : '') + '">' + ((o && o.miss) ? 'חסר' : '—') + '</span>';
  var c = v < D.cfg.low ? ' low' : (v >= 85 ? ' high' : '');
  return '<span class="sc' + c + (o && o.big ? ' big' : '') + '"' + (v < D.cfg.low ? ' title="מתחת לסף ' + D.cfg.low + '"' : '') + '>' + f1(v) + '</span>';
}
function dots(v) {
  if (v === '-') return '<span class="muted">לא נצפה</span>';
  if (typeof v !== 'number') return '<span class="muted">—</span>';
  var h = '<span class="dots" role="img" aria-label="' + v + ' מתוך 5">';
  for (var i = 1; i <= 5; i++) h += '<i' + (i <= v ? ' class="r' + Math.round(v) + '"' : '') + '></i>';
  return h + '</span>';
}
function crCell(v) {
  if (v === null || v === undefined) return '—';
  var r = Math.max(1, Math.min(5, Math.round(v)));
  var bg = ['', 'var(--red-wash)', 'var(--orange-wash)', 'var(--yellow-wash)', 'var(--lime-wash)', 'var(--green-wash)'][r];
  return '<span class="cr" style="background:' + bg + '">' + (Math.round(v * 10) / 10) + '</span>';
}

/* ---------- ניווט ---------- */
/* מיקום הגלילה בכל מסך, כדי ש"חזרה" תחזיר לאותו מקום ולא לראש הרשימה */
var _scr = {};
function scrKey() { return ST.view + '|' + (ST.p.n || ST.p.r || '') + '|' + (ST.tab[ST.view] || ''); }
function go(view, p, o) {
  if (_dlg) closeDlg(null);
  // יציאה מתצפית: קודם שואלים (התצפית נשמרת כטיוטה), ורק אז יוצאים
  if (ST.view === 'form' && view !== 'form' && !(o && o.force) && typeof formLeaveAsk === 'function' && formLeaveAsk(view, p, o)) return;
  if (ST.view === 'form' && view !== 'form' && typeof formLeave === 'function') formLeave();
  _scr[scrKey()] = window.scrollY;
  ST.view = view; ST.p = p || {};
  render();
  enter(o && o.dir);
  window.scrollTo(0, (o && (o.back || o.silent) && _scr[scrKey()]) || 0);
  var m = document.getElementById('main');
  if (m && !(o && o.keepFocus)) { try { m.focus({ preventScroll: true }); } catch (e) {} }
  if (!(o && o.silent)) {
    try { google.script.history.push({ v: view, p: ST.p }); } catch (e) {}
  }
}
ACT.go = function (el) {
  var p = {};
  Object.keys(el.dataset).forEach(function (k) { if (k !== 'act' && k !== 'v') p[k] = el.dataset[k]; });
  go(el.dataset.v, p, { back: el.classList.contains('back') });
};

function render() {
  var m = $('#main');
  var top = { home: 'home', form: 'form', list: 'list', obs: 'list', mash: 'mash', card: 'mash', sum: 'mash', rep: 'rep', concl: 'concl', talk: 'list', care: 'care', adm: 'adm', a11y: '' }[ST.view];
  $$('[data-nav]').forEach(function (b) { b.classList.toggle('on', b.dataset.nav === top); });
  var f = VIEWS[ST.view] || VIEWS.home;
  TBLS = [];
  try { m.innerHTML = f(); }
  catch (e) {
    m.innerHTML = '<div class="sheet"><div class="empty"><b>המסך לא נטען</b>' + esc(e.message) + '<br><button type="button" class="btn sm" data-act="reportOpen" data-k="תקלה">דווח על התקלה</button></div></div>';
    if (window.console) console.error(e);
    autoReport('מסך ' + ST.view + ': ' + e.message, e.stack || '');
  }
  // שם המסך: קורא מסך מקריא אותו כשהמיקוד עובר לתוכן
  var h1 = $('h1', m), nm = (h1 && h1.textContent.trim()) || 'ניטור תצפיות';
  m.setAttribute('aria-label', nm);
  document.title = nm === 'ניטור תצפיות' ? nm : nm + ' - ניטור תצפיות';
  if (typeof afterRender === 'function') afterRender();
}

/* ---------- אירועים ---------- */
document.addEventListener('click', function (ev) {
  var el = ev.target.closest('[data-act]');
  if (!el) return;
  var f = ACT[el.dataset.act];
  if (f) f(el, ev);
});
document.addEventListener('keydown', function (ev) {
  if (ev.key !== 'Enter' && ev.key !== ' ') return;
  var el = ev.target;
  if (el.matches && el.matches('th[data-act],tr[data-act],svg [data-act],.stack [data-act]')) { ev.preventDefault(); if (el.click) el.click(); else el.dispatchEvent(new MouseEvent('click', { bubbles: true })); }
});
document.addEventListener('change', function (ev) {
  var el = ev.target;
  if (el.dataset && el.dataset.ch && CH[el.dataset.ch]) CH[el.dataset.ch](el, ev);
});
var _inpT = null;
document.addEventListener('input', function (ev) {
  var el = ev.target;
  if (!(el.dataset && el.dataset.inp && INP[el.dataset.inp])) return;
  if (el.dataset.now) { INP[el.dataset.inp](el, ev); return; }
  clearTimeout(_inpT);
  _inpT = setTimeout(function () { INP[el.dataset.inp](el, ev); }, 220);
});

/* ---------- רמז לתרשים ---------- */
(function () {
  var tip = null;
  var owner = null;
  var shownAt = 0;
  function show(el) {
    owner = el; shownAt = Date.now();
    if (!tip) { tip = document.createElement('div'); tip.className = 'tip'; document.body.appendChild(tip); }
    var parts = String(el.getAttribute('data-tip')).split('|');
    tip.textContent = '';
    var b = document.createElement('b'); b.textContent = parts[0]; tip.appendChild(b);
    for (var i = 1; i < parts.length; i++) { var s = document.createElement('span'); s.textContent = parts[i]; tip.appendChild(s); }
    tip.style.display = 'block';
    var r = el.getBoundingClientRect(), w = tip.offsetWidth, h = tip.offsetHeight;
    var x = Math.min(Math.max(8, r.left + r.width / 2 - w / 2), window.innerWidth - w - 8);
    var y = r.top - h - 8; if (y < 8) y = r.bottom + 8;
    tip.style.left = x + 'px'; tip.style.top = y + 'px';
  }
  function hide() { owner = null; if (tip) tip.style.display = 'none'; }
  document.addEventListener('mouseover', function (ev) { var el = ev.target.closest && ev.target.closest('[data-tip]'); if (el) show(el); else if (!owner || owner !== document.activeElement) hide(); });
  document.addEventListener('focusin', function (ev) { var el = ev.target.closest && ev.target.closest('[data-tip]'); if (el) show(el); });
  document.addEventListener('focusout', hide);
  // גלילה: אם הרמז שייך לפריט שבמיקוד (מקלדת) — הוא זז איתו; אחרת נסגר
  window.addEventListener('scroll', function () { if (owner && document.contains(owner) && (owner === document.activeElement || Date.now() - shownAt < 250)) show(owner); else hide(); }, true);
})();

/* ---------- אחסון מקומי ---------- */
function lsGet(k) { try { var v = localStorage.getItem(k); return v ? JSON.parse(v) : null; } catch (e) { return null; } }
function lsSet(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} }
function lsDel(k) { try { localStorage.removeItem(k); } catch (e) {} }

/* ---------- הורדת CSV ---------- */

/* ---------- טבלאות רחבות: עמודה ראשונה קבועה, וסימון שיש עוד עמודות ---------- */
function twMark(el) {
  var max = el.scrollWidth - el.clientWidth;
  var at = Math.abs(el.scrollLeft);
  var wrap = el.parentNode;
  if (wrap && wrap.classList) wrap.classList.toggle('tw-more', max > 2 && at < max - 2);
  el.classList.toggle('moved', at > 2);
}
function twInit() {
  $$('.tw').forEach(function (el) {
    twMark(el);
    if (!el._tw) { el._tw = 1; el.addEventListener('scroll', function () { twMark(el); }, { passive: true }); }
  });
}
window.addEventListener('resize', function () { twInit(); });


/* ---------- רישום אוטומטי של שגיאות ----------
   שקט: בלי חיווי טעינה ובלי הודעה. עד 5 בכל טעינת דף, כל שגיאה פעם אחת. */
var _rep = { n: 0, seen: {} };
function devInfo() {
  var ua = navigator.userAgent || '';
  var kind = /iPhone|iPad/.test(ua) ? 'iOS' : /Android/.test(ua) ? 'Android' : /Windows/.test(ua) ? 'Windows' : /Mac/.test(ua) ? 'Mac' : 'אחר';
  var br = /Edg\//.test(ua) ? 'Edge' : /Chrome\//.test(ua) ? 'Chrome' : /Safari\//.test(ua) ? 'Safari' : /Firefox\//.test(ua) ? 'Firefox' : '';
  return kind + (br ? ' · ' + br : '') + ' · ' + window.innerWidth + 'px';
}
function autoReport(msg, stack) {
  try {
    msg = String(msg || '').slice(0, 300);
    if (!msg || _rep.n >= 5 || _rep.seen[msg] || typeof D === 'undefined' || !D || !D.user) return;
    _rep.seen[msg] = 1; _rep.n++;
    var r = google.script.run.withSuccessHandler(function () { }).withFailureHandler(function () { });
    var args = ['שגיאה אוטומטית', msg, ST.view || '', String(stack || '').slice(0, 1500) + '\nגרסה ' + UI_VERSION + ' · ' + BUILD, devInfo()];
    if (TOK) r.apiAs(TOK, 'apiReport', args); else r.apiReport.apply(r, args);
  } catch (e) { }
}
window.addEventListener('error', function (ev) {
  if (!ev || !ev.message) return;
  autoReport('דפדפן: ' + ev.message, (ev.error && ev.error.stack) || ((ev.filename || '') + ':' + (ev.lineno || '')));
});
window.addEventListener('unhandledrejection', function (ev) {
  var r = ev && ev.reason, m = (r && r.message) || String(r || '');
  if (m && !/[א-ת]/.test(m)) autoReport('דפדפן: ' + m, (r && r.stack) || '');
});
