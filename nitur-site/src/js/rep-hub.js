/* ==========================================================================
   דוחות (3.17): דף פתיחה לפי נושא, משפט מסקנה לכל דוח, לחיצה על עמודה
   בגרף, סיכום רשות מהמפה, והעתקת גרף כתמונה.
   ========================================================================== */
/* t: [שם, אייקון, קבוצה] */
var REPS = {
  who: ['במי לצפות', 'target', 'g'], nat: ['תמונת מצב', 'chart', 'g'], month: ['חודש אחר חודש', 'up', 'g'], cmp: ['השוואת תקופות', 'cmp', 'g'],
  crit: ['קריטריונים', 'star', 'q'], follow: ['מעקב שיפור', 'target', 'q'], best: ['שיטות מוצלחות', 'bulb', 'q'],
  dim: ['פילוחים', 'list', 'w'], map: ['מפה', 'pin', 'w'], sc: ['בתי ספר', 'home', 'w'], cohort: ['מחזורים', 'refresh', 'w'],
  resp: ['אחריות', 'user', 'p'], obsv: ['מתצפתים', 'eye', 'p'], boost: ['מתגברות', 'people', 'p'], mad: ['מדמ"ח', 'book', 'p']
};
var REPG = [['g', 'התמונה הכללית'], ['q', 'איכות השיעורים'], ['w', 'איפה'], ['p', 'מי']];
function repList() {
  var mad = X.valid.some(isMadmach) || mashNames().some(isMadTrack);
  return Object.keys(REPS).filter(function (t) { return t === 'resp' ? X.universe.length : t === 'mad' ? mad : true; });
}
ACT.repHub = function () { ST.tab.rep = 'hub'; go('rep'); };
function repHub(L) {
  return REPG.map(function (g) {
    var l = L.filter(function (t) { return REPS[t][2] === g[0]; }); if (!l.length) return '';
    return '<section class="hub"><h2>' + g[1] + '</h2><div class="hub-g">' + l.map(function (t) {
      // לדוח עם סינון שמור, המשפט מחושב לפי הסינון שלו, כמו שיוצג בפנים
      var F = fltOf('rep:' + t), s = withFilter(F, function () { return repSay(t); });
      return '<button type="button" class="hub-c" data-act="tab" data-g="rep" data-t="' + t + '"><span class="hub-i">' + ic(REPS[t][1]) + '</span><b>' + esc(REPS[t][0]) + '</b><span class="hub-s">' + esc(s) + '</span>' +
        (fltCount(F) ? '<span class="chip blue">מסונן</span>' : '') + '</button>';
    }).join('') + '</div></section>';
  }).join('');
}

/* ---------- משפט אחד: מה הדוח אומר ---------- */
var DIM_PL = { ra: 'רשויות', sc: 'בתי ספר', sh: 'שיפטים', mz: 'מחוזות', pl: 'פלוגות', mc: 'מחזורים', m: 'מש"קיות' };
function hiLo(rows, min, what) {
  var l = rows.filter(function (r) { return r.n >= min && r.avg !== null; }).sort(function (a, b) { return b.avg - a.avg; });
  if (l.length < 2) return '';
  var a = l[0], z = l[l.length - 1];
  return 'הממוצע הגבוה ביותר: ' + a.key + ' (' + f1(a.avg) + '). הנמוך ביותר: ' + z.key + ' (' + f1(z.avg) + ')' + (what ? ', מבין ' + l.length + ' ' + what + ' עם ' + min + ' תצפיות ומעלה' : '') + '.';
}
function chg(d, unit) { return d > 0 ? 'עלייה של ' + d + (unit || '') : d < 0 ? 'ירידה של ' + Math.abs(d) + (unit || '') : 'ללא שינוי'; }
var SAY = {
  who: function () {
    var W = whoNext(), t = W.list.slice(0, 3).map(function (r) { return r.n; }), u = W.list.filter(function (r) { return r.pr === 1; }).length;
    if (!X.universe.length) return 'אין מש"קיות שמתאימות לבחירה.';
    if (!t.length) return 'אין כרגע מש"קית שדורשת תצפית.';
    return 'כדאי להתחיל עם ' + (t.length < 3 ? t.join(' ו') : t[0] + ', ' + t[1] + ' ו' + t[2]) + '. ' + (W.list.length === 1 ? 'מש"קית אחת ברשימה.' : W.list.length + ' מש"קיות ברשימה' + (u ? ', מתוכן ' + u + ' בעדיפות דחופה.' : W.by.never.length ? ', מתוכן ' + W.by.never.length + ' שטרם נצפו.' : '.'));
  },
  nat: function () {
    var a = X.nat, m = monthly(X.valid), c = m[m.length - 1];
    if (a.avg === null) return nObs(a.n) + ', ועוד אין ציונים.';
    return 'ממוצע הציונים ' + f1(a.avg) + ', ו-' + Math.round(a.low / a.cnt * 100) + '% מהתצפיות מתחת ל-' + D.cfg.low + '.' + (c && c.delta !== null ? ' החודש ' + chg(c.delta) + ' מהחודש הקודם.' : '');
  },
  month: function () {
    var m = monthly(X.valid), at = m.length - 1, k = ST.rep.month;
    if (k) m.forEach(function (x, i) { if (x.key === k) at = i; });
    var c = m[at], p = m[at - 1], now = c.key === D.today.slice(0, 7);
    return 'ב' + monthLabel(c.key) + (now ? ' עד היום ' : ' היו ') + nObs(c.n) + (c.avg !== null ? ', בממוצע ' + f1(c.avg) : '') + '.' + (p ? ' ב' + monthLabel(p.key) + ' כולו: ' + nObs(p.n) + (p.avg !== null ? ', בממוצע ' + f1(p.avg) : '') + '.' : '');
  },
  cmp: function () {
    var C = ST.rep.cmp; if (!C) return 'שתי תקופות זו מול זו: ציונים, קריטריונים ורשויות.';
    var a = agg(cmpRange(C.af, C.at)), b = agg(cmpRange(C.bf, C.bt)); if (a.avg === null || b.avg === null) return 'באחת התקופות אין ציונים.';
    var d = r1(b.avg - a.avg), bi = -1, bd = 0;
    a.ca.forEach(function (v, i) { if (v !== null && b.ca[i] !== null && Math.abs(b.ca[i] - v) > Math.abs(bd)) { bd = b.ca[i] - v; bi = i; } });
    return 'מתקופה א לתקופה ב: ' + chg(d) + ' בממוצע (' + f1(a.avg) + ' ← ' + f1(b.avg) + ').' + (bi >= 0 && Math.abs(bd) >= .05 ? ' השינוי הגדול ביותר: "' + D.cfg.criteria[bi].label + '", ' + chg(Math.round(bd * 100) / 100) + '.' : '');
  },
  crit: function () {
    var a = agg(X.valid.filter(function (o) { return inPeriod(o, ST.rep.cper || 'all'); }));
    var l = D.cfg.criteria.map(function (c, i) { return { l: c.label, v: a.ca[i] }; }).filter(function (x) { return x.v !== null; }).sort(function (x, y) { return y.v - x.v; });
    return l.length < 2 ? 'עוד אין מספיק ציונים להשוואה.' : 'הכי חזק: "' + l[0].l + '" (' + f2(l[0].v) + ' מתוך 5). הכי צריך חיזוק: "' + l[l.length - 1].l + '" (' + f2(l[l.length - 1].v) + ').';
  },
  follow: function () {
    var P = pairStats(), b = -1, bv = 0; if (!P.pairs) return 'עוד אין מש"קיות עם שתי תצפיות להשוואה.';
    P.cd.forEach(function (x, i) { if (x.n && x.sum / x.n > bv) { bv = x.sum / x.n; b = i; } });
    return 'ב-' + Math.round(P.up / P.pairs * 100) + '% מהתצפיות החוזרות הציון עלה מהפעם הקודמת.' + (b >= 0 ? ' השיפור הגדול ביותר: "' + D.cfg.criteria[b].label + '".' : '');
  },
  best: function () {
    var n = ST.best && ST.best.list ? ST.best.list.length : 0;
    return n === 1 ? 'שיטה אחת שעבדה בשיעור ואפשר ללמוד ממנה.' : n ? n + ' שיטות שעבדו בשיעורים ואפשר ללמוד מהן.' : 'שיטות שעבדו בשיעורים, לפי קריטריון.';
  },
  dim: function () {
    var dim = ST.rep.dim, rows = pivot(X.valid, function (o) { return dim === 'sc' ? (o.sc ? { id: o.ra + '|' + norm(o.sc), t: o.sc, s: o.ra } : null) : o[dim]; });
    return hiLo(rows, 3, DIM_PL[dim]) || rows.length + ' ' + DIM_PL[dim] + '. עוד אין מספיק תצפיות להשוואה.';
  },
  map: function () {
    var rows = pivot(X.valid, function (o) { return o.ra; });
    if (ST.rep.mapBy === 'days') {
      var old = rows.filter(function (r) { return daysAgo(r.last) > 30; }).sort(function (a, b) { return a.last < b.last ? -1 : 1; });
      return old.length ? old.length + ' רשויות בלי תצפית יותר מחודש. הכי הרבה זמן: ' + old[0].key + ', ' + ago(old[0].last) + '.' : 'בכל הרשויות הייתה תצפית בחודש האחרון.';
    }
    var low = rows.filter(function (r) { return r.avg !== null && r.avg < D.cfg.low; }).sort(function (a, b) { return a.avg - b.avg; });
    return low.length ? (low.length === 1 ? 'רשות אחת' : low.length + ' רשויות') + ' עם ממוצע מתחת ל-' + D.cfg.low + (low.length === 1 ? ': ' : '. הנמוכה ביותר: ') + low[0].key + ' (' + f1(low[0].avg) + ').' : 'בכל ' + rows.length + ' הרשויות הממוצע ' + D.cfg.low + ' ומעלה.';
  },
  sc: function () {
    var w = pivot(X.valid, function (o) { return o.sc ? { id: o.ra + '|' + norm(o.sc), t: o.sc, s: o.ra } : null; }).filter(function (r) { return r.n >= 3 && r.avg !== null && r.avg < D.cfg.low; }).sort(function (a, b) { return a.avg - b.avg; });
    return w.length ? (w.length === 1 ? 'בית ספר אחד נמוך' : w.length + ' בתי ספר נמוכים') + ' בעקביות' + (w.length === 1 ? ': ' : '. הנמוך ביותר: ') + w[0].key + (w[0].sub ? ', ' + w[0].sub : '') + ' (' + f1(w[0].avg) + ').' : 'אין בית ספר נמוך בעקביות.';
  },
  cohort: function () { return hiLo(pivot(X.valid, function (o) { return cohortOf(o) || null; }), 3).replace(/: ([^ :]+) \(/g, ': מחזור $1 (') || 'עוד אין מספיק תצפיות להשוואה בין מחזורים.'; },
  resp: function () {
    var rows = responsibility(ST.rep.resp).filter(function (r) { return r.none; }).sort(function (a, b) { return b.none - a.none; }), n = X.universe.length;
    return X.seenUni + ' מתוך ' + n + ' מש"קיות נצפו.' + (rows.length ? ' הכי הרבה שעוד לא נצפו: אצל ' + rows[0].who + ' (' + rows[0].none + ' מתוך ' + rows[0].total + ').' : ' אין מי שחסרה לה תצפית.');
  },
  obsv: function () {
    var rows = observers(ST.rep.role).slice().sort(function (a, b) { return b.n - a.n; }), t = rows.filter(function (r) { return r.cls === 'orange' || r.cls === 'yellow'; }).length;
    if (!rows.length) return 'אין מתצפתים בתפקיד הזה.';
    return (rows.length === 1 ? 'מתצפת אחד' : rows.length + ' מתצפתים') + '. הכי הרבה תצפיות: ' + rows[0].who + ' (' + rows[0].n + ').' + (t ? ' עם ' + t + ' מהם שווה שיחת כיול.' : '');
  },
  boost: function () {
    var a = agg(X.valid.filter(hasBooster)), b = agg(X.valid.filter(function (o) { return !hasBooster(o); }));
    if (a.avg === null) return 'עוד אין תצפיות עם מתגברת.';
    return 'שיעור עם מתגברת קיבל בממוצע ' + f1(a.avg) + (b.avg === null ? '.' : ', ובלי מתגברת ' + f1(b.avg) + '.');
  },
  mad: function () {
    var all = mashNames().filter(isMadTrack), miss = all.filter(madMissing).length, a = agg(X.valid.filter(isMadmach));
    return (all.length ? (miss ? miss + ' מתוך ' + all.length + ' מש"קיות מדמ"ח עוד לא נצפו בשיעור מדמ"ח.' : 'כל ' + all.length + ' המש"קיות במסלול מדמ"ח נצפו בשיעור מדמ"ח.') : '') + (a.avg !== null ? ' ממוצע השיעורים: ' + f1(a.avg) + '.' : '');
  }
};
function repSay(t) {
  if (!X.valid.length && t !== 'best' && t !== 'who') return 'אין תצפיות שמתאימות לסינון.';
  try { return SAY[t]().trim(); } catch (e) { autoReport('משפט מסקנה ' + t + ': ' + e.message, e.stack || ''); return ''; }
}
function sayHtml(t) { var s = repSay(t); return s ? '<p class="say">' + esc(s) + '</p>' : ''; }

/* ---------- לחיצה על עמודה או נקודה בגרף ---------- */
function goMon(k, more) { return 'data-act="listX" data-x="mon:' + k + '" data-t="' + esc(monthLabel(k)) + '"' + (more || ''); }
function goSc(a, b, label, per) { return 'data-act="listX" data-x="sc:' + a + '-' + b + '" data-t="ציון ' + esc(label) + '"' + (per === 'm' || per === '90' ? ' data-when="' + per + '"' : ''); }

/* ---------- סיכום רשות (מהמפה) ---------- */
ACT.raSum = function (el) {
  var ra = el.dataset.key;
  var html = withFilter(fltOf(fltKey()), function () {
    var l = X.valid.filter(function (o) { return o.ra === ra; }), a = agg(l), cr = D.cfg.criteria, m = monthly(l);
    var inRa = mashNames().filter(function (n) { return person(n).ra.indexOf(ra) !== -1; }), none = inRa.filter(function (n) { return !X.ms[n] || !X.ms[n].total; });
    var ord = cr.map(function (c, i) { return { l: c.label, v: a.ca[i], ref: X.nat.ca[i], tip: f2(a.ca[i]) + '|' + c.label + '|ממוצע כללי ' + f2(X.nat.ca[i]) }; });
    var cell = function (k, v, f) { return '<div class="cell"><div class="k">' + k + '</div><div class="v">' + v + '</div><div class="f">' + f + '</div></div>'; };
    var d = a.avg !== null && X.nat.avg !== null ? r1(a.avg - X.nat.avg) : null;
    return '<div class="ledger">' + cell('ממוצע', f1(a.avg), d === null ? '&nbsp;' : d === 0 ? 'כמו הממוצע הכללי' : Math.abs(d) + (d > 0 ? ' מעל' : ' מתחת ל') + (d > 0 ? ' הממוצע הכללי' : 'ממוצע הכללי')) + cell('תצפיות', a.n, 'האחרונה ' + ago(a.last)) +
      cell('מש"קיות שנצפו', inRa.length ? inRa.length - none.length + '<small> מתוך ' + inRa.length + '</small>' : a.mash, '&nbsp;') + cell('ציונים מתחת ל-' + D.cfg.low, a.low, a.cnt ? Math.round(a.low / a.cnt * 100) + '% מהתצפיות' : '&nbsp;') + '</div>' +
      '<h3 class="ra-h">קריטריונים</h3>' + hbars(ord, 5) + '<div class="legend"><span><i></i>' + esc(ra) + '</span><span><i class="rf"></i>ממוצע כללי</span></div>' +
      (m.filter(function (x) { return x.avg !== null; }).length > 1 ? '<h3 class="ra-h">ממוצע לפי חודש</h3>' + lineChart(m.map(function (x) { return { x: monthShort(x.key), y: x.avg, tip: f1(x.avg) + '|' + monthLabel(x.key) + '|' + nObs(x.n) }; }), { thr: D.cfg.low, area: true, h: 150, label: 'ממוצע הציונים ב' + ra + ' לפי חודש' }) : '') +
      (none.length ? '<h3 class="ra-h">טרם נצפו (' + none.length + ')</h3><p class="ra-n">' + none.slice(0, 8).map(function (n) { return '<button type="button" class="linkish" data-act="go" data-v="card" data-n="' + esc(n) + '">' + esc(n) + '</button>'; }).join(', ') + (none.length > 8 ? ' ועוד ' + (none.length - 8) : '') + '</p>' : '');
  });
  openDlg({ title: ra, cls: 'ra', html: '<div class="db">' + html + '</div><div class="df"><button type="button" class="btn pri" data-act="raGo" data-key="' + esc(ra) + '">' + ic('list') + 'התצפיות ברשות</button><button type="button" class="btn" data-act="raMash" data-key="' + esc(ra) + '">' + ic('people') + 'המש"קיות</button></div>' });
  chartsFit();
};
ACT.raGo = function (el) { fltCarry('list'); ACT.dimRow({ dataset: { dim: 'ra', key: el.dataset.key } }); };
ACT.raMash = function (el) { fltCarry('mash'); ST.mash = { q: '', ra: el.dataset.key, who: '', st: '', limit: 60 }; go('mash'); };

/* ---------- העתקת גרף כתמונה ----------
   מצייר את הגרף עם הכותרת, הסינון והלוגו, תמיד בצבעים הבהירים. אם הדפדפן חוסם
   העתקת תמונה (קורה במסגרת של Google) — התמונה נפתחת להעתקה או להורדה. */
function imgPlace() {
  $$('#main .sheet').forEach(function (s) {
    var hd = s.querySelector('.hd'); if (!hd || !s.querySelector('.bd .chart svg,.bd svg.ilmap') || hd.querySelector('.img-b')) return;
    if (!hd.querySelector('.sp')) hd.insertAdjacentHTML('beforeend', '<span class="sp"></span>');
    hd.insertAdjacentHTML('beforeend', '<button type="button" class="btn ghost sm img-b no-print" data-act="chartImg" aria-label="העתק את הגרף כתמונה" title="העתק את הגרף כתמונה">' + ic('img') + '</button>');
  });
}
var SVGP = ['fill', 'stroke', 'stroke-width', 'stroke-dasharray', 'stroke-linecap', 'stroke-linejoin', 'opacity', 'font-size', 'font-weight', 'text-anchor'];
function svgImg(svg, w, h) {
  var c = svg.cloneNode(true), a = [svg].concat($$('*', svg)), b = [c].concat($$('*', c));
  a.forEach(function (e, i) { var cs = getComputedStyle(e); b[i].setAttribute('style', SVGP.map(function (p) { return p + ':' + cs.getPropertyValue(p); }).join(';') + ';font-family:Arial,sans-serif' + (e === svg ? ';direction:ltr' : '')); });
  c.setAttribute('xmlns', 'http://www.w3.org/2000/svg'); c.setAttribute('width', w); c.setAttribute('height', h);
  return new Promise(function (ok, bad) {
    var im = new Image(); im.onload = function () { ok(im); }; im.onerror = function () { bad(new Error('הגרף לא הומר לתמונה.')); };
    im.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(new XMLSerializer().serializeToString(c));
  });
}
function chartCanvas(sheet) {
  var root = document.documentElement, dark = root.getAttribute('data-theme'); root.removeAttribute('data-theme');
  var bd = $$('.chart svg,svg.ilmap', sheet), box = sheet.querySelector('.bd').getBoundingClientRect(), S = 2, pad = 24, top = 78;
  var items = bd.map(function (s) { var r = s.getBoundingClientRect(); return { r: r, p: svgImg(s, r.width, r.height) }; }).filter(function (x) { return x.r.width; });
  // הטקסט שליד הגרפים: כותרות קטנות ומקרא
  var texts = $$('.bd h3,.bd .muted,.stack-legend span,.legend span', sheet).map(function (e) { var r = e.getBoundingClientRect(), i = e.querySelector('i'); return { t: e.textContent.trim(), x: r.right - (i ? 18 : 0), y: r.top + r.height / 2, b: e.tagName === 'H3', c: i && getComputedStyle(i).backgroundColor }; }).filter(function (x) { return x.t; });
  if (dark) root.setAttribute('data-theme', dark);
  var tab = $('#main .tabs .on'), title = sheet.querySelector('.hd h2').textContent.trim(), name = $('#main .name');
  var sub = [tab ? 'דוחות: ' + tab.textContent.trim() : name ? name.textContent.trim() : '', cpFilter(), 'נכון ל-' + fmtD(D.today)].filter(Boolean).join(' · ');
  var W = box.width + pad * 2, H = box.height + top + pad, cv = document.createElement('canvas'); cv.width = W * S; cv.height = H * S;
  return Promise.all(items.map(function (x) { return x.p; })).then(function (im) {
    var g = cv.getContext('2d'); g.scale(S, S); g.fillStyle = '#fff'; g.fillRect(0, 0, W, H);
    g.direction = 'rtl'; g.textAlign = 'right'; g.textBaseline = 'middle'; g.fillStyle = '#17252F';
    var lg = $('#logoSrc'), lw = 0;
    if (lg && lg.naturalWidth) { lw = 40 * lg.naturalWidth / lg.naturalHeight; g.drawImage(lg, pad, 18, lw, 40); }
    g.font = '700 21px "Frank Ruhl Libre",serif'; g.fillText(title, W - pad, 30, W - pad * 2 - lw - 12);
    g.font = '13px "IBM Plex Sans Hebrew",Arial'; g.fillStyle = '#465763'; g.fillText(sub, W - pad, 55, W - pad * 2 - lw - 12);
    im.forEach(function (m, i) { var r = items[i].r; g.drawImage(m, r.left - box.left + pad, r.top - box.top + top, r.width, r.height); });
    texts.forEach(function (x) {
      var X0 = x.x - box.left + pad, Y0 = x.y - box.top + top;
      if (x.c) { g.fillStyle = x.c; g.fillRect(X0 + 5, Y0 - 6, 12, 12); }
      g.fillStyle = x.b ? '#17252F' : '#465763'; g.font = (x.b ? '600 14px' : '13px') + ' "IBM Plex Sans Hebrew",Arial'; g.fillText(x.t, X0, Y0);
    });
    return cv;
  });
}
ACT.chartImg = function (el) {
  var sheet = el.closest('.sheet'), title = sheet.querySelector('.hd h2').textContent.trim();
  chartCanvas(sheet).then(function (cv) {
    var show = function () {
      openDlg({ title: 'הגרף כתמונה', cls: 'big', html: '<div class="db"><p class="sub">' + (isWide() ? 'לחיצה ימנית על התמונה ואז "העתקת תמונה", או הורדה.' : 'לחיצה ארוכה על התמונה פותחת שיתוף והעתקה.') + '</p><img class="ch-img" src="' + cv.toDataURL('image/png') + '" alt="' + esc(title) + '"></div>' +
        '<div class="df"><a class="btn pri" download="' + esc(title.replace(/["\\/:*?<>|]/g, '')) + '.png" href="' + cv.toDataURL('image/png') + '">' + ic('dl') + 'הורדת התמונה</a><button type="button" class="btn" data-act="dlgClose">סגירה</button></div>' });
    };
    if (!navigator.clipboard || !navigator.clipboard.write || !window.ClipboardItem) return show();
    cv.toBlob(function (b) {
      try { navigator.clipboard.write([new ClipboardItem({ 'image/png': b })]).then(function () { toast('הגרף הועתק כתמונה. אפשר להדביק בוואטסאפ או במצגת.'); }, show); } catch (e) { show(); }
    }, 'image/png');
  }).catch(fail);
};
