/* ==========================================================================
   מסך הניהול: משתמשים ופעולות מערכת
   ========================================================================== */
VIEWS.adm = function () {
  if (!D.user.isAdmin) return '<div class="sheet"><div class="empty"><b>המסך הזה פתוח למנהלי המערכת בלבד</b></div></div>';
  if (!ADM[ST.tab.adm]) ST.tab.adm = 'users';
  var nNew = ST.reports && ST.reports.items ? ST.reports.items.filter(function (x) { return x.st === 'חדש'; }).length : 0;
  if (!ST.reports) loadReports();
  return ph('ניהול', '') + tabs('adm', [['users', 'משתמשים והרשאות'], ['reports', 'פניות', nNew || ''], ['lists', 'רשימות'], ['usage', 'שימוש באתר'], ['sys', 'מערכת']]) + ADM[ST.tab.adm]();
};
var ADM = {};
var ROLE_HELP = {
  'מנהל': 'רואה ועורך הכל, כולל המסך הזה',
  'משתמש': 'רואה הכל, מזין ועורך. בלי מחיקה ובלי ניהול',
  'צופה': 'רואה הכל, בלי להזין ובלי לערוך',
  'מנה"ד מחוזי': 'רואה את כל המחוז שנבחר לו',
  'מנה"ד': 'רואה את המש"קיות שבאחריותו לפי קובץ השיוך',
  'מפקדת': 'רואה את המש"קיות שלה לפי קובץ השיוך',
  'מתצפת': 'מזין תצפיות ורואה רק את מה שהזין'
};
function loadUsers() {
  ST.users = 'loading';
  call('apiUsers').then(function (r) { ST.users = r; if (ST.view === 'adm') render(); })
    .catch(function (e) { ST.users = { err: cleanErr(e) }; if (ST.view === 'adm') render(); });
}
ADM.users = function () {
  if (ST.users === null) loadUsers();
  if (ST.users === null || ST.users === 'loading') return '<div class="sheet">' + skel('list', 'טוען משתמשים…') + '</div>';
  if (ST.users.err) return '<div class="sheet"><div class="empty"><b>הרשימה לא נטענה</b>' + esc(ST.users.err) + '</div></div>';
  var U = ST.users.users;
  var h = '<div class="bar"><button type="button" class="btn pri" data-act="userEdit" data-email="">' + ic('plus') + 'הוסף משתמש</button>' +
    '<span class="cnt">' + (D.cfg.open ? 'מי שאינו ברשימה נכנס כ"משתמש": רואה הכל ומזין' : 'מי שאינו ברשימה ושייך לארגון נכנס כ"מתצפת"') + '</span></div>';
  h += '<div class="sheet">' + table('users', [
    { k: 'email', t: 'אימייל', f: function (u) { return '<span dir="ltr">' + esc(u.email) + '</span>'; } },
    { k: 'name', t: 'שם', f: function (u) { return u.name ? '<b>' + esc(u.name) + '</b>' : '<span class="muted">—</span>'; } },
    { k: 'role', t: 'תפקיד', f: function (u) { return '<span class="chip ' + (u.role === 'מנהל' ? 'blue' : 'plain') + '">' + esc(u.role) + '</span>' + (u.fixed ? ' <span class="muted">קבוע בקוד</span>' : ''); } },
    { k: 'scope', t: 'רואה', f: function (u) {
      if (u.role === 'מנה"ד מחוזי') return 'מחוז ' + esc(u.scope || '?');
      if (u.role === 'מנה"ד' || u.role === 'מפקדת') return 'המש"קיות של ' + esc(u.name || '?');
      return esc(ROLE_HELP[u.role] || '');
    }, v: function (u) { return u.scope; } },
    { k: 'x', t: '', f: function (u) {
      return '<span class="row-btns"><button type="button" class="btn sm" data-act="userEdit" data-email="' + esc(u.email) + '">עריכה</button>' +
        (u.fixed ? '' : '<button type="button" class="btn sm danger" data-act="userDel" data-email="' + esc(u.email) + '">הסרה</button>') + '</span>';
    }, v: function () { return 0; } }
  ], U) + '</div>';
  var have = {};
  U.forEach(function (u) { if (u.name) have[norm(u.name)] = 1; });
  var cand = [];
  uniq(D.roster.filter(function (r) { return !r.sus; }).map(function (r) { return r.mn; })).forEach(function (n) { if (!have[norm(n)] && !/^\d+$/.test(n)) cand.push([n, 'מנה"ד']); });
  uniq(D.roster.filter(function (r) { return !r.sus; }).map(function (r) { return r.mf; })).forEach(function (n) { if (!have[norm(n)] && !/^\d+$/.test(n)) cand.push([n, 'מפקדת']); });
  if (cand.length) {
    h += '<div class="sheet"><div class="hd"><h2>בעלי תפקיד בלי משתמש</h2><span class="note">מופיעים בקובץ השיוך. עד שיוגדרו, הם נכנסים כ' + (D.cfg.open ? '"משתמש" ורואים הכל.' : '"מתצפת" ורואים רק מה שהזינו.') + '</span></div><div class="bd"><div class="row-btns">' +
      cand.map(function (c) { return '<button type="button" class="btn sm" data-act="userEdit" data-email="" data-name="' + esc(c[0]) + '" data-role="' + esc(c[1]) + '">' + esc(c[0]) + ' <span class="muted">' + esc(c[1]) + '</span></button>'; }).join('') +
      '</div></div></div>';
  }
  h += devsHtml();
  h += '<div class="sheet"><div class="hd"><h2>מה כל תפקיד רואה</h2></div><div class="bd"><dl class="kv">' +
    D.cfg.userRoles.map(function (r) { return '<dt>' + esc(r) + '</dt><dd style="font-weight:400">' + esc(ROLE_HELP[r] || '') + '</dd>'; }).join('') +
    '</dl><p class="sub" style="margin-top:10px;max-width:75ch">למנה"ד ולמפקדת, השם חייב להיות זהה לשם שמופיע בקובץ השיוך — לפיו נקבע מה הם רואים. לכן השם נבחר מרשימה ולא מוקלד.</p></div></div>';
  h += mnMailHtml();
  return h;
};
ACT.userEdit = function (el) {
  var email = el.dataset.email, U = ST.users, u = (U.users || []).filter(function (x) { return x.email === email; })[0] || { email: '', name: el.dataset.name || '', role: el.dataset.role || 'מתצפת', scope: '' };
  var roles = D.cfg.userRoles;
  openDlg({
    title: email ? 'עריכת משתמש' : 'משתמש חדש',
    html: '<div class="db">' +
      '<div class="fld"><label for="uEmail">אימייל</label><input id="uEmail" class="in" dir="ltr" type="email" value="' + esc(u.email) + '"' + (email ? ' readonly' : ' data-focus') + ' placeholder="name@cyber.org.il" autocomplete="off"></div>' +
      '<div class="fld"><label for="uRole">תפקיד</label><select id="uRole" class="in" data-ch="uRole"' + (u.fixed ? ' disabled' : '') + '>' + roles.map(function (r) { return '<option' + (r === u.role ? ' selected' : '') + '>' + esc(r) + '</option>'; }).join('') + '</select>' +
      '<div class="sub" id="uRoleHelp" style="margin-top:4px">' + esc(ROLE_HELP[u.role] || '') + '</div></div>' +
      '<div class="fld"><label for="uName">שם <span class="opt" id="uNameOpt">' + ((u.role === 'מנה"ד' || u.role === 'מפקדת') ? 'חובה — כפי שהוא בקובץ השיוך' : 'ישמש כשם המתצפת בטופס') + '</span></label>' +
      '<input id="uName" class="in" list="uNames" value="' + esc(u.name) + '" autocomplete="off"><datalist id="uNames">' + (U.names || []).map(function (n) { return '<option value="' + esc(n) + '">'; }).join('') + '</datalist></div>' +
      '<div class="fld" id="uScopeBox"' + (u.role === 'מנה"ד מחוזי' ? '' : ' hidden') + '><label for="uScope">מחוז</label><select id="uScope" class="in"><option value="">בחר מחוז</option>' +
      (U.mehozot || []).map(function (m) { return '<option' + (m === u.scope ? ' selected' : '') + '>' + esc(m) + '</option>'; }).join('') + '</select></div>' +
      '</div><div class="df"><button type="button" class="btn pri" data-act="userSave">שמור משתמש</button><button type="button" class="btn" data-act="dlgClose">ביטול</button></div>'
  });
};
CH.uRole = function (el) {
  var r = el.value;
  $('#uRoleHelp').textContent = ROLE_HELP[r] || '';
  $('#uScopeBox').hidden = r !== 'מנה"ד מחוזי';
  $('#uNameOpt').textContent = (r === 'מנה"ד' || r === 'מפקדת') ? 'חובה — כפי שהוא בקובץ השיוך' : 'ישמש כשם המתצפת בטופס';
};
ACT.userSave = function (el) {
  var rec = { email: $('#uEmail').value.trim(), role: $('#uRole').value, name: $('#uName').value.trim(), scope: $('#uScope').value };
  el.disabled = true;
  call('apiUserSave', rec).then(function (r) { ST.users = r; closeDlg(null); render(); toast('המשתמש נשמר'); })
    .catch(function (e) { el.disabled = false; fail(e); });
};
ACT.userDel = function (el) {
  var email = el.dataset.email;
  confirmBox({ title: 'הסרת משתמש', text: 'להסיר את ' + email + ' מרשימת המשתמשים?\nאם הוא שייך לארגון, הוא ימשיך להיכנס כ"מתצפת".', ok: 'הסר משתמש', danger: true }).then(function (yes) {
    if (!yes) return;
    call('apiUserDelete', email).then(function (r) { ST.users = r; render(); toast('המשתמש הוסר'); }).catch(fail);
  });
};

ADM.sys = function () {
  var cfg = D.cfg, h = '';
  if (cfg.version !== UI_VERSION) {
    h += '<div class="callout bad"><div class="x"><b>השרת והממשק לא מאותה גרסה</b><br>בעורך Apps Script: WebApp בגרסה ' + esc(cfg.version) +
      ', WebAppUI בגרסה ' + esc(UI_VERSION) + '. הדבק את שני הקבצים מאותה מסירה, ואז פריסה ← נהל פריסות ← עריכה ← גרסה חדשה.</div></div>';
  }
  h += healthHtml();
  h += backupHtml();
  h += autoHtml();
  h += semHtml();
  h += updHtml();
  h += '<div class="sheet"><div class="hd"><h2>פעולות</h2></div><div class="bd"><div class="list two" style="margin:0 -16px">' +
    sysRow('סנכרון קובץ השיוך', 'מושך מחדש את המש"קיות, המפקדות והמנה"דים מקובץ "כא גשרים". להריץ אחרי כל שינוי בקובץ.', 'sysSync', 'סנכרן עכשיו') +
    sysRow('רענון הנתונים', 'האתר שומר את הנתונים כמה דקות כדי לעבוד מהר. אם ערכת משהו ישירות בגיליון ואינך רואה אותו — רענן.', 'refresh', 'רענן') +
    '<div class="li"><span class="t">עריכת תצפיות</span><span class="e"><button type="button" class="btn sm" data-act="editAllSet" data-on="' + (cfg.editAll ? '0' : '1') + '">' + (cfg.editAll ? 'רק מי שהזין' : 'פתח לכולם') + '</button></span><span class="m">' +
      (cfg.editAll ? 'עכשיו: כל משתמש יכול לערוך כל תצפית.' : 'עכשיו: כל משתמש עורך רק תצפיות שהוא הזין. אתה עורך הכל.') + '</span></div>' +
    sysRow('מצגת חודשית מהאתר', 'מצגת Google Slides שנבנית ישירות מהתצפיות: מדדים, קריטריונים, רשויות, מגמה וציונים נמוכים. נשמרת לצד הקובץ.', 'deckOpen', 'הפק מצגת') +
    sysRow('מצגת מהדשבורד', 'יוצר מצגת Google Slides מהגרפים שבגיליון "דשבורד", ושומר אותה לצד הקובץ.', 'sysPres', 'הפק מצגת') +
    (cfg.sheetUrl ? '<div class="li"><span class="t">הגיליון</span><span class="e"><a class="btn sm" href="' + esc(cfg.sheetUrl) + '" target="_blank" rel="noopener">' + ic('ext') + 'פתח</a></span><span class="m">מקום האחסון של כל הנתונים. לעבודה שוטפת אין צורך לפתוח אותו.</span></div>' : '') +
    '</div></div></div>';
  h += '<div class="cols c2"><div class="sheet"><div class="hd"><h2>כללי החישוב</h2><span class="note">מוגדרים בקוד הגיליון, תחת CFG</span></div><div class="bd"><dl class="kv">' +
    [['ציון נמוך', 'מתחת ל-' + cfg.low], ['יעד למש"קית', cfg.target + ' תצפיות בסמסטר'], ['יעד למנה"ד ולמפקדת', cfg.weeklyTarget + ' תצפיות בשבוע'],
     ['משוב באיחור', 'אחרי ' + cfg.feedbackDays + ' ימים'], ['לא נצפתה זמן רב', 'אחרי ' + cfg.staleDays + ' ימים'], ['ירידה שמדליקה סיכון', cfg.riskDrop + ' נקודות ומעלה'],
     ['סמסטר נוכחי', X.sem]].map(function (p) { return '<dt>' + esc(p[0]) + '</dt><dd>' + esc(p[1]) + '</dd>'; }).join('') + '</dl></div></div>' +
    '<div class="sheet"><div class="hd"><h2>מצב המערכת</h2></div><div class="bd"><dl class="kv">' +
    [['גרסת הממשק', UI_VERSION + ' · נבנה ' + BUILD], ['גרסת השרת', cfg.version], ['תצפיות', D.obs.length], ['מש"קיות בשיוך', Object.keys(X.people).filter(function (n) { return !X.people[n].gone; }).length], ['רשויות', (D.rashuyot || []).length],
     ['שיפטים', (D.lists.shifts || []).length], ['מחובר כ', D.user.email || 'אורח']].map(function (p) { return '<dt>' + esc(p[0]) + '</dt><dd>' + esc(p[1]) + '</dd>'; }).join('') + '</dl></div></div></div>';
  return h;
};
function sysRow(title, text, act, label) {
  return '<div class="li"><span class="t">' + esc(title) + '</span><span class="e"><button type="button" class="btn sm" data-act="' + act + '">' + esc(label) + '</button></span><span class="m">' + esc(text) + '</span></div>';
}
ACT.sysSync = function (el) {
  el.disabled = true; el.textContent = 'מסנכרן…';
  call('apiSyncRoster').then(function (r) {
    toast('הסנכרון הושלם: ' + r.mashakiot + ' מש"קיות' + (r.incomplete ? ', ' + r.incomplete + ' עם פרטים חסרים' : ''));
    return reloadData(true);
  }).catch(function (e) { el.disabled = false; el.textContent = 'סנכרן עכשיו'; fail(e); });
};
ACT.sysPres = function (el) {
  el.disabled = true; el.textContent = 'מפיק…';
  call('apiPresentation').then(function (r) {
    el.disabled = false; el.textContent = 'הפק מצגת';
    openDlg({ title: 'המצגת נוצרה', html: '<div class="db"><p>המצגת נשמרה לצד הגיליון בדרייב.</p></div><div class="df"><a class="btn pri" href="' + esc(r.url) + '" target="_blank" rel="noopener">' + ic('ext') + 'פתח את המצגת</a><button type="button" class="btn" data-act="dlgClose">סגור</button></div>' });
  }).catch(function (e) { el.disabled = false; el.textContent = 'הפק מצגת'; fail(e); });
};


/* ---------- תקינות, גיבויים וסמסטרים (3.27) ---------- */
/* נתון שנטען פעם אחת למסך המערכת: null = עוד לא, 'loading', { err }, או הנתון */
function sysLoad(k, fn) {
  if (ST[k]) return ST[k] !== 'loading' && !ST[k].err;
  ST[k] = 'loading';
  call(fn).then(function (r) { ST[k] = r; }).catch(function (e) { ST[k] = { err: cleanErr(e) }; })
    .then(function () { if (ST.view === 'adm' && ST.tab.adm === 'sys') render(); });
  return false;
}
function sysWait(title, v) {
  return '<div class="sheet"><div class="hd"><h2>' + title + '</h2></div><div class="bd">' +
    (v && v.err ? '<p>' + esc(v.err) + '</p>' : skel('para', 'טוען…')) + '</div></div>';
}
var HST = { ok: ['green', 'תקין'], warn: ['yellow', 'לשים לב'], bad: ['red', 'דורש טיפול'] };
/* במסך הבית: רק למנהל, ורק כשמשהו לא תקין */
function healthNote() {
  var l = D.cfg.health || [];
  if (!l.length) return '';
  var bad = l.some(function (x) { return x.st === 'bad'; });
  return '<div class="callout no-print ' + (bad ? 'bad' : 'warn') + '" id="hlt"><div class="x"><b>' + (bad ? 'משהו במערכת דורש טיפול' : 'כדאי לשים לב') + '</b>' +
    l.map(function (x) { return '<br>' + esc(x.label) + ': ' + esc(x.text); }).join('') + '</div>' +
    '<button type="button" class="btn sm" data-act="sysOpen">פתח</button></div>';
}
ACT.sysOpen = function () { ST.tab.adm = 'sys'; ST.health = ST.bk = null; go('adm'); };
function healthHtml() {
  if (!sysLoad('health', 'apiHealth')) return sysWait('תקינות', ST.health);
  var H = ST.health;
  return '<div class="sheet" id="health"><div class="hd"><h2>תקינות</h2><span class="sp"></span>' +
    '<button type="button" class="btn sm" data-act="healthReload">' + ic('refresh') + 'בדוק שוב</button></div><div class="bd flush"><div class="list">' +
    H.items.map(function (x) {
      return '<div class="li"><span class="t">' + esc(x.label) + '</span><span class="e"><span class="chip ' + HST[x.st][0] + '">' + HST[x.st][1] + '</span></span><span class="m">' + esc(x.text) + '</span></div>';
    }).join('') + '</div></div>' +
    (H.errs.length ? '<div class="bd"><details><summary>פירוט התקלות (' + H.errs.length + ')</summary><ul class="errl">' + H.errs.map(function (x) {
      return '<li><b>' + esc(x.w) + '</b> · ' + esc(x.t) + (x.n > 1 ? ' · ' + x.n + ' פעמים' : '') + '<br><span dir="auto">' + esc(x.m) + '</span></li>';
    }).join('') + '</ul><button type="button" class="btn sm" data-act="errClear">טיפלתי, נקה את הרשימה</button></details></div>' : '') + '</div>';
}
ACT.healthReload = function () { ST.health = null; render(); };
ACT.errClear = function (el) {
  el.disabled = true;
  call('apiErrClear').then(function (r) {
    ST.health = r;
    D.cfg.health = (D.cfg.health || []).filter(function (x) { return x.k !== 'errs'; });
    render();
  }).catch(function (e) { el.disabled = false; fail(e); });
};

function backupHtml() {
  if (!sysLoad('bk', 'apiBackups')) return sysWait('גיבויים', ST.bk);
  var B = ST.bk, old = B.list.filter(function (x) { return !x.keep; });
  return '<div class="sheet" id="bk"><div class="hd"><h2>גיבויים</h2><span class="note">' + (B.last ? 'האחרון שנבדק: ' + esc(fmtD(B.last.d) + B.last.t.slice(10)) + ', ' + B.last.n + ' תצפיות' : 'עוד אין גיבוי שנבדק') + '</span><span class="sp"></span>' +
    '<button type="button" class="btn sm" data-act="bkNow">גבה עכשיו</button></div><div class="bd">' +
    '<p class="sub">גיבוי הוא עותק מלא של הגיליון בדרייב שלך. מיד אחרי ההעתקה האתר פותח אותו ומשווה למקור. שום גיבוי לא נמחק בלי אישור שלך.</p>' +
    '<div class="row-btns"><button type="button" class="btn" data-act="restHow">איך משחזרים?</button>' +
    (B.folder ? '<a class="btn" href="' + esc(B.folder) + '" target="_blank" rel="noopener">' + ic('ext') + 'התיקייה בדרייב</a>' : '') + '</div>' +
    (old.length ? '<div class="callout" style="margin-top:12px"><div class="x"><b>' + (old.length === 1 ? 'גיבוי ישן אחד מיותר' : old.length + ' גיבויים ישנים מיותרים') + '</b><br>שומרים את 14 הימים האחרונים שבהם היה גיבוי, ואחד לכל שבוע ב-12 השבועות האחרונים.</div>' +
      '<button type="button" class="btn sm" data-act="bkClean">העבר לאשפה</button></div>' : '') +
    (B.list.length ? '<div class="list bkl">' + B.list.slice(0, ST.bkAll ? 999 : 5).map(function (x) {
      return '<div class="li"><span class="t">' + fmtD(x.d) + '</span><span class="e"><button type="button" class="btn sm" data-act="bkCheck" data-id="' + esc(x.id) + '">מה יש בו?</button></span>' +
        '<span class="m"><a href="' + esc(x.url) + '" target="_blank" rel="noopener">פתח בדרייב</a>' + (x.keep ? '' : ' · מיותר') + '</span></div>';
    }).join('') + '</div>' + (B.list.length > 5 && !ST.bkAll ? '<button type="button" class="btn sm" data-act="bkMore">הצג את כל ' + B.list.length + '</button>' : '') : '') +
    '</div></div>';
}
ACT.bkMore = function () { ST.bkAll = true; render(); };
ACT.bkNow = function (el) {
  el.disabled = true; el.textContent = 'מגבה ובודק…';
  call('apiBackupNow').then(function (r) { ST.bk = r; ST.health = null; toast('הגיבוי נשמר ונבדק'); render(); })
    .catch(function (e) { ST.bk = ST.health = null; render(); fail(e); });
};
ACT.bkClean = function () {
  var old = ST.bk.list.filter(function (x) { return !x.keep; });
  confirmBox({ title: 'להעביר גיבויים ישנים לאשפה?', ok: 'העבר לאשפה', danger: true,
    text: 'התאריכים: ' + old.map(function (x) { return fmtD(x.d); }).join(', ') + '. הקבצים נשארים באשפה של הדרייב 30 יום, ואפשר להחזיר אותם משם.' }).then(function (y) {
    if (!y) return;
    call('apiBackupClean', old.map(function (x) { return x.id; })).then(function (r) { ST.bk = r; toast('הועברו לאשפה: ' + r.removed); render(); }).catch(fail);
  });
};
ACT.bkCheck = function (el) {
  var t = el.textContent; el.disabled = true; el.textContent = 'קורא…';
  call('apiBackupCheck', el.dataset.id).then(function (r) { el.disabled = false; el.textContent = t; ST.bkc = r; bkDlg(); })
    .catch(function (e) { el.disabled = false; el.textContent = t; fail(e); });
};
function bkDlg() {
  var r = ST.bkc;
  openDlg({ title: 'מה יש בגיבוי', html: '<div class="db"><p>בגיבוי ' + r.n + ' תצפיות. בגיליון עכשיו ' + r.now + '.</p>' +
    (r.missing.length ? '<p><b>' + (r.missing.length === 1 ? 'תצפית אחת נמצאת בגיבוי ולא בגיליון' : r.missing.length + ' תצפיות נמצאות בגיבוי ולא בגיליון') + '</b></p><p class="sub">ייתכן שהן נמחקו בכוונה, או שהשם או התאריך שלהן תוקנו מאז.</p><div class="list">' + r.missing.map(function (x, i) {
      return '<div class="li"><span class="t">' + esc(x.m) + '</span><span class="e"><button type="button" class="btn sm" data-act="bkBack" data-i="' + i + '">שחזר</button></span><span class="m">' + fmtD(x.d) + ' · ' + esc(x.ob || 'בלי שם מתצפת') + (x.dn ? '' : ' · טיוטה') + '</span></div>';
    }).join('') + '</div>' : '<p><b>כל התצפיות שבגיבוי נמצאות גם בגיליון.</b> אין מה לשחזר.</p>') +
    '</div><div class="df"><button type="button" class="btn" data-act="dlgClose">סגור</button></div>' });
}
ACT.bkBack = function (el) {
  var r = ST.bkc, x = r.missing[+el.dataset.i];
  confirmBox({ title: 'שחזור תצפית מגיבוי', text: 'להחזיר לגיליון את התצפית על ' + x.m + ' מתאריך ' + fmtD(x.d) + ', כפי שהייתה בגיבוי?', ok: 'שחזר' }).then(function (y) {
    if (!y) return;
    call('apiBackupRestore', r.id, x.r, x.m, x.d).then(function () { toast('התצפית שוחזרה'); ST.log = null; return reloadData(true); }).catch(fail);
  });
};
ACT.restHow = function () {
  openDlg({ title: 'איך משחזרים', html: '<div class="db"><ol class="how">' +
    '<li><b>תצפית אחת נמחקה.</b> טיפול ← סל מחזור ← "שחזר".</li>' +
    '<li><b>שדה אחד השתנה בטעות.</b> טיפול ← יומן שינויים ← "שחזר" ליד השורה.</li>' +
    '<li><b>תצפיות נעלמו, ואינן בסל המחזור.</b> כאן, ליד הגיבוי האחרון לפני התקלה: "מה יש בו?". האתר מציג מה חסר, ומחזירים אחת אחת.</li>' +
    '<li><b>הגיליון כולו נפגע.</b> לא מוחקים אותו ולא מחליפים אותו בעותק, כי האתר מחובר לקובץ המקורי. בגיליון: קובץ ← היסטוריית גרסאות ← הצגת היסטוריית הגרסאות, בוחרים שעה לפני התקלה ולוחצים "שחזור הגרסה הזו". אחר כך כאן: פעולות ← רענון הנתונים.</li>' +
    '</ol><p class="sub">כדאי לתרגל פעם בתקופה: "מה יש בו?" רק קורא את הגיבוי ולא משנה כלום.</p></div>' +
    '<div class="df"><button type="button" class="btn pri" data-act="dlgClose" data-focus>הבנתי</button></div>' });
};

function semIso(a) { return a[0] + '-' + ('0' + (a[1] + 1)).slice(-2) + '-' + ('0' + a[2]).slice(-2); }
function semHtml() {
  var l = ST.sem || (ST.sem = (D.cfg.semesters || []).map(function (s) { return { n: s[0], a: semIso(s[1]), b: semIso(s[2]) }; }));
  return '<div class="sheet" id="sem"><div class="hd"><h2>סמסטרים</h2><span class="note">קובעים את יעדי הכיסוי באתר</span></div><div class="bd">' +
    l.map(function (s, i) {
      return '<div class="semr"><label>שם<input class="in" type="text" maxlength="40" data-sem="' + i + '" data-k="n" value="' + esc(s.n) + '"></label>' +
        '<label>מתחיל<input class="in" type="date" data-sem="' + i + '" data-k="a" value="' + esc(s.a) + '"></label>' +
        '<label>מסתיים<input class="in" type="date" data-sem="' + i + '" data-k="b" value="' + esc(s.b) + '"></label>' +
        (l.length > 1 ? '<button type="button" class="btn sm" data-act="semDel" data-i="' + i + '" aria-label="הסר את ' + esc(s.n || 'הסמסטר') + '">הסר</button>' : '') + '</div>';
    }).join('') +
    '<div class="row-btns"><button type="button" class="btn" data-act="semAdd">הוסף סמסטר</button><button type="button" class="btn pri" data-act="semSave">שמור סמסטרים</button></div>' +
    '<p class="sub">השינוי חל על האתר. גיליונות הניתוח בקובץ עצמו עובדים לפי התאריכים שבקוד הגיליון.</p></div></div>';
}
function semRead() {
  document.querySelectorAll('[data-sem]').forEach(function (e) { ST.sem[+e.dataset.sem][e.dataset.k] = e.value; });
}
ACT.semAdd = function () { semRead(); ST.sem.push({ n: '', a: '', b: '' }); render(); };
ACT.semDel = function (el) { semRead(); ST.sem.splice(+el.dataset.i, 1); render(); };
ACT.semSave = function (el) {
  semRead(); el.disabled = true;
  call('apiSemSave', ST.sem).then(function () { ST.sem = ST.health = null; toast('הסמסטרים נשמרו'); return reloadData(true); })
    .catch(function (e) { el.disabled = false; fail(e); });
};


/* ---------- אוטומציות ---------- */
function autoHtml() {
  var A = ST.auto;
  if (!A) { loadAuto(); return '<div class="sheet"><div class="hd"><h2>אוטומציות</h2></div><div class="bd">' + skel('para', 'טוען…') + '</div></div>'; }
  if (A.err) return '<div class="sheet"><div class="hd"><h2>אוטומציות</h2></div><div class="bd"><div class="muted">' + esc(A.err) + '</div></div></div>';
  var on = A.jobs.every(function (j) { return j.on; }), some = A.jobs.some(function (j) { return j.on; });
  var h = '<div class="sheet" id="auto"><div class="hd"><h2>אוטומציות</h2><span class="note">רצות בחשבון שלך, גם כשהאתר סגור</span><span class="sp"></span>' +
    '<button type="button" class="btn sm' + (on ? '' : ' pri') + '" data-act="autoSet" data-on="' + (on ? '0' : '1') + '">' + (on ? 'כבה אוטומציות' : (some ? 'הפעל את כולן' : 'הפעל אוטומציות')) + '</button></div>' +
    '<div class="bd flush"><div class="list">';
  A.jobs.forEach(function (j) {
    var run = j.name === 'wJobDaily' ? 'הרץ עכשיו' : '';
    h += '<div class="li"><span class="t">' + esc(j.label) + '</span><span class="e"><span class="chip ' + (j.on ? 'green' : 'plain') + '">' + (j.on ? 'פעיל' : 'כבוי') + '</span>' +
      (run ? ' <button type="button" class="btn sm" data-act="autoRun" data-n="' + esc(j.name) + '">' + run + '</button>' : '') + '</span>' +
      '<span class="m"><span>' + esc(j.when) + '</span><span>' + (j.last ? 'הרצה אחרונה: ' + esc(j.last.t) + (j.last.info ? ' · ' + esc(j.last.info) : '') : 'עוד לא רצה') + '</span></span></div>';
  });
  h += '</div></div><div class="bd"><p class="sub">' +
    '<b>חימום נתונים</b> — טוען את הנתונים מראש, כדי שהאתר ייפתח מהר. ' +
    '<b>סיכום שבועי</b> — ביום חמישי ב-07:00, מייל אחד לכל מי שיש לו פערים: טיוטות שלא הוגשו, משובים שלא סומנו, ולמנה"ד גם המש"קיות שלו. בשישי ובשבת לא יוצאים מיילים למשתמשים. ' +
    (A.digest ? 'נשלח לאחרונה: ' + esc(A.digest.t) + ', ' + esc(A.digest.info) + '. ' : '') +
    '<b>גיבוי יומי</b> — עותק של הגיליון בדרייב שלך, רק בימים שבהם נוסף או השתנה משהו. ' +
    'ההרצות המתוזמנות הקיימות של הגיליון לא מושפעות.</p><div class="row-btns"><button type="button" class="btn sm" data-act="autoRun" data-n="digest">שלח אליי את הסיכום עכשיו</button></div></div></div>';
  return h;
}
function loadAuto() {
  if (ST._autoLoading) return;
  ST._autoLoading = true;
  call('apiAutoStatus').then(function (r) { ST.auto = r; }).catch(function (e) { ST.auto = { err: cleanErr(e) }; })
    .then(function () { ST._autoLoading = false; if (ST.view === 'adm') render(); });
}
ACT.autoSet = function (el) {
  var on = el.dataset.on === '1';
  var go2 = function () {
    el.disabled = true;
    call('apiAutoSet', on).then(function (r) { ST.auto = r; render(); toast(on ? 'האוטומציות הופעלו' : 'האוטומציות כובו'); })
      .catch(function (e) { el.disabled = false; fail(e); });
  };
  if (on) go2();
  else confirmBox({ title: 'כיבוי אוטומציות', text: 'הסיכום השבועי, הגיבוי והחימום יפסיקו לרוץ. להמשיך?', ok: 'כבה' }).then(function (y) { if (y) go2(); });
};
ACT.autoRun = function (el) {
  var n = el.dataset.n;
  var text = n === 'wJobDaily' ? 'יישמר גיבוי אם משהו השתנה. אף משתמש לא יקבל מייל.' : 'הסיכום יישלח רק אליך, ויישמר גיבוי של הגיליון בדרייב. אף משתמש לא יקבל מייל.';
  confirmBox({ title: 'הרצה עכשיו', text: text, ok: 'הרץ' }).then(function (y) {
    if (!y) return;
    el.disabled = true;
    call('apiAutoRun', n).then(function (r) {
      var x = r.result || {};
      toast(n === 'wJobDaily' ? (x.backup && x.backup.ok ? 'יש גיבוי מעודכן' : 'הגיבוי נכשל') : (x.backup ? 'הסיכום נשלח והגיבוי נשמר' : 'הסיכום נשלח. הגיבוי נכשל: ' + (x.backupError || '')), x.backupError || (n === 'wJobDaily' && !(x.backup && x.backup.ok)) ? 'err' : '');
      ST.auto = ST.health = ST.bk = null; render();
    }).catch(function (e) { el.disabled = false; fail(e); });
  });
};


/* ---------- עדכון גרסה ---------- */
function updHtml() {
  var U = ST.upd || {};
  var h = '<div class="sheet"><div class="hd"><h2>עדכון גרסה</h2><span class="note">מושך את הגרסה האחרונה מ-GitHub ופורס אותה, בלי להעתיק ולהדביק</span><span class="sp"></span>' +
    '<button type="button" class="btn sm" data-act="updCheck"' + (U.busy ? ' disabled' : '') + '>' + (U.busy === 'check' ? 'בודק…' : 'בדוק עדכון') + '</button></div><div class="bd">';
  if (U.err) {
    h += '<div class="callout bad"><div class="x"><b>לא הצלחנו להשלים</b><br>' + esc(U.err) + '</div></div>';
  }
  if (U.info) {
    var I = U.info, newer = I.available !== UI_VERSION || (I.build && I.build !== BUILD);
    h += '<dl class="kv"><dt>הגרסה באתר עכשיו</dt><dd>' + esc(UI_VERSION) + ' · ' + esc(BUILD) + '</dd>' +
      '<dt>הגרסה ב-GitHub</dt><dd>' + esc(I.available) + ' · ' + esc(I.build) + '</dd>' +
      '<dt>ענף</dt><dd dir="ltr" style="text-align:end">' + esc(I.ref) + '</dd>' +
      (I.last ? '<dt>עדכון אחרון</dt><dd>' + esc(I.last.t) + ' · גרסה ' + esc(I.last.version) + (I.last.rolledBack ? ' (בוטל — חזרה לגרסה ' + esc(I.last.prev) + ')' : '') + '</dd>' : '') + '</dl>' +
      '<div class="row-btns" style="margin-top:12px">' +
      (newer ? '<button type="button" class="btn pri" data-act="updApply"' + (U.busy ? ' disabled' : '') + '>' + (U.busy === 'apply' ? 'מעדכן…' : 'עדכן עכשיו') + '</button>'
        : '<span class="chip green">האתר מעודכן</span>') +
      (I.last && I.last.prev && !I.last.rolledBack ? '<button type="button" class="btn" data-act="updRollback">חזור לגרסה הקודמת</button>' : '') + '</div>';
  } else if (!U.err) {
    h += '<p class="sub">לחץ "בדוק עדכון" כדי לראות אם יש גרסה חדשה.</p>';
  }
  if (U.done) h += '<div class="callout"><div class="x"><b>האתר עודכן לגרסה ' + esc(U.done) + '</b><br>רענן את הדף (F5) כדי לעבור לגרסה החדשה.</div></div>';
  return h + '</div></div>';
}
ACT.updCheck = function () {
  ST.upd = { busy: 'check' }; render();
  call('apiUpdateCheck').then(function (r) { ST.upd = { info: r }; })
    .catch(function (e) { ST.upd = { err: cleanErr(e) }; })
    .then(function () { if (ST.view === 'adm') render(); });
};
ACT.updApply = function () {
  confirmBox({ title: 'עדכון גרסה', text: 'שני קבצי האתר יוחלפו בגרסה מ-GitHub, ותיווצר גרסה חדשה בפריסה. קוד הגיליון לא משתנה. אפשר לחזור לגרסה הקודמת בלחיצה. להמשיך?', ok: 'עדכן' })
    .then(function (y) {
      if (!y) return;
      var info = ST.upd.info; ST.upd = { info: info, busy: 'apply' }; render();
      call('apiUpdateApply').then(function (r) { ST.upd = { info: info, done: r.version }; toast('האתר עודכן'); })
        .catch(function (e) { ST.upd = { info: info, err: cleanErr(e) }; })
        .then(function () { if (ST.view === 'adm') render(); });
    });
};
ACT.updRollback = function () {
  confirmBox({ title: 'חזרה לגרסה הקודמת', text: 'הפריסה תחזור לגרסה שהייתה לפני העדכון האחרון. להמשיך?', ok: 'חזור' })
    .then(function (y) {
      if (!y) return;
      call('apiUpdateRollback').then(function (r) { ST.upd = { done: r.version }; toast('חזרנו לגרסה ' + r.version); render(); }).catch(fail);
    });
};


/* ---------- המיילים של המנה"דים ----------
   משמשים לסיכום השבועי האישי. */
function mnMailHtml() {
  var M = ST.mnmail;
  if (!M) { loadMnMail(); return '<div class="sheet"><div class="hd"><h2>המיילים של המנה"דים</h2></div><div class="bd">' + skel('para', 'טוען…') + '</div></div>'; }
  if (M.err) return '<div class="sheet"><div class="hd"><h2>המיילים של המנה"דים</h2></div><div class="bd"><div class="muted">' + esc(M.err) + '</div></div></div>';
  var filled = M.list.filter(function (x) { return x.email; }).length;
  return '<div class="sheet"><div class="hd"><h2>המיילים של המנה"דים</h2><span class="note">' + filled + ' מתוך ' + M.list.length + ' · לסיכום השבועי האישי ולהתראה על ציון נמוך פעמיים ברצף</span></div>' +
    '<div class="bd"><div class="mn-grid">' + M.list.map(function (x, i) {
      return '<label class="mn-row" for="mn' + i + '"><span><b>' + esc(x.name) + '</b><small>' + x.n + ' מש"קיות</small></span>' +
        '<input id="mn' + i + '" class="in" type="email" dir="ltr" data-mn="' + esc(x.name) + '" value="' + esc(x.email) + '" placeholder="name@example.com"></label>';
    }).join('') + '</div><div class="row-btns" style="margin-top:12px"><button type="button" class="btn pri" data-act="mnSave">שמור מיילים</button></div></div></div>';
}
function loadMnMail() {
  if (ST._mnLoading) return;
  ST._mnLoading = true;
  call('apiManhadEmails').then(function (l) { ST.mnmail = { list: l }; }).catch(function (e) { ST.mnmail = { err: cleanErr(e) }; })
    .then(function () { ST._mnLoading = false; if (ST.view === 'adm') render(); });
}
ACT.mnSave = function (el) {
  var list = $$('[data-mn]').map(function (i) { return { name: i.dataset.mn, email: i.value.trim() }; });
  el.disabled = true;
  call('apiManhadEmailsSave', list).then(function (l) { ST.mnmail = { list: l }; render(); toast('המיילים נשמרו'); })
    .catch(function (e) { el.disabled = false; fail(e); });
};


/* ---------- הצהרת נגישות (חובה לפי תקנות שוויון זכויות לאנשים עם מוגבלות) ---------- */
VIEWS.a11y = function () {
  var c = D.cfg.a11y || {};
  return ph('הצהרת נגישות', 'עודכנה ב-' + esc(c.updated || '')) +
    '<div class="sheet"><div class="bd a11y-doc">' +
    '<p>אנו רואים חשיבות בהנגשת האתר לכל המשתמשים, כולל אנשים עם מוגבלות. האתר הותאם לדרישות תקן ישראלי ת"י 5568 (המבוסס על הנחיות WCAG 2.0), ברמה AA.</p>' +
    '<h2>מה הותאם</h2><ul>' +
    '<li>ניווט מלא במקלדת, עם סימון ברור של הרכיב שבמיקוד, וקישור "דלג לתוכן הראשי" בתחילת הדף.</li>' +
    '<li>כל השדות, הכפתורים והחלונות מתויגים לקוראי מסך. בכל מעבר מסך המיקוד עובר לתוכן החדש.</li>' +
    '<li>ניגודיות צבעים לפי התקן, והמידע אינו מועבר בצבע בלבד (לכל סימון צבע יש גם טקסט).</li>' +
    '<li>האתר בעברית, מימין לשמאל, ומותאם למחשב, לטאבלט ולטלפון, כולל הגדלת טקסט בדפדפן.</li>' +
    '<li>לתרשימים יש תיאור טקסטואלי, והנתונים שלהם מוצגים גם בטבלאות.</li>' +
    '<li>חלון שנפתח שומר על המיקוד בתוכו, ובסגירה המיקוד חוזר לכפתור שפתח אותו.</li>' +
    '<li>כל מסכי האתר נבדקים אוטומטית בכלי axe לפני כל עדכון, גם מול WCAG 2.1 ו-2.2 ברמה AA.</li></ul>' +
    '<h2>מגבלות ידועות</h2><ul>' +
    '<li>' + esc(c.limits || 'אם נתקלתם ברכיב שאינו נגיש, נשמח לדעת ולתקן.') + '</li></ul>' +
    '<h2>פנייה בנושא נגישות</h2>' +
    '<p>נתקלתם בבעיה? פנו לרכז הנגישות, ונשתדל לטפל בפנייה בתוך 14 ימים:</p><dl class="kv">' +
    (c.name ? '<dt>שם</dt><dd>' + esc(c.name) + '</dd>' : '') +
    (c.email ? '<dt>מייל</dt><dd><a href="mailto:' + esc(c.email) + '" dir="ltr">' + esc(c.email) + '</a></dd>' : '') +
    (c.phone ? '<dt>טלפון</dt><dd dir="ltr" style="text-align:end">' + esc(c.phone) + '</dd>' : '') +
    '</dl></div></div>';
};


/* ---------- מצגת חודשית מנתוני האתר ---------- */
ACT.deckOpen = function () {
  var mons = monthly(X.valid).map(function (m) { return m.key; }).reverse();
  if (!mons.length) { toast('אין עדיין תצפיות.', 'err'); return; }
  openDlg({
    title: 'מצגת חודשית',
    html: '<div class="db"><p class="sub" style="margin-bottom:10px">המצגת נבנית מכל התצפיות בחודש שתבחר, מול החודש שלפניו. לוקח כחצי דקה.</p>' +
      '<div class="fld"><label for="dkM">חודש</label><select id="dkM" class="in">' + mons.map(function (k) { return '<option value="' + k + '">' + esc(monthLabel(k)) + '</option>'; }).join('') + '</select></div></div>' +
      '<div class="df"><button type="button" class="btn pri" data-act="deckGo">' + ic('doc') + 'הפק מצגת</button><button type="button" class="btn" data-act="dlgClose">ביטול</button></div>'
  });
};
ACT.deckGo = function (el) {
  var m = ($('#dkM') || {}).value;
  el.disabled = true; el.textContent = 'מפיק…';
  call('apiMonthDeck', m).then(function (r) {
    closeDlg(null);
    openDlg({ title: 'המצגת נוצרה', html: '<div class="db"><p>' + r.slides + ' שקפים על ' + esc(monthLabel(r.month)) + '. המצגת נשמרה לצד הגיליון בדרייב, ואפשר לערוך בה הכול.</p></div><div class="df"><a class="btn pri" href="' + esc(r.url) + '" target="_blank" rel="noopener">' + ic('ext') + 'פתח את המצגת</a><button type="button" class="btn" data-act="dlgClose">סגור</button></div>' });
  }).catch(function (e) { el.disabled = false; el.textContent = 'הפק מצגת'; fail(e); });
};

/* ---------- רשימות: שיפטים, שיעורים, תפקידים, מתצפתים, מחזורים ---------- */
var LISTS = [['shifts', 'שיפטים'], ['lessons', 'שיעורים בשיפט'], ['roles', 'תפקידי מתצפת'], ['observers', 'מתצפתים בתפקיד'], ['machzorim', 'מחזורים']];
ADM.lists = function () {
  var L = D.lists || {}, S = ST.lst || (ST.lst = { k: 'shifts', key: '' });
  var needKey = S.k === 'lessons' || S.k === 'observers';
  var keys = S.k === 'lessons' ? (L.shifts || []) : (S.k === 'observers' ? (L.roles || []) : []);
  if (needKey && keys.indexOf(S.key) === -1) S.key = keys[0] || '';
  var items = needKey ? ((S.k === 'lessons' ? L.lessons : L.observers) || {})[S.key] || [] : (L[S.k] || []);
  var h = '<div class="callout"><div class="x">הרשימות שמופיעות בטופס ההזנה. הן נשמרות בגיליון "נתונים" — כל רשימה בעמודה משלה. הסרה מהרשימה לא משנה תצפיות שכבר הוזנו.</div></div>';
  h += '<div class="bar"><select class="in" data-ch="lstK" aria-label="רשימה">' + LISTS.map(function (x) { return '<option value="' + x[0] + '"' + (x[0] === S.k ? ' selected' : '') + '>' + esc(x[1]) + '</option>'; }).join('') + '</select>' +
    (needKey ? '<select class="in" data-ch="lstKey" aria-label="' + (S.k === 'lessons' ? 'שיפט' : 'תפקיד') + '">' + keys.map(function (k) { return '<option' + (k === S.key ? ' selected' : '') + '>' + esc(k) + '</option>'; }).join('') + '</select>' : '') +
    '<span class="cnt">' + items.length + ' פריטים</span></div>';
  h += '<div class="sheet"><div class="bd"><div class="lst">' + (items.length ? items.map(function (v) {
    return '<span class="lst-i">' + esc(v) + '<button type="button" data-act="lstDel" data-v="' + esc(v) + '" aria-label="הסר ' + esc(v) + '">×</button></span>';
  }).join('') : '<span class="muted">הרשימה ריקה</span>') + '</div>' +
    '<div class="lst-add"><input id="lstNew" class="in" aria-label="פריט חדש" placeholder="' + (S.k === 'lessons' ? 'שם השיעור החדש' : 'פריט חדש') + '" maxlength="120">' +
    '<button type="button" class="btn pri" data-act="lstAdd">' + ic('plus') + 'הוסף</button></div>' +
    (S.k === 'shifts' || S.k === 'roles' ? '<p class="sub">' + (S.k === 'shifts' ? 'לשיפט חדש תיפתח גם עמודה לשיעורים שלו.' : 'לתפקיד חדש תיפתח גם עמודה למתצפתים בו.') + '</p>' : '') +
    '</div></div>';
  return h;
};
CH.lstK = function (el) { ST.lst = { k: el.value, key: '' }; render(); };
CH.lstKey = function (el) { ST.lst.key = el.value; render(); };
function lstCall(op, v, el) {
  var S = ST.lst;
  if (el) el.disabled = true;
  return call('apiListEdit', S.k, S.key, op, v).then(function (r) {
    D.lists = r.lists; render(); toast(op === 'add' ? 'נוסף: ' + v : 'הוסר: ' + v);
  }).catch(function (e) { if (el) el.disabled = false; fail(e); });
}
ACT.lstAdd = function (el) {
  var v = (($('#lstNew') || {}).value || '').trim();
  if (!v) { toast('כתוב את הפריט החדש.', 'err'); return; }
  lstCall('add', v, el);
};
ACT.lstDel = function (el) {
  var v = el.dataset.v;
  confirmBox({ title: 'הסרה מהרשימה', text: 'להסיר את "' + v + '"?\nתצפיות שכבר הוזנו לא ישתנו.', ok: 'הסר', danger: true })
    .then(function (yes) { if (yes) lstCall('del', v, el); });
};

/* ---------- שימוש באתר ---------- */
ADM.usage = function () {
  var U = ST.usage;
  if (!U) {
    ST.usage = 'loading';
    call('apiUsage').then(function (r) { ST.usage = r; if (ST.view === 'adm') render(); }).catch(function (e) { ST.usage = { err: cleanErr(e) }; if (ST.view === 'adm') render(); });
    return '<div class="sheet"><div class="bd">' + skel('para', 'טוען…') + '</div></div>';
  }
  if (U === 'loading') return '<div class="sheet"><div class="bd">' + skel('para', 'טוען…') + '</div></div>';
  if (U.err) return '<div class="sheet"><div class="empty">' + esc(U.err) + '</div></div>';
  var cut = new Date(toD(D.today).getTime() - 29 * 86400000), cutK = cut.getFullYear() + '-' + ('0' + (cut.getMonth() + 1)).slice(-2) + '-' + ('0' + cut.getDate()).slice(-2);
  var days = U.days.filter(function (d) { return d.d >= cutK; });
  var tot = 0, m = 0, users = {}, today = 0;
  days.forEach(function (d) {
    tot += d.n; m += d.m;
    if (d.d === D.today) today = Object.keys(d.u).length;
    Object.keys(d.u).forEach(function (e) { var x = users[e] || (users[e] = { e: e, n: 0, days: 0, last: '' }); x.n += d.u[e]; x.days++; if (d.d > x.last) x.last = d.d; });
  });
  var ul = Object.keys(users).map(function (k) { return users[k]; });
  var byEmail = {};
  X.valid.forEach(function (o) { if (o.by && o.d >= cutK) byEmail[o.by] = (byEmail[o.by] || 0) + 1; });
  ul.forEach(function (u) { u.obs = byEmail[u.e] || 0; });
  var cells = [
    '<div class="cell"><div class="k">כניסות ב-30 יום</div><div class="v">' + tot + '</div><div class="f">&nbsp;</div></div>',
    '<div class="cell"><div class="k">משתמשים שונים</div><div class="v">' + ul.length + '</div><div class="f">&nbsp;</div></div>',
    '<div class="cell"><div class="k">נכנסו היום</div><div class="v">' + today + '</div><div class="f">&nbsp;</div></div>',
    '<div class="cell"><div class="k">מהטלפון</div><div class="v">' + (tot ? Math.round(m / tot * 100) + '%' : '—') + '</div><div class="f">&nbsp;</div></div>'
  ];
  var pts = [];
  for (var i = 29; i >= 0; i--) {
    var dt = new Date(toD(D.today).getTime() - i * 86400000), k = dt.getFullYear() + '-' + ('0' + (dt.getMonth() + 1)).slice(-2) + '-' + ('0' + dt.getDate()).slice(-2);
    var rec = U.days.filter(function (d) { return d.d === k; })[0];
    pts.push({ x: i % 5 === 0 ? k.slice(8) + '/' + k.slice(5, 7) : '', y: rec ? rec.n : 0, tip: (rec ? rec.n : 0) + ' כניסות|' + fmtD(k) + (rec ? '|' + Object.keys(rec.u).length + ' משתמשים' : '') });
  }
  return '<div class="ledger" style="--n:4">' + cells.join('') + '</div>' +
    '<div class="sheet"><div class="hd"><h2>כניסות ביום</h2><span class="note">30 הימים האחרונים</span></div><div class="bd">' + colChart(pts, { label: 'כניסות ביום', h: 180, int: 1 }) + '</div></div>' +
    '<div class="sheet"><div class="hd"><h2>לפי משתמש</h2><span class="note">נשמר רק מי ומתי, לא מה נצפה</span></div>' + (ul.length ? table('usage', [
      { k: 'e', t: 'משתמש', f: function (u) { return '<span dir="ltr">' + esc(u.e) + '</span>'; } },
      { k: 'n', t: 'כניסות', n: 1 }, { k: 'days', t: 'ימים פעילים', n: 1 },
      { k: 'obs', t: 'תצפיות שהזין', n: 1 },
      { k: 'last', t: 'כניסה אחרונה', f: function (u) { return '<span class="num">' + fmtD(u.last) + '</span>'; } }
    ], ul, { sort: { k: 'n', d: 'd' } }) : '<div class="bd"><div class="muted">עוד אין נתוני שימוש.</div></div>') + '</div>';
};

ACT.editAllSet = function (el) {
  var on = el.dataset.on === '1';
  confirmBox({ title: 'עריכת תצפיות', text: on ? 'לאפשר לכל משתמש לערוך כל תצפית?' : 'להחזיר את הכלל: כל משתמש עורך רק את התצפיות שהוא הזין?', ok: on ? 'פתח לכולם' : 'רק מי שהזין' })
    .then(function (yes) {
      if (!yes) return;
      el.disabled = true;
      call('apiEditAllSet', on).then(function () { return reloadData(true); })
        .then(function () { toast(on ? 'כל משתמש יכול לערוך כל תצפית' : 'כל משתמש עורך רק את מה שהזין'); })
        .catch(function (e) { el.disabled = false; fail(e); });
    });
};


/* ---------- פניות: תקלות, הצעות ושגיאות אוטומטיות ---------- */
/* מי מחובר עם קוד, וניתוק מכשיר שאבד */
function devsHtml() {
  if (!ST.devs) {                       // נטען פעם אחת, ומחדש ב"רענן נתונים"
    ST.devs = 'loading';
    call('apiDevices').then(function (l) { ST.devs = l; if (ST.view === 'adm') render(); }).catch(function (e) { ST.devs = { err: cleanErr(e) }; if (ST.view === 'adm') render(); });
  }
  var h = '<div class="sheet"><div class="hd"><h2>מחוברים עם קוד</h2><span class="note">כניסה נשמרת 30 יום. טלפון אבד? נתק אותו כאן.</span></div>';
  if (ST.devs === 'loading') return h + '<div class="bd">' + skel('para', 'טוען…') + '</div></div>';
  if (ST.devs.err) return h + '<div class="empty">' + esc(ST.devs.err) + '</div></div>';
  if (!ST.devs.length) return h + '<div class="empty">אף אחד לא מחובר עם קוד כרגע.</div></div>';
  return h + '<div class="list rep-list">' + ST.devs.map(function (d) {
    return '<div class="li rep-i"><div class="rep-h"><b><bdi dir="ltr">' + esc(d.email) + '</bdi></b><span class="muted">' + (d.n === 1 ? 'מכשיר אחד' : d.n + ' מכשירים') + (d.dev ? ': ' + esc(d.dev) : '') + '</span>' +
      (d.at ? '<span class="muted">כניסה אחרונה <bdi dir="ltr">' + esc(d.at) + '</bdi></span>' : '') + '<span class="sp"></span>' +
      '<button type="button" class="btn sm danger" data-act="devOff" data-email="' + esc(d.email) + '">נתק</button></div></div>';
  }).join('') + '</div></div>';
}
ACT.devOff = function (el) {
  var e = el.dataset.email;
  confirmBox({ title: 'ניתוק מכשירים', text: 'לנתק את כל המכשירים של ' + e + '?\nכדי להיכנס שוב יהיה צריך קוד חדש במייל. שום תצפית לא נמחקת.', ok: 'נתק', danger: true }).then(function (yes) {
    if (!yes) return;
    call('apiDevicesOff', e).then(function (l) { ST.devs = l; render(); toast('המכשירים נותקו'); }).catch(fail);
  });
};

function loadReports() {
  ST.reports = 'loading';
  call('apiReports').then(function (r) { ST.reports = r; if (ST.view === 'adm') render(); })
    .catch(function (e) { ST.reports = { err: cleanErr(e), items: [] }; if (ST.view === 'adm') render(); });
}
var REP_KIND_CLS = { 'תקלה': 'red', 'הצעה לשיפור': 'blue', 'שגיאה אוטומטית': 'orange' };
var REP_ST_CLS = { 'חדש': 'yellow', 'בטיפול': 'blue', 'טופל': 'green', 'לא יטופל': 'plain' };
ADM.reports = function () {
  var R = ST.reports;
  if (!R || R === 'loading') return '<div class="sheet"><div class="bd">' + skel('para', 'טוען…') + '</div></div>';
  if (R.err) return '<div class="sheet"><div class="empty">' + esc(R.err) + '</div></div>';
  var F = ST.repF || (ST.repF = { st: 'open', k: '' });
  var list = R.items.filter(function (x) {
    if (F.st === 'open' && (x.st === 'טופל' || x.st === 'לא יטופל')) return false;
    return !F.k || x.kind === F.k;
  });
  var cnt = function (k) { return R.items.filter(function (x) { return x.kind === k && x.st !== 'טופל' && x.st !== 'לא יטופל'; }).length; };
  var h = '<div class="ledger" style="--n:3">' + ['תקלה', 'הצעה לשיפור', 'שגיאה אוטומטית'].map(function (k) {
    return '<div class="cell"><div class="k">' + k + ' — פתוחות</div><div class="v">' + cnt(k) + '</div><div class="f">&nbsp;</div></div>';
  }).join('') + '</div>';
  h += '<div class="bar">' + seg('repSt', F.st, [['open', 'פתוחות'], ['all', 'הכל']]) +
    sel('repK', F.k, 'כל הסוגים', ['תקלה', 'הצעה לשיפור', 'שגיאה אוטומטית']) +
    '<span class="cnt">' + list.length + ' פניות · מייל יומי אליך כשיש חדשות</span></div>';
  if (!list.length) return h + '<div class="sheet"><div class="empty"><b>אין פניות פתוחות</b>כשמשתמש ידווח על תקלה או יציע שיפור, או כשתהיה שגיאה במערכת, זה יופיע כאן.</div></div>';
  h += '<div class="sheet"><div class="list rep-list">' + list.map(function (x) {
    return '<div class="li rep-i"><div class="rep-h"><span class="chip ' + (REP_KIND_CLS[x.kind] || 'plain') + '">' + esc(x.kind) + '</span>' +
      '<span class="muted num">' + esc(x.t) + '</span><span class="muted">' + esc(x.who) + (x.view ? ' · ' + esc(x.view) : '') + '</span><span class="sp"></span>' +
      '<select class="in sm" data-ch="repSet" data-row="' + x.row + '" aria-label="סטטוס">' + (R.statuses || ['חדש', 'בטיפול', 'טופל', 'לא יטופל']).map(function (s) { return '<option' + (s === x.st ? ' selected' : '') + '>' + esc(s) + '</option>'; }).join('') + '</select></div>' +
      '<div class="rep-t">' + esc(x.text) + '</div>' +
      (x.tech || x.dev ? '<details class="rep-d"><summary>פרטים טכניים</summary><pre dir="ltr">' + esc([x.dev, x.ver ? 'גרסה ' + x.ver : '', x.tech].filter(Boolean).join('\n')) + '</pre></details>' : '') +
      '<div class="rep-n"><input class="in sm" id="rpn' + x.row + '" aria-label="תגובה / הערה" placeholder="הערה לעצמך (מה נעשה)" value="' + esc(x.note) + '"><button type="button" class="btn sm" data-act="repNote" data-row="' + x.row + '">שמור הערה</button></div></div>';
  }).join('') + '</div></div>';
  return h;
};
ACT.repSt = function (el) { ST.repF.st = el.dataset.val; render(); };
CH.repK = function (el) { ST.repF.k = el.value; render(); };
CH.repSet = function (el) {
  var row = +el.dataset.row, x = ST.reports.items.filter(function (i) { return i.row === row; })[0];
  call('apiReportSet', row, el.value, x ? x.note : null).then(function (r) { ST.reports = r; buildChrome(); render(); toast('עודכן: ' + el.value); }).catch(fail);
};
ACT.repNote = function (el) {
  var row = +el.dataset.row, x = ST.reports.items.filter(function (i) { return i.row === row; })[0];
  var note = ($('#rpn' + row) || {}).value || '';
  el.disabled = true;
  call('apiReportSet', row, x ? x.st : 'חדש', note).then(function (r) { ST.reports = r; render(); toast('ההערה נשמרה'); }).catch(function (e) { el.disabled = false; fail(e); });
};
