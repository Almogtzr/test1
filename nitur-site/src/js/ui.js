/* ==========================================================================
   נוחות השימוש (3.17): ברכה אישית, לוח שנה, סינון מהיר, בחירת עמודות,
   פס פעולות והחלקה בטלפון, מסך בית מקוצר, סיור ראשון, טעינה ומעברים.
   ========================================================================== */

/* ---------- ברכה: שעה, שם, ומה מחכה לי ---------- */
function dayPart(h) { return h >= 5 && h < 12 ? 'בוקר טוב' : h >= 12 && h < 17 ? 'צהריים טובים' : h >= 17 && h < 22 ? 'ערב טוב' : 'לילה טוב'; }
function greetHtml() {
  var mine = X.valid.filter(isMine);
  var fb = mine.filter(function (o) { return o.dn && o.fb !== 'כן'; }).length;
  var dr = X.drafts, parts = [];
  if (fb) parts.push([fb === 1 ? 'משוב אחד לסמן' : fb + ' משובים לסמן', 'data-act="listFilter" data-st="mynofb"', fb > 1]);
  if (dr.length) parts.push([dr.length === 1 ? 'טיוטה אחת לסיים' : dr.length + ' טיוטות לסיים', dr.length === 1 ? 'data-act="editObs" data-r="' + dr[0].r + '"' : 'data-act="listFilter" data-st="draft"', dr.length > 1]);
  var pn = D.user.isAdmin ? D.cfg.fbPending || 0 : 0;
  if (pn) parts.push([pn === 1 ? 'משוב אחד לאישור' : pn + ' משובים לאישור', 'data-act="fbpOpen"', pn > 1]);
  if (parts.length) {
    return 'יש לך ' + parts.map(function (p, i) { return (i ? ' ו' + (p[2] ? '-' : '') : '') + '<button type="button" class="linkish" ' + p[1] + '>' + p[0] + '</button>'; }).join('') + '.';
  }
  if (!mine.length) return '';
  var days = daysAgo(mine[0].d);
  return days > 14 ? 'עברו ' + days + ' ימים מהתצפית האחרונה שלך.' : 'אין משובים או טיוטות שמחכים לך.';
}

/* ---------- סינון לפי מה שלחצו עליו (יום בלוח, עמודה בגרף) ----------
   ST.list.x = { k, v, t }. נוסף על הסינון הרגיל של הרשימה, ומוצג כתג שאפשר להסיר. */
function xMatch(o, x) {
  if (!o.d || !o.m) return false;
  if (x.k === 'day') return o.d === x.v;
  if (x.k === 'mon') return !!o.d && o.d.slice(0, 7) === x.v;
  var a = String(x.v).split('-');
  if (x.k === 'sc') return o.s !== null && o.s >= +a[0] && o.s < +a[1];
  if (x.k === 'cr') return o.c[+a[0]] === +a[1];
  return true;
}
function fltCarry(to) {
  var key = fltKey(); if (!key || key === to) return;
  if (fltOf(key)) ST.flt[to] = JSON.parse(JSON.stringify(ST.flt[key])); else delete ST.flt[to];
  fltSave();
}
ACT.listX = function (el) {
  var i = el.dataset.x.indexOf(':');
  // הסינון של המסך שממנו הגענו עובר איתנו, כדי שהרשימה תתאים למספר שנלחץ
  fltCarry('list');
  if (el.dataset.mc) { ST.flt.list = ST.flt.list || {}; ST.flt.list.mc = [el.dataset.mc]; fltSave(); }
  ST.list = { q: '', ra: '', pl: '', sh: '', st: '', when: el.dataset.when || '', ob: '', limit: 50, x: { k: el.dataset.x.slice(0, i), v: el.dataset.x.slice(i + 1), t: el.dataset.t } };
  go('list');
};
ACT.listXOff = function () { ST.list.x = null; render(); };

/* ---------- לוח התצפיות (למנהל בלבד) ---------- */
function calHtml() {
  if (!D.user.isAdmin) return '';
  var by = {}, max = 1, first = '';
  X.valid.forEach(function (o) { by[o.d] = (by[o.d] || 0) + 1; if (by[o.d] > max) max = by[o.d]; if (!first || o.d < first) first = o.d; });
  var off = ST.calOff || 0, base = toD(D.today.slice(0, 7) + '-01'), months = [], N = 6;
  for (var i = N - 1; i >= 0; i--) months.push(new Date(base.getFullYear(), base.getMonth() - off - i, 1));
  var h = months.map(function (m) {
    var key = isoOf(m).slice(0, 7), days = new Date(m.getFullYear(), m.getMonth() + 1, 0).getDate(), n = 0, c = '';
    for (var b = 0; b < m.getDay(); b++) c += '<i></i>';
    for (var d = 1; d <= days; d++) {
      var iso = key + '-' + ('0' + d).slice(-2), v = by[iso] || 0, cls = (v ? ' l' + Math.max(1, Math.min(4, Math.ceil(v / max * 4))) : '') + (iso === D.today ? ' now' : '');
      n += v;
      c += v ? '<button type="button" class="cd' + cls + '" data-act="listX" data-x="day:' + iso + '" data-t="' + fmtD(iso) + '" aria-label="' + fmtD(iso) + ': ' + nObs(v) + '" data-tip="' + nObs(v) + '|' + fmtD(iso) + '">' + d + '</button>' : '<span class="cd' + cls + '">' + d + '</span>';
    }
    return '<div class="cal-m"><h3>' + esc(monthLabel(key)) + '<small>' + (n ? nObs(n) : 'אין תצפיות') + '</small></h3><div class="cal-g"><b>א</b><b>ב</b><b>ג</b><b>ד</b><b>ה</b><b>ו</b><b>ש</b>' + c + '</div></div>';
  }).join('');
  var older = first && first.slice(0, 7) < isoOf(months[N - 1]).slice(0, 7);
  return '<div class="sheet cal"><div class="hd"><h2>לוח התצפיות</h2><span class="note">לחיצה על יום פותחת את התצפיות שלו. הלוח מוצג רק לך.</span><span class="sp"></span>' +
    '<div class="cal-nav"><button type="button" class="btn sm" data-act="calGo" data-d="1" aria-label="חודש אחורה"' + (older ? '' : ' disabled') + '>' + ic('back') + '</button>' +
    '<button type="button" class="btn sm nx" data-act="calGo" data-d="-1" aria-label="חודש קדימה"' + (off ? '' : ' disabled') + '>' + ic('back') + '</button></div></div>' +
    '<div class="bd"><div class="cal-ms">' + h + '</div><div class="cal-lg" aria-hidden="true">מעט<i class="l1"></i><i class="l2"></i><i class="l3"></i><i class="l4"></i>הרבה (עד ' + max + ' ביום)</div></div></div>';
}
function nObs(n) { return n === 1 ? 'תצפית אחת' : n + ' תצפיות'; }
ACT.calGo = function (el) {
  ST.calOff = Math.max(0, (ST.calOff || 0) + +el.dataset.d); render();
  var b = $('.cal-nav [data-d="' + el.dataset.d + '"]'); if (b) b.focus({ preventScroll: true });
};

/* ---------- כפתורי סינון מהירים ---------- */
function qfHtml(act, items, extra) {
  return '<div class="qf no-print" role="group" aria-label="סינון מהיר">' + (extra || '') + items.map(function (x) {
    return '<button type="button" class="qf-b' + (x.on ? ' on' : '') + '" data-act="' + act + '" data-k="' + x.k + '" data-val="' + x.v + '" aria-pressed="' + !!x.on + '">' + esc(x.t) + '<span>' + x.n + '</span></button>';
  }).join('') + '</div>';
}
function listQuick() {
  var F = ST.list, cnt = function (k, v) { var keep = ST.list, t = { q: '', limit: 1 }; t[k] = v; ST.list = t; var n = listRows().length; ST.list = keep; return n; };
  return qfHtml('listQf', [['when', 'm', 'החודש'], ['st', 'low', 'ציון נמוך'], ['st', 'nofb', 'משוב לא הועבר'], ['st', 'draft', 'לא הסתיימו'], ['st', 'mine', 'שאני ביצעתי']].map(function (x) {
    return { k: x[0], v: x[1], t: x[2], n: cnt(x[0], x[1]), on: F[x[0]] === x[1] };
  }), F.x ? '<button type="button" class="qf-b on x" data-act="listXOff" aria-label="הסר סינון: ' + esc(F.x.t) + '">' + esc(F.x.t) + ic('x') + '</button>' : '');
}
ACT.listQf = function (el) { var k = el.dataset.k, v = el.dataset.val; ST.list[k] = ST.list[k] === v ? '' : v; ST.list.limit = 50; qfRender(el); };
function mashQuick() {
  var F = ST.mash, cnt = function (v) { var keep = ST.mash; ST.mash = { q: '', st: v }; var n = mashRows().length; ST.mash = keep; return n; };
  return qfHtml('mashQf', [['never', 'טרם נצפו'], ['low', 'ציון נמוך'], ['mon', 'נצפו החודש'], ['risk', 'בסיכון']].concat(hasTrack() ? [['nomd', 'חסרה תצפית מדמ"ח']] : []).map(function (x) {
    return { k: 'st', v: x[0], t: x[1], n: cnt(x[0]), on: F.st === x[0] };
  }));
}
ACT.mashQf = function (el) { var v = el.dataset.val; ST.mash.st = ST.mash.st === v ? '' : v; ST.mash.limit = 60; qfRender(el); };
function qfRender(el) {
  var s = $('.qf'), at = s ? s.scrollLeft : 0, sel_ = '.qf-b[data-k="' + el.dataset.k + '"][data-val="' + el.dataset.val + '"]';
  render(); s = $('.qf'); if (s) s.scrollLeft = at;
  var b = $(sel_); if (b) b.focus({ preventScroll: true });
}

/* ---------- אילו עמודות מוצגות ----------
   נשמר במכשיר, לכל טבלה בנפרד. העמודה הראשונה והשם תמיד מוצגים. ההעתקה לפי מה שמוצג. */
function colsHid(id) { return (lsGet('nitur_cols') || {})[id] || []; }
function colLocked(c, i) { return !!c.main || i === 0; }
function colsVis(id, cols) {
  var hid = colsHid(id); if (!hid.length || !isWide()) return cols;
  return cols.filter(function (c, i) { return c.only || colLocked(c, i) || hid.indexOf(c.k) === -1; });
}
function colPlace() {
  if (!isWide() || ST.view === 'adm') return;
  $$('#main [data-tbl]').forEach(function (w) {
    var t = TBLS[+w.dataset.tbl]; if (!t || !t.pick) return;
    var s = w.closest('.sheet'), hd = (s && s.querySelector('.hd')) || $('#main .fbar'); if (!hd || hd.querySelector('.colb')) return;
    var all = t.all.filter(function (c) { return !c.only; }), n = colsVis(t.id, all).length;
    var b = '<button type="button" class="btn sm colb no-print" data-act="colsOpen" data-no="' + w.dataset.tbl + '">' + ic('cols') + (n < all.length ? 'עמודות (' + n + ' מתוך ' + all.length + ')' : 'עמודות') + '</button>';
    var cp = hd.querySelector('.cp');
    if (cp) cp.insertAdjacentHTML('beforebegin', b); else hd.insertAdjacentHTML('beforeend', b);
  });
}
ACT.colsOpen = function (el) {
  var t = TBLS[+el.dataset.no], hid = colsHid(t.id);
  openDlg({
    title: 'אילו עמודות להציג',
    html: '<div class="db cols-l">' + t.all.map(function (c, i) {
      if (c.only) return '';
      var l = colLocked(c, i);
      return '<label class="chk"><input type="checkbox" value="' + esc(c.k) + '"' + (l || hid.indexOf(c.k) === -1 ? ' checked' : '') + (l ? ' disabled' : '') + '> ' + esc(c.t) + '</label>';
    }).join('') + '</div><div class="df"><button type="button" class="btn pri" data-act="colsSave" data-id="' + esc(t.id) + '">הצג</button><button type="button" class="btn" data-act="colsAll" data-id="' + esc(t.id) + '">כל העמודות</button></div>'
  });
};
function colsSet(id, hid) { var a = lsGet('nitur_cols') || {}; if (hid.length) a[id] = hid; else delete a[id]; lsSet('nitur_cols', a); closeDlg(null); render(); }
ACT.colsSave = function (el) { colsSet(el.dataset.id, $$('.cols-l input').filter(function (i) { return !i.checked; }).map(function (i) { return i.value; })); };
ACT.colsAll = function (el) { colsSet(el.dataset.id, []); };

/* ---------- טעינה: צורת התוכן שיגיע, במקום "טוען…" ---------- */
function skel(kind, label) {
  var l = function (w) { return '<i style="width:' + w + '%"></i>'; }, h = '';
  if (kind === 'list') for (var k = 0; k < 5; k++) h += '<div class="sk-r"><div>' + l([46, 38, 52, 34, 44][k]) + l([70, 62, 58, 74, 66][k]) + '</div><i class="sk-s"></i></div>';
  else h = '<i class="sk-h"></i>' + l(96) + l(88) + l(62) + (kind === 'text' ? '<i class="sk-h"></i>' + l(92) + l(74) : '');
  return '<div class="skel" role="status"><span class="vh">' + esc(label || 'טוען…') + '</span><div aria-hidden="true">' + h + '</div></div>';
}
/* הגשר נבנה בזמן ההתחברות הראשונה */
function gateLoad() {
  return '<svg class="gate-br" viewBox="0 0 240 70" aria-hidden="true"><path class="b" d="M10 56Q120 -36 230 56"/><path class="r" d="M4 58H236"/><path class="a" pathLength="100" d="M10 56Q120 -36 230 56"/></svg>מתחבר…';
}

/* ---------- מעברים ---------- */
function enter(dir) {
  var m = $('#main'); if (!m) return;
  m.classList.remove('enter', 'from-l', 'from-r'); void m.offsetWidth; m.classList.add('enter'); if (dir) m.classList.add(dir);
}
document.addEventListener('animationend', function (e) { if (e.target.id === 'main') e.target.classList.remove('enter', 'from-l', 'from-r'); });

/* ---------- בית מקוצר בטלפון: כל חלק נפתח בלחיצה ---------- */
ST.fold = {};
function fold(k, title, line, html) {
  if (!html || isWide()) return html || '';
  return '<details class="fold" data-fold="' + k + '"' + (ST.fold[k] ? ' open' : '') + '><summary><span class="f-t">' + esc(title) + '</span><span class="f-s">' + line + '</span>' + ic('down') + '</summary><div class="f-b">' + html + '</div></details>';
}
document.addEventListener('toggle', function (e) {
  var k = e.target.dataset && e.target.dataset.fold; if (!k) return;
  ST.fold[k] = e.target.open; if (e.target.open) { chartsFit(); twInit(); }
}, true);

/* ---------- פס פעולות בהישג אגודל (טלפון) ----------
   הפעולות החשובות של המסך, מעל סרגל הניווט. בטופס יש כבר פס הגשה משלו. */
function thumbItems() {
  var b = function (attrs, icon, t, pri) { return { a: attrs, i: icon, t: t, p: pri }; }, v = ST.view, out = [];
  if (v === 'obs') return ST.done ? [] : obsThumb(X.byRow[ST.p.r]);
  if (v === 'talk') return $('#main [data-act="talkSave"]') ? [b('data-act="thumbHit" data-sel=\'[data-act="talkSave"]\'', 'check', 'שמור יעדים', 1), b('data-act="print"', 'print', 'הדפסה')] : [];
  if (v === 'card' && X.ms[ST.p.n]) {
    var n = X.ms[ST.p.n].total;
    if (D.user.canWrite) out.push(b('data-act="go" data-v="form" data-n="' + esc(ST.p.n) + '"', 'plus', 'תצפית עליה', 1));
    if (n > 1) out.push(b('data-act="cmpOpen" data-n="' + esc(ST.p.n) + '"', 'cmp', 'השוואה'));
    if (n) out.push(b('data-act="go" data-v="sum" data-n="' + esc(ST.p.n) + '"', 'doc', 'דף סיכום'));
    return out;
  }
  if (v === 'list' || v === 'mash') out.push(b('data-act="thumbFind"', 'search', 'חיפוש'));
  if (v === 'rep' && ST.tab.rep !== 'hub') out.push(b('data-act="tab" data-g="rep" data-t="hub"', 'grid', 'כל הדוחות'));
  if (['list', 'mash', 'rep', 'care', 'concl'].indexOf(v) !== -1 && $('#main [data-act="fltOpen"]')) out.push(b('data-act="fltOpen"', 'filter', fltCount(fltOf(fltKey())) ? 'סינון (' + fltCount(fltOf(fltKey())) + ')' : 'סינון'));
  if (v === 'concl') out.push(b('data-act="conclCopy"', 'copy', 'העתק סיכום'));
  else if ($('#main .fbar .cp')) out.push(b('data-act="copyTbl" data-no="all"', 'copy', 'העתקה'));
  return out;
}
function thumbPlace() {
  var el = $('#thumb'); if (!el) return;
  var l = isWide() ? [] : thumbItems();
  el.hidden = !l.length; document.body.classList.toggle('has-thumb', !!l.length);
  el.innerHTML = l.map(function (x) { return '<button type="button" class="' + (x.p ? 'pri' : '') + '" ' + x.a + '>' + ic(x.i) + '<span>' + esc(x.t) + '</span></button>'; }).join('');
}
ACT.thumbHit = function (el) { var t = $('#main ' + el.dataset.sel); if (t) t.click(); };
ACT.thumbFind = function () { var i = $('#main .bar input[type=search]'); window.scrollTo(0, 0); if (i) i.focus(); };

/* ---------- החלקה הצידה בין לשוניות (טלפון) ----------
   בעברית הלשונית הבאה נמצאת משמאל, ולכן מחליקים ימינה כדי להתקדם. */
var SWIPE_VIEWS = ['home', 'list', 'mash', 'rep'];
function swipeTo(step) {
  var dir = step > 0 ? 'from-l' : 'from-r', tb = $$('#main .tabs button'), at = -1;
  tb.forEach(function (b, i) { if (b.classList.contains('on')) at = i; });
  if (tb.length && at >= 0) {
    var t = tb[at + step]; if (!t) return false;
    ACT[t.dataset.act](t); window.scrollTo(0, 0); enter(dir); return true;
  }
  var v = SWIPE_VIEWS[SWIPE_VIEWS.indexOf(ST.view) + step];
  if (SWIPE_VIEWS.indexOf(ST.view) === -1 || !v) return false;
  if (v === 'rep') ST.tab.rep = 'hub';
  go(v, {}, { dir: dir }); return true;
}
(function () {
  var s = null;
  document.addEventListener('touchstart', function (e) {
    s = null;
    if (isWide() || _dlg || !D || e.touches.length !== 1 || !e.target.closest('#main')) return;
    var t = e.touches[0], box = e.target.closest('.tw,.tabs,.qf,.seg,input,textarea,select,.ilmap');
    if (t.clientX < 24 || t.clientX > window.innerWidth - 24) return;   // קצה המסך שייך לטלפון ("חזרה")
    if (box && (!box.matches('.tw,.tabs,.qf,.seg') || box.scrollWidth > box.clientWidth + 2)) return;
    s = { x: t.clientX, y: t.clientY, t: Date.now() };
  }, { passive: true });
  document.addEventListener('touchend', function (e) {
    if (!s) return;
    var t = e.changedTouches[0], dx = t.clientX - s.x, dy = t.clientY - s.y, dt = Date.now() - s.t; s = null;
    if (Math.abs(dx) < 70 || Math.abs(dx) < Math.abs(dy) * 2 || dt > 700) return;
    swipeTo(dx > 0 ? 1 : -1);
  }, { passive: true });
})();

/* ---------- סיור קצר בכניסה הראשונה ---------- */
var TOUR = null;
function tourSteps() {
  var rail = window.innerWidth >= 960, r = function (a, b) { return rail ? '.rail ' + a : '.tabbar ' + (b || a); }, l = [];
  if (D.user.canWrite) l.push([r('.new', '.plus'), 'מכאן מתחילים תצפית', 'בוחרים מש"קית, נותנים ציון לכל קריטריון וכותבים משוב. הכול נשמר לבד בזמן שכותבים.']);
  l.push([r('[data-nav="list"]'), 'כל התצפיות במקום אחד', 'לחיצה על תצפית פותחת את הציונים והמשוב. משם מכינים שיחת משוב ושולחים למש"קית.'],
    [r('[data-nav="mash"]'), 'כרטיס לכל מש"קית', 'ההתקדמות מהתצפית הראשונה עד היום, מה חזק ומה לחזק, ומי עוד לא נצפתה.'],
    [r('[data-nav="rep"]', '[data-nav="more"]'), rail ? 'דוחות' : 'דוחות ועוד', 'תמונת מצב, רשויות, בתי ספר ומפה. בראש כל דוח יש משפט אחד שאומר מה רואים בו.']);
  return l;
}
function tourMaybe() {
  if (window.__NO_TOUR || lsGet('nitur_tour') || !D || !X || X.valid.some(isMine)) return;
  setTimeout(function () { if (ST.view === 'home' && !_dlg && !TOUR) ACT.tour(); }, 700);
}
ACT.tour = function () {
  if (_dlg) closeDlg(null);
  lsSet('nitur_tour', 1);
  TOUR = { i: 0, steps: tourSteps(), prev: document.activeElement, el: document.createElement('div') };
  TOUR.el.className = 'tour no-print'; document.body.appendChild(TOUR.el); tourDraw();
};
function tourDraw() {
  var T = TOUR, s = T.steps[T.i], n = T.steps.length, t = $(s[0]), last = T.i === n - 1;
  T.el.innerHTML = '<div class="tour-h"></div><div class="tour-c" role="dialog" aria-modal="true" aria-labelledby="tourT"><h2 id="tourT">' + esc(s[1]) + '</h2><p>' + esc(s[2]) + '</p>' +
    '<div class="tour-f"><span>' + (T.i + 1) + ' מתוך ' + n + '</span>' + (last ? '' : '<button type="button" class="btn ghost sm" data-act="tourEnd">דלג</button>') +
    '<button type="button" class="btn pri" data-act="' + (last ? 'tourEnd' : 'tourNext') + '">' + (last ? 'סיום' : 'הבא') + '</button></div></div>';
  tourAt(t); var b = $('.tour-c .btn.pri'); if (b) b.focus();
}
function tourAt(t) {
  if (!t) return;
  var r = t.getBoundingClientRect(), h = $('.tour-h'), c = $('.tour-c'), W = window.innerWidth, H = window.innerHeight, cw = c.offsetWidth, ch = c.offsetHeight;
  h.style.cssText = 'left:' + (r.left - 5) + 'px;top:' + (r.top - 5) + 'px;width:' + (r.width + 10) + 'px;height:' + (r.height + 10) + 'px';
  if (r.top > H / 2 && W < 960) c.style.cssText = 'left:' + Math.min(Math.max(12, r.left + r.width / 2 - cw / 2), W - cw - 12) + 'px;top:' + (r.top - ch - 26) + 'px';
  else c.style.cssText = 'left:' + Math.max(12, r.left - cw - 22) + 'px;top:' + Math.min(Math.max(12, r.top + r.height / 2 - ch / 2), H - ch - 12) + 'px';
}
ACT.tourNext = function () { TOUR.i++; tourDraw(); };
ACT.tourEnd = function () { var T = TOUR; if (!T) return; TOUR = null; T.el.remove(); if (T.prev && T.prev.focus) T.prev.focus(); };
document.addEventListener('keydown', function (e) {
  if (!TOUR) return;
  if (e.key === 'Escape') { e.preventDefault(); return ACT.tourEnd(); }
  if (e.key !== 'Tab') return;
  var b = $$('.tour-c button'), i = b.indexOf(document.activeElement); e.preventDefault();
  b[(i + (e.shiftKey ? -1 : 1) + b.length) % b.length].focus();
}, true);
window.addEventListener('resize', function () { if (TOUR) tourAt($(TOUR.steps[TOUR.i][0])); });
