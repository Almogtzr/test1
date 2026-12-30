/* ==========================================================================
   מסכים: בית, רשימת תצפיות, תצפית בודדת
   ========================================================================== */
var DETAIL = {};
function isWide() { return window.innerWidth >= 820; }
function fpOf(o) { return (o.m || '') + '|' + (o.d || ''); }

function ph(title, lead, actions) {
  return '<div class="ph"><div class="ph-t"><h1>' + esc(title) + '</h1>' + (lead ? '<p class="lead">' + lead + '</p>' : '') + '</div>' +
    (actions ? '<div class="row-btns">' + actions + '</div>' : '') + '</div>';
}
function obsChips(o) {
  var h = '';
  if (!o.d) h += '<span class="chip red">חסר תאריך</span>';
  if (!o.dn) h += '<span class="chip yellow">לא הסתיימה</span>';
  else if (o.fb !== 'כן' && o.age !== undefined && o.age > D.cfg.feedbackDays) h += '<span class="chip ' + (o.age > 21 ? 'red' : 'orange') + '">משוב לא הועבר</span>';
  if (o.sm) h += '<span class="chip plain">חסר ציון</span>';
  return h;
}
function obsLi(o, hideName) {
  return '<button type="button" class="li" data-act="go" data-v="obs" data-r="' + o.r + '">' +
    '<span class="t">' + esc(hideName ? (fmtD(o.d) + (o.sc ? ' · ' + o.sc : '')) : (o.m || '(בלי שם)')) + '</span>' +
    '<span class="e">' + scHtml(o.s, { miss: o.sm }) + '</span>' +
    '<span class="m">' + (hideName ? '' : '<span>' + fmtD(o.d) + '</span>') +
    (o.sc && !hideName ? '<span>' + esc(o.sc) + (o.ra ? ', ' + esc(o.ra) : '') + '</span>' : '') +
    (o.ob ? '<span>' + esc(o.ob) + '</span>' : '') + obsChips(o) + '</span></button>';
}
function scopeLine() {
  var u = D.user;
  if (u.role === 'מנהל') return 'כל התצפיות בתוכנית.';
  if (u.role === 'צופה') return 'כל התצפיות בתוכנית, לצפייה בלבד.';
  if (u.role === 'משתמש') return 'כל התצפיות בתוכנית.';
  if (u.role === 'מתצפת') return 'מוצגות התצפיות שהזנת.';
  if (!X.universe.length) return 'התפקיד שלך הוא ' + esc(u.role) + ', אבל לא נמצאו מש"קיות תחת השם "' + esc(u.name || u.scope) + '" בטבלת השיוך. פנה למנהל המערכת.';
  return X.universe.length + ' מש"קיות באחריותך. מוצגות התצפיות עליהן ואלה שביצעת בעצמך.';
}

/* ---------- בית ---------- */
var DAYS = ['ראשון', 'שני', 'שלישי', 'רביעי', 'חמישי', 'שישי', 'שבת'];
function todayLine() {
  var d = toD(D.today);
  return 'יום ' + DAYS[d.getDay()] + ', ' + d.getDate() + ' ב' + MONTHS[d.getMonth()] + ' ' + d.getFullYear();
}
/* גשר ברוח הלוגו: קשת, מיתרים וכביש. מצויר פעם אחת בכניסה הראשונה */
var _heroIn = false;
function heroArt() {
  var h = '', y = function (x) { var t = (x - 600) / 560; return 26 + 214 * t * t; };
  for (var x = 80; x <= 1120; x += 40) h += '<path class="hb-c" d="M' + x + ' ' + y(x).toFixed(1) + 'V252"/>';
  return '<svg class="hero-art" viewBox="0 0 1200 300" preserveAspectRatio="none" aria-hidden="true"><path class="hb-w" d="M0 252H1200V300H0z"/>' + h +
    '<path class="hb-a" d="M40 240Q600 -188 1160 240"/><path class="hb-g" d="M40 240Q190 125 340 72"/><path class="hb-r" d="M0 252H1200"/></svg>';
}
function hero(first) {
  var intro = _heroIn ? '' : ' intro', todo = D.obs.length ? greetHtml() : ''; _heroIn = true;
  return '<section class="hero' + intro + '">' + heroArt() +
    '<div class="hero-t"><h1>ניטור תצפיות</h1>' +
    '<p class="hello">' + dayPart(new Date().getHours()) + (first ? ', <b>' + esc(first) + '</b>' : '') + '</p>' +
    (todo ? '<p class="todo">' + todo + '</p>' : '') +
    '<p class="lead">' + esc(todayLine()) + '<br>' + scopeLine() + '</p></div>' +
    (D.user.canWrite ? '<div class="hero-a"><button type="button" class="btn pri lg" data-act="newObs">' + ic('plus') + 'תצפית חדשה</button>' +
      '<button type="button" class="btn lg" data-act="go" data-v="list">' + ic('list') + 'כל התצפיות</button></div>' : '') +
    '</section>';
}
/* כרטיס פעולה: מספר גדול, מה הוא אומר, ולאן לוחצים */
function actCard(k, tone, icon, n, title, line, attrs) {
  return '<button type="button" class="act ' + tone + (n ? '' : ' zero') + '" data-k="' + k + '" ' + attrs + '>' +
    '<span class="ai">' + ic(icon) + '</span>' +
    '<span class="an">' + n + '</span>' +
    '<span class="at">' + esc(title) + '</span>' +
    '<span class="al">' + line + '</span>' +
    '<span class="ar" aria-hidden="true">' + ic('back') + '</span></button>';
}
VIEWS.home = function () {
  var cfg = D.cfg, nat = X.nat, h = '';
  var first = (D.user.name || (D.user.email ? D.user.email.split('@')[0] : '')).split(' ')[0];
  h += hero(first);
  h += healthNote();
  h += resumeCardHtml();
  h += appTipHtml();
  if (D.obs.length && isWide()) h += insightsHtml();

  if (!D.obs.length) {
    return h + '<div class="sheet"><div class="empty"><b>עוד אין כאן תצפיות</b>' +
      (D.user.canWrite ? 'התצפית הראשונה שתזין תופיע כאן, עם הציון והמגמה.<br><button type="button" class="btn pri" data-act="newObs">הזן תצפית ראשונה</button>'
        : 'כשיוזנו תצפיות הן יופיעו כאן.') + '</div></div>';
  }

  // מה דורש תשומת לב
  var crit = X.alerts.filter(function (a) { return a.sev === 1; });
  var dr = X.drafts;
  h += '<h2 class="sec-t">מה דורש תשומת לב</h2><div class="acts">' +
    actCard('crit', 'red', 'care', crit.length, 'קריטי לטיפול',
      crit.length ? esc(crit[0].m) + ': ' + esc(crit[0].title) : 'אין כרגע התראות קריטיות', 'data-act="careTab" data-t="alerts"') +
    actCard('reco', 'cyan', 'people', X.reco.length, 'את מי לצפות',
      X.reco.length ? 'ראשונה בתור: ' + esc(X.reco[0].n) : 'כולן נצפו לאחרונה', 'data-act="careTab" data-t="reco"') +
    actCard('drafts', 'yellow', 'list', dr.length, 'טיוטות שלא הסתיימו',
      dr.length ? 'עד הסיום דוח המשוב לא מופק' : 'כל התצפיות שלך הסתיימו',
      dr.length === 1 ? 'data-act="editObs" data-r="' + dr[0].r + '"' : 'data-act="listFilter" data-st="draft"') +
    '</div>';

  // מדדים
  var mon = monthly(X.valid), curM = mon.length ? mon[mon.length - 1] : null, prevM = mon.length > 1 ? mon[mon.length - 2] : null;
  var cells = [];
  cells.push('<div class="cell"><div class="k">תצפיות</div><div class="v">' + X.valid.length + '</div><div class="f">' + (curM ? curM.n : 0) + ' החודש</div></div>');
  var dlt = (curM && prevM && curM.avg !== null && prevM.avg !== null) ? r1(curM.avg - prevM.avg) : null;
  cells.push('<div class="cell"><div class="k">ממוצע ציונים</div><div class="v">' + f1(nat.avg) + '</div><div class="f' + (dlt === null ? '' : (dlt < 0 ? ' bad' : (dlt > 0 ? ' good' : ''))) + '">' +
    (dlt === null ? 'מתוך 100' : (sg(dlt) + ' לעומת החודש הקודם')) + '</div></div>');
  cells.push('<button type="button" class="cell" data-act="listFilter" data-st="low"><div class="k">ציונים מתחת ל-' + cfg.low + '</div><div class="v">' + nat.low + '</div><div class="f">' + (nat.cnt ? Math.round(nat.low / nat.cnt * 100) + '% מהתצפיות' : '&nbsp;') + '</div></button>');
  cells.push('<button type="button" class="cell" data-act="go" data-v="mash"><div class="k">מש"קיות שנצפו</div><div class="v">' + (X.universe.length ? X.seenUni : nat.mash) + '</div><div class="f">לרשימת המש"קיות</div></button>');
  var ledger = '<div class="ledger" style="--n:' + cells.length + '">' + cells.join('') + '</div>';

  // מגמה: גרף אחד, עם מעבר בין ממוצע לכמות
  var mode = ST.homeChart || 'avg';
  var chart = mode === 'avg'
    ? lineChart(mon.map(function (m) { return { x: monthShort(m.key), y: m.avg, tip: f1(m.avg) + '|' + monthLabel(m.key) + '|' + m.n + ' תצפיות', go: goMon(m.key) }; }), { thr: cfg.low, area: true, fill: true, label: 'ממוצע הציונים לפי חודש' })
    : colChart(mon.map(function (m) { return { x: monthShort(m.key), y: m.n, tip: m.n + ' תצפיות|' + monthLabel(m.key) + '|' + m.mash + ' מש"קיות', go: m.n ? goMon(m.key) : '' }; }), { label: 'מספר התצפיות בכל חודש', h: 200, fill: true });
  var left = '<div class="sheet trend"><div class="hd"><h2>מגמה לפי חודש</h2><span class="sp"></span>' +
    seg('homeChart', mode, [['avg', 'ממוצע ציונים'], ['n', 'מספר תצפיות']]) + '</div><div class="bd">' + chart + '</div></div>';
  // האזור האישי: מה שהמשתמש עצמו הזין
  var mine = X.valid.filter(isMine);
  var myFb = mine.filter(function (o) { return o.dn && o.fb !== 'כן'; });
  var right = '<div class="sheet mine"><div class="hd"><h2>התצפיות שלי</h2><span class="sp"></span>' +
    (mine.length ? '<button type="button" class="btn ghost sm" data-act="listFilter" data-st="mine">כל ' + mine.length + '</button>' : '') + '</div>' +
    '<div class="bd"><div class="my3">' +
    '<button type="button" class="my" data-act="listFilter" data-st="mine"><b>' + mine.length + '</b><span>הזנתי</span></button>' +
     '<button type="button" class="my' + (mine.some(function (o) { return !o.dn; }) ? ' warn' : '') + '" data-act="listFilter" data-st="mydraft"><b>' + mine.filter(function (o) { return !o.dn; }).length + '</b><span>טיוטות פתוחות</span></button>' +
    '<button type="button" class="my' + (myFb.length ? ' warn' : '') + '" data-act="listFilter" data-st="mynofb"><b>' + myFb.length + '</b><span>משוב לסמן</span></button>' +
    '</div></div>' +
    (mine.length ? '<div class="bd flush"><div class="list">' + mine.slice(0, 3).map(function (o) { return obsLi(o); }).join('') + '</div></div>'
      : '<div class="empty">עוד לא הזנת תצפיות.' + (D.user.canWrite ? '<br><button type="button" class="btn pri sm" data-act="newObs">תצפית ראשונה</button>' : '') + '</div>') +
    '</div>';
  var recent = '<div class="sheet recent"><div class="hd"><h2>תצפיות אחרונות</h2><span class="sp"></span><button type="button" class="btn ghost sm" data-act="go" data-v="list">לכל התצפיות</button></div>' +
    '<div class="bd flush"><div class="list">' + X.valid.slice(0, 6).map(function (o) { return obsLi(o); }).join('') + '</div></div></div>';
  if (isWide()) return h + ledger + '<div class="cols c21 home-top">' + left + right + recent + '</div>' + calHtml() + dashboard();
  // בטלפון: מה שדורש פעולה פתוח, וכל השאר נפתח בלחיצה
  var ins = insightsHtml(), nIns = (ins.match(/class="ins /g) || []).length;
  return h + right + '<h2 class="sec-t">עוד במסך הבית</h2><div class="folds">' +
    fold('ins', 'מה כדאי לדעת השבוע', nIns === 1 ? 'תובנה אחת' : nIns + ' תובנות', ins) +
    fold('num', 'המספרים', X.valid.length + ' תצפיות, ממוצע ' + f1(nat.avg), ledger) +
    fold('trend', 'מגמה לפי חודש', dlt === null ? 'ממוצע הציונים בכל חודש' : dlt === 0 ? 'ללא שינוי מהחודש הקודם' : (dlt > 0 ? 'עלייה' : 'ירידה') + ' של ' + Math.abs(dlt) + ' מהחודש הקודם', '<div class="cols c21">' + left + '</div>') +
    fold('recent', 'תצפיות אחרונות', 'האחרונה ' + (X.valid.length ? ago(X.valid[0].d) : ''), recent) +
    fold('cal', 'לוח התצפיות', 'כמה תצפיות בכל יום', calHtml()) +
    fold('dash', 'במבט רחב', 'חוזקות, רשויות, משוב ושיפור', dashboard()) + '</div>';
};

/* ---------- דשבורד: נקודות עניין לכולם ---------- */
function dashboard() {
  var cfg = D.cfg, cr = cfg.criteria, per = ST.dashP || 'all';
  var list = X.valid.filter(function (o) { return inPeriod(o, per); });
  var nat = agg(list);
  if (!list.length) {
    return '<div class="sec-row"><h2 class="sec-t">במבט רחב</h2>' + seg('dashP', per, PERIODS) + '</div>' +
      '<div class="sheet"><div class="empty">אין תצפיות בתקופה הזו.</div></div>';
  }
  var card = function (cls, title, body, more) {
    return '<div class="sheet dw ' + cls + '"><div class="hd"><h2>' + title + '</h2><span class="sp"></span>' + (more || '') + '</div><div class="bd">' + body + '</div></div>';
  };
  var link = function (act, label, attrs) { return '<button type="button" class="btn ghost sm" data-act="' + act + '" ' + (attrs || '') + '>' + label + '</button>'; };
  var w = [];

  // 1. חוזקות וחולשות
  var items = cr.map(function (c, i) { return { l: c.label, v: nat.ca[i], tip: f2(nat.ca[i]) + '|' + c.label + '|משקל ' + Math.round(c.weight * 100) + '%' }; })
    .filter(function (x) { return x.v !== null; }).sort(function (a, b) { return b.v - a.v; });
  if (items.length) {
    w.push(card('', 'חוזקות וחולשות', '<p class="dw-lead">החזק: <b>' + esc(items[0].l) + '</b> · הכי צריך חיזוק: <b>' + esc(items[items.length - 1].l) + '</b></p>' + hbars(items, 5),
      link('repTab', 'לפירוט', 'data-t="crit"')));
  }
  // 2. התפלגות ציונים
  w.push(card('', 'התפלגות הציונים', histogram(list, per), link('repTab', 'לדוח', 'data-t="nat"')));

  // 3. רשויות בולטות
  var ras = pivot(list, function (o) { return o.ra; }).filter(function (r) { return r.n >= 3 && r.avg !== null; }).sort(function (a, b) { return b.avg - a.avg; });
  if (ras.length >= 2) {
    var k = Math.min(3, Math.floor(ras.length / 2));
    var li = function (r) { return '<li><span>' + esc(r.key) + '</span>' + scHtml(r.avg) + '<small>' + r.n + ' תצפיות</small></li>'; };
    w.push(card('', 'רשויות בולטות', '<div class="dw-two"><div><h3>הגבוהות</h3><ol class="dw-rank">' + ras.slice(0, k).map(li).join('') + '</ol></div>' +
      '<div><h3>הנמוכות</h3><ol class="dw-rank">' + ras.slice(-k).reverse().map(li).join('') + '</ol></div></div>', link('repTab', 'לכל הרשויות', 'data-t="dim"')));
  }
  // 4. משוב בזמן
  var due = list.filter(function (o) { return o.dn && o.age !== undefined && o.age !== null && o.age > cfg.feedbackDays; });
  var done = due.filter(function (o) { return o.fb === 'כן'; }).length;
  if (due.length) {
    var pc = Math.round(done / due.length * 100);
    w.push(card('', 'משוב הועבר', '<div class="dw-big"><b>' + pc + '%</b><span>מהתצפיות שהסתיימו לפני יותר מ-' + cfg.feedbackDays + ' ימים</span></div>' +
      '<div class="meter" role="img" aria-label="' + pc + '% מהמשובים הועברו"><i style="width:' + pc + '%" class="' + (pc >= 80 ? 'ok' : pc >= 50 ? 'mid' : 'bad') + '"></i></div>' +
      '<p class="dw-foot">' + (due.length - done) + ' משובים עוד לא סומנו</p>', link('listFilter', 'לרשימה', 'data-st="nofb"')));
  }
  // 5. שיפור בין תצפיות
  var PS = pairStats(function (o) { return inPeriod(o, per); });
  if (PS.pairs) {
    var upc = Math.round(PS.up / PS.pairs * 100), best = null, bi = -1;
    PS.cd.forEach(function (x, i) { if (x.n && (best === null || x.sum / x.n > best)) { best = x.sum / x.n; bi = i; } });
    w.push(card('', 'האם המש"קיות משתפרות?', '<div class="dw-big"><b>' + upc + '%</b><span>מהתצפיות החוזרות — הציון עלה מהפעם הקודמת</span></div>' +
      '<div class="meter"><i style="width:' + upc + '%" class="' + (upc >= 50 ? 'ok' : 'mid') + '"></i></div>' +
      (bi >= 0 ? '<p class="dw-foot">השיפור הגדול ביותר: <b>' + esc(cr[bi].label) + '</b> (' + sg(Math.round(best * 100) / 100) + ')</p>' : ''), link('repTab', 'לדוח המעקב', 'data-t="follow"')));
  }
  // 6. פעילות החודש
  var mk = D.today.slice(0, 7), prevD = toD(mk + '-01'); prevD.setMonth(prevD.getMonth() - 1);
  var pk = isoOf(prevD).slice(0, 7);
  var cur = list.filter(function (o) { return o.d && o.d.slice(0, 7) === mk; }), prev = list.filter(function (o) { return o.d && o.d.slice(0, 7) === pk; });
  var obs = {};
  cur.forEach(function (o) { if (o.ob) obs[o.ob] = (obs[o.ob] || 0) + 1; });
  var top = Object.keys(obs).sort(function (a, b) { return obs[b] - obs[a]; }).slice(0, 3);
  w.push(card('', 'פעילות החודש', '<div class="dw-big"><b>' + cur.length + '</b><span>תצפיות ב' + esc(monthLabel(mk)) + (prev.length ? ' · ' + prev.length + ' בחודש הקודם' : '') + '</span></div>' +
    '<p class="dw-foot">' + Object.keys(obs).length + ' מתצפתים פעילים' + (top.length ? '. הכי פעילים: ' + top.map(function (n) { return esc(n) + ' (' + obs[n] + ')'; }).join(', ') : '') + '</p>',
    link('repMonthGo', 'לפירוט החודש', 'data-k="' + mk + '"')));

  return '<div class="sec-row"><h2 class="sec-t">במבט רחב</h2>' + seg('dashP', per, PERIODS) + '</div><div class="dash">' + w.join('') + '</div>';
}
ACT.repTab = function (el) { ST.tab.rep = el.dataset.t; go('rep'); };
ACT.dashP = function (el) { ST.dashP = el.dataset.val; render(); };
ACT.repMonthGo = function (el) { ST.tab.rep = 'month'; ST.rep.month = el.dataset.k; go('rep'); };
ACT.homeChart = function (el) { ST.homeChart = el.dataset.val; render(); };
function alertLi(a) {
  return '<button type="button" class="li" data-act="go" ' + (a.o.r ? 'data-v="obs" data-r="' + a.o.r + '"' : 'data-v="card" data-n="' + esc(a.m) + '"') + '>' +
    '<span class="t">' + esc(a.m) + '</span><span class="e"><span class="chip ' + (a.sev === 1 ? 'red' : 'orange') + '">' + (a.sev === 1 ? 'קריטי' : 'לטיפול') + '</span></span>' +
    '<span class="m"><span>' + esc(a.title) + '</span>' + (a.info ? '<span>' + esc(a.info) + '</span>' : '') + '</span></button>';
}
function recoLi(st) {
  var p = person(st.n);
  return '<button type="button" class="li" data-act="go" data-v="card" data-n="' + esc(st.n) + '">' +
    '<span class="t">' + esc(st.n) + '</span><span class="e"><span class="chip ' + st.reco.cls + '">' + st.reco.label + '</span></span>' +
    '<span class="m"><span>' + esc(p.ra.join(' / ') || '—') + '</span><span>' + (st.last ? 'נצפתה ' + ago(st.last.d) : 'טרם נצפתה') + '</span></span></button>';
}
ACT.newObs = function () { go('form', {}); };
ACT.editObs = function (el) { go('form', { r: el.dataset.r }); };
ACT.listFilter = function (el) {
  ST.list = { q: '', ra: '', pl: '', sh: '', st: el.dataset.st || '', when: '', ob: '', limit: 50 };
  go('list');
};
ACT.mashFilter = function (el) {
  ST.mash = { q: '', ra: '', who: el.dataset.who || '', st: el.dataset.st || '', limit: 60 };
  go('mash');
};
ACT.careTab = function (el) { ST.tab.care = el.dataset.t; go('care'); };

/* ---------- רשימת תצפיות ---------- */
function listRows() {
  var F = ST.list, q = norm(F.q).toLowerCase(), cfg = D.cfg;
  var monthStart = D.today.slice(0, 8) + '01';
  var rows = X.valid.concat(X.broken);
  return rows.filter(function (o) {
    if (q && norm([o.m, o.sc, o.ra, o.ob, o.mf, o.mn, o.le].join(' ')).toLowerCase().indexOf(q) === -1) return false;
    if (F.ra && o.ra !== F.ra) return false;
    if (F.pl && o.pl !== F.pl) return false;
    if (F.sh && o.sh !== F.sh) return false;
    if (F.ob && o.ob !== F.ob) return false;
    if (F.st === 'draft' && o.dn) return false;
    if (F.st === 'low' && !(o.s !== null && o.s < cfg.low)) return false;
    if (F.st === 'nofb' && (o.fb === 'כן')) return false;
    if (F.st === 'madmach' && !isMadmach(o)) return false;
    if (F.st === 'mine' && !isMine(o)) return false;
    if (F.st === 'noscore' && o.s !== null) return false;
    if (F.st === 'mydraft' && (o.dn || !isMine(o))) return false;
    if (F.st === 'mynofb' && (!o.dn || o.fb === 'כן' || !isMine(o))) return false;
    if (F.when === 'm' && !(o.d && o.d >= monthStart)) return false;
    if (F.x && !xMatch(o, F.x)) return false;
    if (F.when === '90' && !(o.d && daysAgo(o.d) <= 90)) return false;
    if (F.when === '30' && !(o.d && daysAgo(o.d) <= 30)) return false;
    if (F.when === 'sem' && semOf(o.d) !== X.sem) return false;
    return true;
  });
}
function sel(ch, cur, first, opts) {
  return '<select class="in" data-ch="' + ch + '" aria-label="' + esc(first) + '"><option value="">' + esc(first) + '</option>' +
    opts.map(function (x) { var v = Array.isArray(x) ? x[0] : x, t = Array.isArray(x) ? x[1] : x; return '<option value="' + esc(v) + '"' + (v === cur ? ' selected' : '') + '>' + esc(t) + '</option>'; }).join('') + '</select>';
}
var LIST_ST = [['draft', 'לא הסתיימו'], ['low', 'ציון נמוך'], ['nofb', 'משוב לא הועבר'], ['noscore', 'בלי ציון'], ['madmach', 'מדמ"ח'], ['mine', 'שאני ביצעתי'], ['mydraft', 'הטיוטות שלי'], ['mynofb', 'משוב לסמן (שלי)']];
function LIST_WHEN() { return [['m', 'החודש'], ['30', '30 הימים האחרונים'], ['90', '3 החודשים האחרונים'], ['sem', X.sem]]; }
VIEWS.list = function () {
  var F = ST.list, rows = listRows();
  var all = X.valid.concat(X.broken);
  var h = ph('תצפיות', '');
  var search = '<input class="in grow" type="search" data-inp="listQ" value="' + esc(F.q) + '" placeholder="חיפוש: מש&quot;קית, בית ספר, רשות, מתצפת" aria-label="חיפוש">';
  var selects = sel('listRa', F.ra, 'כל הרשויות', heSort(uniq(all.map(function (o) { return o.ra; })))) +
    sel('listSh', F.sh, 'כל השיפטים', heSort(uniq(all.map(function (o) { return o.sh; })))) +
    sel('listSt', F.st, 'כל המצבים', LIST_ST) +
    sel('listWhen', F.when, 'כל התקופה', LIST_WHEN());
  var clear = (F.q || F.ra || F.pl || F.sh || F.st || F.when || F.ob || F.x) ? '<button type="button" class="btn ghost sm" data-act="listClear">נקה סינון</button>' : '';
  var cnt = '<span class="cnt">' + rows.length + (rows.length === all.length ? '' : ' מתוך ' + all.length) + '</span>';
  if (isWide()) {
    h += '<div class="bar no-print">' + search + selects + clear + cnt + '</div>';
  } else {
    // בנייד: חיפוש אחד, והסינונים נפתחים בלחיצה
    var nf = [F.ra, F.sh, F.st, F.when, F.pl, F.ob, F.x].filter(function (x) { return x; }).length;
    h += '<div class="bar no-print">' + search +
      '<button type="button" class="btn' + (nf ? ' on' : '') + '" data-act="listFx" aria-expanded="' + (F.fx ? 'true' : 'false') + '">סינון' + (nf ? ' · ' + nf : '') + '</button>' + cnt + '</div>';
    if (F.fx) h += '<div class="bar fx no-print">' + selects + (clear ? '<div>' + clear + '</div>' : '') + '</div>';
  }

  if (all.length) h += listQuick();
  if (!rows.length) {
    return h + '<div class="sheet"><div class="empty"><b>אין תצפיות שמתאימות לסינון</b>נסה להרחיב את החיפוש.' +
      '<br><button type="button" class="btn" data-act="listClear">נקה סינון</button></div></div>';
  }
  var cols = [
      { k: 'd', t: 'תאריך', f: function (o) { return '<span class="num">' + fmtD(o.d) + '</span>'; } },
      { k: 'm', t: 'מש"קית', main: 1, f: function (o) { return '<b>' + esc(o.m || '(בלי שם)') + '</b>'; } },
      { k: 'ra', t: 'רשות' }, { k: 'sc', t: 'בית ספר' }, { k: 'sh', t: 'שיפט' }, { k: 'ob', t: 'מתצפת' },
      { k: 's', t: 'ציון', n: 1, f: function (o) { return scHtml(o.s, { miss: o.sm }); } },
      { k: 'fb', t: 'מצב', f: function (o) { return obsChips(o) || (o.fb === 'כן' ? '<span class="chip green">משוב הועבר</span>' : ''); }, v: function (o) { return (o.dn ? '1' : '0') + (o.fb || ''); } }
    ];
  if (isWide()) {
    h += '<div class="sheet">' + table('list', cols, rows, { limit: F.limit, row: function (o) { return 'data-act="go" data-v="obs" data-r="' + o.r + '" tabindex="0"'; }, moreAct: 'listMore' }) + '</div>';
  } else {
    tblSort('list', cols, rows);
    h += '<div class="sheet"><div class="list">' + rows.slice(0, F.limit).map(function (o) { return obsLi(o); }).join('') + '</div>' +
      (rows.length > F.limit ? '<div class="more"><button type="button" class="btn sm" data-act="listMore">הצג עוד</button></div>' : '') + '</div>';
  }
  return h;
};
ACT.listFx = function () { ST.list.fx = !ST.list.fx; render(); };
INP.listQ = function (el) { ST.list.q = el.value; ST.list.limit = 50; render(); var i = $('[data-inp=listQ]'); if (i) { i.focus(); i.setSelectionRange(i.value.length, i.value.length); } };
CH.listRa = function (el) { ST.list.ra = el.value; ST.list.limit = 50; render(); };
CH.listSh = function (el) { ST.list.sh = el.value; ST.list.limit = 50; render(); };
CH.listSt = function (el) { ST.list.st = el.value; ST.list.limit = 50; render(); };
CH.listWhen = function (el) { ST.list.when = el.value; ST.list.limit = 50; render(); };
ACT.listClear = function () { ST.list = { q: '', ra: '', pl: '', sh: '', st: '', when: '', ob: '', limit: 50 }; render(); };
ACT.listMore = function () { ST.list.limit += 60; render(); };

/* ---------- תצפית בודדת ---------- */
function loadDetail(r) {
  var o = X.byRow[r];
  if (!o || DETAIL[r] || DETAIL['_' + r]) return;
  DETAIL['_' + r] = true;
  call('apiObservation', Number(r), fpOf(o)).then(function (full) {
    delete DETAIL['_' + r];
    DETAIL[r] = full.x;
    if ((ST.view === 'obs' || ST.view === 'talk') && String(ST.p.r) === String(r)) render();
    else if (ST.view === 'form' && FORM) prevUpd(r);
  }).catch(function (e) {
    delete DETAIL['_' + r];
    DETAIL[r] = { err: cleanErr(e), details: [] };
    if (ST.view === 'obs' && String(ST.p.r) === String(r)) render();
    else if (ST.view === 'form' && FORM) prevUpd(r);
  });
}
/* הטקסטים של תצפית, לקריאה: בדף התצפית ובחלונית "התצפית הקודמת" שבטופס */
function obsParts(o, x) {
  return [['נקודות לשימור', x.keep], ['נקודות לשיפור', x.improve], ['יעדים שסוכמו עם המש"קית', x.goals], ['התייחסות אישית', x.personal], ['הערות על המתגברת' + (o.bo && (x.boosts || []).length ? ' (' + o.bo + ')' : ''), x.boostNote]]
    .concat((x.boosts || []).filter(function (b) { return b.note; }).map(function (b) { return ['הערות על ' + b.n, b.note]; }))
    .filter(function (p) { return p[1] && p[1] !== '-'; });
}
function quotesRead(x) {
  return x && (x.quotes || []).length ? '<div class="txt-b"><h3>ציטוטים מהשיעור</h3><ul class="quotes">' + x.quotes.map(function (q) {
    return '<li' + (q.s ? ' class="share"' : '') + '>„' + esc(q.t) + '“' + (q.s ? ' <span class="chip green">להפצה</span>' : '') + '</li>';
  }).join('') + '</ul></div>' : '';
}
VIEWS.obs = function () {
  var o = X.byRow[ST.p.r], cfg = D.cfg;
  if (!o) return '<button type="button" class="back no-print" data-act="go" data-v="list">' + ic('back') + 'לכל התצפיות</button>' +
    '<div class="sheet"><div class="empty"><b>התצפית לא נמצאה</b>ייתכן שנמחקה, או שאינה בתחום ההרשאה שלך.</div></div>';
  var x = DETAIL[o.r];
  if (!x) loadDetail(o.r);

  var h = '<button type="button" class="back no-print" data-act="go" data-v="list">' + ic('back') + 'לכל התצפיות</button>';
  h += '<div class="print-only" style="font-size:12px;margin-bottom:6px">ניטור תצפיות · משוב תצפית · הופק ' + fmtD(D.today) + '</div>';
  if (ST.done === o.r) h += doneHtml(o);
  h += obsHero(o) + '<div class="row-btns o-acts no-print">' + obsBtns(o) + '</div>';

  if (!o.e && D.user.canWrite && !D.user.isAdmin) {
    h += '<p class="sub no-print own-note">את התצפית הזו יכול לערוך רק מי שהזין אותה, או מנהל המערכת.</p>';
  }
  if (!o.dn) {
    h += '<div class="callout warn no-print"><div class="x"><b>התצפית לא הסתיימה</b><br>דוח המשוב יופק רק אחרי שהיא תסומן כהסתיימה.' +
      (o.e ? '<div class="row-btns"><button type="button" class="btn sm" data-act="editObs" data-r="' + o.r + '">המשך מילוי</button></div>' : '') + '</div></div>';
  } else if (o.fb !== 'כן') {
    var late = o.age !== undefined && o.age > cfg.feedbackDays;
    var can = o.e || (D.user.canWrite && !D.user.seesAll);
    h += '<div class="callout ' + (late ? (o.age > 21 ? 'bad' : 'warn') : '') + ' no-print"><div class="x"><b>' + (late ? 'המשוב לא הועבר כבר ' + o.age + ' ימים' : 'המשוב עוד לא סומן כהועבר') + '</b>' +
      (o.fb ? '<br>מצב נוכחי: ' + esc(o.fb) : '') +
      (can ? '<div class="row-btns"><button type="button" class="btn sm pri" data-act="fbSet" data-r="' + o.r + '" data-val="כן">' + ic('check') + 'המשוב הועבר</button>' +
        (o.fb !== 'בהמשך' ? '<button type="button" class="btn sm" data-act="fbSet" data-r="' + o.r + '" data-val="בהמשך">יועבר בהמשך</button>' : '') + '</div>' : '') + '</div></div>';
  }

  var pv = prevOf(o), scoreBox = '<div class="sheet"><div class="hd"><h2>ציון בכל קריטריון</h2>' + (pv ? '<span class="note">הקו בפס: הציון בפעם הקודמת</span>' : '') + '</div><div class="bd">';
  cfg.criteria.forEach(function (c, i) { scoreBox += critRow(o, c, i, x && x.details ? x.details[i] : '', pv); });
  scoreBox += '</div></div>';

  var kv = [['רשות', o.ra], ['בית ספר', o.sc], ['כיתה', o.k], ['שיפט', o.sh], ['שיעור', o.le],
    ['מתצפת', o.ob + (o.ro ? ' (' + o.ro + ')' : '')], ['מנה"ד', o.mn], ['מפקדת', o.mf], ['פלוגה', o.pl], ['מחוז', o.mz], ['מחזור', o.mc],
    ['מתגברת', o.bo && o.bo !== cfg.noBoost ? o.bo + (o.bf ? ' — ' + o.bf : '') : 'אין']].concat((o.bx || []).map(function (b, i) { return ['מתגברת ' + (i + 2), b.n + (b.f ? ' — ' + b.f : '')]; }));
  if (D.user.isAdmin && o.by) kv.push(['הוזן באתר על ידי', o.by]);
  if (D.user.isAdmin) kv.push(['שורה בגיליון', o.r]);
  var meta = '<div class="sheet"><div class="hd"><h2>פרטי השיעור</h2></div><div class="bd"><dl class="kv">' +
    kv.filter(function (p) { return p[1]; }).map(function (p) { return '<dt>' + esc(p[0]) + '</dt><dd>' + esc(p[1]) + '</dd>'; }).join('') + '</dl></div></div>';

  var texts = '<div class="sheet"><div class="hd"><h2>משוב מילולי</h2></div><div class="bd">';
  if (!x) texts += skel('text');
  else if (x.err) texts += '<div class="empty">' + esc(x.err) + '</div>';
  else {
    var parts = obsParts(o, x);
    texts += parts.length ? parts.map(function (p) {
        var star = p[0] === 'נקודות לשימור' && D.user.canWrite ? '<button type="button" class="btn ghost sm no-print" data-act="bestNew" data-r="' + o.r + '">' + ic('plus') + 'הוסף לשיטות המוצלחות</button>' : '';
        return '<div class="txt-b"><h3 class="lbl-row">' + esc(p[0]) + star + '</h3><div class="txt">' + esc(p[1]) + '</div></div>';
      }).join('')
      : '<div class="muted">לא נכתב משוב מילולי.</div>';
  }
  texts += quotesRead(x);
  texts += '</div></div>';

  var follow = '';
  if (o.fo || (x && x.followNote)) {
    follow = '<div class="sheet follow"><div class="hd"><h2>מעקב מהתצפית הקודמת</h2><span class="sp"></span>' +
      (o.fo ? '<span class="chip ' + followCls(o.fo) + '">' + esc(o.fo) + '</span>' : '') + '</div>' +
      (x && x.followNote ? '<div class="bd"><div class="txt">' + esc(x.followNote) + '</div></div>' : '<div class="bd"></div>') + '</div>';
  }
  if (o.fd) kv.push(['שיחת משוב', fmtD(o.fd)]);
  h += '<div class="cols tri"><div class="tri-a">' + follow + scoreBox + '</div><div class="tri-b">' + texts + '</div><div class="tri-c">' + meta + '</div></div>';
  return h;
};
function followCls(v) { return { 'השתפרה': 'green', 'השתפרה חלקית': 'yellow', 'לא השתפרה': 'red' }[v] || 'plain'; }
ACT.print = function () { try { window.print(); } catch (e) { toast('ההדפסה לא נתמכת בדפדפן הזה.', 'err'); } };
ACT.fbSet = function (el) {
  var o = X.byRow[el.dataset.r]; if (!o) return;
  el.disabled = true;
  call('apiSetFeedback', o.r, fpOf(o), el.dataset.val).then(function (res) {
    o.fb = res.fb; if (res.fd) o.fd = res.fd; delete DETAIL[o.r]; recompute(); render(); toast('עודכן: ' + res.fb);
  }).catch(function (e) { el.disabled = false; fail(e); });
};
ACT.delObs = function (el) {
  var o = X.byRow[el.dataset.r]; if (!o) return;
  confirmBox({ title: 'מחיקת תצפית', text: 'למחוק את התצפית על ' + o.m + ' מתאריך ' + fmtD(o.d) + '?\nאפשר יהיה לשחזר אותה מסל המחזור (טיפול ← סל מחזור).', ok: 'מחק תצפית', danger: true })
    .then(function (yes) {
      if (!yes) return;
      call('apiDelete', o.r, fpOf(o)).then(function () {
        D.obs = D.obs.filter(function (x) { return x.r !== o.r; });
        delete DETAIL[o.r];
        ST.trash = null; recompute(); go('list'); toast('התצפית נמחקה');
      }).catch(fail);
    });
};


/* ---------- המשוב למש"קית, מהתיבה של מי שצפה ----------
   השרת לא שולח: מייל שלו יוצא תמיד מהכתובת של בעל המערכת. כאן נפתח מייל חדש
   בתיבה של המשתמש. טקסט קצר מגיע כבר בפנים; ארוך מדי לקישור — מועתק, ומדביקים. */
var FBD = null;
ACT.sendFb = function (el) {
  var o = X.byRow[el.dataset.r]; if (!o) return;
  el.disabled = true;
  call('apiFbDraft', o.r, fpOf(o)).then(function (k) { el.disabled = false; FBD = { o: o, k: k }; sendFbDlg(); })
    .catch(function (e) { el.disabled = false; fail(e); });
};
function isPhone() { return /Android|iPhone|iPad|iPod/i.test(navigator.userAgent); }
/* הקישור לפתיחת מייל חדש. full = הטקסט כבר בפנים */
function fbLink(kind, to, k) {
  var e = encodeURIComponent, me = D.user.email || '', url, max;
  var body = e(k.text.replace(/\r?\n/g, '\r\n'));
  if (kind === 'gmail') {
    url = 'https://mail.google.com/mail/?view=cm&fs=1&authuser=' + e(me) + '&to=' + e(to) + '&su=' + e(k.subject); max = 7000;
  } else if (kind === 'outlook') {
    url = (/@(outlook|hotmail|live|msn)\./i.test(me) ? 'https://outlook.live.com/mail/0' : 'https://outlook.office.com/mail') +
      '/deeplink/compose?to=' + e(to) + '&subject=' + e(k.subject); max = 1900;
  } else {
    url = 'mailto:' + e(to).replace(/%40/g, '@') + '?subject=' + e(k.subject); max = isPhone() ? 12000 : 1900;
  }
  var full = url.length + body.length + 6 <= max;
  return { url: full ? url + '&body=' + body : url, full: full };
}
function sendFbDlg() {
  var o = FBD.o, k = FBD.k, last = lsGet('nitur_mailapp');
  var opts = isPhone() ? [['app', 'send', 'אפליקציית המייל בטלפון']]
    : [['gmail', 'send', 'Gmail'], ['outlook', 'send', 'Outlook בדפדפן'], ['app', 'send', 'תוכנת המייל במחשב']];
  opts.sort(function (a, b) { return (b[0] === last) - (a[0] === last); });
  openDlg({
    title: 'שליחת המשוב למש"קית',
    html: '<div class="db"><p class="sub" style="margin-bottom:12px">המשוב נשלח מהמייל שלך. נפתח מייל חדש אל ' + esc(o.m) + ', ואת לחיצת "שלח" עושים שם.</p>' +
      '<div class="fld"><label for="sfTo">המייל של ' + esc(o.m) + '</label><input id="sfTo" class="in" type="email" dir="ltr" value="' + esc(k.to) + '" placeholder="name@example.com"></div>' +
      '<p class="sub" style="margin-top:14px">איפה המייל שלך?</p></div>' +
      '<div class="opts">' + opts.map(function (x) {
        return '<a class="opt ico" href="#" target="' + (x[0] === 'app' ? '_top' : '_blank') + '" rel="noopener" data-act="fbOpen" data-k="' + x[0] + '">' + ic(x[1]) + '<span class="x"><b>' + x[2] + '</b><span>' +
          (fbLink(x[0], k.to || 'name@example.com', k).full ? 'המשוב יהיה כבר בתוך המייל' : 'המשוב מועתק, ומדביקים אותו בגוף המייל') + '</span></span></a>';
      }).join('') +
      '<button type="button" class="opt ico" data-act="fbOpen" data-k="copy">' + ic('copy') + '<span class="x"><b>רק להעתיק את המשוב</b><span>כדי להדביק במקום אחר</span></span></button></div>' +
      '<div class="df"><button type="button" class="btn" data-act="dlgClose">ביטול</button></div>'
  });
  if (!k.to) setTimeout(function () { var i = $('#sfTo'); if (i) i.focus(); }, 0);
}
ACT.fbOpen = function (el, ev) {
  var o = FBD.o, k = FBD.k, kind = el.dataset.k, to = (($('#sfTo') || {}).value || '').trim().toLowerCase(), full = false;
  if (kind !== 'copy') {
    if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(to)) { ev.preventDefault(); toast('כתובת המייל לא תקינה.', 'err'); $('#sfTo').focus(); return; }
    var l = fbLink(kind, to, k);
    el.href = l.url; full = l.full;                       // הדפדפן פותח את הקישור אחרי הלחיצה הזו
    lsSet('nitur_mailapp', kind);
    call('apiFbOpened', o.r, fpOf(o), to).catch(function () {});   // רק זיכרון של הכתובת. לא מעכב את המייל
  }
  var next = function (copied) { setTimeout(function () { fbStep2(kind, to, full, copied); }, 0); };
  if (full) next(true); else cpWrite(k, function () { next(true); }, function () { next(false); });
};
function fbStep2(kind, to, full, copied) {
  var o = FBD.o, k = FBD.k, li = [], paste = isPhone() ? 'לחיצה ארוכה בגוף המייל, ואז "הדבק"' : 'לחץ בגוף המייל, ואז Ctrl+V';
  if (kind !== 'copy') li.push('נפתח מייל חדש אל <bdi dir="ltr">' + esc(to) + '</bdi>. אם נפתח חשבון אחר, החלף אותו בשורה "מאת".');
  if (!full) li.push(copied ? (kind === 'copy' ? 'המשוב הועתק. ' : 'המשוב כבר הועתק. ') + paste + '.' : 'הדפדפן חסם את ההעתקה. סמן את הטקסט למטה, העתק והדבק אותו במייל.');
  if (kind !== 'copy') li.push('לחץ "שלח" במייל.');
  openDlg({
    title: kind === 'copy' ? 'המשוב מוכן להדבקה' : 'עכשיו שולחים מהמייל',
    html: '<div class="db"><ol class="fb-steps">' + li.map(function (t) { return '<li>' + t + '</li>'; }).join('') + '</ol>' +
      (full || copied ? '' : '<textarea id="cpTxt" class="in" rows="9" readonly aria-label="הטקסט להעתקה">' + esc(k.text) + '</textarea>') + '</div>' +
      '<div class="df">' + (o.fb !== 'כן' ? '<button type="button" class="btn pri" data-act="fbSent">שלחתי, סמן שהמשוב הועבר</button><button type="button" class="btn" data-act="dlgClose">עוד לא שלחתי</button>'
        : '<button type="button" class="btn pri" data-act="dlgClose">סיום</button>') +
      (full ? '' : '<button type="button" class="btn ghost" data-act="fbCopy">' + ic('copy') + 'העתק שוב</button>') + '</div>'
  });
}
ACT.fbCopy = function () { cpWrite(FBD.k, function () { toast('המשוב הועתק'); }, function () { toast('הדפדפן חסם את ההעתקה.', 'err'); }); };
ACT.fbSent = function (el) {
  var o = FBD.o;
  el.disabled = true;
  call('apiSetFeedback', o.r, fpOf(o), 'כן').then(function (res) {
    o.fb = res.fb; if (res.fd) o.fd = res.fd;
    closeDlg(null); delete DETAIL[o.r]; recompute(); render();
    toast('סומן שהמשוב הועבר');
  }).catch(function (e) { el.disabled = false; fail(e); });
};


/* הוספה לספריית השיטות המוצלחות מתוך תצפית */
ACT.bestNew = function (el) {
  var o = X.byRow[el.dataset.r], x = DETAIL[el.dataset.r]; if (!o || !x) return;
  var best = null, bi = -1;
  o.c.forEach(function (v, i) { if (typeof v === 'number' && (best === null || v > best)) { best = v; bi = i; } });
  openDlg({
    title: 'הוספה לשיטות המוצלחות',
    html: '<div class="db"><p class="sub" style="margin-bottom:10px">ערוך כך שיישאר רק התיאור של מה שעבד — כדי שמש"קיות אחרות יוכלו ללמוד ממנו.</p>' +
      '<div class="fld"><label for="bnT">השיטה</label><textarea id="bnT" class="in" rows="4">' + esc(x.keep) + '</textarea></div>' +
      '<div class="fld"><label for="bnC">קריטריון</label><select id="bnC" class="in"><option value="">כללי</option>' +
      D.cfg.criteria.map(function (c, i) { return '<option' + (i === bi ? ' selected' : '') + '>' + esc(c.label) + '</option>'; }).join('') + '</select></div></div>' +
      '<div class="df"><button type="button" class="btn pri" data-act="bestSave" data-r="' + o.r + '">הוסף לספרייה</button><button type="button" class="btn" data-act="dlgClose">ביטול</button></div>'
  });
};
ACT.bestSave = function (el) {
  var o = X.byRow[el.dataset.r]; if (!o) return;
  el.disabled = true;
  call('apiBestAdd', o.r, fpOf(o), $('#bnT').value, $('#bnC').value).then(function (l) {
    ST.best = { list: l }; closeDlg(null); toast('נוסף לספריית השיטות המוצלחות');
  }).catch(function (e) { el.disabled = false; fail(e); });
};


/* ---------- תבנית לשיחת משוב ----------
   מבנה קבוע לשיחה עם המש"קית, בנוי מהתצפית עצמה: מה עבד, מוקד אחד לשיפור,
   מה קרה עם היעדים הקודמים, ויעדים חדשים שנשמרים לתצפית הבאה. */
VIEWS.talk = function () {
  var o = X.byRow[ST.p.r], cfg = D.cfg, cr = cfg.criteria;
  var back = '<button type="button" class="back no-print" data-act="go" data-v="obs" data-r="' + (o ? o.r : '') + '">' + ic('back') + 'חזרה לתצפית</button>';
  if (!o) return back + '<div class="sheet"><div class="empty">התצפית לא נמצאה.</div></div>';
  var x = DETAIL[o.r];
  if (!x) { loadDetail(o.r); return back + '<div class="sheet">' + skel('text') + '</div>'; }
  if (x.err) return back + '<div class="sheet"><div class="empty">' + esc(x.err) + '</div></div>';
  var t = function (v) { return v && v !== '-' ? String(v) : ''; };
  var idx = cr.map(function (c, i) { return i; }).filter(function (i) { return typeof o.c[i] === 'number'; });
  var hi = idx.slice().sort(function (a, b) { return o.c[b] - o.c[a]; }).slice(0, 2);
  var lo = idx.slice().sort(function (a, b) { return o.c[a] - o.c[b]; }).filter(function (i) { return hi.indexOf(i) === -1; }).slice(0, 2);
  var critLi = function (i) {
    return '<li><b>' + esc(cr[i].label) + '</b> — ' + o.c[i] + ' מתוך 5' + (t(x.details && x.details[i]) ? '<div class="tk-q">"' + esc(t(x.details[i])) + '"</div>' : '') + '</li>';
  };
  var step = function (n, title, min, body) {
    return '<section class="sheet tk-s"><div class="hd"><span class="tk-n">' + n + '</span><h2>' + title + '</h2><span class="note">' + min + '</span></div><div class="bd">' + body + '</div></section>';
  };
  var prev = X.byMash[o.m] ? X.byMash[o.m].filter(function (p) { return p.dn && p.d && p.d < o.d && p.r !== o.r; }).slice(-1)[0] : null;
  var h = back + '<div class="ph"><div class="ph-t"><h1>הכנה לשיחת משוב</h1><p class="lead">' + esc(o.m) + ' · תצפית מ-' + fmtD(o.d) + (o.ob ? ' · ' + esc(o.ob) : '') + ' · ציון ' + f1(o.s) + '</p></div>' +
    '<span class="sp"></span><button type="button" class="btn no-print" data-act="print">' + ic('print') + 'הדפסה</button></div>';
  h += '<div class="callout no-print"><div class="x">שיחה של 15–20 דקות, עדיף עד שבוע מהתצפית. מוקד אחד לשיפור עדיף על רשימה ארוכה. המש"קית מדברת יותר ממך.</div></div>';
  h += '<div class="tk-grid">';
  h += step(1, 'פתיחה', '2 דקות', '<ul class="tk-l"><li>"איך הרגשת בשיעור? מה לדעתך הלך טוב?"</li><li>"היה רגע שהיית רוצה לעשות אחרת?"</li></ul>');
  h += step(2, 'מה עבד', '4 דקות', (hi.length ? '<ul class="tk-l">' + hi.map(critLi).join('') + '</ul>' : '') +
    (t(x.keep) ? '<div class="txt-b"><h3>נקודות לשימור</h3><div class="txt">' + esc(t(x.keep)) + '</div></div>' : '') +
    '<p class="tk-tip">לתת דוגמה ספציפית מהשיעור — לא רק "היה טוב".</p>');
  h += step(3, 'מוקד לשיפור', '6 דקות', (lo.length ? '<ul class="tk-l">' + lo.map(critLi).join('') + '</ul>' : '') +
    (t(x.improve) ? '<div class="txt-b"><h3>נקודות לשיפור</h3><div class="txt">' + esc(t(x.improve)) + '</div></div>' : '') +
    (lo.length && (cr[lo[0]].bank || []).length ? '<div class="txt-b"><h3>רעיונות מבנק ההמלצות — ' + esc(cr[lo[0]].label) + '</h3><ul class="tk-l">' + cr[lo[0]].bank.slice(0, 3).map(function (b) { return '<li>' + esc(b) + '</li>'; }).join('') + '</ul></div>' : '') +
    '<p class="tk-tip">לשאול לפני שמציעים: "מה לדעתך יכול לעזור כאן?"</p>');
  var fo = (o.fo ? '<p><span class="chip ' + followCls(o.fo) + '">' + esc(o.fo) + '</span></p>' : '') + (t(x.followNote) ? '<div class="txt">' + esc(t(x.followNote)) + '</div>' : '');
  h += step(4, 'מה קרה עם היעדים הקודמים', '3 דקות', fo || (prev ? '<p class="muted">בתצפית הזו לא סומן מעקב. אפשר לפתוח את <button type="button" class="linkish" data-act="go" data-v="obs" data-r="' + prev.r + '">התצפית הקודמת מ-' + fmtD(prev.d) + '</button>.</p>' : '<p class="muted">זו התצפית הראשונה עליה — אין יעדים קודמים.</p>'));
  var can = !!o.e;   // רק מי שהזין (או מנהל) שומר יעדים
  h += step(5, 'סיכום ויעדים', '3 דקות',
    '<p class="sub">1–2 יעדים ממוקדים ומדידים, בניסוח של המש"קית. הם יוצגו בתצפית הבאה עליה.</p>' +
    '<textarea id="tkGoals" class="in" rows="4" aria-label="יעדים שסוכמו"' + (can ? '' : ' disabled') + ' placeholder="למשל: לפתוח כל שיעור במטרה כתובה על הלוח">' + esc(t(x.goals)) + '</textarea>' +
    '<div class="print-only tk-lines"></div>' +
    (can ? '<div class="row-btns no-print">' + (o.fb !== 'כן' ? '<label class="chk"><input type="checkbox" id="tkMark" checked> השיחה התקיימה — לסמן שהמשוב הועבר</label>' : '') +
      '<button type="button" class="btn pri" data-act="talkSave" data-r="' + o.r + '">' + ic('check') + 'שמור</button></div>' : ''));
  h += step(6, 'סגירה', '1 דקה', '<ul class="tk-l"><li>"מה את לוקחת מהשיחה?"</li><li>לקבוע מתי התצפית הבאה ומה נבדוק בה.</li></ul>');
  return h + '</div>';
};
ACT.talkSave = function (el) {
  var o = X.byRow[el.dataset.r]; if (!o) return;
  var goals = ($('#tkGoals') || {}).value || '', mark = !!($('#tkMark') && $('#tkMark').checked);
  el.disabled = true;
  call('apiSaveTalk', o.r, fpOf(o), goals, mark).then(function (res) {
    if (DETAIL[o.r]) DETAIL[o.r].goals = res.goals;
    if (res.fb) o.fb = res.fb; if (res.fd) o.fd = res.fd;
    recompute(); go('obs', { r: o.r });
    toast(mark ? 'היעדים נשמרו והמשוב סומן כהועבר' : 'היעדים נשמרו');
  }).catch(function (e) { el.disabled = false; fail(e); });
};


/* ---------- 3 תובנות השבוע ----------
   משפטים פשוטים במקום טבלאות: מה דורש פעולה, מה השתנה, ומה הולך טוב.
   נבחרות עד 3, אחת מכל סוג אם אפשר, לפי עוצמה. כל תובנה מקשרת לפירוט. */
function insights() {
  var cr = D.cfg.criteria, low = D.cfg.low, v = X.valid.filter(function (o) { return o.dn && o.d; });
  var age = function (o) { return daysAgo(o.d); };
  var out = [];
  // א. ציון נמוך בלי תצפית חוזרת
  var lastBy = {};
  v.forEach(function (o) { if (!lastBy[o.m] || o.d > lastBy[o.m].d) lastBy[o.m] = o; });
  var lowNoFu = Object.keys(lastBy).map(function (m) { return lastBy[m]; })
    .filter(function (o) { return !person(o.m).gone && o.s !== null && o.s < low && age(o) >= 14 && age(o) <= 75; });
  if (lowNoFu.length) out.push({ kind: 'act', w: 3 + lowNoFu.length, icon: 'care',
    t: lowNoFu.length === 1 ? lowNoFu[0].m + ' קיבלה ציון נמוך (' + f1(lowNoFu[0].s) + ') לפני ' + age(lowNoFu[0]) + ' ימים, ועדיין לא נצפתה שוב.'
      : lowNoFu.length + ' מש"קיות קיבלו ציון נמוך לפני יותר משבועיים, ועדיין לא נצפו שוב.',
    a: 'data-act="careTab" data-t="reco"', l: 'למי לצפות' });
  // ב. משובים שמחכים
  var late = v.filter(function (o) { return o.fb !== 'כן' && age(o) > D.cfg.feedbackDays; });
  if (late.length >= 3) out.push({ kind: 'act', w: 2 + late.length / 3, icon: 'talk',
    t: late.length + ' משובים עוד לא סומנו כהועברו, יותר מ-' + D.cfg.feedbackDays + ' ימים אחרי התצפית.',
    a: 'data-act="careTab" data-t="alerts"', l: 'לרשימה' });
  // ג+ד. שינוי בקריטריון: 30 הימים האחרונים מול 30 שלפניהם — כללי ולפי רשות
  var A = v.filter(function (o) { return age(o) < 30; }), B = v.filter(function (o) { return age(o) >= 30 && age(o) < 60; });
  var avgC = function (l, i) { var x = l.map(function (o) { return o.c[i]; }).filter(function (y) { return typeof y === 'number'; }); return x.length ? { v: x.reduce(function (a, b) { return a + b; }, 0) / x.length, n: x.length } : null; };
  var moves = [];
  cr.forEach(function (c, i) {
    var a = avgC(A, i), b = avgC(B, i);
    if (a && b && a.n >= 5 && b.n >= 5) moves.push({ where: '', i: i, a: a.v, b: b.v, d: a.v - b.v });
    var ras = {};
    A.concat(B).forEach(function (o) { if (o.ra) ras[o.ra] = 1; });
    Object.keys(ras).forEach(function (ra) {
      var x = avgC(A.filter(function (o) { return o.ra === ra; }), i), y = avgC(B.filter(function (o) { return o.ra === ra; }), i);
      if (x && y && x.n >= 3 && y.n >= 3) moves.push({ where: ra, i: i, a: x.v, b: y.v, d: x.v - y.v });
    });
  });
  var r2 = function (x) { return (Math.round(x * 10) / 10).toFixed(1); };
  var say = function (m, up) {
    return (m.where ? 'ב' + m.where + ', ' : 'בכל התוכנית, ') + 'הממוצע ב"' + cr[m.i].label + '" ' + (up ? 'עלה' : 'ירד') + ' מ-' + r2(m.b) + ' ל-' + r2(m.a) + ' בחודש האחרון.';
  };
  var down = moves.filter(function (m) { return m.d <= (m.where ? -0.5 : -0.2); }).sort(function (a, b) { return a.d - b.d; })[0];
  if (down) out.push({ kind: 'trend', w: 2 + Math.abs(down.d) * 4, icon: 'dn', t: say(down, false), a: 'data-act="repTab" data-t="crit"', l: 'לדוח הקריטריונים' });
  var up = moves.filter(function (m) { return m.d >= (m.where ? 0.5 : 0.2); }).sort(function (a, b) { return b.d - a.d; })[0];
  if (up) out.push({ kind: 'good', w: 1.5 + up.d * 3, icon: 'up', t: say(up, true), a: 'data-act="repTab" data-t="crit"', l: 'לפירוט' });
  // ה. מי השתפרה הכי הרבה
  var best = null;
  Object.keys(X.byMash).forEach(function (m) {
    var l = X.byMash[m].filter(function (o) { return o.dn && o.s !== null; });
    if (l.length < 2) return;
    var a = l[l.length - 1], b = l[l.length - 2];
    if (age(a) < 30 && a.s - b.s >= 10 && (!best || a.s - b.s > best.d)) best = { m: m, d: a.s - b.s, a: a.s, b: b.s };
  });
  if (best) out.push({ kind: 'good', w: 1 + best.d / 10, icon: 'up', t: best.m + ' השתפרה ב-' + Math.round(best.d) + ' נקודות מהתצפית הקודמת (' + f1(best.b) + ' ← ' + f1(best.a) + ').', a: 'data-act="go" data-v="card" data-n="' + esc(best.m) + '"', l: 'לכרטיס' });
  // בחירה: עד 3, קודם אחת מכל סוג, אחר כך לפי עוצמה
  out.sort(function (a, b) { return b.w - a.w; });
  var pick = [], kinds = {};
  out.forEach(function (x) { if (!kinds[x.kind] && pick.length < 3) { pick.push(x); kinds[x.kind] = 1; } });
  out.forEach(function (x) { if (pick.indexOf(x) === -1 && pick.length < 3) pick.push(x); });
  return pick;
}
function insightsHtml() {
  var l = insights();
  if (!l.length) return '';
  return '<div class="sheet insights"><div class="hd"><h2>מה כדאי לדעת השבוע</h2><span class="note">מחושב אוטומטית מהתצפיות</span></div><ul class="ins-l">' +
    l.map(function (x) {
      return '<li class="ins k-' + x.kind + '"><span class="ins-i" aria-hidden="true">' + ic(x.icon) + '</span><span class="ins-t">' + esc(x.t) + '</span>' +
        '<button type="button" class="btn ghost sm" ' + x.a + '>' + esc(x.l) + '</button></li>';
    }).join('') + '</ul></div>';
}
