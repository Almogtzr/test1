/* ==========================================================================
   מסך הטיפול: התראות, המלצות, סיכון, בקרת נתונים, יומן שינויים
   ========================================================================== */
VIEWS.care = function () {
  var crit = X.alerts.filter(function (a) { return a.sev === 1; }).length, q = quality();
  var T = [['alerts', 'התראות', crit || ''], ['reco', 'את מי לצפות'], ['risk', 'בסיכון'], ['quality', 'בקרת נתונים', q.total || '']];
  if (D.user.isAdmin) T.push(['log', 'יומן שינויים'], ['trash', 'סל מחזור']);
  if (!T.some(function (t) { return t[0] === ST.tab.care; })) ST.tab.care = 'alerts';
  return ph('טיפול', 'מה דורש פעולה עכשיו, לפי סדר דחיפות.') + tabs('care', T) + CARE[ST.tab.care]();
};
var CARE = {}, TOP5 = 5;
ACT.alAll = function () { ST.alAll = !ST.alAll; render(); };

CARE.alerts = function () {
  var all = X.alerts, top = all.length > TOP5 && !ST.alAll, rows = top ? all.slice(0, TOP5) : all;
  var head = all.length > TOP5 ? '<div class="bar no-print"><h2 class="sec-t" style="margin:0">' + (top ? 'חמש הדחופות ביותר' : 'כל ההתראות') + '</h2><button type="button" class="btn sm" data-act="alAll">' + (top ? 'הצג את כל ' + all.length : 'רק חמש הדחופות') + '</button></div>' : '';
  if (!rows.length) return '<div class="sheet"><div class="empty"><b>אין התראות פתוחות</b>אין ציונים נמוכים ברצף, וכל המשובים הועברו בזמן.</div></div>';
  var note = '<p class="sub" style="max-width:75ch">קריטי = ציון מתחת ל-' + D.cfg.low + ' בשתי תצפיות רצופות, או משוב שלא הועבר יותר משלושה שבועות. לטיפול = משוב שלא הועבר יותר מ-' + D.cfg.feedbackDays + ' ימים. מש"קית חדשה בקובץ השיוך: לטיפול אחרי שבוע בלי תצפית, קריטי אחרי 3 שבועות. מחזור ' + WHO_NEW.map(heNum).join(', ') + ' נשאר בלטיפול.</p>';
  if (!isWide()) return head + '<div class="sheet"><div class="list">' + rows.map(alertLi).join('') + '</div></div>' + note;
  return head + '<div class="sheet">' + table('alerts', [
    { k: 'sev', t: 'דחיפות', f: function (a) { return '<span class="chip ' + (a.sev === 1 ? 'red' : 'orange') + '">' + (a.sev === 1 ? 'קריטי' : 'לטיפול') + '</span>'; } },
    { k: 'title', t: 'מה קרה' },
    { k: 'm', t: 'מש"קית', f: function (a) { return '<b>' + esc(a.m) + '</b>'; } },
    { k: 'ra', t: 'רשות', v: function (a) { return a.o.ra; }, f: function (a) { return esc(a.o.ra || '—'); } },
    { k: 'ob', t: 'מתצפת', v: function (a) { return a.o.ob; }, f: function (a) { return esc(a.o.ob || '—'); } },
    { k: 'd', t: 'תאריך התצפית', v: function (a) { return a.o.d; }, f: function (a) { return '<span class="num">' + fmtD(a.o.d) + '</span>'; } },
    { k: 'info', t: 'פרטים', f: function (a) { return (a.kind === 'low2' || a.kind === 'new') ? esc(a.info) : scHtml(a.o.s); }, v: function (a) { return a.o.s; } },
    { k: 'todo', t: 'מה לעשות', f: function (a) {
      var can = a.kind === 'fb' && (a.o.e || (D.user.canWrite && !D.user.seesAll));
      return can ? '<button type="button" class="btn sm" data-act="fbSet" data-r="' + a.o.r + '" data-val="כן">' + ic('check') + 'המשוב הועבר</button>' : esc(a.todo);
    } }
  ], rows, { row: function (a) { return a.o.r ? 'data-act="rowObs" data-r="' + a.o.r + '" tabindex="0"' : 'data-act="rowObs" data-n="' + esc(a.m) + '" tabindex="0"'; } }) + '</div>' + note;
};
/* לחיצה על שורה פותחת את התצפית, אבל לא כשלוחצים על כפתור שבתוכה */
ACT.rowObs = function (el, ev) {
  if (ev.target.closest('button,a')) return;
  if (el.dataset.n) go('card', { n: el.dataset.n });
  else go('obs', { r: el.dataset.r });
};

/* אותה רשימה ואותו סדר כמו בדוח "במי לצפות" (whoNext), כולל אותה עדיפות */
CARE.reco = function () {
  if (!X.universe.length) return '<div class="sheet"><div class="empty"><b>אין רשימת מש"קיות באחריותך</b>ההמלצות נגזרות מטבלת השיוך. כשיוגדר לך תפקיד עם מש"קיות, הן יופיעו כאן.</div></div>';
  var cfg = D.cfg, F = ST.reco, W = whoNext().list;
  if (!W.length) return '<div class="sheet"><div class="empty"><b>כולן נצפו ועומדות ביעד</b>אין כרגע מש"קית שדורשת תצפית.</div></div>';
  var whoList = heSort(uniq([].concat.apply([], W.map(function (r) { return person(r.n).mn; }))));
  var rows = W.filter(function (r) { return !F.who || person(r.n).mn.indexOf(F.who) !== -1; });
  var go_ = function (r) { return 'data-act="go" data-v="card" data-n="' + esc(r.n) + '"'; };
  var h = '<div class="bar no-print">' + (whoList.length > 1 ? sel('recoWho', F.who, 'כל המנה"דים', whoList) : '') +
    '<span class="cnt">' + rows.length + ' מש"קיות, לפי סדר ההמלצה</span><button type="button" class="btn sm" data-act="whoRep">לדוח המלא</button>' + whoHowBtn() + '</div>';
  if (!isWide()) return h + '<div class="sheet"><div class="list">' + rows.map(function (r) {
    return '<button type="button" class="li who-li pr' + r.pr + '" ' + go_(r) + '><span class="t">' + r.i + '. ' + esc(r.n) + '</span><span class="e">' + whoChip(r) + '</span><span class="m"><span>' + esc(r.ra) + '</span><span>' + whoPts(r.pts) + '</span></span>' + whoWhy(r) + '</button>';
  }).join('') + '</div></div>';
  return h + '<div class="sheet">' + table('reco', [
    { k: 'i', t: 'סדר', n: 1 }, { k: 'pr', t: 'עדיפות', f: whoChip }, { k: 'pts', t: 'ניקוד', n: 1, f: function (r) { return '<b>' + r.pts + '</b>'; } },
    { k: 'n', t: 'מש"קית', f: function (r) { return '<b>' + esc(r.n) + '</b>'; } },
    { k: 'ra', t: 'רשות' }, { k: 'mn', t: 'מנה"ד' },
    { k: 'semN', t: 'בסמסטר', n: 1, v: function (r) { return r.st.semN; }, f: function (r) { return r.st.semN + ' מתוך ' + cfg.target; } },
    { k: 's', t: 'ציון אחרון', n: 1, v: function (r) { return r.st.lastScore; }, f: function (r) { return scHtml(r.st.lastScore); } },
    { k: 'age', t: 'נצפתה לאחרונה', v: function (r) { return r.st.last ? r.st.age : 99999; }, f: function (r) { return r.st.last ? esc(ago(r.st.last.d)) : '<span class="muted">אף פעם</span>'; } },
    { k: 'why', t: 'למה דווקא היא', c: 'w', v: whoTxt, f: function (r) { return whoWhy(r); } }
  ], rows, { row: function (r) { return go_(r) + ' data-pr="' + r.pr + '" tabindex="0"'; } }) + '</div>';
};
ACT.whoRep = function () { ST.tab.rep = 'who'; go('rep'); };
CH.recoWho = function (el) { ST.reco.who = el.value; render(); };

CARE.risk = function () {
  var all = ST.riskAll, rows = X.risk.filter(function (s) { return all || s.risk.level >= 3; });
  var hidden = X.risk.length - X.risk.filter(function (s) { return s.risk.level >= 3; }).length;
  var h = '<div class="bar no-print">' + seg('riskSet', all ? '1' : '0', [['0', 'קריטי וגבוה'], ['1', 'כולל למעקב (' + hidden + ')']]) + '<span class="cnt">' + rows.length + ' מש"קיות</span></div>';
  if (!rows.length) return h + '<div class="sheet"><div class="empty"><b>אין מש"קיות ברמת סיכון גבוהה</b>' + (hidden ? hidden + ' נמצאות במעקב בלבד.' : '') + '</div></div>';
  if (!isWide()) {
    return h + '<div class="sheet"><div class="list">' + rows.map(function (s) {
      return '<button type="button" class="li" data-act="go" data-v="card" data-n="' + esc(s.n) + '"><span class="t">' + esc(s.n) + '</span><span class="e">' + scHtml(s.lastScore) + '</span>' +
        '<span class="m"><span class="chip ' + s.risk.cls + '">' + esc(s.risk.label) + '</span><span>' + esc(s.risk.reasons[0]) + (s.risk.reasons.length > 1 ? ' ועוד ' + (s.risk.reasons.length - 1) : '') + '</span></span></button>';
    }).join('') + '</div></div>';
  }
  return h + '<div class="sheet">' + table('risk', [
    { k: 'level', t: 'רמה', v: function (s) { return s.risk.level; }, f: function (s) { return '<span class="chip ' + s.risk.cls + '">' + esc(s.risk.label) + '</span>'; } },
    { k: 'n', t: 'מש"קית', f: function (s) { return '<b>' + esc(s.n) + '</b>'; } },
    { k: 'ra', t: 'רשות', v: function (s) { return s.last.ra; }, f: function (s) { return esc(s.last.ra || person(s.n).ra.join(' / ') || '—'); } },
    { k: 'mn', t: 'מנה"ד', v: function (s) { return s.last.mn; }, f: function (s) { return esc(s.last.mn || person(s.n).mn.join(' / ') || '—'); } },
    { k: 'total', t: 'תצפיות', n: 1 },
    { k: 'lastScore', t: 'ציון אחרון', n: 1, f: function (s) { return scHtml(s.lastScore); } },
    { k: 'diff', t: 'שינוי', n: 1, f: function (s) { return sg(s.diff); } },
    { k: 'age', t: 'תצפית אחרונה', f: function (s) { return '<span class="num">' + fmtD(s.last.d) + '</span>'; } },
    { k: 'why', t: 'הסיבות', c: 'w', v: function (s) { return s.risk.reasons.length; }, f: function (s) { return s.risk.reasons.map(esc).join('<br>'); } }
  ], rows, { row: function (s) { return 'data-act="go" data-v="card" data-n="' + esc(s.n) + '" tabindex="0"'; } }) + '</div>';
};
ACT.riskSet = function (el) { ST.riskAll = el.dataset.val === '1'; render(); };

CARE.quality = function () {
  var q = quality(), h = '';
  var block = function (title, note, body) { return '<div class="sheet"><div class="hd"><h2>' + title + '</h2>' + (note ? '<span class="note">' + note + '</span>' : '') + '</div>' + body + '</div>'; };
  if (!q.obs.length && !q.unknown.length && !q.roster.length && !q.dups.length && !q.mismatch.length && !q.pid.length) {
    return '<div class="sheet"><div class="empty"><b>הנתונים תקינים</b>לא נמצאו שדות חסרים, כפילויות או שמות לא מזוהים.</div></div>';
  }
  if (q.unknown.length) h += block('מש"קיות שלא זוהו', 'שמות שמופיעים בתצפיות ואינם בקובץ השיוך', table('qUnknown', [
    { k: 'n', t: 'השם בתצפיות', f: function (r) { return '<b>' + esc(r.n) + '</b>'; } }, { k: 'count', t: 'תצפיות', n: 1 },
    { k: 'hint', t: 'מה כנראה קרה', c: 'w', f: function (r) { return '<span class="chip ' + r.cls + ' plain">' + esc(r.hint) + '</span>'; } }
  ], q.unknown, { row: function (r) { return 'data-act="go" data-v="card" data-n="' + esc(r.n) + '" tabindex="0"'; } }));
  if (q.pid.length) h += block('מספר אישי אחד תחת כמה שמות', 'כנראה שגיאת כתיב באחד מהם', table('qPid', [
    { k: 'pid', t: 'מספר אישי' }, { k: 'names', t: 'השמות', f: function (r) { return esc(r.names.join('  |  ')); }, v: function (r) { return r.names.join(' '); } }
  ], q.pid));
  if (q.roster.length) h += block('חוסרים בקובץ השיוך', 'מתקנים בקובץ "כא גשרים" ואז מסנכרנים', table('qRoster', [
    { k: 'n', t: 'מש"קית', f: function (r) { return '<b>' + esc(r.n) + '</b>'; } },
    { k: 'text', t: 'מה חסר', c: 'w', f: function (r) { return '<span class="chip ' + r.cls + ' plain">' + esc(r.text) + '</span>'; } }
  ], q.roster));
  if (q.dups.length) h += block('תצפיות כפולות', 'אותה מש"קית, תאריך, שיעור ומתצפת', '<div class="list">' + q.dups.map(function (g) {
    return '<div class="li"><span class="t">' + esc(g[0].m) + ' · ' + fmtD(g[0].d) + '</span><span class="e"></span><span class="m">' +
      g.map(function (o) { return '<button type="button" class="btn sm" data-act="go" data-v="obs" data-r="' + o.r + '">שורה ' + o.r + '</button>'; }).join('') + '</span></div>';
  }).join('') + '</div>');
  if (q.obs.length) h += block('תצפיות עם חוסרים', q.obs.length + ' תצפיות', table('qObs', [
    { k: 'sev', t: 'עדיפות', f: function (r) { return '<span class="chip ' + ['', 'red', 'orange', 'plain'][r.sev] + '">' + ['', 'דחוף', 'לטיפול', 'השלמה'][r.sev] + '</span>'; } },
    { k: 'd', t: 'תאריך', v: function (r) { return r.o.d; }, f: function (r) { return '<span class="num">' + fmtD(r.o.d) + '</span>'; } },
    { k: 'm', t: 'מש"קית', v: function (r) { return r.o.m; }, f: function (r) { return '<b>' + esc(r.o.m || '(בלי שם)') + '</b>'; } },
    { k: 'ob', t: 'מתצפת', v: function (r) { return r.o.ob; }, f: function (r) { return esc(r.o.ob || '—'); } },
    { k: 'text', t: 'מה חסר', c: 'w' }
  ], q.obs, { limit: ST.qLimit || 40, moreAct: 'qMore', row: function (r) { return 'data-act="go" data-v="obs" data-r="' + r.o.r + '" tabindex="0"'; } }));
  if (q.mismatch.length) h += block('סתירות מול קובץ השיוך', 'מה שנכתב בתצפית שונה ממה שבשיוך היום. תצפית ישנה משקפת לעתים שיוך קודם — זה תקין.', table('qMis', [
    { k: 'd', t: 'תאריך', v: function (r) { return r.o.d; }, f: function (r) { return '<span class="num">' + fmtD(r.o.d) + '</span>'; } },
    { k: 'm', t: 'מש"קית', v: function (r) { return r.o.m; }, f: function (r) { return '<b>' + esc(r.o.m) + '</b>'; } },
    { k: 'text', t: 'הסתירה', c: 'w' }
  ], q.mismatch, { limit: 30, row: function (r) { return 'data-act="go" data-v="obs" data-r="' + r.o.r + '" tabindex="0"'; } }));
  return h;
};
ACT.qMore = function () { ST.qLimit = (ST.qLimit || 40) + 60; render(); };

CARE.log = function () {
  if (ST.log === null) {
    ST.log = 'loading';
    call('apiLog').then(function (rows) { ST.log = rows; if (ST.view === 'care') render(); })
      .catch(function (e) { ST.log = { err: cleanErr(e) }; if (ST.view === 'care') render(); });
  }
  if (ST.log === 'loading') return '<div class="sheet">' + skel('list', 'טוען את היומן…') + '</div>';
  if (ST.log.err) return '<div class="sheet"><div class="empty"><b>היומן לא נטען</b>' + esc(ST.log.err) + '</div></div>';
  return '<div class="bar no-print"><button type="button" class="btn sm" data-act="logReload">' + ic('refresh') + 'טען מחדש</button><span class="cnt">' + ST.log.length + ' הרשומות האחרונות</span></div>' +
    '<div class="sheet">' + table('log', [
      { k: 't', t: 'מתי', f: function (r) { return '<span class="num">' + esc(r.t) + '</span>'; } },
      { k: 'who', t: 'מי' }, { k: 'row', t: 'שורה', n: 1 }, { k: 'field', t: 'שדה' },
      { k: 'oldV', t: 'ערך קודם', c: 'w' }, { k: 'newV', t: 'ערך חדש', c: 'w' },
      { k: 'lr', t: '', f: function (r) { return r.undo ? '<button type="button" class="btn sm" data-act="logUndo" data-lr="' + r.lr + '" title="החזר את התא לערך הקודם">שחזר</button>' : ''; } }
    ], ST.log, { empty: 'היומן ריק', row: function (r) { return X.byRow[r.row] ? 'data-act="go" data-v="obs" data-r="' + esc(r.row) + '" tabindex="0"' : ''; } }) + '</div>';
};
/* סל מחזור: כל תצפית שנמחקה, עם שחזור (מנהל בלבד) */
CARE.trash = function () {
  if (!ST.trash) {
    ST.trash = 'loading';
    call('apiTrash').then(function (rows) { ST.trash = { rows: rows }; if (ST.view === 'care') render(); })
      .catch(function (e) { ST.trash = { err: cleanErr(e) }; if (ST.view === 'care') render(); });
  }
  if (ST.trash === 'loading') return '<div class="sheet">' + skel('list', 'טוען את סל המחזור…') + '</div>';
  if (ST.trash.err) return '<div class="sheet"><div class="empty"><b>סל המחזור לא נטען</b>' + esc(ST.trash.err) + '</div></div>';
  return '<div class="bar no-print"><button type="button" class="btn sm" data-act="trashReload">' + ic('refresh') + 'טען מחדש</button><span class="cnt">כל תצפית שנמחקת נשמרת כאן</span></div>' +
    '<div class="sheet">' + table('trash', [
      { k: 'm', t: 'מש"קית', f: function (r) { return '<b>' + esc(r.m || '(בלי שם)') + '</b>'; } },
      { k: 'id', t: 'שחזור', f: function (r) { return r.back ? '<span class="chip plain">שוחזרה ' + esc(r.back) + '</span>' : '<button type="button" class="btn sm" data-act="trashBack" data-id="' + esc(r.id) + '">שחזר</button>'; } },
      { k: 'd', t: 'תאריך התצפית', f: function (r) { return '<span class="num">' + fmtD(r.d) + '</span>'; } },
      { k: 'ob', t: 'מתצפת' },
      { k: 'what', t: 'מה קרה' },
      { k: 't', t: 'נמחק', f: function (r) { return '<span class="num">' + esc(r.t) + '</span>'; } },
      { k: 'who', t: 'מי מחק' }
    ], ST.trash.rows, { empty: 'סל המחזור ריק' }) + '</div>';
};
ACT.trashReload = function () { ST.trash = null; render(); };
ACT.trashBack = function (el) {
  var r = ((ST.trash || {}).rows || []).filter(function (x) { return x.id === el.dataset.id; })[0];
  if (!r) return;
  confirmBox({ title: 'שחזור תצפית', text: 'להחזיר לגיליון את התצפית על ' + r.m + ' מתאריך ' + fmtD(r.d) + ', עם כל מה שהיה כתוב בה?', ok: 'שחזר' })
    .then(function (y) {
      if (!y) return;
      call('apiTrashRestore', r.id).then(function () {
        toast('התצפית שוחזרה');
        ST.trash = null; ST.log = null;
        return reloadData(true);
      }).catch(fail);
    });
};
ACT.logReload = function () { ST.log = null; render(); };

ACT.logUndo = function (el, ev) {
  if (ev) ev.stopPropagation();
  var r = (ST.log || []).filter(function (x) { return String(x.lr) === el.dataset.lr; })[0];
  if (!r) return;
  confirmBox({ title: 'שחזור שינוי', text: 'להחזיר את "' + r.field + '" בשורה ' + r.row + ' מ-"' + r.newV + '" ל-"' + r.oldV + '"?', ok: 'שחזר' })
    .then(function (y) {
      if (!y) return;
      call('apiRestore', r.lr, r.t + '|' + r.cell + '|' + r.field).then(function () {
        toast('השינוי שוחזר');
        ST.log = null;
        return reloadData(true);
      }).catch(fail);
    });
};
