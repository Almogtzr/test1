/* ==========================================================================
   ההתקדמות של מש"קית (3.17): הגשר מהתצפית הראשונה עד היום, השוואת שתי
   תצפיות, דף סיכום להדפסה, מסך הסיום אחרי הגשה, והמשוב כמו שהיא תראה אותו.
   ========================================================================== */
function scTone(v) { return v === null || v === undefined ? 'none' : v < D.cfg.low ? 'low' : v >= 85 ? 'high' : 'mid'; }
function initials(n) { return String(n || '').split(/\s+/).map(function (w) { return w.charAt(0); }).slice(0, 2).join(''); }
function isTxt(v) { return !!v && v !== '-'; }
/* התצפית שהסתיימה לפני התצפית הזו, על אותה מש"קית */
function prevOf(o) {
  return (X.byMash[o.m] || []).filter(function (p) { return p.dn && p.r !== o.r && (p.d < o.d || (p.d === o.d && p.r < o.r)); }).slice(-1)[0] || null;
}
function dltHtml(d, unit) {
  if (d === null || d === undefined) return '';
  return '<span class="dl ' + (d > 0 ? 'up' : d < 0 ? 'down' : '') + '">' + (d > 0 ? '▲ ' : d < 0 ? '▼ ' : '') + (d === 0 ? 'ללא שינוי' : Math.abs(d) + (unit || '')) + '</span>';
}

/* ---------- גשר ההתקדמות ----------
   כל תצפית היא עמוד בגשר: הגובה הוא הציון, המקום הוא התאריך. מימין הראשונה,
   משמאל היום. הכבל מחבר בין הציונים. */
function bridgeSvg(pts, o) {
  var W = o.w || (isWide() ? 900 : 340), H = o.h || 210, L = 46, R = 30, T = 34, B = 40, n = pts.length, base = H - B, iw = W - L - R;
  var t0 = pts[0].t, t1 = Math.max(o.now, pts[n - 1].t), gap = Math.min(54, iw / n), pos = null;
  // לפי הזמן, ואם העמודים צפופים מדי מרחיבים בהדרגה למרווחים שווים
  for (var a = 0; a <= 1.001 && !pos; a += .1) {
    var p = pts.map(function (q, i) { var tm = t1 > t0 ? (q.t - t0) / (t1 - t0) : 0; return tm * (1 - a) + (i / n) * a; });
    if (a > .95 || p.every(function (v, i) { return !i || (v - p[i - 1]) * iw >= gap; })) pos = p;
  }
  var X_ = function (i) { return W - R - pos[i] * iw; };
  var ys = pts.map(function (q) { return q.y; }).filter(function (y) { return y !== null; }), lo = Math.min.apply(null, ys.concat([60])) - 8;
  var Y_ = function (v) { return base - 26 - (v - lo) / (100 - lo) * (base - 26 - T); };
  var s = '<svg viewBox="0 0 ' + W + ' ' + H + '" style="direction:ltr" role="group" aria-label="' + esc(o.label) + '">';
  var top = []; pts.forEach(function (q, i) { if (q.y !== null) top.push([X_(i), Y_(q.y)]); });
  // כבל: שוקע מעט בין עמוד לעמוד, כמו בגשר תלוי
  if (top.length) {
    var d = 'M' + (W - 6) + ' ' + base + 'L' + top[0][0].toFixed(1) + ' ' + top[0][1].toFixed(1);
    for (var i = 1; i < top.length; i++) {
      var A = top[i - 1], C = top[i], sag = Math.min(26, Math.abs(A[0] - C[0]) * .14);
      d += 'Q' + ((A[0] + C[0]) / 2).toFixed(1) + ' ' + (Math.max(A[1], C[1]) + sag).toFixed(1) + ' ' + C[0].toFixed(1) + ' ' + C[1].toFixed(1);
    }
    s += '<path class="br-c" d="' + d + '"/>';
  }
  var xl = X_(n - 1);
  s += '<path class="br-r" d="M' + (W - 6) + ' ' + base + 'H' + xl.toFixed(1) + '"/><path class="br-n" d="M' + xl.toFixed(1) + ' ' + base + 'H14"/>' +
    '<text class="br-t" x="14" y="' + (base + 18) + '" text-anchor="start">היום</text>';
  var every = Math.max(1, Math.ceil(48 / (iw / n)));
  pts.forEach(function (q, i) {
    var x = X_(i), y = q.y === null ? base - 12 : Y_(q.y), big = (n - 1 - i) % every === 0;
    s += '<g class="br-s ' + scTone(q.y) + '"' + (q.r ? ' tabindex="0" role="button" data-act="go" data-v="obs" data-r="' + q.r + '" aria-label="' + esc(q.tip.split('|').join(', ')) + '"' : '') + ' data-tip="' + esc(q.tip) + '">' +
      '<rect class="hit" x="' + (x - 20) + '" y="' + (y - 30) + '" width="40" height="' + (base - y + 56) + '"/>' +
      '<path class="br-p" d="M' + x.toFixed(1) + ' ' + base + 'V' + y.toFixed(1) + '"/><circle cx="' + x.toFixed(1) + '" cy="' + y.toFixed(1) + '" r="7"/>' +
      (big ? '<text class="br-v" x="' + x.toFixed(1) + '" y="' + (y - 13).toFixed(1) + '" text-anchor="middle">' + (q.y === null ? 'חסר' : Math.round(q.y)) + '</text>' +
        '<text class="lab" x="' + x.toFixed(1) + '" y="' + (base + 18) + '" text-anchor="middle">' + esc(q.x) + '</text>' : '') + '</g>';
  });
  return s + '</svg>';
}
CHK.bridge = bridgeSvg;
function bridgeChart(name, list, o) {
  var pts = list.map(function (x) { return { t: x.t, y: x.s === undefined ? null : x.s, x: fmtS(x.d), r: o && o.still ? '' : x.r, tip: (x.s === null ? 'חסר ציון' : 'ציון ' + f1(x.s)) + '|' + fmtD(x.d) + (x.sc ? '|' + x.sc : '') + (x.ob ? '|' + x.ob : '') }; });
  return chartBox('bridge', pts, { now: toD(D.today).getTime(), label: 'ההתקדמות של ' + name + ' מהתצפית הראשונה עד היום', h: isWide() ? 230 : 210, w: o && o.w });
}
/* במשפט: מאיפה התחילה, איפה היא עכשיו */
function journeyLine(st) {
  var sc = st.list.filter(function (o) { return o.s !== null; }), last = st.last;
  var when = last ? (daysAgo(last.d) <= 0 ? 'נצפתה היום.' : 'התצפית האחרונה ' + ago(last.d) + '.') : '';
  if (sc.length < 2) return (sc.length ? 'תצפית ראשונה עם ציון ' + f1(sc[0].s) + '. ' : '') + when;
  var a = sc[0].s, b = sc[sc.length - 1].s, d = r1(b - a);
  return (d === 0 ? 'הציון נשאר ' + f1(b) : (d > 0 ? 'עלתה' : 'ירדה') + ' מ-' + f1(a) + ' ל-' + f1(b)) + ' לאורך ' + sc.length + ' תצפיות. ' + when;
}
function bridgeCard(name, st) {
  return '<div class="sheet bridge"><div class="hd"><h2>הדרך מהתצפית הראשונה עד היום</h2><span class="note">' + esc(journeyLine(st)) + '</span><span class="sp"></span>' +
    (st.list.length > 1 ? '<button type="button" class="btn sm no-print" data-act="cmpOpen" data-n="' + esc(name) + '">' + ic('cmp') + 'השוואת שתי תצפיות</button>' : '') + '</div><div class="bd">' + bridgeChart(name, st.list) + '</div></div>';
}

/* ---------- השוואת שתי תצפיות זו לצד זו ---------- */
var CMP = null;
ACT.cmpOpen = function (el) {
  var l = (X.byMash[el.dataset.n] || []); if (l.length < 2) return;
  CMP = { n: el.dataset.n, a: l[0].r, b: l[l.length - 1].r };
  openDlg({ title: 'השוואת תצפיות: ' + CMP.n, cls: 'big', html: '<div class="db" id="cmpB">' + cmpHtml() + '</div>' });
  [CMP.a, CMP.b].forEach(cmpLoad);
};
function cmpLoad(r) {
  if (DETAIL[r]) return;
  call('apiObservation', Number(r), fpOf(X.byRow[r])).then(function (full) { DETAIL[r] = full.x; }).catch(function (e) { DETAIL[r] = { err: cleanErr(e), details: [] }; })
    .then(function () { var b = $('#cmpB'); if (b && CMP) b.innerHTML = cmpHtml(); });
}
function cmpHtml() {
  var l = X.byMash[CMP.n], A = X.byRow[CMP.a], B = X.byRow[CMP.b], xa = DETAIL[A.r], xb = DETAIL[B.r];
  var pickr = function (k, o, t) {
    return '<div class="cmp-h"><label for="cmp' + k + '">' + t + '</label><select class="in" id="cmp' + k + '" data-ch="cmpPick" data-k="' + k + '">' + l.map(function (x) {
      return '<option value="' + x.r + '"' + (x.r === o.r ? ' selected' : '') + '>' + fmtD(x.d) + (x.ob && isWide() ? ', ' + esc(x.ob) : '') + '</option>'; }).join('') + '</select>' + scHtml(o.s, { miss: o.sm }) + '</div>';
  };
  var cell = function (v) { return typeof v === 'number' ? '<span class="cbar sv' + v + '"><i style="width:' + v * 20 + '%"></i></span><b>' + v + '</b>' : '<span class="muted">' + (v === '-' ? 'לא נצפה' : 'אין ציון') + '</span>'; };
  var h = '<div class="cmp-top">' + pickr('a', A, 'תצפית ראשונה') + pickr('b', B, 'תצפית שנייה') + '</div>';
  h += '<p class="cmp-sum">' + (A.s !== null && B.s !== null ? 'שינוי בציון: ' + dltHtml(r1(B.s - A.s), ' נקודות') : 'לאחת התצפיות אין ציון.') + '</p>';
  h += '<div class="cmp-g" role="table" aria-label="ציון בכל קריטריון">' + D.cfg.criteria.map(function (c, i) {
    var a = A.c[i], b = B.c[i], num = typeof a === 'number' && typeof b === 'number';
    return '<div class="cmp-r" role="row"><div class="cmp-l" role="rowheader">' + esc(c.label) + ' ' + (num && a !== b ? dltHtml(b - a) : '') + '</div><div class="cmp-c" role="cell">' + cell(a) + '</div><div class="cmp-c" role="cell">' + cell(b) + '</div></div>';
  }).join('') + '</div>';
  [['keep', 'נקודות לשימור'], ['improve', 'נקודות לשיפור'], ['goals', 'יעדים שסוכמו']].forEach(function (f) {
    if (xa && xb && !isTxt(xa[f[0]]) && !isTxt(xb[f[0]])) return;
    var t = function (x) { return '<div>' + (!x ? skel('para') : isTxt(x[f[0]]) ? esc(x[f[0]]) : '<span class="muted">לא נכתב</span>') + '</div>'; };
    h += '<h3 class="cmp-t">' + f[1] + '</h3><div class="cmp-x">' + t(xa) + t(xb) + '</div>';
  });
  return h;
}
CH.cmpPick = function (el) {
  var k = el.dataset.k; CMP[k] = +el.value; $('#cmpB').innerHTML = cmpHtml(); cmpLoad(CMP[k]);
  var s = $('#cmp' + k); if (s) s.focus();
};

/* ---------- דף סיכום להדפסה, עמוד אחד ---------- */
VIEWS.sum = function () {
  var name = ST.p.n, st = X.ms[name], cr = D.cfg.criteria;
  var back = '<button type="button" class="back no-print" data-act="go" data-v="card" data-n="' + esc(name) + '">' + ic('back') + 'חזרה לכרטיס</button>';
  if (!st || !st.total) return back + '<div class="sheet"><div class="empty"><b>אין עדיין תצפיות לסיכום</b>דף הסיכום ייבנה אחרי התצפית הראשונה.</div></div>';
  var F = ST.pfile && ST.pfile.name === name ? ST.pfile : null; if (!F) loadPersonFile(name);
  var p = person(name), it = F && F.items ? F.items.filter(function (x) { return x.dn; }) : [], last = it[it.length - 1];
  var h = back + '<div class="sum-bar no-print"><p class="sub">עמוד אחד להדפסה או לשמירה כ-PDF.</p><button type="button" class="btn pri" data-act="print">' + ic('print') + 'הדפסה</button></div>';
  h += '<article class="sum"><header>' + logoImg('sum-logo') + '<div><h1>' + esc(name) + '</h1><p>' + [p.ra.join(' / '), p.mc && 'מחזור ' + p.mc, p.mf[0] && 'מפקדת: ' + p.mf[0], p.mn[0] && 'מנה"ד: ' + p.mn[0]].filter(Boolean).map(esc).join(' · ') + '</p></div>' +
    '<div class="sum-s"><div class="gauge">' + gaugeSvg(gaugeOf(st.lastScore)) + '</div><b>' + f1(st.lastScore) + '</b><span>ציון אחרון</span></div></header>';
  h += '<section class="sum-j"><h2>הדרך עד היום</h2><p>' + esc(journeyLine(st)) + '</p>' + bridgeChart(name, st.list, { still: 1 }) + '</section>';
  h += '<div class="sum-2"><section><h2>הקריטריונים</h2>' + cr.map(function (c, i) {
    var v = st.list.map(function (o) { return o.c[i]; }).filter(function (x) { return typeof x === 'number'; }), b = v[v.length - 1];
    if (!v.length) return '';
    return '<div class="sum-c"><span>' + esc(c.label) + '</span><span class="cbar sv' + b + '"><i style="width:' + b * 20 + '%"></i></span><b>' + b + '</b>' + (v.length > 1 && b !== v[0] ? dltHtml(b - v[0]) : '<span></span>') + '</div>';
  }).join('') + '<p class="sum-n">הציון מהתצפית האחרונה' + (st.total > 1 ? ', והשינוי מהתצפית הראשונה' : '') + '.</p></section><section><h2>מהמשוב האחרון</h2>';
  if (!F || F.loading) h += skel('text');
  else if (!last) h += '<p class="muted">עוד אין משוב מתצפית שהסתיימה.</p>';
  else {
    var t = [['לשימור', last.keep], ['לשיפור', last.improve], ['יעדים', last.goals]].filter(function (x) { return isTxt(x[1]); });
    h += t.length ? t.map(function (x) { var v = String(x[1]); return '<h3>' + x[0] + '</h3><p class="sum-t">' + esc(v.length > 420 ? v.slice(0, 420).replace(/\s+\S*$/, '') + '…' : v) + '</p>'; }).join('') : '<p class="muted">לא נכתב משוב מילולי.</p>';
  }
  h += '</section></div><section><h2>התצפיות</h2><table class="sum-o"><thead><tr><th>תאריך</th><th>בית ספר</th><th>שיפט</th><th>מתצפת</th><th>ציון</th></tr></thead><tbody>' + st.list.slice(-6).reverse().map(function (o) {
    return '<tr><td>' + fmtD(o.d) + '</td><td>' + esc(o.sc || '—') + '</td><td>' + esc(o.sh || '—') + '</td><td>' + esc(o.ob || '—') + '</td><td>' + scHtml(o.s, { miss: o.sm }) + '</td></tr>';
  }).join('') + '</tbody></table>' + (st.total > 6 ? '<p class="sum-n">מוצגות 6 האחרונות מתוך ' + st.total + '.</p>' : '') + '</section>';
  return h + '<footer>ניטור תצפיות, תוכנית גשרים. הופק ב-' + fmtD(D.today) + '</footer></article>';
};

/* ---------- דף התצפית: כרטיס עליון, פסים צבעוניים ופעולות ---------- */
function gaugeOf(v) { return { p: v === null || v === undefined ? 0 : v, cls: 'gv ' + (v === null || v === undefined ? 'wait' : scTone(v)) }; }
function obsHero(o) {
  var pv = prevOf(o), d = pv && pv.s !== null && o.s !== null ? r1(o.s - pv.s) : null;
  var it = function (icon, v) { return v ? '<span class="fh-i on">' + ic(icon) + esc(v) + '</span>' : ''; };
  return '<div class="fhero ohero"><div class="fh"><span class="fh-av on" aria-hidden="true">' + (o.m ? esc(initials(o.m)) : ic('user')) + '</span><div class="fh-t">' +
    '<h1><button type="button" class="name" data-act="go" data-v="card" data-n="' + esc(o.m) + '">' + esc(o.m || '(בלי שם)') + '</button></h1><div class="fh-l">' +
    it('list', o.d ? fmtD(o.d) + ', ' + ago(o.d) : '') + it('home', [o.sc, o.ra].filter(Boolean).join(', ')) + it('book', [o.sh, o.k && 'כיתה ' + o.k].filter(Boolean).join(', ')) + it('eye', o.ob) + '</div></div></div>' +
    '<div class="o-sc"><div class="gauge" aria-hidden="true">' + gaugeSvg(gaugeOf(o.s)) + '</div>' + scHtml(o.s, { big: 1, miss: o.sm }) +
    (d === null ? '' : '<div class="o-dl">' + dltHtml(d) + ' מהפעם הקודמת (' + f1(pv.s) + ')</div>') + '</div></div>';
}
function critRow(o, c, i, tx, pv) {
  var v = o.c[i], num = typeof v === 'number', was = pv && typeof pv.c[i] === 'number' ? pv.c[i] : null;
  return '<div class="crit-row' + (num ? ' sv' + v : '') + '"><div class="top"><b>' + esc(c.label) + '</b>' + (num && was !== null && was !== v ? '<span class="was-t">בפעם הקודמת ' + was + '</span>' : '') +
    (num ? '<span class="val num" aria-label="' + v + ' מתוך 5">' + v + '</span>' : '<span class="muted">' + (v === '-' ? 'לא נצפה' : 'אין ציון') + '</span>') + '</div>' +
    (num ? '<div class="cbar" aria-hidden="true"><i style="width:' + v * 20 + '%"></i>' + (was !== null && was !== v ? '<em style="inset-inline-start:' + was * 20 + '%"></em>' : '') + '</div>' : '') +
    (isTxt(tx) ? '<div class="tx">' + esc(tx) + '</div>' : '') + '</div>';
}
/* כל הפעולות על תצפית. במחשב כפתורים, בטלפון פס תחתון ו"עוד" */
function obsActs(o) {
  var r = 'data-r="' + o.r + '"', l = [], can = o.e || (D.user.canWrite && !D.user.seesAll);
  if (o.dn && o.fb !== 'כן' && can) l.push({ k: 'fb', a: 'data-act="fbSet" data-val="כן" ' + r, i: 'check', t: 'המשוב הועבר', only: 'thumb' });
  if (o.e) l.push({ k: 'edit', a: 'data-act="editObs" ' + r, i: 'edit', t: o.dn ? 'עריכה' : 'המשך מילוי', p: 1 });
  if (o.doc) l.push({ k: 'doc', href: o.doc, i: 'doc', t: 'דוח משוב' });
  if (o.dn && o.e) l.push({ k: 'send', a: 'data-act="sendFb" ' + r, i: 'send', t: 'שלח למש"קית' });
  if (o.dn) l.push({ k: 'talk', a: 'data-act="go" data-v="talk" ' + r, i: 'talk', t: 'הכנה לשיחת משוב' });
  l.push({ k: 'print', a: 'data-act="print"', i: 'print', t: 'הדפסה' });
  if (D.user.isAdmin) l.push({ k: 'del', a: 'data-act="delObs" ' + r, i: 'trash', t: 'מחיקה', c: ' danger' });
  return l;
}
function obsBtns(o) {
  return obsActs(o).filter(function (x) { return !x.only; }).map(function (x) {
    return x.href ? '<a class="btn" href="' + esc(x.href) + '" target="_blank" rel="noopener">' + ic(x.i) + x.t + '</a>' : '<button type="button" class="btn' + (x.p ? ' pri' : '') + (x.c || '') + '" ' + x.a + '>' + ic(x.i) + x.t + '</button>';
  }).join('');
}
function obsThumb(o) {
  if (!o) return [];
  var l = obsActs(o), g = function (k) { return l.filter(function (x) { return x.k === k; })[0]; };
  var top = [o.dn ? g('fb') || g('send') : g('edit'), g('talk')].filter(Boolean).map(function (x, i) { return { a: x.a, i: x.i, t: x.k === 'talk' ? 'שיחה' : x.k === 'send' ? 'שליחה' : x.t, p: !i }; });
  return top.concat([{ a: 'data-act="obsMore" data-r="' + o.r + '"', i: 'more', t: 'עוד' }]);
}
ACT.obsMore = function (el) {
  var o = X.byRow[el.dataset.r]; if (!o) return;
  openDlg({ title: 'פעולות על התצפית', html: '<div class="opts">' + obsActs(o).map(function (x) {
    return x.href ? '<a class="opt ico" href="' + esc(x.href) + '" target="_blank" rel="noopener">' + ic(x.i) + '<b>' + x.t + '</b></a>' : '<button type="button" class="opt ico' + (x.c || '') + '" ' + x.a + '>' + ic(x.i) + '<b>' + x.t + '</b></button>';
  }).join('') + '</div>' });
};

/* ---------- מסך הסיום אחרי הגשה ---------- */
function doneHtml(o) {
  var pv = prevOf(o), cr = D.cfg.criteria, up = [], dn = [], n = (X.byMash[o.m] || []).filter(function (x) { return x.dn; }).length;
  if (pv) cr.forEach(function (c, i) { var a = pv.c[i], b = o.c[i]; if (typeof a === 'number' && typeof b === 'number' && a !== b) (b > a ? up : dn).push('<li><b>' + esc(c.label) + '</b><span>מ-' + a + ' ל-' + b + '</span></li>'); });
  var d = pv && pv.s !== null && o.s !== null ? r1(o.s - pv.s) : null;
  var line = !pv ? 'זו התצפית הראשונה עליה. מכאן נמדוד את ההתקדמות.' : d === null ? 'התצפית ה-' + n + ' עליה.' : d > 0 ? 'עלייה של ' + d + ' נקודות מהתצפית הקודמת.' : d < 0 ? 'ירידה של ' + Math.abs(d) + ' נקודות מהתצפית הקודמת.' : 'אותו ציון כמו בתצפית הקודמת.';
  return '<section class="done no-print" aria-labelledby="doneT"><div class="done-g"><div class="gauge">' + gaugeSvg(gaugeOf(o.s)) + '</div><b>' + (o.s === null ? '—' : f1(o.s)) + '</b></div>' +
    '<div class="done-t"><h2 id="doneT">התצפית על ' + esc(o.m) + ' הוגשה</h2><p>' + line + '</p>' +
    (up.length ? '<div class="done-l up"><h3>השתפר מהפעם הקודמת</h3><ul>' + up.join('') + '</ul></div>' : '') +
    (dn.length ? '<div class="done-l down"><h3>ירד, כדאי לדבר על זה</h3><ul>' + dn.join('') + '</ul></div>' : '') +
    '<div class="done-a"><button type="button" class="btn pri lg" data-act="go" data-v="talk" data-r="' + o.r + '">' + ic('talk') + 'הכנה לשיחת המשוב</button>' +
    (o.e ? '<button type="button" class="btn lg" data-act="sendFb" data-r="' + o.r + '">' + ic('send') + 'שליחה למש"קית</button>' : '') +
    '<button type="button" class="btn ghost lg" data-act="doneOff">לתצפית המלאה</button></div></div></section>';
}
ACT.doneOff = function () { ST.done = null; render(); enter(); };

/* ---------- תצוגה מקדימה: המשוב כמו שהמש"קית תקבל אותו ----------
   אותו מבנה ואותו תוכן כמו במייל (wFeedbackHtml_ בשרת). שינוי שם מחייב שינוי כאן. */
function fbPreview(f) {
  var row = function (k, v) { return v ? '<tr><th>' + k + '</th><td>' + esc(v) + '</td></tr>' : ''; };
  var block = function (t, v) { return isTxt((v || '').trim()) ? '<h3>' + t + '</h3><div class="pv-x">' + esc(v.trim()) + '</div>' : ''; };
  var s = calcScore(f.scores), body = block('נקודות לשימור', f.keep) + block('נקודות לשיפור', f.improve) + block('יעדים שסוכמו', f.goals) + block('התייחסות אישית', f.personal);
  return '<div class="pv"><p class="pv-o">תוכנית גשרים</p><h2>משוב תצפית — ' + esc(f.mashakit || '(עוד לא נבחרה מש"קית)') + '</h2><table class="pv-m">' +
    row('תאריך', f.date ? fmtD(f.date) : '') + row('בית ספר', [f.school, f.rashut].filter(Boolean).join(', ')) + row('כיתה', f.klass) + row('שיעור', [f.shift, f.lesson].filter(Boolean).join(' · ')) + row('מתצפת', f.observer) +
    row('ציון', !s.miss && s.v !== null ? String(s.v) : '') + '</table><h3>ציונים (1 עד 5)</h3><table class="pv-c">' + D.cfg.criteria.map(function (c, i) {
      var v = f.scores[i];
      return '<tr><td>' + esc(c.label) + '</td><td class="num"><b>' + (typeof v === 'number' ? v : v === '-' ? 'לא נצפה' : '—') + '</b></td><td>' + (isTxt(f.details[i]) ? esc(f.details[i]) : '') + '</td></tr>';
    }).join('') + '</table>' + body + '</div>';
}
ACT.fPreview = function () {
  openDlg({ title: 'כך המש"קית תראה את המשוב', cls: 'big', html: '<div class="db"><p class="sub">זה התוכן של המייל וה-PDF. הערות על המתגברת, ציטוטים והמעקב מהפעם הקודמת לא נשלחים אליה.</p>' + fbPreview(FORM.f) + '</div>' +
    '<div class="df"><button type="button" class="btn pri" data-act="dlgClose">חזרה לטופס</button></div>' });
};
