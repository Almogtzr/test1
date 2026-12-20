/* ==========================================================================
   מסקנות — מסך למנהל ההדרכה: דגלים אדומים, מסקנות מהתצפיות, נושאים שחוזרים
   לשיפור, ונקודות שכדאי להפיץ לכל המנה"דים והמפקדות. הכל מחושב מהתצפיות,
   עם בורר תקופה וסינון משלו, וכפתור "העתק סיכום" להפצה.
   ========================================================================== */
var CPER = [['30', '30 ימים'], ['90', '3 חודשים'], ['all', 'הכל']];
function cIn(o, per) { return per === 'all' || (o.d && daysAgo(o.d) < +per); }

function conclData(per) {
  var cfg = D.cfg, cr = cfg.criteria, low = cfg.low;
  var all = X.valid.filter(function (o) { return o.dn; });
  var cur = all.filter(function (o) { return cIn(o, per); });
  var days = per === 'all' ? 0 : +per;
  var prev = days ? all.filter(function (o) { var a = daysAgo(o.d); return a >= days && a < 2 * days; }) : [];
  var flags = [];
  var add = function (sev, text, act) { flags.push({ sev: sev, t: text, a: act }); };
  var card = function (m) { return 'data-act="go" data-v="card" data-n="' + esc(m) + '"'; };

  // 1–3: לפי מש"קית, שתי התצפיות האחרונות שהסתיימו
  Object.keys(X.byMash).forEach(function (m) {
    var l = X.byMash[m].filter(function (o) { return o.dn && o.s !== null; });
    if (l.length < 2) return;
    var a = l[l.length - 1], b = l[l.length - 2];
    if (!cIn(a, per)) return;
    if (a.s < low && b.s < low) add(3, m + ': ציון נמוך פעמיים ברצף (' + f1(b.s) + ', ' + f1(a.s) + ').', card(m));
    else if (a.s - b.s <= -15) add(2, m + ': ירידה חדה של ' + Math.round(b.s - a.s) + ' נקודות מהתצפית הקודמת (' + f1(b.s) + ' ← ' + f1(a.s) + ').', card(m));
    var weak = cr.map(function (c, i) { return i; }).filter(function (i) { return typeof a.c[i] === 'number' && typeof b.c[i] === 'number' && a.c[i] <= 2 && b.c[i] <= 2; });
    if (weak.length && !(a.s < low && b.s < low)) add(2, m + ': "' + weak.map(function (i) { return cr[i].label; }).join('", "') + '" קיבל 2 ומטה פעמיים ברצף.', card(m));
  });
  // 4: בתי ספר נמוכים בעקביות
  pivot(cur, function (o) { return o.sc ? { id: o.ra + '|' + norm(o.sc), t: o.sc, s: o.ra } : null; })
    .filter(function (r) { return r.n >= 3 && r.avg !== null && r.avg < low; })
    .forEach(function (r) { add(2, 'בית הספר ' + r.key + (r.sub ? ' (' + r.sub + ')' : '') + ' נמוך בעקביות: ממוצע ' + f1(r.avg) + ' ב-' + r.n + ' תצפיות.', 'data-act="gsList" data-q="' + esc(r.key) + '"'); });
  // 5: ירידה בקריטריון ברשות (לעומת התקופה הקודמת)
  if (days) {
    var avgC = function (l, i) { var x = l.map(function (o) { return o.c[i]; }).filter(function (y) { return typeof y === 'number'; }); return x.length >= 3 ? x.reduce(function (s, y) { return s + y; }, 0) / x.length : null; };
    var ras = {}; cur.forEach(function (o) { if (o.ra) ras[o.ra] = 1; });
    Object.keys(ras).forEach(function (ra) {
      cr.forEach(function (c, i) {
        var x = avgC(cur.filter(function (o) { return o.ra === ra; }), i), y = avgC(prev.filter(function (o) { return o.ra === ra; }), i);
        if (x !== null && y !== null && x - y <= -0.5) add(2, 'ב' + ra + ', "' + c.label + '" ירד מ-' + f2(y) + ' ל-' + f2(x) + ' לעומת התקופה הקודמת.', 'data-act="repTab" data-t="crit"');
      });
    });
  }
  // 6: מתגברת שתפקדה "נמוך" פעמיים ומעלה
  var bl = {};
  cur.forEach(function (o) { boostEntries(o).forEach(function (b) { if (b.f === 'נמוך') bl[b.n] = (bl[b.n] || 0) + 1; }); });
  Object.keys(bl).filter(function (n) { return bl[n] >= 2; }).forEach(function (n) { add(2, 'המתגברת ' + n + ' דורגה "נמוך" ב-' + bl[n] + ' תצפיות.', 'data-act="repTab" data-t="boost"'); });
  // 7: משובים באיחור ומש"קיות שלא נצפו
  var late = all.filter(function (o) { return o.fb !== 'כן' && daysAgo(o.d) > 14; }).length;
  if (late) add(late >= 10 ? 2 : 1, late + ' משובים לא סומנו כהועברו יותר משבועיים אחרי התצפית.', 'data-act="careTab" data-t="alerts"');
  var stale = X.universe.filter(function (n) { var s = X.ms[n]; return !s || !s.last || daysAgo(s.last.d) > cfg.staleDays; }).length;
  if (stale) add(1, stale + ' מש"קיות לא נצפו יותר מ-' + cfg.staleDays + ' ימים (או בכלל).', 'data-act="careTab" data-t="reco"');
  flags.sort(function (a, b) { return b.sev - a.sev; });

  // מסקנות
  var A = agg(cur), B = agg(prev), con = [];
  var order = cr.map(function (c, i) { return { c: c, i: i, v: A.ca[i] }; }).filter(function (x) { return x.v !== null; }).sort(function (a, b) { return b.v - a.v; });
  if (order.length >= 2) {
    con.push('החוזקה של התוכנית: "' + order[0].c.label + '" (ממוצע ' + f2(order[0].v) + '). הכי צריך חיזוק: "' + order[order.length - 1].c.label + '" (ממוצע ' + f2(order[order.length - 1].v) + ').');
  }
  if (A.avg !== null && B.avg !== null && B.n >= 5) {
    var d = Math.round((A.avg - B.avg) * 10) / 10;
    con.push('ממוצע הציונים ' + (Math.abs(d) < 1 ? 'יציב' : d > 0 ? 'עלה ב-' + d + ' נקודות' : 'ירד ב-' + Math.abs(d) + ' נקודות') + ' לעומת התקופה הקודמת (' + f1(B.avg) + ' ← ' + f1(A.avg) + ').');
    var mv = cr.map(function (c, i) { return { c: c, d: (A.ca[i] !== null && B.ca[i] !== null) ? A.ca[i] - B.ca[i] : null }; }).filter(function (x) { return x.d !== null; }).sort(function (a, b) { return Math.abs(b.d) - Math.abs(a.d); })[0];
    if (mv && Math.abs(mv.d) >= 0.15) con.push('השינוי הבולט ביותר: "' + mv.c.label + '" ' + (mv.d > 0 ? 'עלה' : 'ירד') + ' ב-' + f2(Math.abs(mv.d)) + '.');
  }
  if (A.cnt) con.push(Math.round(A.low / A.cnt * 100) + '% מהתצפיות בתקופה קיבלו ציון מתחת ל-' + low + ' (' + A.low + ' מתוך ' + A.cnt + ').');
  if (A.n) con.push('המשוב סומן כהועבר ב-' + Math.round(A.fb / A.n * 100) + '% מהתצפיות.');
  var fo = cur.filter(function (o) { return o.fo && o.fo !== 'לא רלוונטי'; });
  if (fo.length >= 3) {
    var up = fo.filter(function (o) { return o.fo === 'השתפרה' || o.fo === 'השתפרה חלקית'; }).length;
    con.push('בתצפיות מעקב, ב-' + Math.round(up / fo.length * 100) + '% ניכר שיפור (מלא או חלקי) בנקודות שסוכמו בתצפית הקודמת.');
  }

  // נושאים שחוזרים לשיפור: כמה פעמים כל קריטריון קיבל 2 ומטה
  var themes = cr.map(function (c, i) {
    return { l: c.label, v: cur.filter(function (o) { return typeof o.c[i] === 'number' && o.c[i] <= 2; }).length };
  }).sort(function (a, b) { return b.v - a.v; });

  // להפצה: ציטוטים שסומנו, ותצפיות לדוגמה
  var quotes = [];
  // ציטוטים: גם מתצפית שעוד לא הסתיימה — מה שסומן להפצה כבר רלוונטי
  X.valid.filter(function (o) { return cIn(o, per); }).sort(function (a, b) { return a.d < b.d ? 1 : -1; }).forEach(function (o) {
    (o.qs || []).forEach(function (t) { quotes.push({ t: t, o: o }); });
  });
  var models = cur.filter(function (o) { return o.s !== null && o.s >= 90; }).sort(function (a, b) { return b.s - a.s || (a.d < b.d ? 1 : -1); }).slice(0, 6);
  return { cur: cur, flags: flags, con: con, themes: themes, quotes: quotes.slice(0, 15), models: models, A: A };
}

VIEWS.concl = function () {
  if (!D.user.isAdmin) return '<div class="sheet"><div class="empty"><b>המסך הזה פתוח למנהל המערכת בלבד</b></div></div>';
  var per = ST.cper || '90';
  return withFilter(fltOf('concl'), function () {
    var h = ph('מסקנות', 'מה התצפיות אומרות, מה דורש תשומת לב, ומה כדאי להפיץ לכל המנה"דים והמפקדות.',
      '<button type="button" class="btn no-print" data-act="conclCopy">' + ic('doc') + 'העתק סיכום</button><button type="button" class="btn no-print" data-act="print">' + ic('print') + 'הדפסה</button>');
    h += '<div class="bar no-print">' + seg('cPer', per, CPER) + '</div>';
    var C = conclData(per);
    if (!C.cur.length) return h + '<div class="sheet"><div class="empty"><b>אין תצפיות שהסתיימו בתקופה הזו</b>נסה תקופה ארוכה יותר, או נקה את הסינון.</div></div>';
    var sevCls = { 3: 'red', 2: 'orange', 1: 'yellow' }, sevT = { 3: 'דחוף', 2: 'חשוב', 1: 'לב' };
    h += '<div class="cols c2"><div class="sheet flags"><div class="hd"><h2>דגלים אדומים</h2><span class="note">' + C.flags.length + '</span></div>' +
      (C.flags.length ? '<ul class="clist">' + C.flags.slice(0, 15).map(function (f) {
        return '<li><span class="chip ' + sevCls[f.sev] + '">' + sevT[f.sev] + '</span><span class="ct">' + esc(f.t) + '</span>' +
          (f.a ? '<button type="button" class="btn ghost sm no-print" ' + f.a + '>לפירוט</button>' : '') + '</li>';
      }).join('') + '</ul>' + (C.flags.length > 15 ? '<p class="sub" style="padding:0 16px 12px">ועוד ' + (C.flags.length - 15) + '.</p>' : '')
        : '<div class="bd"><div class="muted">אין דגלים אדומים בתקופה הזו.</div></div>') + '</div>';
    h += '<div class="sheet"><div class="hd"><h2>מסקנות</h2><span class="note">' + C.cur.length + ' תצפיות</span></div><div class="bd"><ul class="cons">' +
      C.con.map(function (t) { return '<li>' + esc(t) + '</li>'; }).join('') + '</ul></div></div></div>';
    var mx = Math.max.apply(null, C.themes.map(function (t) { return t.v; }).concat([1]));
    h += '<div class="cols c2"><div class="sheet"><div class="hd"><h2>נושאים שחוזרים לשיפור</h2><span class="note">כמה פעמים קיבל 2 ומטה</span></div><div class="bd">' +
      hbars(C.themes.map(function (t) { return { l: t.l, v: t.v, tip: t.v + ' תצפיות|' + t.l }; }), mx, { fmt: function (v) { return String(v); } }) + '</div></div>';
    h += '<div class="sheet"><div class="hd"><h2>להפצה</h2><span class="note">ציטוטים שסומנו "להפצה" ותצפיות לדוגמה</span></div><div class="bd">' +
      (C.quotes.length ? '<h3 class="ch3">ציטוטים מהשטח</h3><ul class="quotes">' + C.quotes.map(function (q) {
        return '<li>„' + esc(q.t) + '“ <span class="muted">— ' + esc(q.o.m) + ', ' + fmtD(q.o.d) + '</span></li>';
      }).join('') + '</ul>' : '<p class="muted">עוד אין ציטוטים שסומנו "להפצה". מסמנים אותם בטופס התצפית, בשלב הסיכום.</p>') +
      (C.models.length ? '<h3 class="ch3">תצפיות לדוגמה (90 ומעלה)</h3><ul class="models">' + C.models.map(function (o) {
        return '<li><button type="button" class="linkish" data-act="go" data-v="obs" data-r="' + o.r + '">' + esc(o.m) + '</button> · ' + esc(o.sc || o.ra || '') + ' · ' + fmtD(o.d) + ' ' + scHtml(o.s) + '</li>';
      }).join('') + '</ul>' : '') + '</div></div></div>';
    return h;
  });
};
ACT.cPer = function (el) { ST.cper = el.dataset.val; render(); };

/* טקסט מסודר להעתקה (וואטסאפ / מייל) */
ACT.conclCopy = function () {
  var per = ST.cper || '90', lab = CPER.filter(function (p) { return p[0] === per; })[0][1];
  var txt = withFilter(fltOf('concl'), function () {
    var C = conclData(per), F = fltOf('concl'), out = [];
    out.push('ניטור תצפיות — מסקנות (' + lab + ', עד ' + fmtD(D.today) + ')' + (fltCount(F) ? '\nמסונן: ' + FDIMS.filter(function (d) { return (F[d[0]] || []).length; }).map(function (d) { return d[1] + ': ' + F[d[0]].join(', '); }).join(' · ') : ''));
    if (C.con.length) out.push('\nמסקנות:\n' + C.con.map(function (t) { return '• ' + t; }).join('\n'));
    var th = C.themes.filter(function (t) { return t.v; }).slice(0, 3);
    if (th.length) out.push('\nנושאים לחיזוק:\n' + th.map(function (t) { return '• ' + t.l + ' (' + t.v + ' תצפיות עם 2 ומטה)'; }).join('\n'));
    if (C.quotes.length) out.push('\nמהשטח:\n' + C.quotes.slice(0, 6).map(function (q) { return '• „' + q.t + '“'; }).join('\n'));
    if (C.flags.length) out.push('\nלתשומת לב:\n' + C.flags.slice(0, 8).map(function (f) { return '• ' + f.t; }).join('\n'));
    return out.join('\n');
  });
  openDlg({ title: 'סיכום להפצה', html: '<div class="db"><p class="sub" style="margin-bottom:8px">אפשר לערוך לפני ההעתקה. הסיכום כולל רק מה שמוצג במסך (התקופה והסינון).</p>' +
    '<textarea id="cTxt" class="in" rows="14" aria-label="סיכום להפצה">' + esc(txt) + '</textarea></div>' +
    '<div class="df"><button type="button" class="btn pri" data-act="conclCopyGo">העתק</button><button type="button" class="btn" data-act="dlgClose">סגור</button></div>' });
};
ACT.conclCopyGo = function () {
  var t = $('#cTxt'); if (!t) return;
  var done = function () { toast('הועתק. אפשר להדביק בוואטסאפ או במייל.'); };
  var fallback = function () { t.focus(); t.select(); var ok = false; try { ok = document.execCommand('copy'); } catch (e) { } if (ok) done(); else toast('סמן את הטקסט והעתק ידנית (Ctrl+C).', 'err'); };
  try { if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(t.value).then(done, fallback); else fallback(); } catch (e) { fallback(); }
};
