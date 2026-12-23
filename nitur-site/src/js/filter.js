/* ==========================================================================
   סינון לכל מסך ודוח בנפרד: בחירה מרובה של רשויות, מנה"דים, מפקדות, פלוגות,
   מחוזות, מחזורים ומש"קיות. כל מסך (וכל לשונית דוחות) זוכר את הסינון שלו.
   איך: לפני שהמסך מצויר, התצפיות והשיוך מסוננים והחישובים (X) נבנים מחדש
   רק עליהם; אחרי הציור הכל חוזר למלא.
   ========================================================================== */
var FDIMS = [['ra', 'רשות'], ['mn', 'מנה"ד'], ['mf', 'מפקדת'], ['pl', 'פלוגה'], ['mz', 'מחוז'], ['mc', 'מחזור'], ['tr', 'מסלול'], ['sh', 'שיפט'], ['m', 'מש"קית']];
ST.flt = (function () { try { return JSON.parse(localStorage.getItem('nitur_flt') || '{}') || {}; } catch (e) { return {}; } })();
function fltSave() { try { localStorage.setItem('nitur_flt', JSON.stringify(ST.flt)); } catch (e) { } }
function fltKey() {
  var v = ST.view;
  if (v === 'rep') return ST.tab.rep === 'best' || ST.tab.rep === 'hub' ? '' : 'rep:' + ST.tab.rep;
  if (v === 'care') return ST.tab.care === 'log' ? '' : 'care:' + ST.tab.care;
  return ['home', 'list', 'mash', 'concl'].indexOf(v) !== -1 ? v : '';
}
/* שיפט הוא תכונה של תצפית ולא של מש"קית, ולכן רק במסכים שבהם זה חד-משמעי */
function fltDims() {
  return FDIMS.filter(function (d) {
    if (d[0] === 'tr') return hasTrack();
    if (d[0] === 'sh') return !(ST.view === 'rep' && ST.tab.rep === 'who') && ['list', 'mash', 'rep'].indexOf(ST.view) !== -1;
    return true;
  });
}
function fltOf(key) { return key && ST.flt[key] ? ST.flt[key] : null; }
function fltCount(F) { return F ? FDIMS.reduce(function (n, d) { return n + ((F[d[0]] || []).length ? 1 : 0); }, 0) : 0; }
function fltObs(F, o) {
  for (var i = 0; i < FDIMS.length; i++) {
    var k = FDIMS[i][0], want = F[k] || [];
    if (!want.length) continue;
    var v = k === 'm' ? o.m : k === 'mc' ? (o.mc || person(o.m).mc) : k === 'tr' ? person(o.m).tr : o[k];
    if (want.indexOf(v) === -1) return false;
  }
  return true;
}
function fltRoster(F, r) {
  for (var i = 0; i < FDIMS.length; i++) {
    var k = FDIMS[i][0], want = F[k] || [];
    if (!want.length || k === 'sh') continue;
    var v = k === 'm' ? r.n : r[k];
    if (want.indexOf(v) === -1) return false;
  }
  return true;
}
var FOBS = null;   // כל התצפיות, גם בזמן שהמסך מסונן (לכיסוי מדמ"ח)
/* ריצה של פונקציה על הנתונים המסוננים בלבד */
function withFilter(F, fn) {
  if (!fltCount(F)) return fn();
  var obs = D.obs, roster = D.roster, full = X;
  var outer = FOBS; FOBS = outer || obs;
  D.obs = obs.filter(function (o) { return fltObs(F, o); });
  D.roster = roster.filter(function (r) { return fltRoster(F, r); });
  try { recompute(); return fn(); }
  finally { FOBS = outer; D.obs = obs; D.roster = roster; X = full; }
}
['home', 'list', 'mash', 'rep', 'care'].forEach(function (v) {
  var inner = VIEWS[v];
  VIEWS[v] = function () { var F = fltOf(fltKey()); return withFilter(F, inner); };
});

/* הפס שמעל התוכן: מה מסונן, וכפתור לשנות */
function fltBar() {
  var key = fltKey();
  if (!key || !D || !D.obs.length) return '';
  var F = fltOf(key), n = fltCount(F);
  var parts = n ? FDIMS.filter(function (d) { return (F[d[0]] || []).length; }).map(function (d) {
    var l = F[d[0]];
    return '<span class="fchip">' + esc(d[1]) + ': ' + esc(l.length <= 2 ? l.join(', ') : l.slice(0, 2).join(', ') + ' ועוד ' + (l.length - 2)) + '</span>';
  }).join('') : '<span class="muted">כל הנתונים</span>';
  return '<div class="fbar no-print" role="region" aria-label="סינון">' +
    '<button type="button" class="btn sm' + (n ? ' pri' : '') + '" data-act="fltOpen">' + ic('search') + (n ? 'סינון (' + n + ')' : 'סינון') + '</button>' +
    '<span class="fparts">' + parts + '</span>' +
    (n ? '<button type="button" class="btn ghost sm" data-act="fltClear">נקה</button>' : '') + '</div>' +
    (n ? '<div class="print-only fprint">מסונן: ' + esc(FDIMS.filter(function (d) { return (F[d[0]] || []).length; }).map(function (d) { return d[1] + ': ' + F[d[0]].join(', '); }).join(' · ')) + '</div>' : '');
}
function fltPlace() {
  var old = document.querySelector('#main .fbar-wrap'); if (old) old.remove();
  var h = fltBar(); if (!h) return;
  var m = $('#main'), anchor = m.querySelector('.tabs') || m.querySelector('.ph') || m.querySelector('.hero');
  var w = document.createElement('div'); w.className = 'fbar-wrap'; w.innerHTML = h;
  if (anchor) anchor.parentNode.insertBefore(w, anchor.nextSibling); else m.insertBefore(w, m.firstChild);
}

/* חלון הבחירה */
function fltValues(k) {
  var s = {};
  if (k === 'm') { Object.keys(X.people).forEach(function (n) { s[n] = 1; }); Object.keys(X.byMash).forEach(function (n) { s[n] = 1; }); }
  else {
    D.roster.forEach(function (r) { if (r[k]) s[r[k]] = 1; });
    X.valid.forEach(function (o) { var v = k === 'mc' ? o.mc : o[k]; if (v) s[v] = 1; });
  }
  return heSort(Object.keys(s));
}
function hasTrack() { return D.roster.some(function (r) { return r.tr; }); }
var FLTD = null;   // הבחירה בחלון, לפני "החל"
ACT.fltOpen = function () {
  var key = fltKey(), F = fltOf(key) || {};
  FLTD = { key: key, sel: {}, dim: ST.fltDim || 'ra', q: '' };
  FDIMS.forEach(function (d) { FLTD.sel[d[0]] = (F[d[0]] || []).slice(); });
  if (!fltDims().some(function (d) { return d[0] === FLTD.dim; })) FLTD.dim = 'ra';
  fltDraw();
};
function fltDraw() {
  var d = FLTD, vals = fltValues(d.dim).filter(function (v) { return !d.q || v.indexOf(d.q) !== -1; });
  var sel = d.sel[d.dim];
  var html = '<div class="db fdlg">' +
    '<div class="seg fdims" role="group" aria-label="לפי מה מסננים">' + fltDims().map(function (x) {
      var c = d.sel[x[0]].length;
      return '<button type="button" class="' + (x[0] === d.dim ? 'on' : '') + '" data-act="fltDim" data-k="' + x[0] + '" aria-pressed="' + (x[0] === d.dim) + '">' + esc(x[1]) + (c ? ' (' + c + ')' : '') + '</button>';
    }).join('') + '</div>' +
    '<div class="search"><input class="in" type="search" id="fltQ" value="' + esc(d.q) + '" placeholder="חיפוש" aria-label="חיפוש ברשימה" autocomplete="off"></div>' +
    '<div class="frow"><button type="button" class="btn ghost sm" data-act="fltAll">סמן את כל המוצגים</button><button type="button" class="btn ghost sm" data-act="fltNone">בטל סימון</button><span class="muted">' + sel.length + ' נבחרו</span></div>' +
    '<div class="fchips" role="group" aria-label="ערכים">' + (vals.length ? vals.map(function (v) {
      var on = sel.indexOf(v) !== -1;
      return '<button type="button" class="fopt' + (on ? ' on' : '') + '" data-act="fltTog" data-v="' + esc(v) + '" aria-pressed="' + on + '">' + esc(v) + '</button>';
    }).join('') : '<span class="muted">אין ערכים</span>') + '</div>' +
    '<p class="sub">אפשר לבחור כמה ערכים בכל קטגוריה, ולשלב קטגוריות. הסינון חל רק על המסך הזה' + (ST.view === 'rep' || ST.view === 'care' ? ' (הלשונית הזו)' : '') + '.</p></div>' +
    '<div class="df"><button type="button" class="btn pri" data-act="fltApply">החל</button><button type="button" class="btn" data-act="fltReset">נקה הכל</button><button type="button" class="btn" data-act="dlgClose">ביטול</button></div>';
  if (_dlg) closeDlg(null);
  openDlg({ title: 'סינון', html: html });
  var q = document.getElementById('fltQ');
  if (q) {
    q.addEventListener('input', function () { FLTD.q = q.value.trim(); var p = q.selectionStart; fltDraw(); var n = document.getElementById('fltQ'); if (n) { n.focus(); n.setSelectionRange(p, p); } });
    if (d.q) { q.focus(); q.setSelectionRange(q.value.length, q.value.length); }
  }
}
ACT.fltDim = function (el) { FLTD.dim = ST.fltDim = el.dataset.k; FLTD.q = ''; fltDraw(); };
ACT.fltTog = function (el) {
  var l = FLTD.sel[FLTD.dim], v = el.dataset.v, i = l.indexOf(v);
  if (i === -1) l.push(v); else l.splice(i, 1);
  var on = i === -1; el.classList.toggle('on', on); el.setAttribute('aria-pressed', on);
  var cnt = $('.fdlg .frow .muted'); if (cnt) cnt.textContent = l.length + ' נבחרו';
  var b = $('.fdims [data-k="' + FLTD.dim + '"]'); if (b) b.textContent = FDIMS.filter(function (x) { return x[0] === FLTD.dim; })[0][1] + (l.length ? ' (' + l.length + ')' : '');
};
ACT.fltAll = function () {
  var l = FLTD.sel[FLTD.dim];
  fltValues(FLTD.dim).filter(function (v) { return !FLTD.q || v.indexOf(FLTD.q) !== -1; }).forEach(function (v) { if (l.indexOf(v) === -1) l.push(v); });
  fltDraw();
};
ACT.fltNone = function () { FLTD.sel[FLTD.dim] = []; fltDraw(); };
ACT.fltReset = function () { FDIMS.forEach(function (d) { FLTD.sel[d[0]] = []; }); fltDraw(); };
ACT.fltApply = function () {
  var F = {}; FDIMS.forEach(function (d) { if (FLTD.sel[d[0]].length) F[d[0]] = FLTD.sel[d[0]].slice(); });
  if (fltCount(F)) ST.flt[FLTD.key] = F; else delete ST.flt[FLTD.key];
  fltSave(); closeDlg(null); render();
};
ACT.fltClear = function () { delete ST.flt[fltKey()]; fltSave(); render(); };
