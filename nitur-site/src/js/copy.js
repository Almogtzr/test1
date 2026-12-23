/* ==========================================================================
   העתקת מה שמוצג: כפתור אחד שמעתיק את הרשימה או הדוח, אחרי הסינון והמיון,
   ותמיד את כל השורות (גם אלה שמאחורי "הצג עוד").
   הלוח מקבל שתי גרסאות יחד: טבלה (לאקסל, לגיליון ולמייל) וטקסט קריא
   (לוואטסאפ). כל תוכנה לוקחת לבד את הגרסה שמתאימה לה.
   ========================================================================== */
var _cpDoc = null;
function cpText(html) {
  if (!_cpDoc) _cpDoc = document.implementation.createHTMLDocument('');
  var d = _cpDoc.createElement('div'); d.innerHTML = String(html);
  $$('.btn', d).forEach(function (b) { b.remove(); });
  // תג שמופיע ליד טקסט ("נמוך בעקביות" ליד שם בית ספר) — בסוגריים, כדי שלא ייקרא כחלק מהשם
  $$('.chip', d).forEach(function (c) { if (c.textContent.trim() !== d.textContent.trim() && !c.parentNode.querySelector('.chip + .chip')) c.textContent = '(' + c.textContent.trim() + ')'; });
  $$('.chip,li,br,div', d).forEach(function (c) { c.insertAdjacentText('beforebegin', ' '); });
  return d.textContent.replace(/\s+/g, ' ').trim();
}
function cpCell(c, r) {
  if (c.x) { var x = c.x(r); return x === null || x === undefined ? '' : String(x); }
  if (c.f) return cpText(c.f(r));
  return r[c.k] === null || r[c.k] === undefined ? '' : String(r[c.k]);
}
/* טבלה כטקסט: כותרות ושורות, בלי עמודות ריקות (למשל עמודת כפתורים) */
function cpGrid(t) {
  var rows = t.data.map(function (r) { return t.cols.map(function (c) { var v = cpCell(c, r); return v === '—' ? '' : v; }); });
  var keep = t.cols.map(function (c, i) { return c.t && rows.some(function (r) { return r[i] !== ''; }); });
  var f = function (a) { return a.filter(function (_, i) { return keep[i]; }); };
  return { cols: f(t.cols), rows: rows.map(f) };
}
function cpTitle(no) {
  var el = $('#main [data-tbl="' + no + '"]'), s = el && el.closest('.sheet'), h = s && s.querySelector('.hd h2');
  return h ? h.textContent.trim() : '';
}
/* מה מסונן: הסינון הכללי, הבחירות שמעל הרשימה והחיפוש */
function cpFilter() {
  var F = fltOf(fltKey()), out = [];
  FDIMS.forEach(function (d) { if (F && (F[d[0]] || []).length) out.push(d[1] + ': ' + F[d[0]].join(', ')); });
  if (ST.view === 'list') {
    var L = ST.list, nm = function (l, v) { return (l.filter(function (x) { return x[0] === v; })[0] || [0, v])[1]; };
    [L.q && 'חיפוש: ' + L.q, L.ra, L.sh, L.st && nm(LIST_ST, L.st), L.when && nm(LIST_WHEN(), L.when), L.pl, L.ob, L.x && L.x.t].forEach(function (v) { if (v) out.push(v); });
  } else if (ST.view !== 'card') {
    $$('#main .bar select, #main .bar input[type=search], #main .bar .seg .on').forEach(function (e) {
      var v = e.tagName === 'SELECT' ? (e.value && e.selectedIndex >= 0 ? e.options[e.selectedIndex].text : '') : e.tagName === 'INPUT' ? (e.value && 'חיפוש: ' + e.value) : e.textContent;
      if (v) out.push(v.trim());
    });
  }
  return out.join(' · ');
}
var CP_BARE = { d: 1, ra: 1, sc: 1, sh: 1, status: 1, fb: 1, st: 1, m: 1 };   // מובן גם בלי שם העמודה
function cpBuild(nos) {
  var tab = $('#main .tabs .on'), h1 = $('#main .ph h1') || $('#main .ph .name');
  var title = (h1 ? h1.textContent.trim() : 'ניטור תצפיות') + (tab ? ' — ' + (tab.firstChild ? tab.firstChild.textContent : '').trim() : '');
  var flt = cpFilter(), n = 0;
  var sub = [flt, 'נכון ל-' + fmtD(D.today)].filter(Boolean);
  var txt = ['*' + title + '*'].concat(sub), html = '<div dir="rtl"><b>' + esc(title) + '</b><br>' + sub.map(esc).join('<br>') + '</div>';
  nos.forEach(function (no) {
    var g = cpGrid(TBLS[no]), t = cpTitle(no);
    if (!g.rows.length) return;
    n += g.rows.length;
    txt.push('');
    if (t) txt.push('*' + t + '* (' + g.rows.length + ')');
    var mi = Math.max(0, g.cols.map(function (c) { return !!c.main; }).indexOf(true));
    g.rows.forEach(function (r, i) {
      txt.push((i + 1) + '. *' + (r[mi] || '—') + '*' + r.map(function (v, j) {
        return j === mi || !v ? '' : ' · ' + (CP_BARE[g.cols[j].k] ? v : g.cols[j].t + ': ' + v);
      }).join(''));
    });
    html += (t ? '<br><div dir="rtl"><b>' + esc(t) + '</b></div>' : '') + '<table dir="rtl" border="1" style="border-collapse:collapse"><thead><tr>' +
      g.cols.map(function (c) { return '<th style="background:#E5F6FD">' + esc(c.t) + '</th>'; }).join('') + '</tr></thead><tbody>' +
      g.rows.map(function (r) {
        return '<tr>' + r.map(function (v) {
          var num = /^[+-]?\d+(\.\d+)?%?$/.test(v), date = /^\d\d\/\d\d\/\d{4}$/.test(v);
          // טקסט חופשי שנראה כמו נוסחה לא ירוץ כנוסחה באקסל
          return '<td' + (num || date ? '' : ' style="mso-number-format:\'\\@\'"') + '>' + esc(!num && /^[=+@-]/.test(v) ? "'" + v : v) + '</td>';
        }).join('') + '</tr>';
      }).join('') + '</tbody></table>';
  });
  return { text: txt.join('\n'), html: html, n: n };
}
function cpWrite(c, ok, bad) {
  // האתר רץ בתוך מסגרת של Google, ושם navigator.clipboard לרוב חסום. אירוע copy עובד.
  var done = false, on = function (e) { e.clipboardData.setData('text/plain', c.text); e.clipboardData.setData('text/html', c.html); e.preventDefault(); e.stopPropagation(); done = true; };
  var a = document.activeElement, t = document.createElement('textarea');
  t.value = c.text; t.setAttribute('readonly', ''); t.style.cssText = 'position:fixed;top:0;opacity:0'; document.body.appendChild(t); t.select();
  document.addEventListener('copy', on, true);
  try { document.execCommand('copy'); } catch (e) { }
  document.removeEventListener('copy', on, true); t.remove(); if (a && a.focus) a.focus({ preventScroll: true });
  if (done) return ok();
  try { navigator.clipboard.writeText(c.text).then(ok, bad); } catch (e) { bad(); }
}
ACT.copyTbl = function (el) {
  var nos = el.dataset.no === 'all' ? TBLS.map(function (_, i) { return i; }) : [+el.dataset.no];
  var c = withFilter(fltOf(fltKey()), function () { return cpBuild(nos); });
  if (!c.n) return toast('אין שורות להעתקה.', 'err');
  cpWrite(c, function () { toast(c.n === 1 ? 'הועתקה שורה אחת. אפשר להדביק בוואטסאפ או באקסל.' : 'הועתקו ' + c.n + ' שורות. אפשר להדביק בוואטסאפ או באקסל.'); }, function () {
    openDlg({ title: 'העתקה', html: '<div class="db"><p class="sub">הדפדפן חסם את ההעתקה. סמן את הטקסט והעתק.</p><textarea id="cpTxt" class="in" rows="12" aria-label="הטקסט להעתקה">' + esc(c.text) + '</textarea></div>' });
    $('#cpTxt').select();
  });
};
/* כפתור ההעתקה: בפס הסינון, ובכל טבלה כשיש כמה */
function cpBtn(no, label) { return '<button type="button" class="btn sm cp no-print" data-act="copyTbl" data-no="' + no + '">' + ic('copy') + label + '</button>'; }
function cpPlace() {
  if (ST.view === 'adm' || ST.view === 'form') return;
  var full = TBLS.filter(function (t) { return t.data.length; }).length, bar = $('#main .fbar');
  if (!full) return;
  if (bar) bar.insertAdjacentHTML('beforeend', cpBtn('all', full > 1 ? 'העתק את הדוח' : 'העתק רשימה'));
  if (bar && full === 1) return;
  $$('#main [data-tbl]').forEach(function (w) {
    var s = w.closest('.sheet'), hd = s && s.querySelector('.hd');
    if (hd && !hd.querySelector('.cp') && TBLS[+w.dataset.tbl].data.length) hd.insertAdjacentHTML('beforeend', '<span class="sp"></span>' + cpBtn(w.dataset.tbl, 'העתק'));
  });
}
