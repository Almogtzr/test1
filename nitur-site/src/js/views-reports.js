/* ==========================================================================
   מסך הדוחות
   ========================================================================== */
function tabs(group, items) {
  return '<div class="tabs no-print" role="tablist">' + items.map(function (t) {
    return '<button type="button" role="tab" aria-selected="' + (ST.tab[group] === t[0]) + '" class="' + (ST.tab[group] === t[0] ? 'on' : '') + '" data-act="tab" data-g="' + group + '" data-t="' + t[0] + '">' + esc(t[1]) +
      (t[2] ? '<span class="n">' + t[2] + '</span>' : '') + '</button>';
  }).join('') + '</div>';
}
ACT.tab = function (el) { ST.tab[el.dataset.g] = el.dataset.t; render(); enter(); };
function critCols() {
  return D.cfg.criteria.map(function (c, i) {
    return { k: 'ca' + i, t: c.label, n: 1, v: function (r) { return r.ca[i]; }, f: function (r) { return crCell(r.ca[i]); } };
  });
}
function seg(ch, cur, items) {
  return '<div class="seg sm" role="group" style="display:inline-flex">' + items.map(function (x) {
    return '<button type="button" class="' + (cur === x[0] ? 'on' : '') + '" data-act="' + ch + '" data-val="' + esc(x[0]) + '" aria-pressed="' + (cur === x[0]) + '">' + esc(x[1]) + '</button>';
  }).join('') + '</div>';
}

VIEWS.rep = function () {
  var L = repList(), t = ST.tab.rep;
  if (t !== 'hub' && L.indexOf(t) === -1) t = ST.tab.rep = 'nat';
  var lead = D.user.seesAll ? '' : 'הדוחות מחושבים מהתצפיות שבתחום ההרשאה שלך.', none = !X.valid.length && t !== 'best' && t !== 'who';
  if (t === 'hub') return ph('דוחות', lead) + (none && !D.obs.length ? '<div class="sheet"><div class="empty"><b>אין עדיין נתונים לדוחות</b>הדוחות יתמלאו כשיוזנו תצפיות.</div></div>' : repHub(L));
  var same_ = L.filter(function (x) { return REPS[x][2] === REPS[t][2]; });
  var h = '<button type="button" class="back no-print" data-act="tab" data-g="rep" data-t="hub">' + ic('back') + 'לכל הדוחות</button>' + ph('דוחות', lead,
    '<button type="button" class="btn no-print" data-act="print">' + ic('print') + 'הדפסה</button>') + tabs('rep', same_.map(function (x) { return [x, REPS[x][0]]; }));
  if (none) return h + '<div class="sheet"><div class="empty"><b>אין עדיין נתונים לדוחות</b>הדוחות יתמלאו כשיוזנו תצפיות.</div></div>';
  var body = REP[t]();
  return h + sayHtml(t) + body;
};
var REP = {};

REP.nat = function () {
  var cfg = D.cfg, nat = X.nat, mon = monthly(X.valid), h = '';
  var cells = [];
  cells.push('<div class="cell"><div class="k">תצפיות</div><div class="v">' + nat.n + '</div><div class="f">' + esc(X.sem) + ': ' + X.valid.filter(function (o) { return semOf(o.d) === X.sem; }).length + '</div></div>');
  cells.push('<div class="cell"><div class="k">מש"קיות שנצפו</div><div class="v">' + (X.universe.length ? X.seenUni + '<small> מתוך ' + X.universe.length + '</small>' : nat.mash) + '</div><div class="f">' + (X.universe.length ? 'כיסוי ' + Math.round(X.seenUni / X.universe.length * 100) + '%' + (nat.mash > X.seenUni ? ', ועוד ' + (nat.mash - X.seenUni === 1 ? 'אחת שאינה' : (nat.mash - X.seenUni) + ' שאינן') + ' בשיוך' : '') : '&nbsp;') + '</div></div>');
  cells.push('<div class="cell"><div class="k">ממוצע ציונים</div><div class="v">' + f1(nat.avg) + '</div><div class="f">' + nat.cnt + ' תצפיות עם ציון</div></div>');
  cells.push('<div class="cell"><div class="k">ציונים מתחת ל-' + cfg.low + '</div><div class="v">' + nat.low + '</div><div class="f">' + (nat.cnt ? Math.round(nat.low / nat.cnt * 100) + '% מהתצפיות' : '&nbsp;') + '</div></div>');
  h += '<div class="ledger" style="--n:4">' + cells.join('') + '</div>';

  var total = 0, full = true;
  var rows = cfg.criteria.map(function (c, i) {
    var a = nat.ca[i], share = a === null ? null : a / 5 * c.weight * 100;
    if (share === null) full = false; else total += share;
    return { label: c.label, n: nat.critN[i], avg: a, pc: a === null ? null : a / 5, w: c.weight, share: share };
  });
  h += '<div class="sheet"><div class="hd"><h2>ממוצע לפי קריטריון</h2><span class="note">"תרומה לציון" = הממוצע חלקי 5, כפול המשקל. כך רואים איזה קריטריון מושך את הציון למטה.</span></div>' +
    table('natCrit', [
      { k: 'label', t: 'קריטריון', f: function (r) { return '<b>' + esc(r.label) + '</b>'; } },
      { k: 'n', t: 'מדידות', n: 1 },
      { k: 'avg', t: 'ממוצע (1–5)', n: 1, f: function (r) { return crCell(r.avg); } },
      { k: 'pc', t: '% מהמקסימום', n: 1, f: function (r) { return pct(r.pc); } },
      { k: 'w', t: 'משקל', n: 1, f: function (r) { return pct(r.w); } },
      { k: 'share', t: 'תרומה לציון', n: 1, f: function (r) { return f1(r.share); } }
    ], rows, { foot: '<tr><td>סך הכל</td><td class="n"></td><td class="n"></td><td class="n"></td><td class="n">100%</td><td class="n">' + (full ? f1(total) : '—') + '</td></tr>' }) + '</div>';

  h += '<div class="cols c2"><div class="sheet"><div class="hd"><h2>התפלגות הציונים</h2><span class="note">לחיצה על עמודה פותחת את התצפיות</span></div><div class="bd">' + histogram(X.valid) + '</div></div>' +
    '<div class="sheet"><div class="hd"><h2>ממוצע הציונים לפי חודש</h2></div><div class="bd">' +
    lineChart(mon.map(function (m) { return { x: monthShort(m.key), y: m.avg, tip: f1(m.avg) + '|' + monthLabel(m.key) + '|' + m.n + ' תצפיות', go: goMon(m.key) }; }), { thr: cfg.low, area: true, label: 'ממוצע הציונים לפי חודש', w: isWide() ? 500 : 350, h: 190 }) + '</div></div></div>';
  return h;
};

var DIMS = [['ra', 'רשות'], ['sc', 'בית ספר'], ['sh', 'שיפט'], ['mz', 'מחוז'], ['pl', 'פלוגה'], ['mc', 'מחזור'], ['m', 'מש"קית']];
REP.dim = function () {
  var dim = ST.rep.dim, label = DIMS.filter(function (d) { return d[0] === dim; })[0][1];
  var rows = pivot(X.valid, function (o) {
    if (dim === 'sc') return o.sc ? { id: o.ra + '|' + norm(o.sc), t: o.sc, s: o.ra } : null;
    return o[dim];
  });
  var cols = [{ k: 'key', t: label, f: function (r) { return '<b>' + esc(r.key) + '</b>'; } }];
  if (dim === 'sc') cols.push({ k: 'sub', t: 'רשות' });
  // החשוב קודם: ממוצע ותצפיות, אחר כך השאר, והקריטריונים בסוף
  cols.push({ k: 'avg', t: 'ממוצע', n: 1, f: function (r) { return scHtml(r.avg); } }, { k: 'n', t: 'תצפיות', n: 1 });
  if (dim !== 'm') cols.push({ k: 'mash', t: 'מש"קיות', n: 1 });
  cols.push({ k: 'low', t: 'ציונים נמוכים', n: 1, f: function (r) { return r.low || '—'; } },
    { k: 'last', t: 'תצפית אחרונה', f: function (r) { return '<span class="num">' + fmtD(r.last) + '</span>'; } },
    { k: 'share', t: '% מהתצפיות', n: 1, f: function (r) { return pct(r.share); } });
  cols = cols.concat(critCols());
  var tap = { ra: 1, sh: 1, pl: 1, m: 1 }[dim];
  return '<div class="bar no-print"><select class="in" data-ch="repDim" aria-label="פילוח לפי">' + DIMS.map(function (d) { return '<option value="' + d[0] + '"' + (d[0] === dim ? ' selected' : '') + '>לפי ' + esc(d[1]) + '</option>'; }).join('') + '</select>' +
    '<span class="cnt">' + rows.length + ' שורות' + (tap ? ' · לחיצה על שורה פותחת את התצפיות שלה' : '') + '</span></div>' +
    '<div class="sheet">' + table('dim_' + dim, cols, rows, { sort: { k: 'n', d: 'd' },
      row: tap ? function (r) { return 'data-act="dimRow" data-dim="' + dim + '" data-key="' + esc(r.key) + '" tabindex="0"'; } : null }) + '</div>';
};
CH.repDim = function (el) { ST.rep.dim = el.value; render(); };
ACT.dimRow = function (el) {
  var dim = el.dataset.dim, key = el.dataset.key;
  if (dim === 'm') return go('card', { n: key });
  ST.list = { q: '', ra: '', pl: '', sh: '', st: '', when: '', ob: '', limit: 50 };
  ST.list[dim] = key;
  go('list');
};

REP.resp = function () {
  var field = ST.rep.resp, rows = responsibility(field), title = field === 'mn' ? 'מנה"ד' : 'מפקדת';
  return '<div class="bar no-print">' + seg('respSet', field, [['mn', 'לפי מנה"ד'], ['mf', 'לפי מפקדת']]) +
    '<span class="cnt">לפי מה שבאחריות כל אחד בטבלת השיוך, לא לפי תצפיות שביצע</span></div>' +
    '<div class="sheet">' + table('resp_' + field, [
      { k: 'who', t: title, f: function (r) { return '<b>' + esc(r.who) + '</b>'; } },
      { k: 'total', t: 'מש"קיות באחריות', n: 1 }, { k: 'seen', t: 'נצפו', n: 1 },
      { k: 'none', t: 'ללא תצפית', n: 1, f: function (r) { return r.none ? '<b>' + r.none + '</b>' : '—'; } },
      { k: 'cov', t: '% כיסוי', n: 1, f: function (r) { return pct(r.cov); } },
      { k: 'n', t: 'תצפיות', n: 1 },
      { k: 'avg', t: 'ממוצע המש"קיות', n: 1, f: function (r) { return scHtml(r.avg); } },
      { k: 'ravg', t: 'ממוצע ברשויות', n: 1, f: function (r) { return scHtml(r.ravg); } },
      { k: 'last', t: 'תצפית אחרונה', f: function (r) { return '<span class="num">' + fmtD(r.last) + '</span>'; } }
    ].concat(critCols()).concat([
      { k: 'rash', t: 'רשויות', c: 'w', f: function (r) { return esc(r.rash.join(', ')); }, v: function (r) { return r.rash.join(' '); } }
    ]), rows, { sort: { k: 'none', d: 'd' }, row: function (r) { return 'data-act="mashFilter" data-who="' + esc(r.who) + '" tabindex="0"'; } }) + '</div>';
};
ACT.respSet = function (el) { ST.rep.resp = el.dataset.val; render(); };

REP.obsv = function () {
  var cfg = D.cfg, role = ST.rep.role, rows = observers(role);
  var roles = heSort(uniq(X.valid.map(function (o) { return o.ro; })));
  var curWeek = Math.max(schoolWeek(D.today), 1), show = Math.min(curWeek, 10);
  var anyGoal = rows.some(function (r) { return r.goal !== null; });
  var cols = [
    { k: 'who', t: 'מתצפת', f: function (r) { return '<b>' + esc(r.who) + '</b>'; } },
    { k: 'role', t: 'תפקיד' },
    { k: 'n', t: 'תצפיות', n: 1 },
    { k: 'thisWeek', t: 'השבוע', n: 1 }
  ];
  if (anyGoal) cols.push(
    { k: 'goal', t: 'יעד מצטבר', n: 1, f: function (r) { return r.goal === null ? '—' : r.goal; } },
    { k: 'gap', t: 'פער', n: 1, f: function (r) { return r.gap === null ? '—' : (r.gap ? '<b>' + r.gap + '</b>' : '0'); } });
  cols.push(
    { k: 'weeks', t: show + ' השבועות האחרונים', v: function (r) { return r.done; }, f: function (r) {
      return '<span class="wk" role="img" aria-label="תצפיות לפי שבוע: ' + r.weeks.slice(-show).join(', ') + '">' + r.weeks.slice(-show).map(function (n, i) {
        var wn = curWeek - show + i + 1;
        return '<i class="' + (n >= cfg.weeklyTarget ? 'f' : (n > 0 ? 'p' : '')) + '" title="שבוע ' + wn + ' (מ-' + fmtS(weekStart(wn)) + '): ' + n + '">' + n + '</i>';
      }).join('') + '</span>';
    } },
    { k: 'avg', t: 'ממוצע שנותן', n: 1, f: function (r) { return scHtml(r.avg); } },
    { k: 'diff', t: 'סטייה מהממוצע', n: 1, f: function (r) { return sg(r.diff); } },
    { k: 'sd', t: 'פיזור', n: 1, f: function (r) { return r.sd === null ? '—' : r.sd; } },
    { k: 'status', t: 'כיול', f: function (r) { return '<span class="chip ' + r.cls + '" title="' + esc(r.note) + '">' + esc(r.status) + '</span>'; } },
    { k: 'last', t: 'תצפית אחרונה', f: function (r) { return '<span class="num">' + fmtD(r.last) + '</span>'; } });
  var talk = rows.filter(function (r) { return r.cls === 'orange' || r.cls === 'yellow'; });
  return '<div class="bar no-print">' + sel('obsRole', role, 'כל התפקידים', roles) +
    '<span class="cnt">שבוע ' + curWeek + ' לשנת הלימודים' + (anyGoal ? '. יעד: ' + cfg.weeklyTarget + ' תצפיות בשבוע למנה"ד ולמפקדת' : '') + '</span></div>' +
    '<div class="sheet">' + table('obsv', cols, rows, { sort: { k: 'n', d: 'd' }, row: function (r) { return 'data-act="obsvRow" data-who="' + esc(r.who) + '" tabindex="0"'; } }) + '</div>' +
    (talk.length ? '<div class="sheet"><div class="hd"><h2>שווה שיחת כיול</h2><span class="note">מתצפתים שהדירוג שלהם חורג מהשאר</span></div><div class="bd flush"><div class="list">' +
      talk.map(function (r) { return '<div class="li"><span class="t">' + esc(r.who) + '</span><span class="e"><span class="chip ' + r.cls + '">' + esc(r.status) + '</span></span><span class="m">' + esc(r.note) + '</span></div>'; }).join('') + '</div></div></div>' : '') +
    jointHtml() +
    '<p class="sub" style="max-width:75ch">"מקל" או "מחמיר" = הממוצע שהמתצפת נותן רחוק ב-5 נקודות ומעלה מהממוצע הכללי. "דירוג אחיד" = אותו ציון ברוב הקריטריונים. כשמתצפת אחד מקל ואחר מחמיר, ההשוואה בין המש"קיות שלהם אינה הוגנת.</p>';
};
CH.obsRole = function (el) { ST.rep.role = el.value; render(); };
ACT.obsvRow = function (el) {
  ST.list = { q: '', ra: '', pl: '', sh: '', st: '', when: '', ob: el.dataset.who, limit: 50 };
  go('list');
};

REP.month = function () {
  var asc = monthly(X.valid), rows = asc.slice().reverse(), cfg = D.cfg;
  var pick = ST.rep.month || '';
  var bar = '<div class="bar no-print">' + sel('repMonth', pick, 'כל החודשים', rows.map(function (m) { return [m.key, monthLabel(m.key)]; })) +
    '<span class="cnt">' + (pick ? 'בחרת חודש — מוצגת תמונה מלאה שלו מול החודש הקודם' : 'בחר חודש כדי לראות אותו לעומק') + '</span></div>';
  if (pick) return bar + monthDetail(pick, asc);
  var minis = '';
  if (asc.length >= 2) {
    minis = '<div class="sheet"><div class="hd"><h2>מגמת כל קריטריון</h2><span class="note">ממוצע חודשי, סולם 1 עד 5. האם אנחנו משתפרים, ובאיזה ממד.</span></div><div class="bd"><div class="minis">' +
      cfg.criteria.map(function (c, i) {
        var pts = asc.map(function (m) { return { x: monthShort(m.key), y: m.ca[i] === null ? null : Math.round(m.ca[i] * 100) / 100, tip: f2(m.ca[i]) + '|' + c.label + '|' + monthLabel(m.key), go: goMon(m.key) }; });
        var first = null, last = null;
        pts.forEach(function (p) { if (p.y !== null) { if (first === null) first = p.y; last = p.y; } });
        var d = (first !== null && last !== null) ? Math.round((last - first) * 100) / 100 : null;
        return '<div><h3>' + esc(c.label) + '</h3><div class="muted">' + (d === null ? '&nbsp;' : 'מתחילת התקופה: ' + sg(d)) + '</div>' +
          lineChart(pts, { min: 1, max: 5, w: 330, h: 150, label: 'מגמת ' + c.label }) + '</div>';
      }).join('') + '</div></div></div>';
  }
  return bar + minis + '<div class="sheet">' + table('month', [
    { k: 'key', t: 'חודש', f: function (r) { return '<b>' + esc(monthLabel(r.key)) + '</b>'; } },
    { k: 'n', t: 'תצפיות', n: 1 }, { k: 'mash', t: 'מש"קיות שנצפו', n: 1 },
    { k: 'cov', t: '% כיסוי', n: 1, f: function (r) { return pct(r.cov); } },
    { k: 'avg', t: 'ממוצע', n: 1, f: function (r) { return scHtml(r.avg); } },
    { k: 'delta', t: 'שינוי מהחודש הקודם', n: 1, f: function (r) { return sg(r.delta); } },
    { k: 'low', t: 'ציונים נמוכים', n: 1, f: function (r) { return r.low || '—'; } }
  ].concat(critCols()), rows) + '</div>' +
    '<p class="sub">"% כיסוי" הוא חלקן של המש"קיות שנצפו באותו חודש מתוך כלל המש"קיות. הכול מחושב מתאריכי התצפיות, ולכן תיקון של תאריך ישן מתקן גם את העבר.</p>';
};

/* מי מהמש"קיות במסלול מדמ"ח נצפתה בשיעור מדמ"ח, ומי עוד לא */
function madCoverHtml() {
  var all = mashNames().filter(isMadTrack);
  if (!all.length) return '';
  var by = { ok: [], draft: [], other: [], never: [] };
  all.forEach(function (n) { by[madCover(n).st].push(n); });
  var cur = ST.madT || 'miss', miss = by.other.concat(by.never);
  var names = cur === 'miss' ? miss : cur === 'all' ? all : cur === 'ok' ? by.ok.concat(by.draft) : by[cur];
  var cell = function (k, v, f) { return '<div class="cell"><div class="k">' + k + '</div><div class="v">' + v + '<small> מתוך ' + all.length + '</small></div><div class="f">' + f + '</div></div>'; };
  var shs = function (n) { var s = madCover(n).sh; return Object.keys(s).map(function (k) { return k + ' (' + s[k] + ')'; }).join(', '); };
  var h = madHead() + '<h2 class="sec-t">כיסוי: מש"קיות במסלול מדמ"ח</h2><div class="ledger" style="--n:3">' +
    cell('נצפו בשיעור מדמ"ח', by.ok.length + by.draft.length, by.draft.length ? 'מתוכן ' + by.draft.length + ' בטיוטה שעוד לא הוגשה' : '&nbsp;') +
    cell('נצפו רק בקורסים אחרים', by.other.length, 'חסרה תצפית במדמ"ח') +
    cell('לא נצפו בכלל', by.never.length, 'חסרה תצפית במדמ"ח') + '</div>';
  h += '<div class="bar no-print">' + seg('madT', cur, [['miss', 'חסרה תצפית (' + miss.length + ')'], ['other', 'רק קורסים אחרים (' + by.other.length + ')'], ['never', 'לא נצפו (' + by.never.length + ')'], ['ok', 'נצפו (' + (by.ok.length + by.draft.length) + ')'], ['all', 'הכל (' + all.length + ')']]) + '</div>';
  if (!names.length) return h + '<div class="sheet"><div class="empty"><b>אין כאן מש"קיות</b></div></div>';
  var cols = [
    { k: 'n', t: 'מש"קית', f: function (r) { return '<b>' + esc(r.n) + '</b>'; } },
    { k: 'ra', t: 'רשות' }, { k: 'mf', t: 'מפקדת' }, { k: 'mn', t: 'מנה"ד' },
    { k: 'st', t: 'מצב', f: function (r) { var m = MADST[r.st]; return '<span class="chip ' + m[0] + '">' + esc(m[1]) + '</span>'; }, v: function (r) { return { never: 0, other: 1, draft: 2, ok: 3 }[r.st]; } },
    { k: 'sh', t: 'נצפתה עד היום ב' },
    { k: 'last', t: 'נצפתה לאחרונה', f: function (r) { return r.last ? '<span class="num">' + fmtD(r.last) + '</span>' : '<span class="muted">—</span>'; } }
  ], rows = names.map(function (n) {
    var p = person(n), c = madCover(n);
    return { n: n, ra: p.ra.join(' / ') || '—', mf: p.mf.join(' / ') || '—', mn: p.mn.join(' / ') || '—', st: c.st, sh: shs(n) || '—', last: c.last };
  }), so = { k: 'ra', d: 'a' };
  if (!isWide()) tblSort('madCov', cols, rows, { sort: so });
  h += '<div class="sheet">' + (isWide() ? table('madCov', cols, rows, { sort: so, row: function (r) { return 'data-act="go" data-v="card" data-n="' + esc(r.n) + '" tabindex="0"'; } })
    : '<div class="list">' + names.map(function (n) {
      var p = person(n), m = MADST[madCover(n).st];
      return '<button type="button" class="li" data-act="go" data-v="card" data-n="' + esc(n) + '"><span class="t">' + esc(n) + '</span><span class="m"><span>' + esc(p.ra.join(' / ') || '—') + '</span><span class="chip ' + m[0] + '">' + esc(m[1]) + '</span><span>' + esc(shs(n)) + '</span></span></button>';
    }).join('') + '</div>') + '</div>';
  return h + '<h2 class="sec-t">התצפיות בשיעורי מדמ"ח</h2>';
}
ACT.madT = function (el) { ST.madT = el.dataset.val; render(); };

function madHead() {
  return '<div class="mad-head">' + madLogo() + '<div><h2>דוח גשרים מדמ"ח</h2><p>מי מהמש"קיות נצפתה בשיעור מדמ"ח, ואיך נראים השיעורים.</p></div></div>';
}
REP.mad = function () {
  var cfg = D.cfg, list = X.valid.filter(isMadmach), a = agg(list), nat = X.nat, h = madCoverHtml() || madHead();
  if (!list.length) return h + '<div class="sheet"><div class="empty"><b>אין תצפיות בשיעורי מדמ"ח</b></div></div>';
  var cells = [];
  cells.push('<div class="cell"><div class="k">תצפיות מדמ"ח</div><div class="v">' + a.n + '</div><div class="f">' + (nat.n ? Math.round(a.n / nat.n * 100) + '% מכלל התצפיות' : '') + '</div></div>');
  cells.push('<div class="cell"><div class="k">מש"קיות שנצפו</div><div class="v">' + a.mash + '</div><div class="f">&nbsp;</div></div>');
  var d = (a.avg !== null && nat.avg !== null) ? r1(a.avg - nat.avg) : null;
  cells.push('<div class="cell"><div class="k">ממוצע מדמ"ח</div><div class="v">' + f1(a.avg) + '</div><div class="f' + (d === null ? '' : (d < 0 ? ' bad' : ' good')) + '">ממוצע כללי ' + f1(nat.avg) + (d === null ? '' : ' (' + sg(d) + ')') + '</div></div>');
  cells.push('<div class="cell"><div class="k">ציונים מתחת ל-' + cfg.low + '</div><div class="v">' + a.low + '</div><div class="f">&nbsp;</div></div>');
  h += '<div class="ledger" style="--n:4">' + cells.join('') + '</div>';
  h += '<div class="cols c2"><div class="sheet"><div class="hd"><h2>ממוצע לפי קריטריון</h2></div><div class="bd">' +
    hbars(cfg.criteria.map(function (c, i) { return { l: c.label, v: a.ca[i], ref: nat.ca[i], tip: f2(a.ca[i]) + '|' + c.label + '|ממוצע כללי ' + f2(nat.ca[i]) }; }), 5) +
    '<div class="legend"><span><i></i>מדמ"ח</span><span><i class="rf"></i>ממוצע כללי</span></div></div></div>' +
    '<div class="sheet"><div class="hd"><h2>לפי שיפט</h2></div>' + table('madSh', [
      { k: 'key', t: 'שיפט', f: function (r) { return '<b>' + esc(r.key) + '</b>'; } }, { k: 'n', t: 'תצפיות', n: 1 }, { k: 'mash', t: 'מש"קיות', n: 1 },
      { k: 'avg', t: 'ממוצע', n: 1, f: function (r) { return scHtml(r.avg); } }, { k: 'low', t: 'נמוכים', n: 1, f: function (r) { return r.low || '—'; } }
    ], pivot(list, function (o) { return o.sh; })) + '</div></div>';
  h += '<div class="sheet"><div class="hd"><h2>לפי רשות</h2></div>' + table('madRa', [
    { k: 'key', t: 'רשות', f: function (r) { return '<b>' + esc(r.key) + '</b>'; } }, { k: 'n', t: 'תצפיות', n: 1 }, { k: 'mash', t: 'מש"קיות', n: 1 },
    { k: 'avg', t: 'ממוצע', n: 1, f: function (r) { return scHtml(r.avg); } }, { k: 'low', t: 'נמוכים', n: 1, f: function (r) { return r.low || '—'; } }
  ].concat(critCols()), pivot(list, function (o) { return o.ra; }), { sort: { k: 'n', d: 'd' } }) + '</div>';
  h += '<p class="sub"><button type="button" class="btn sm" data-act="listFilter" data-st="madmach">פתח את תצפיות המדמ"ח ברשימה</button></p>';
  return h;
};


/* ---------- תצפיות משותפות (כיול) ----------
   שני מתצפתים או יותר צפו באותה מש"קית באותו יום, וכל אחד הזין בנפרד.
   ההשוואה מראה כמה הציונים שלהם קרובים. */
function jointPairs() {
  var box = {};
  X.valid.forEach(function (o) {
    if (!o.d || !o.ob || o.s === null) return;
    var k = o.m + '|' + o.d;
    (box[k] = box[k] || []).push(o);
  });
  var out = [];
  Object.keys(box).forEach(function (k) {
    var l = box[k];
    for (var a = 0; a < l.length; a++) for (var b = a + 1; b < l.length; b++) {
      if (same(l[a].ob, l[b].ob)) continue;
      var worst = null, wd = -1;
      D.cfg.criteria.forEach(function (c, i) {
        var x = l[a].c[i], y = l[b].c[i];
        if (typeof x === 'number' && typeof y === 'number' && Math.abs(x - y) > wd) { wd = Math.abs(x - y); worst = c.label; }
      });
      out.push({ m: l[a].m, d: l[a].d, a: l[a], b: l[b], gap: Math.round(Math.abs(l[a].s - l[b].s) * 10) / 10, worst: worst, wd: wd });
    }
  });
  out.sort(function (x, y) { return y.d < x.d ? -1 : (y.d > x.d ? 1 : 0); });
  return out;
}
function jointHtml() {
  var P = jointPairs();
  var h = '<div class="sheet"><div class="hd"><h2>תצפיות משותפות לכיול</h2><span class="note">שני מתצפתים באותו שיעור, כל אחד הזין בנפרד</span></div>';
  if (!P.length) return h + '<div class="empty">עוד אין תצפיות משותפות. כדי לכייל: שני מתצפתים צופים באותו שיעור, וכל אחד מזין תצפית משלו על אותה מש"קית באותו תאריך.</div></div>';
  return h + table('joint', [
    { k: 'd', t: 'תאריך', f: function (r) { return '<span class="num">' + fmtD(r.d) + '</span>'; } },
    { k: 'm', t: 'מש"קית', f: function (r) { return '<b>' + esc(r.m) + '</b>'; } },
    { k: 'a', t: 'מתצפת א', v: function (r) { return r.a.ob; }, f: function (r) { return esc(r.a.ob) + ' ' + scHtml(r.a.s); } },
    { k: 'b', t: 'מתצפת ב', v: function (r) { return r.b.ob; }, f: function (r) { return esc(r.b.ob) + ' ' + scHtml(r.b.s); } },
    { k: 'gap', t: 'פער בציון', n: 1, f: function (r) { return r.gap >= 10 ? '<b style="color:var(--red)">' + r.gap + '</b>' : String(r.gap); } },
    { k: 'worst', t: 'הפער הגדול בקריטריון', f: function (r) { return r.worst && r.wd > 0 ? esc(r.worst) + ' (' + r.wd + ')' : 'זהים'; } }
  ], P, { sort: { k: 'd', d: 'd' } }) + '</div>';
}


/* ---------- ספריית שיטות מוצלחות ---------- */
REP.best = function () {
  if (!ST.best) { loadBest(); return '<div class="sheet">' + skel('list', 'טוען את הספרייה…') + '</div>'; }
  if (ST.best.err) return '<div class="sheet"><div class="empty"><b>הספרייה לא נטענה</b>' + esc(ST.best.err) + '</div></div>';
  var all = ST.best.list, F = ST.bestF || (ST.bestF = { c: '', q: '' });
  var q = norm(F.q).toLowerCase();
  var rows = all.filter(function (x) {
    if (F.c && x.c !== F.c) return false;
    if (q && norm([x.t, x.m, x.c].join(' ')).toLowerCase().indexOf(q) === -1) return false;
    return true;
  });
  var h = '<div class="bar no-print"><input class="in grow" type="search" data-inp="bestQ" value="' + esc(F.q) + '" placeholder="חיפוש בשיטות" aria-label="חיפוש בשיטות">' +
    sel('bestC', F.c, 'כל הקריטריונים', D.cfg.criteria.map(function (c) { return c.label; })) +
    '<span class="cnt">' + rows.length + (rows.length === all.length ? '' : ' מתוך ' + all.length) + '</span></div>';
  if (!all.length) return h + '<div class="sheet"><div class="empty"><b>הספרייה עוד ריקה</b>בדף של תצפית, ליד "נקודות לשימור", לחץ "הוסף לשיטות המוצלחות" כדי לשמור כאן שיטה שעבדה טוב.</div></div>';
  if (!rows.length) return h + '<div class="sheet"><div class="empty">אין שיטות שמתאימות לחיפוש.</div></div>';
  var groups = {};
  rows.forEach(function (x) { var k = x.c || 'כללי'; (groups[k] = groups[k] || []).push(x); });
  var order = D.cfg.criteria.map(function (c) { return c.label; });
  Object.keys(groups).sort(function (a, b) {
    var x = order.indexOf(a), y = order.indexOf(b);
    return (x < 0 ? 99 : x) - (y < 0 ? 99 : y);
  }).forEach(function (k) {
    h += '<div class="sheet best"><div class="hd"><h2>' + esc(k) + '</h2><span class="note">' + groups[k].length + '</span></div><div class="bd flush"><div class="list">' +
      groups[k].map(function (x) {
        return '<div class="li best-i"><span class="t">' + esc(x.t) + '</span>' +
          (D.user.isAdmin ? '<span class="e no-print"><button type="button" class="btn ghost sm" data-act="bestDel" data-id="' + x.id + '" aria-label="מחק">' + ic('trash') + '</button></span>' : '') +
          '<span class="m"><span>' + esc(x.m) + '</span>' + (x.d ? '<span>' + fmtD(x.d) + '</span>' : '') +
          (x.r && X.byRow[x.r] ? '<button type="button" class="lnk no-print" data-act="go" data-v="obs" data-r="' + x.r + '">לתצפית</button>' : '') + '</span></div>';
      }).join('') + '</div></div></div>';
  });
  return h;
};
function loadBest() {
  if (ST._bestLoading) return;
  ST._bestLoading = true;
  call('apiBestList').then(function (l) { ST.best = { list: l }; }).catch(function (e) { ST.best = { err: cleanErr(e) }; })
    .then(function () { ST._bestLoading = false; if (ST.view === 'rep') render(); });
}
INP.bestQ = function (el) { ST.bestF.q = el.value; render(); var i = $('[data-inp=bestQ]'); if (i) { i.focus(); i.setSelectionRange(i.value.length, i.value.length); } };
CH.bestC = function (el) { ST.bestF.c = el.value; render(); };
ACT.bestDel = function (el) {
  confirmBox({ title: 'מחיקה מהספרייה', text: 'להוציא את השיטה הזו מהספרייה?', ok: 'מחק', danger: true }).then(function (y) {
    if (!y) return;
    var it = ((ST.best || {}).list || []).filter(function (x) { return x.id === +el.dataset.id; })[0];
    call('apiBestDelete', +el.dataset.id, it ? it.t : null).then(function (l) { ST.best = { list: l }; render(); toast('נמחק מהספרייה'); }).catch(fail);
  });
};


/* ======================================================================
   קריטריונים: ממוצע כל קריטריון לפי פילוח, התפלגות הציונים, חוזקות וחולשות
   ====================================================================== */
var CRDIMS = [['all', 'כלל התוכנית'], ['ra', 'רשות'], ['mn', 'מנה"ד'], ['mf', 'מפקדת'], ['sh', 'שיפט'], ['mz', 'מחוז'], ['mc', 'מחזור'], ['ob', 'מתצפת']];
var PERIODS = [['all', 'כל התקופה'], ['m', 'החודש'], ['90', '3 חודשים אחרונים']];
function inPeriod(o, p) {
  if (!p || p === 'all') return true;
  if (!o.d) return false;
  if (p === 'm') return o.d.slice(0, 7) === D.today.slice(0, 7);
  if (p === '90') return daysAgo(o.d) <= 90;
  return true;
}
REP.crit = function () {
  var cr = D.cfg.criteria, dim = ST.rep.cdim || 'ra', per = ST.rep.cper || 'all';
  var list = X.valid.filter(function (o) { return inPeriod(o, per); });
  var h = '<div class="bar no-print">' +
    '<select class="in" data-ch="repCdim" aria-label="פילוח לפי">' + CRDIMS.map(function (d) { return '<option value="' + d[0] + '"' + (d[0] === dim ? ' selected' : '') + '>לפי ' + esc(d[1]) + '</option>'; }).join('') + '</select>' +
    seg('repCper', per, PERIODS) + '<span class="cnt">' + list.length + ' תצפיות</span></div>';
  if (!list.length) return h + '<div class="sheet"><div class="empty">אין תצפיות בתקופה הזו.</div></div>';
  var all = agg(list);

  // חוזקות וחולשות
  var order = cr.map(function (c, i) { return { c: c, i: i, v: all.ca[i] }; }).filter(function (x) { return x.v !== null; })
    .sort(function (a, b) { return b.v - a.v; });
  if (order.length >= 2) {
    var top = order[0], bot = order[order.length - 1];
    h += '<div class="cols c2"><div class="callout good"><div class="x"><b>החוזקה: ' + esc(top.c.label) + '</b><br>ממוצע ' + f2(top.v) + ' מתוך 5</div></div>' +
      '<div class="callout warn"><div class="x"><b>הכי צריך חיזוק: ' + esc(bot.c.label) + '</b><br>ממוצע ' + f2(bot.v) + ' מתוך 5' +
      (bot.c.weight >= 0.2 ? ' · משקל ' + Math.round(bot.c.weight * 100) + '% בציון — שווה להשקיע בו' : '') + '</div></div></div>';
  }

  // מפת חום: שורה לכל ערך בפילוח, עמודה לכל קריטריון
  var rows;
  if (dim === 'all') rows = [{ key: 'כלל התוכנית', n: all.n, ca: all.ca, avg: all.avg === null ? null : r1(all.avg) }];
  else rows = pivot(list, function (o) { return o[dim]; }).filter(function (r) { return r.n >= 1; });
  rows.forEach(function (r) {
    var w = null, wi = -1;
    r.ca.forEach(function (v, i) { if (v !== null && (w === null || v < w)) { w = v; wi = i; } });
    r.weak = wi >= 0 ? cr[wi].label : '';
  });
  var label = CRDIMS.filter(function (d) { return d[0] === dim; })[0][1];
  h += '<div class="sheet"><div class="hd"><h2>ממוצע כל קריטריון לפי ' + esc(label) + '</h2><span class="note">סולם 1 עד 5. ירוק = חזק, צהוב-אדום = דורש חיזוק</span></div>' +
    table('crit_' + dim, [{ k: 'key', t: label, f: function (r) { return '<b>' + esc(r.key) + '</b>'; } },
      { k: 'n', t: 'תצפיות', n: 1 }, { k: 'avg', t: 'ציון', n: 1, f: function (r) { return scHtml(r.avg); } }]
      .concat(critCols())
      .concat([{ k: 'weak', t: 'החלש ביותר', f: function (r) { return esc(r.weak || '—'); } }]),
      rows, { sort: { k: 'n', d: 'd' } }) + '</div>';

  // התפלגות הציונים 1–5 בכל קריטריון
  h += '<div class="sheet"><div class="hd"><h2>התפלגות הציונים בכל קריטריון</h2><span class="note">לחיצה על צבע פותחת את התצפיות</span></div><div class="bd">' +
    '<div class="stack-legend">' + [1, 2, 3, 4, 5].map(function (k) { return '<span><i class="s' + k + '"></i>' + k + '</span>'; }).join('') + '</div>' +
    cr.map(function (c, i) {
      var cnt = [0, 0, 0, 0, 0, 0], n = 0;
      list.forEach(function (o) { var v = o.c[i]; if (typeof v === 'number' && v >= 1 && v <= 5) { cnt[v]++; n++; } });
      if (!n) return '';
      return '<div class="stack-row"><span class="l">' + esc(c.label) + '</span><div class="stack" role="group" aria-label="' + esc(c.label) + ': ' +
        [1, 2, 3, 4, 5].map(function (k) { return k + ' — ' + Math.round(cnt[k] / n * 100) + '%'; }).join(', ') + '">' +
        [1, 2, 3, 4, 5].map(function (k) { var w = cnt[k] / n * 100; return w ? '<i class="s' + k + '" style="width:' + w.toFixed(1) + '%" title="' + k + ': ' + Math.round(w) + '%" role="button" tabindex="0" aria-label="' + esc(c.label) + ', ציון ' + k + ': ' + nObs(cnt[k]) + '" data-act="listX" data-x="cr:' + i + '-' + k + '" data-t="' + esc(c.label) + ': ' + k + '"' + (per === 'all' ? '' : ' data-when="' + per + '"') + '>' + Math.round(w) + '%' + '</i>' : ''; }).join('') +
        '</div><span class="v">' + f2(all.ca[i]) + '</span></div>';
    }).join('') + '</div></div>';
  return h;
};
CH.repCdim = function (el) { ST.rep.cdim = el.value; render(); };
ACT.repCper = function (el) { ST.rep.cper = el.dataset.val; render(); };

/* ======================================================================
   חודש מסוים: תמונה מלאה מול החודש הקודם
   ====================================================================== */
CH.repMonth = function (el) { ST.rep.month = el.value; render(); };
function monthDetail(key, asc) {
  var cr = D.cfg.criteria;
  var at = asc.map(function (m) { return m.key; }).indexOf(key);
  var cur = asc[at], prev = at > 0 ? asc[at - 1] : null;
  var list = X.valid.filter(function (o) { return o.d && o.d.slice(0, 7) === key; });
  var plist = prev ? X.valid.filter(function (o) { return o.d && o.d.slice(0, 7) === prev.key; }) : [];
  var a = agg(list), b = agg(plist);
  var dl = function (x, y, d) { if (x === null || y === null || !prev) return ''; var v = Math.round((x - y) * (d || 10)) / (d || 10); return '<div class="f' + (v < 0 ? ' bad' : (v > 0 ? ' good' : '')) + '">' + sg(v) + ' מול ' + esc(monthLabel(prev.key)) + '</div>'; };
  var fbp = function (g) { var dn = g.filter(function (o) { return o.dn; }); return dn.length ? dn.filter(function (o) { return o.fb === 'כן'; }).length / dn.length : null; };
  var h = '<div class="ledger" style="--n:5">' +
    '<div class="cell"><div class="k">תצפיות</div><div class="v">' + a.n + '</div>' + (dl(a.n, b.n, 1) || '<div class="f">&nbsp;</div>') + '</div>' +
    '<div class="cell"><div class="k">ממוצע ציונים</div><div class="v">' + f1(a.avg) + '</div>' + (dl(a.avg, b.avg) || '<div class="f">&nbsp;</div>') + '</div>' +
    '<div class="cell"><div class="k">מש"קיות שנצפו</div><div class="v">' + a.mash + '</div>' + (dl(a.mash, b.mash, 1) || '<div class="f">&nbsp;</div>') + '</div>' +
    '<div class="cell"><div class="k">ציונים מתחת ל-' + D.cfg.low + '</div><div class="v">' + a.low + '</div><div class="f">' + (a.cnt ? Math.round(a.low / a.cnt * 100) + '% מהתצפיות' : '&nbsp;') + '</div></div>' +
    '<div class="cell"><div class="k">משוב הועבר</div><div class="v">' + (fbp(list) === null ? '—' : Math.round(fbp(list) * 100) + '<small>%</small>') + '</div><div class="f">מהתצפיות שהסתיימו</div></div></div>';

  h += '<div class="sheet"><div class="hd"><h2>קריטריונים ב' + esc(monthLabel(key)) + '</h2>' + (prev ? '<span class="note">מול ' + esc(monthLabel(prev.key)) + '</span>' : '') + '</div>' +
    table('mcrit', [
      { k: 'l', t: 'קריטריון', f: function (r) { return '<b>' + esc(r.l) + '</b>'; } },
      { k: 'v', t: 'החודש', n: 1, f: function (r) { return crCell(r.v); } },
      { k: 'p', t: 'החודש הקודם', n: 1, f: function (r) { return crCell(r.p); } },
      { k: 'd', t: 'שינוי', n: 1, f: function (r) { return r.d === null ? '—' : sg(r.d); } }
    ], cr.map(function (c, i) {
      var v = a.ca[i], p = b.ca[i];
      return { l: c.label, v: v, p: prev ? p : null, d: (v !== null && p !== null && prev) ? Math.round((v - p) * 100) / 100 : null };
    })) + '</div>';

  var pv = function (title, fn) {
    var rows = pivot(list, fn);
    return '<div class="sheet"><div class="hd"><h2>' + title + '</h2></div>' + table('m_' + title, [
      { k: 'key', t: title.replace('לפי ', ''), f: function (r) { return '<b>' + esc(r.key) + '</b>'; } },
      { k: 'n', t: 'תצפיות', n: 1 }, { k: 'avg', t: 'ממוצע', n: 1, f: function (r) { return scHtml(r.avg); } },
      { k: 'low', t: 'נמוכים', n: 1, f: function (r) { return r.low || '—'; } }
    ], rows, { sort: { k: 'n', d: 'd' } }) + '</div>';
  };
  h += '<div class="cols c2"><div>' + pv('לפי רשות', function (o) { return o.ra; }) + '</div><div>' + pv('לפי מנה"ד', function (o) { return o.mn; }) + '</div></div>';

  h += '<div class="sheet"><div class="hd"><h2>כל התצפיות ב' + esc(monthLabel(key)) + '</h2><span class="note">' + list.length + '</span></div>' +
    table('mobs', [
      { k: 'd', t: 'תאריך', f: function (o) { return '<span class="num">' + fmtD(o.d) + '</span>'; } },
      { k: 'm', t: 'מש"קית', f: function (o) { return '<b>' + esc(o.m) + '</b>'; } },
      { k: 'ra', t: 'רשות' }, { k: 'ob', t: 'מתצפת' },
      { k: 's', t: 'ציון', n: 1, f: function (o) { return scHtml(o.s, { miss: o.sm }); } },
      { k: 'fb', t: 'משוב', f: function (o) { return esc(o.fb || '—'); } }
    ], list, { sort: { k: 'd', d: 'd' }, row: function (o) { return 'data-act="go" data-v="obs" data-r="' + o.r + '" tabindex="0"'; } }) + '</div>';
  return h;
}

/* ======================================================================
   מעקב שיפור: האם המש"קיות משתפרות מתצפית לתצפית
   ====================================================================== */
REP.follow = function () {
  var F = D.cfg.follow || [], cr = D.cfg.criteria;
  var withF = X.valid.filter(function (o) { return o.fo; });
  var h = '';
  // שינוי בציון בין תצפיות רצופות של אותה מש"קית — לא תלוי במילוי שדה המעקב
  var PS = pairStats(), pairs = PS.pairs, up = PS.up, dsum = PS.dsum, cd = PS.cd;
  h += '<div class="ledger" style="--n:4">' +
    '<div class="cell"><div class="k">זוגות תצפיות רצופות</div><div class="v">' + pairs + '</div><div class="f">אותה מש"קית, תצפית אחרי תצפית</div></div>' +
    '<div class="cell"><div class="k">הציון עלה</div><div class="v">' + (pairs ? Math.round(up / pairs * 100) + '<small>%</small>' : '—') + '</div><div class="f">מהזוגות</div></div>' +
    '<div class="cell"><div class="k">שינוי ממוצע</div><div class="v">' + (pairs ? sg(Math.round(dsum / pairs * 10) / 10) : '—') + '</div><div class="f">נקודות ציון בין תצפיות</div></div>' +
    '<div class="cell"><div class="k">תשובות "האם השתפרה"</div><div class="v">' + withF.length + '</div><div class="f">מהטופס</div></div></div>';

  h += '<div class="sheet"><div class="hd"><h2>באיזה קריטריון רואים הכי הרבה שיפור</h2><span class="note">שינוי ממוצע בין תצפיות רצופות, סולם 1 עד 5</span></div>' +
    table('fcrit', [
      { k: 'l', t: 'קריטריון', f: function (r) { return '<b>' + esc(r.l) + '</b>'; } },
      { k: 'n', t: 'זוגות', n: 1 },
      { k: 'd', t: 'שינוי ממוצע', n: 1, f: function (r) { return r.d === null ? '—' : sg(r.d); } },
      { k: 'u', t: '% שהשתפרו', n: 1, f: function (r) { return r.u === null ? '—' : pct(r.u); } }
    ], cr.map(function (c, k) { var x = cd[k]; return { l: c.label, n: x.n, d: x.n ? Math.round(x.sum / x.n * 100) / 100 : null, u: x.n ? x.up / x.n : null }; }),
    { sort: { k: 'd', d: 'd' } }) + '</div>';

  if (!withF.length) {
    return h + '<div class="sheet"><div class="empty"><b>עוד אין תשובות "האם השתפרה"</b>בכל תצפית על מש"קית שכבר נצפתה, הטופס שואל אם ניכר שיפור בנקודות מהתצפית הקודמת. התשובות יופיעו כאן.</div></div>';
  }
  var dist = function (g) { var o = {}; F.forEach(function (v) { o[v] = 0; }); g.forEach(function (x) { if (x.fo in o) o[x.fo]++; }); return o; };
  var cls = { 'השתפרה': 's5', 'השתפרה חלקית': 's3', 'לא השתפרה': 's1', 'לא רלוונטי': 's0' };
  var bar = function (g) {
    var d = dist(g), n = g.length;
    return '<div class="stack" role="img" aria-label="' + F.map(function (v) { return v + ' ' + Math.round(d[v] / n * 100) + '%'; }).join(', ') + '">' +
      F.map(function (v) { var w = d[v] / n * 100; return w ? '<i class="' + cls[v] + '" style="width:' + w.toFixed(1) + '%" title="' + esc(v) + ': ' + Math.round(w) + '%">' + (w >= 12 ? Math.round(w) + '%' : '') + '</i>' : ''; }).join('') + '</div>';
  };
  h += '<div class="sheet"><div class="hd"><h2>"האם השתפרה" — התשובות מהטופס</h2></div><div class="bd">' +
    '<div class="stack-legend">' + F.map(function (v) { return '<span><i class="' + cls[v] + '"></i>' + esc(v) + '</span>'; }).join('') + '</div>' +
    '<div class="stack-row"><span class="l"><b>כלל התוכנית</b></span>' + bar(withF) + '<span class="v">' + withF.length + '</span></div>';
  var byMn = {};
  withF.forEach(function (o) { var k = o.mn || 'ללא מנה"ד'; (byMn[k] = byMn[k] || []).push(o); });
  Object.keys(byMn).sort(function (a, b) { return byMn[b].length - byMn[a].length; }).forEach(function (k) {
    h += '<div class="stack-row"><span class="l">' + esc(k) + '</span>' + bar(byMn[k]) + '<span class="v">' + byMn[k].length + '</span></div>';
  });
  h += '</div></div>';
  var no = withF.filter(function (o) { return o.fo === 'לא השתפרה'; }).sort(function (a, b) { return a.d < b.d ? 1 : -1; });
  if (no.length) {
    h += '<div class="sheet"><div class="hd"><h2>לא השתפרו — כדאי לבדוק</h2><span class="note">' + no.length + '</span></div>' +
      table('fno', [
        { k: 'd', t: 'תאריך', f: function (o) { return '<span class="num">' + fmtD(o.d) + '</span>'; } },
        { k: 'm', t: 'מש"קית', f: function (o) { return '<b>' + esc(o.m) + '</b>'; } },
        { k: 'mn', t: 'מנה"ד' }, { k: 'ob', t: 'מתצפת' },
        { k: 's', t: 'ציון', n: 1, f: function (o) { return scHtml(o.s, { miss: o.sm }); } }
      ], no, { row: function (o) { return 'data-act="go" data-v="card" data-n="' + esc(o.m) + '" tabindex="0"'; } }) + '</div>';
  }
  return h;
};


/* שינוי בין תצפיות רצופות של אותה מש"קית (משמש בדוח ובמסך הבית) */
function pairStats(keep) {
  var cr = D.cfg.criteria, pairs = 0, up = 0, dsum = 0, cd = cr.map(function () { return { n: 0, sum: 0, up: 0 }; });
  Object.keys(X.byMash).forEach(function (n) {
    var l = X.byMash[n].filter(function (o) { return o.dn && o.d; }).slice().sort(function (a, b) { return a.d < b.d ? -1 : (a.d > b.d ? 1 : a.r - b.r); });
    for (var i = 1; i < l.length; i++) {
      var p = l[i - 1], c = l[i];
      if (keep && !keep(c)) continue;
      if (p.s !== null && c.s !== null) { pairs++; dsum += c.s - p.s; if (c.s > p.s) up++; }
      cr.forEach(function (x, k) {
        if (typeof p.c[k] === 'number' && typeof c.c[k] === 'number') { cd[k].n++; cd[k].sum += c.c[k] - p.c[k]; if (c.c[k] > p.c[k]) cd[k].up++; }
      });
    }
  });
  return { pairs: pairs, up: up, dsum: dsum, cd: cd };
}


/* ---------- 24: בתי ספר ---------- */
REP.sc = function () {
  var low = D.cfg.low;
  var rows = pivot(X.valid, function (o) { return o.sc ? { id: o.ra + '|' + norm(o.sc), t: o.sc, s: o.ra } : null; });
  rows.forEach(function (r) { r.weak = r.n >= 3 && r.avg !== null && r.avg < low; });
  var weak = rows.filter(function (r) { return r.weak; }).sort(function (a, b) { return a.avg - b.avg; });
  var h = '<div class="bar no-print"><span class="cnt">' + rows.length + ' בתי ספר · לחיצה על שורה פותחת את התצפיות שלו</span></div>';
  h += weak.length
    ? '<div class="callout warn"><div class="x"><b>' + weak.length + ' בתי ספר נמוכים בעקביות</b> — לפחות 3 תצפיות וממוצע מתחת ל-' + low + '. כדאי לבדוק אם הקושי הוא בבית הספר עצמו (כיתות, תשתית, צוות) ולא במש"קית.<ul class="reasons">' +
      weak.slice(0, 8).map(function (r) { return '<li>' + esc(r.key) + (r.sub ? ', ' + esc(r.sub) : '') + ' — ממוצע ' + f1(r.avg) + ' ב-' + r.n + ' תצפיות, ' + r.mash + ' מש"קיות</li>'; }).join('') + '</ul></div></div>'
    : '<div class="callout good"><div class="x"><b>אין בית ספר נמוך בעקביות</b><br>אף בית ספר עם 3 תצפיות ומעלה לא נמצא מתחת ל-' + low + '.</div></div>';
  h += '<div class="sheet">' + table('rsc', [
    { k: 'key', t: 'בית ספר', f: function (r) { return '<b>' + esc(r.key) + '</b>' + (r.weak ? ' <span class="chip red">נמוך בעקביות</span>' : ''); } },
    { k: 'sub', t: 'רשות' },
    { k: 'avg', t: 'ממוצע', n: 1, f: function (r) { return scHtml(r.avg); } },
    { k: 'n', t: 'תצפיות', n: 1 }, { k: 'mash', t: 'מש"קיות', n: 1 },
    { k: 'low', t: 'ציונים נמוכים', n: 1, f: function (r) { return r.low || '—'; } },
    { k: 'last', t: 'תצפית אחרונה', f: function (r) { return '<span class="num">' + fmtD(r.last) + '</span>'; } }
  ].concat(critCols()), rows, { sort: { k: 'n', d: 'd' },
    row: function (r) { return 'data-act="gsList" data-q="' + esc(r.key) + '" tabindex="0"'; } }) + '</div>';
  return h;
};

/* ---------- 23: מתגברות (כולל מתגברות נוספות באותה תצפית) ---------- */
function boostEntries(o) {
  var out = [];
  if (o.bo && o.bo !== D.cfg.noBoost && o.bf !== D.cfg.noBoostFn) out.push({ n: o.bo, f: o.bf });
  (o.bx || []).forEach(function (b) { if (b.n) out.push({ n: b.n, f: b.f }); });
  return out;
}
function hasBooster(o) { return boostEntries(o).length > 0; }
REP.boost = function () {
  var cfg = D.cfg, fns = (cfg.boostFn || []).filter(function (x) { return x !== cfg.noBoostFn; });
  var withB = X.valid.filter(hasBooster), without = X.valid.filter(function (o) { return !hasBooster(o); });
  if (!withB.length) return '<div class="sheet"><div class="empty"><b>אין תצפיות עם מתגברת</b>כשיוזנו תצפיות שהייתה בהן מש"קית מתגברת, יופיע כאן הדוח.</div></div>';
  var ent = [];
  withB.forEach(function (o) { boostEntries(o).forEach(function (b) { ent.push({ o: o, n: b.n, f: b.f }); }); });
  var aW = agg(withB), aN = agg(without), names = {};
  ent.forEach(function (e) { names[e.n] = 1; });
  var multi = withB.filter(function (o) { return boostEntries(o).length > 1; }).length;
  var cells = [
    '<div class="cell"><div class="k">תצפיות עם מתגברת</div><div class="v">' + withB.length + '</div><div class="f">' + pct(withB.length / X.valid.length) + ' מהתצפיות' + (multi ? ' · ' + multi + ' עם כמה מתגברות' : '') + '</div></div>',
    '<div class="cell"><div class="k">מתגברות שונות</div><div class="v">' + Object.keys(names).length + '</div><div class="f">' + ent.length + ' משובים למתגברות</div></div>',
    '<div class="cell"><div class="k">ממוצע שיעור עם מתגברת</div><div class="v">' + f1(aW.avg) + '</div><div class="f">' + (aN.avg !== null ? 'בלי מתגברת: ' + f1(aN.avg) : '&nbsp;') + '</div></div>'
  ];
  var dist = function (list) {
    var c = {}; fns.forEach(function (f) { c[f] = 0; });
    list.forEach(function (e) { if (c[e.f] !== undefined) c[e.f]++; });
    return c;
  };
  var all = dist(ent), tot = fns.reduce(function (s, f) { return s + all[f]; }, 0) || 1;
  var cls = ['s5', 's4', 's3', 's1'];
  var bar = '<div class="sheet"><div class="hd"><h2>איך תפקדו המתגברות</h2><span class="note">לפי דירוג המתצפת, לכל מתגברת בנפרד</span></div><div class="bd">' +
    '<div class="stack-legend">' + fns.map(function (f, i) { return '<span><i class="' + (cls[i] || 's0') + '"></i>' + esc(f) + ' (' + all[f] + ')</span>'; }).join('') + '</div>' +
    '<div class="stack big" role="img" aria-label="התפלגות תפקוד המתגברות">' + fns.map(function (f, i) {
      var p = all[f] / tot; return p ? '<i class="' + (cls[i] || 's0') + '" style="width:' + (p * 100).toFixed(1) + '%" data-tip="' + esc(all[f] + ' משובים|' + f) + '">' + (p >= 0.08 ? Math.round(p * 100) + '%' : '') + '</i>' : '';
    }).join('') + '</div></div></div>';
  var byName = Object.keys(names).map(function (n) {
    var l = ent.filter(function (e) { return e.n === n; }), d = dist(l), ras = {};
    l.forEach(function (e) { if (e.o.ra) ras[e.o.ra] = 1; });
    var a = agg(l.map(function (e) { return e.o; }));
    return { key: n, n: l.length, ras: Object.keys(ras).join(', '), d: d, avg: a.avg === null ? null : r1(a.avg),
      good: l.length ? (d[fns[0]] + (fns[1] ? d[fns[1]] : 0)) / l.length : null };
  });
  var fnCols = fns.map(function (f) { return { k: 'f_' + f, t: f, n: 1, v: function (r) { return r.d[f]; }, f: function (r) { return r.d[f] || '—'; } }; });
  var t1 = '<div class="sheet"><div class="hd"><h2>לפי מתגברת</h2></div>' + table('rboost', [
    { k: 'key', t: 'מתגברת', f: function (r) { return '<b>' + esc(r.key) + '</b>'; } },
    { k: 'ras', t: 'רשויות' }, { k: 'n', t: 'תצפיות', n: 1 },
    { k: 'good', t: '% ' + esc(fns.slice(0, 2).join('/')), n: 1, f: function (r) { return pct(r.good); } }
  ].concat(fnCols).concat([{ k: 'avg', t: 'ממוצע השיעור', n: 1, f: function (r) { return scHtml(r.avg); } }]), byName, { sort: { k: 'n', d: 'd' } }) + '</div>';
  var byRa = pivot(X.valid, function (o) { return o.ra; }).map(function (r) {
    var l = X.valid.filter(function (o) { return o.ra === r.key; }), b = l.filter(hasBooster);
    var e = []; b.forEach(function (o) { boostEntries(o).forEach(function (x) { e.push(x); }); });
    r.bn = b.length; r.bshare = l.length ? b.length / l.length : 0; r.d = dist(e); return r;
  }).filter(function (r) { return r.bn; });
  var t2 = '<div class="sheet"><div class="hd"><h2>לפי רשות</h2><span class="note">באיזה חלק מהשיעורים הייתה מתגברת</span></div>' + table('rboostRa', [
    { k: 'key', t: 'רשות', f: function (r) { return '<b>' + esc(r.key) + '</b>'; } },
    { k: 'n', t: 'תצפיות', n: 1 }, { k: 'bn', t: 'עם מתגברת', n: 1 },
    { k: 'bshare', t: '% עם מתגברת', n: 1, f: function (r) { return pct(r.bshare); } }
  ].concat(fnCols), byRa, { sort: { k: 'bshare', d: 'd' } }) + '</div>';
  return '<div class="ledger" style="--n:3">' + cells.join('') + '</div>' + bar + '<div class="pair">' + t1 + t2 + '</div>';
};

/* ---------- 28: מגמה לפי מחזור ---------- */
function cohortOf(o) { return o.mc || person(o.m).mc || ''; }
REP.cohort = function () {
  var cfg = D.cfg, mons = monthly(X.valid), keys = mons.map(function (m) { return m.key; });
  var rows = pivot(X.valid, function (o) { return cohortOf(o) || null; });
  if (!rows.length) return '<div class="sheet"><div class="empty"><b>אין נתוני מחזור</b>המחזור נלקח מהגיליון או מקובץ השיוך.</div></div>';
  rows.sort(function (a, b) { return a.key < b.key ? -1 : 1; });
  var series = rows.map(function (r) {
    var l = X.valid.filter(function (o) { return cohortOf(o) === r.key; });
    var by = {};
    l.forEach(function (o) { if (o.s === null || !o.d) return; var k = o.d.slice(0, 7); (by[k] || (by[k] = [])).push(o.s); });
    r.m = keys.map(function (k) { var v = by[k]; return v ? { y: Math.round(v.reduce(function (s, x) { return s + x; }, 0) / v.length * 10) / 10, n: v.length } : null; });
    var f = null, z = null; r.m.forEach(function (p) { if (p) { if (f === null) f = p.y; z = p.y; } });
    r.delta = f !== null && z !== null ? Math.round((z - f) * 10) / 10 : null;
    return r;
  });
  var minis = '<div class="sheet"><div class="hd"><h2>ממוצע חודשי לפי מחזור</h2><span class="note">האם כל מחזור משתפר לאורך הזמן</span></div><div class="bd"><div class="minis">' +
    series.map(function (r) {
      var pts = keys.map(function (k, i) { var p = r.m[i]; return { x: monthShort(k), y: p ? p.y : null, tip: p ? f1(p.y) + '|מחזור ' + r.key + '|' + monthLabel(k) + ' · ' + p.n + ' תצפיות' : '', go: goMon(k, ' data-mc="' + esc(r.key) + '"') }; });
      return '<div><h3>מחזור ' + esc(r.key) + '</h3><div class="muted">' + r.n + ' תצפיות · ממוצע ' + f1(r.avg) + (r.delta === null ? '' : ' · מתחילת התקופה ' + sg(r.delta)) + '</div>' +
        lineChart(pts, { thr: cfg.low, w: 330, h: 150, label: 'מגמת מחזור ' + r.key }) + '</div>';
    }).join('') + '</div></div></div>';
  var monCols = keys.slice(-6).map(function (k) {
    var i = keys.indexOf(k);
    return { k: 'm' + k, t: monthShort(k), n: 1, v: function (r) { return r.m[i] ? r.m[i].y : null; }, f: function (r) { return r.m[i] ? scHtml(r.m[i].y) : '—'; } };
  });
  var tbl = '<div class="sheet"><div class="hd"><h2>מחזור × חודש</h2><span class="note">ששת החודשים האחרונים</span></div>' + table('rcohort', [
    { k: 'key', t: 'מחזור', f: function (r) { return '<b>' + esc(r.key) + '</b>'; } },
    { k: 'n', t: 'תצפיות', n: 1 }, { k: 'mash', t: 'מש"קיות', n: 1 },
    { k: 'avg', t: 'ממוצע', n: 1, f: function (r) { return scHtml(r.avg); } },
    { k: 'delta', t: 'שינוי', n: 1, f: function (r) { return sg(r.delta); } }
  ].concat(monCols).concat(critCols()), series) + '</div>';
  return minis + tbl;
};

/* ---------- 22: השוואת שתי תקופות ---------- */
function cmpRange(from, to) { return X.valid.filter(function (o) { var k = o.d ? o.d.slice(0, 7) : ''; return k && k >= from && k <= to; }); }
REP.cmp = function () {
  var mons = monthly(X.valid).map(function (m) { return m.key; });
  if (!mons.length) return '<div class="sheet"><div class="empty">אין נתונים</div></div>';
  var last = mons[mons.length - 1], prev = mons.length > 1 ? mons[mons.length - 2] : last;
  var C = ST.rep.cmp || (ST.rep.cmp = { af: prev, at: prev, bf: last, bt: last });
  var opts = mons.slice().reverse().map(function (k) { return '<option value="' + k + '">' + esc(monthLabel(k)) + '</option>'; }).join('');
  var s = function (k, lab) { return '<select class="in" data-ch="cmpSel" data-k="' + k + '" aria-label="' + esc(lab) + '">' + opts.replace('value="' + C[k] + '"', 'value="' + C[k] + '" selected') + '</select>'; };
  var h = '<div class="bar no-print cmp-bar"><span class="cmp-l a">תקופה א</span>' + s('af', 'תקופה א מחודש') + '<span>עד</span>' + s('at', 'תקופה א עד חודש') +
    '<span class="cmp-l b">תקופה ב</span>' + s('bf', 'תקופה ב מחודש') + '<span>עד</span>' + s('bt', 'תקופה ב עד חודש') + '</div>';
  var lab = function (f, t) { return f === t ? monthLabel(f) : monthLabel(f) + ' – ' + monthLabel(t); };
  var A = cmpRange(C.af, C.at), B = cmpRange(C.bf, C.bt), a = agg(A), b = agg(B);
  h += '<p class="sub print-only">תקופה א: ' + esc(lab(C.af, C.at)) + ' · תקופה ב: ' + esc(lab(C.bf, C.bt)) + '</p>';
  if (!A.length || !B.length) return h + '<div class="sheet"><div class="empty">באחת התקופות אין תצפיות. בחר טווח אחר.</div></div>';
  var d = function (x, y, k) { return (x === null || y === null) ? null : Math.round((y - x) * k) / k; };
  var cell = function (t, x, y, fmt, k, inv) {
    var dd = d(x, y, k || 10);
    return '<div class="cell"><div class="k">' + t + '</div><div class="v">' + fmt(y) + '</div><div class="f' + (dd ? ((dd > 0) !== !!inv ? ' good' : ' bad') : '') + '">' + 'א: ' + fmt(x) + ' · ' + (fmt === pct && dd !== null ? '<span dir="ltr">' + (dd > 0 ? '+' : '') + Math.round(dd * 100) + '%</span>' : sg(dd)) + '</div></div>';
  };
  var id = function (x) { return x === null ? '—' : String(x); };
  h += '<div class="ledger" style="--n:5">' +
    cell('תצפיות', a.n, b.n, id, 1) + cell('מש"קיות שנצפו', a.mash, b.mash, id, 1) + cell('ממוצע ציונים', a.avg, b.avg, f1) +
    cell('% ציונים נמוכים', a.cnt ? a.low / a.cnt : null, b.cnt ? b.low / b.cnt : null, pct, 100, true) +
    cell('% משוב הועבר', a.n ? a.fb / a.n : null, b.n ? b.fb / b.n : null, pct, 100) + '</div>';
  h += '<div class="pair"><div class="sheet"><div class="hd"><h2>לפי קריטריון</h2><span class="note">א: ' + esc(lab(C.af, C.at)) + ' · ב: ' + esc(lab(C.bf, C.bt)) + '</span></div>' + table('cmpCr', [
    { k: 'l', t: 'קריטריון', f: function (r) { return '<b>' + esc(r.l) + '</b>'; } },
    { k: 'a', t: 'תקופה א', n: 1, f: function (r) { return crCell(r.a); } },
    { k: 'b', t: 'תקופה ב', n: 1, f: function (r) { return crCell(r.b); } },
    { k: 'd', t: 'שינוי', n: 1, f: function (r) { return sg(r.d); } }
  ], D.cfg.criteria.map(function (c, i) { return { l: c.label, a: a.ca[i], b: b.ca[i], d: d(a.ca[i], b.ca[i], 100) }; })) + '</div>';
  var keys = {};
  A.concat(B).forEach(function (o) { if (o.ra) keys[o.ra] = 1; });
  var ra = Object.keys(keys).map(function (k) {
    var x = agg(A.filter(function (o) { return o.ra === k; })), y = agg(B.filter(function (o) { return o.ra === k; }));
    return { k: k, an: x.n, bn: y.n, a: x.avg === null ? null : r1(x.avg), b: y.avg === null ? null : r1(y.avg), d: d(x.avg, y.avg, 10) };
  });
  h += '<div class="sheet"><div class="hd"><h2>לפי רשות</h2></div>' + table('cmpRa', [
    { k: 'k', t: 'רשות', f: function (r) { return '<b>' + esc(r.k) + '</b>'; } },
    { k: 'an', t: 'תצפיות א', n: 1 }, { k: 'a', t: 'ממוצע א', n: 1, f: function (r) { return scHtml(r.a); } },
    { k: 'bn', t: 'תצפיות ב', n: 1 }, { k: 'b', t: 'ממוצע ב', n: 1, f: function (r) { return scHtml(r.b); } },
    { k: 'd', t: 'שינוי', n: 1, f: function (r) { return sg(r.d); } }
  ], ra, { sort: { k: 'd', d: 'd' } }) + '</div></div>';
  return h;
};
CH.cmpSel = function (el) {
  var C = ST.rep.cmp; C[el.dataset.k] = el.value;
  if (C.af > C.at) { if (el.dataset.k === 'af') C.at = C.af; else C.af = C.at; }
  if (C.bf > C.bt) { if (el.dataset.k === 'bf') C.bt = C.bf; else C.bf = C.bt; }
  render();
};


/* ---------- במי לצפות (3.20) ----------
   ניקוד לכל מש"קית לפי מה שידוע עליה היום, וכל נקודה מגיעה עם סיבה כתובה.
   מי שנצפתה ממש לאחרונה לא מומלצת: קודם משוב וזמן ליישם, ואז תצפית חוזרת. */
/* עדיפות לפי הניקוד: צבע ומילה יחד, כדי שיהיה ברור גם בלי להבחין בצבעים */
var WHOP = [null, ['דחוף', 'red', 60, 'לתאם השבוע'], ['גבוהה', 'orange', 45, 'לתאם בקרוב'], ['בינונית', 'yellow', 20, 'לתכנן לחודש הקרוב'], ['רגילה', 'blue', 0, 'כשמתאפשר']];
function whoPri(pts) { return pts >= WHOP[1][2] ? 1 : pts >= WHOP[2][2] ? 2 : pts >= WHOP[3][2] ? 3 : 4; }
var WHO_REST = 14;   // ימים אחרי תצפית שבהם עוד מוקדם לחזור
/* הכללים שאלמוג קבע (3.31). הסף האדום של האתר (cfg.low, 70) לא קשור לכאן */
var WHO_LOW = 65, WHO_DROP = 15;   // ציון אחרון מתחת ל-65, או ירידה של יותר מ-15 נקודות
var WHO_NEW = ['יא'];   // מחזורים חדשים בתוכנית: חשוב לצפות, אבל לא הכי דחוף. כשנכנס מחזור חדש מעדכנים כאן
function cohortKey(n) { return String(person(n).mc || '').replace('מחזור', '').replace(/[^א-ת]/g, ''); }
function heNum(x) { return x.length > 1 ? x.slice(0, -1) + '"' + x.slice(-1) : x + "'"; }
function isNewCohort(n) { return WHO_NEW.indexOf(cohortKey(n)) !== -1; }
/* הנקודות לכל סיבה. גם החישוב וגם ההסבר במסך (whoGuide) נבנים מכאן */
var WHO_W = { never: 45, fresh: 35, raNone: 10, raLow: 8, low: 40, lowMax: 15, low2: 20, only: 8, drop: 40, dropMax: 15, stale: 12, staleMax: 10, goal: 8, noImp: 10 };
var WHOK = { never: ['טרם נצפתה', 'yellow'], low: ['ציון נמוך', 'red'], drop: ['ירידה בציון', 'orange'], stale: ['מזמן לא נצפתה', 'plain'], goal: ['חסרה ליעד', 'plain'] };
function whoNext() {
  if (X.who) return X.who;
  var cfg = D.cfg, W = { list: [], rest: [], by: {}, all: {} }, ra = {};
  Object.keys(WHOK).forEach(function (k) { W.by[k] = []; });
  // הרשות: כמה כבר נצפו בה, ומה הממוצע
  X.universe.forEach(function (n) { person(n).ra.forEach(function (r) { var b = ra[r] || (ra[r] = { n: 0, seen: 0 }); b.n++; if (X.ms[n].total) b.seen++; }); });
  pivot(X.valid, function (o) { return o.ra; }).forEach(function (r) { if (ra[r.key]) { ra[r.key].avg = r.avg; ra[r.key].cnt = r.n; } });
  X.universe.forEach(function (n) {
    var st = X.ms[n], p = person(n), parts = [], pts = 0, k = '', w = WHO_W;
    // כל סיבה נרשמת עם הנקודות שלה, ולכן סכום השורות שמוצגות הוא תמיד הניקוד
    var add = function (x, t, kind) { x = Math.round(x); pts += x; parts.push({ p: x, t: t }); if (kind && !k) k = kind; };
    if (!st.total) {
      var nw = isNewCohort(n);
      if (nw) add(w.fresh, 'חדשה בתוכנית (מחזור ' + heNum(cohortKey(n)) + '), טרם נצפתה', 'never');
      else add(w.never, 'טרם נצפתה, ואין עליה שום מידע', 'never');
      p.ra.some(function (r) {
        var b = ra[r];
        if (b.n > 1 && !b.seen) { add(w.raNone, 'אף מש"קית ב' + r + ' עוד לא נצפתה'); return true; }
        if (b.cnt >= 3 && b.avg !== null && b.avg < WHO_LOW) { add(w.raLow, 'הממוצע ב' + r + ' נמוך (' + f1(b.avg) + ')'); return true; }
        return false;
      });
      var top = WHOP[2][2] - 1;
      if (nw && pts > top) add(top - pts, 'חדשה בתוכנית נשארת בעדיפות בינונית');
    } else {
      var sc = st.list.filter(function (o) { return o.s !== null; }), l = sc[sc.length - 1], v = sc[sc.length - 2], gap = cfg.target - st.semN;
      var drop = l && v ? v.s - l.s : 0, low = l && l.s < WHO_LOW;
      // ציון נמוך וירידה חדה מאותה תצפית נספרים פעם אחת, לפי הגבוה. השני נשאר כתוב, עם 0
      var lowP = low ? w.low + Math.min(w.lowMax, (WHO_LOW - l.s) / 2) : 0, dropP = drop > WHO_DROP ? w.drop + Math.min(w.dropMax, (drop - WHO_DROP) / 2) : 0;
      if (low) {
        add(lowP >= dropP ? lowP : 0, 'הציון האחרון ' + f1(l.s) + ', מתחת ל-' + WHO_LOW + (lowP >= dropP ? '' : ' (נספר יחד עם הירידה)'), 'low');
        if (v && v.s < WHO_LOW) add(w.low2, 'גם התצפית שלפניה הייתה נמוכה (' + f1(v.s) + ')');
        else if (sc.length === 1) add(w.only, 'זו התצפית היחידה עליה, ואי אפשר לדעת אם זה מקרי');
      }
      if (dropP) add(dropP > lowP ? dropP : 0, 'ירידה של ' + r1(drop) + ' נקודות מהתצפית שלפניה' + (dropP > lowP ? '' : ' (נספר יחד עם הציון)'), 'drop');
      if (st.age > cfg.staleDays) add(w.stale + Math.min(w.staleMax, (st.age - cfg.staleDays) / 10), 'עברו ' + st.age + ' ימים מהתצפית האחרונה', 'stale');
      if (gap > 0) add(w.goal, (gap === 1 ? 'חסרה תצפית אחת' : 'חסרות ' + gap + ' תצפיות') + ' ליעד הסמסטר', 'goal');
      if (l && k) {
        if (l.fo === 'לא השתפרה') add(w.noImp, 'בתצפית האחרונה נכתב שלא השתפרה');
        var weak = cfg.criteria.filter(function (c, i) { return typeof l.c[i] === 'number' && l.c[i] <= 2; }).map(function (c) { return c.label; });
        if (weak.length) add(0, 'לבדוק במיוחד, ציון 2 ומטה: ' + weak.join(', '));
      }
    }
    var r = { n: n, k: k, pts: pts, pr: whoPri(pts), parts: parts, why: parts.map(function (x) { return x.t; }), st: st, ra: p.ra.join(' / ') || '—', mn: p.mn.join(' / ') || '—', mf: p.mf.join(' / ') || '—' };
    W.all[n] = r;
    if (!k) return;
    if (st.total && st.age <= WHO_REST) { r.wait = true; if (k === 'low' || k === 'drop') W.rest.push(r); return; }
    W.list.push(r); W.by[k].push(r);
  });
  var srt = function (a, b) { return b.pts - a.pts || a.n.localeCompare(b.n, 'he'); };
  W.list.sort(srt); W.rest.sort(srt); W.list.forEach(function (r, i) { r.i = i + 1; });
  return (X.who = W);
}
function whoChip(r) { return '<span class="chip ' + WHOP[r.pr][1] + '">' + WHOP[r.pr][0] + '</span>'; }
function whoPts(n) { return n === 1 ? 'נקודה אחת' : n + ' נקודות'; }
/* פירוט הניקוד: כל סיבה והנקודות שלה. total מוסיף שורת סיכום */
function whoWhy(r, total) {
  return '<span class="who-w">' + r.parts.map(function (x) { return '<span class="who-r1"><b class="num" dir="ltr">' + (x.p < 0 ? '−' + -x.p : x.p ? '+' + x.p : '0') + '</b><span>' + esc(x.t) + '</span></span>'; }).join('') +
    (total ? '<span class="who-r1 tot"><b class="num">' + r.pts + '</b><span>סך הכל</span></span>' : '') + '</span>';
}
function whoTxt(r) { return r.parts.map(function (x) { return x.t + (x.p ? ' (' + x.p + ')' : ''); }).join('. '); }
function whoHowBtn() { return '<button type="button" class="btn sm no-print" data-act="whoHow">' + ic('bulb') + 'איך נקבע הניקוד?</button>'; }
/* ההסבר בכרטיס המש"קית: לכל אחת, גם למי שלא ברשימה */
function whoCard(n) {
  var W = whoNext(), r = W.all[n]; if (!r) return '';
  var h = '', t, lv = WHOP[r.pr];
  if (!r.k) t = '<b>אין כרגע צורך בתצפית נוספת</b><p>לפי המחוון אין סיבה לחזור אליה עכשיו: ' + (r.st.lastScore === null ? '' : 'הציון האחרון הוא ' + f1(r.st.lastScore) + ', ') + 'אין ירידה חדה, והיא עומדת ביעד הסמסטר.</p>';
  else if (r.wait) t = '<b>עוד מוקדם לחזור אליה</b><p>נצפתה ' + esc(ago(r.st.last.d)) + '. ב-' + WHO_REST + ' הימים שאחרי תצפית היא לא ברשימה: קודם משוב וזמן ליישם. אלה הנקודות שנצברו בינתיים:</p>' + whoWhy(r, true);
  else {
    t = '<b>כדאי לצפות בה</b> ' + whoChip(r) + '<p>מקום ' + r.i + ' מתוך ' + W.list.length + ' ברשימת "את מי לצפות", עם ' + whoPts(r.pts) + '. ' + (r.pr === 1 ? 'מ-' + lv[2] + ' נקודות העדיפות דחופה: ' : 'בין ' + lv[2] + ' ל-' + (WHOP[r.pr - 1][2] - 1) + ' נקודות העדיפות ' + lv[0] + ': ') + lv[3] + '.</p>' + whoWhy(r, true);
  }
  return h + '<div class="callout who-x"><div class="x">' + t + '<div class="row-btns">' + whoHowBtn() + '</div></div></div>';
}
function whoGuide() {
  var w = WHO_W, c = D.cfg, nc = WHO_NEW.map(heNum).join(', ');
  var tb = function (cap, rows) { return '<h3>' + cap + '</h3><table class="who-tb"><thead><tr><th scope="col">סיבה</th><th scope="col">נקודות</th></tr></thead><tbody>' + rows.map(function (r) { return '<tr><td>' + esc(r[0]) + '</td><td class="num">' + esc(r[1]) + '</td></tr>'; }).join('') + '</tbody></table>'; };
  var to = function (a, b) { return a + ' עד ' + (a + b); };
  return '<p>הדוח עונה על שאלה אחת: <b>במי הכי כדאי לצפות עכשיו.</b> כל מש"קית מקבלת נקודות על כל סיבה שמתקיימת אצלה. הסכום הוא הניקוד שלה, והרשימה מסודרת מהגבוה לנמוך. ליד כל שם כתובות הסיבות והנקודות.</p>' +
    '<h3>מה אומר הניקוד</h3><ul class="who-lv">' + [1, 2, 3, 4].map(function (i) { return '<li class="pr' + i + '"><b>' + WHOP[i][0] + '</b><span>' + (i === 1 ? WHOP[i][2] + ' נקודות ומעלה' : i === 4 ? 'פחות מ-' + WHOP[3][2] : WHOP[i][2] + ' עד ' + (WHOP[i - 1][2] - 1)) + '</span><span>' + WHOP[i][3] + '</span></li>'; }).join('') + '</ul>' +
    tb('מי שטרם נצפתה', [['טרם נצפתה', w.never], ['טרם נצפתה, וחדשה בתוכנית (מחזור ' + nc + '). נשארת בעדיפות בינונית', w.fresh], ['אף מש"קית ברשות שלה עוד לא נצפתה', w.raNone], ['או: הממוצע ברשות מתחת ל-' + WHO_LOW + ' (מ-3 תצפיות ומעלה)', w.raLow]]) +
    tb('מי שכבר נצפתה', [['הציון האחרון מתחת ל-' + WHO_LOW + '. ככל שהוא נמוך יותר, יותר נקודות', to(w.low, w.lowMax)], ['גם התצפית שלפניה הייתה מתחת ל-' + WHO_LOW, w.low2], ['או: הציון הנמוך הוא מהתצפית היחידה עליה', w.only],
      ['ירידה של יותר מ-' + WHO_DROP + ' נקודות מהתצפית שלפניה', to(w.drop, w.dropMax)], ['ציון נמוך וירידה באותה תצפית', 'הגבוה מביניהם'], ['יותר מ-' + c.staleDays + ' ימים מהתצפית האחרונה', to(w.stale, w.staleMax)], ['חסרות תצפיות ליעד (' + c.target + ' בסמסטר)', w.goal]]) +
    tb('תוספת, רק למי שכבר יש לה סיבה', [['בתצפית האחרונה נכתב שלא השתפרה', w.noImp]]) +
    '<p>קריטריונים שקיבלו 2 ומטה כתובים כדי שתדעו מה לבדוק, בלי נקודות: הם כבר נספרו בתוך הציון.</p>' +
    '<h3>מי לא ברשימה</h3><ul><li>מי שנצפתה ב-' + WHO_REST + ' הימים האחרונים. קודם משוב וזמן ליישם. אם הציון שלה נמוך או ירד, היא מופיעה בסוף הדוח.</li><li>מי שאין אצלה אף סיבה.</li></ul>' +
    '<p>מסלול מדמ"ח ומסלול גשרים מקבלים אותו ניקוד. זו המלצה, וההחלטה שלך.</p>';
}
ACT.whoHow = function () {
  openDlg({ title: 'איך נקבע הניקוד', cls: 'big', html: '<div class="db who-gd" tabindex="0" role="region" aria-label="הסבר הניקוד">' + whoGuide() + '</div><div class="df"><button type="button" class="btn pri" data-act="dlgClose" data-focus>הבנתי</button></div>' });
};
REP.who = function () {
  if (!X.universe.length) return '<div class="sheet"><div class="empty"><b>אין מש"קיות להמלצה</b>ההמלצות נבנות מקובץ השיוך. בדוק את הסינון, או שאין מש"קיות באחריותך.</div></div>';
  var W = whoNext(), cfg = D.cfg, cnt = [0, 0, 0, 0, 0]; W.list.forEach(function (r) { cnt[r.pr]++; });
  var P = cnt[ST.rep.whoP] ? ST.rep.whoP : 0, L = P ? W.list.filter(function (r) { return r.pr === P; }) : W.list;
  var by = {}; Object.keys(WHOK).forEach(function (k) { by[k] = L.filter(function (r) { return r.k === k; }); });
  var cur = ST.rep.who || 'all'; if (cur !== 'all' && !by[cur].length) cur = 'all';
  if (!W.list.length && !W.rest.length) return '<div class="sheet"><div class="empty"><b>כולן נצפו ועומדות ביעד</b>אין כרגע מש"קית שדורשת תצפית.</div></div>';
  var go_ = function (r) { return 'data-act="go" data-v="card" data-n="' + esc(r.n) + '"'; }, h = '';
  h += '<div class="who-in"><p>כל מש"קית מקבלת נקודות על כל סיבה לצפות בה, ומי שצברה יותר מופיעה ראשונה. ליד כל שם כתוב על מה ניתנו הנקודות.</p>' + whoHowBtn() + '</div>';
  if (W.list.length) h += '<div class="who-p" role="group" aria-label="סינון לפי עדיפות">' + [1, 2, 3, 4].map(function (i) {
    return '<button type="button" class="who-pb pr' + i + (P === i ? ' on' : '') + '" data-act="whoP" data-val="' + i + '" aria-pressed="' + (P === i) + '"' + (cnt[i] ? '' : ' disabled') + '><b class="num">' + cnt[i] + '</b><span>עדיפות ' + (i === 1 ? 'דחופה' : WHOP[i][0]) + '</span><small>' + WHOP[i][3] + '</small></button>';
  }).join('') + '</div>';
  if (W.list.length) h += '<h2 class="sec-t">' + (P ? 'הראשונות בעדיפות ' + (P === 1 ? 'דחופה' : WHOP[P][0]) : 'להתחיל מהן') + '</h2><div class="who-g">' + L.slice(0, 6).map(function (r) {
    return '<button type="button" class="who-c pr' + r.pr + '" ' + go_(r) + '><span class="who-n num" aria-hidden="true">' + r.i + '</span><span class="who-t"><b>' + esc(r.n) + '</b><span class="who-m">' + esc(r.ra) + (r.mn === '—' ? '' : ', מנה"ד: ' + esc(r.mn)) + '</span>' + '<span class="who-m">' + whoChip(r) + ' ' + whoPts(r.pts) + '</span>' + whoWhy(r) + '</span></button>';
  }).join('') + '</div>';
  // ביקור אחד, כמה תצפיות
  var box = {}; L.forEach(function (r) { person(r.n).ra.forEach(function (a) { var b = box[a] || (box[a] = { a: a, n: 0, pts: 0 }); b.n++; b.pts += r.pts; }); });
  var trip = Object.keys(box).map(function (a) { return box[a]; }).filter(function (b) { return b.n > 1; }).sort(function (a, b) { return b.pts - a.pts; }).slice(0, 6);
  if (trip.length > 1) h += '<div class="sheet"><div class="hd"><h2>ביקור אחד, כמה תצפיות</h2><span class="note">הרשויות שבהן הכי הרבה מש"קיות מחכות לתצפית</span></div><div class="bd who-r">' + trip.map(function (b) {
    return '<button type="button" class="btn" data-act="whoRa" data-key="' + esc(b.a) + '">' + esc(b.a) + ' <b class="num">' + b.n + '</b></button>';
  }).join('') + '</div></div>';
  if (W.list.length) {
    var rows = cur === 'all' ? L : by[cur], lim = ST.rep.whoLim || 40;
    h += '<h2 class="sec-t">כל הרשימה, לפי סדר ההמלצה</h2><div class="bar no-print who-s">' + seg('whoK', cur, [['all', 'הכל (' + L.length + ')']].concat(Object.keys(WHOK).filter(function (k) { return by[k].length; }).map(function (k) { return [k, WHOK[k][0] + ' (' + by[k].length + ')']; }))) + '</div>';
    var cols = [
      { k: 'i', t: 'סדר', n: 1 }, { k: 'pr', t: 'עדיפות', v: function (r) { return r.pr; }, f: whoChip }, { k: 'pts', t: 'ניקוד', n: 1, f: function (r) { return '<b>' + r.pts + '</b>'; } }, { k: 'n', t: 'מש"קית', f: function (r) { return '<b>' + esc(r.n) + '</b>'; } },
      { k: 'k', t: 'סיבה עיקרית', v: function (r) { return WHOK[r.k][0]; }, f: function (r) { return esc(WHOK[r.k][0]); } }, { k: 'ra', t: 'רשות' }, { k: 'mn', t: 'מנה"ד' }, { k: 'mf', t: 'מפקדת' },
      { k: 's', t: 'ציון אחרון', n: 1, v: function (r) { return r.st.lastScore; }, f: function (r) { return r.st.last ? scHtml(r.st.lastScore) : '—'; } },
      { k: 'age', t: 'נצפתה לאחרונה', v: function (r) { return r.st.last ? r.st.age : 99999; }, f: function (r) { return r.st.last ? esc(ago(r.st.last.d)) : '<span class="muted">אף פעם</span>'; } },
      { k: 'why', t: 'למה כדאי', c: 'w', v: whoTxt, f: function (r) { return whoWhy(r); } }];
    if (!isWide()) tblSort('who', cols, rows);
    h += '<div class="sheet">' + (isWide() ? table('who', cols, rows, { limit: lim, moreAct: 'whoMore', row: function (r) { return go_(r) + ' data-pr="' + r.pr + '" tabindex="0"'; } })
      : '<div class="list">' + rows.slice(0, lim).map(function (r) {
        return '<button type="button" class="li who-li pr' + r.pr + '" ' + go_(r) + '><span class="t">' + r.i + '. ' + esc(r.n) + '</span><span class="e">' + whoChip(r) + '</span><span class="m"><span>' + esc(r.ra) + '</span><span>' + whoPts(r.pts) + '</span></span>' + whoWhy(r) + '</button>';
      }).join('') + '</div>' + (rows.length > lim ? '<div class="more"><button type="button" class="btn sm" data-act="whoMore">הצג עוד</button></div>' : '')) + '</div>';
  }
  if (W.rest.length) h += '<div class="sheet"><div class="hd"><h2>עוד מוקדם לחזור אליהן</h2><span class="note">נצפו ב-' + WHO_REST + ' הימים האחרונים. קודם משוב וזמן ליישם, ואז תצפית חוזרת</span></div><div class="list">' + W.rest.map(function (r) {
    return '<button type="button" class="li" ' + go_(r) + '><span class="t">' + esc(r.n) + '</span><span class="e">' + scHtml(r.st.lastScore) + '</span><span class="m"><span>' + esc(r.ra) + '</span><span>נצפתה ' + esc(ago(r.st.last.d)) + '</span><span>' + (r.st.last.fb === 'כן' ? 'המשוב הועבר' : 'המשוב עוד לא הועבר') + '</span></span></button>';
  }).join('') + '</div></div>';
  return h;
};
ACT.whoP = function (el) { var v = +el.dataset.val; ST.rep.whoP = ST.rep.whoP === v ? 0 : v; ST.rep.who = 'all'; ST.rep.whoLim = 0; render(); };
ACT.whoK = function (el) { ST.rep.who = el.dataset.val; ST.rep.whoLim = 0; render(); };
ACT.whoMore = function () { ST.rep.whoLim = (ST.rep.whoLim || 40) + 60; render(); };
ACT.whoRa = function (el) { var F = ST.flt['rep:who'] || (ST.flt['rep:who'] = {}); F.ra = [el.dataset.key]; fltSave(); ST.rep.who = 'all'; ST.rep.whoP = 0; render(); window.scrollTo(0, 0); };
