/* נגישות לפי התקן הישראלי (ת"י 5568), ובנוסף WCAG 2.1 ו-2.2 ברמה AA:
   axe-core רץ על כל מסך, במחשב ובנייד, כולל חלונות ומסך הכניסה.
   הרצה: node test/e2e-a11y.js   (חלק מ-npm test) */
const { open, settle, build, Server, OUT } = require('./e2e-lib.js');
const fs = require('fs'), path = require('path');
const AXE = fs.readFileSync(require.resolve('axe-core/axe.min.js'), 'utf8');
const TAGS = ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'];
// כבויים כברירת מחדל ב-axe: גודל מטרה (WCAG 2.2), כותרת עמודה ריקה, וכותרת ראשית לכל מסך
const RULES = { 'target-size': { enabled: true }, 'empty-table-header': { enabled: true }, 'page-has-heading-one': { enabled: true } };
let pass = 0, fail = 0;
const found = {};

async function check(p, where) {
  await p.addScriptTag({ content: AXE });
  const r = await p.evaluate(async ([tags, rules]) => {
    const res = await axe.run(document, { runOnly: { type: 'tag', values: tags }, rules, resultTypes: ['violations'] });
    return res.violations.map(v => ({ id: v.id, impact: v.impact, help: v.help, nodes: v.nodes.slice(0, 8).map(n => n.target.join(' ') + ' :: ' + (n.failureSummary || '').split('\n')[1]) }));
  }, [TAGS, RULES]);
  if (!r.length) { pass++; return; }
  fail++;
  r.forEach(v => { (found[v.id] = found[v.id] || { help: v.help, impact: v.impact, where: [], nodes: v.nodes }).where.push(where); });
}

(async () => {
  const T = build(); T.wb.props.W_TRACK = JSON.stringify({ n: Object.fromEntries(T.roster.slice(0, 30).map(r => [r.name, 1])), p: {} });
  const S = new Server(T.wb, [OUT + 'gas/SheetCode.gs', OUT + 'gas/WebApp.gs']);
  // מחשב ונייד במקביל, כל אחד בדפדפן משלו
  await Promise.all([['מחשב', { width: 1366, height: 900 }], ['נייד', { width: 390, height: 844 }]].map(async ([dev, vp]) => {
    const s = await open({ T, S, viewport: vp, touch: vp.width < 500 }); const p = s.page;
    const nav = async (v, extra) => { await p.evaluate(([v, e]) => { if (e) Object.assign(ST.tab, e); if (window.FORM) { FORM.dirty = false; FORM.saved = true; } go(v); }, [v, extra || null]); await settle(p); };
    await check(p, dev + ': בית');
    await nav('list'); await check(p, dev + ': תצפיות');
    await p.evaluate(() => go('obs', { r: X.valid.filter(o => o.dn)[0].r })); await settle(p); await p.waitForTimeout(250); await check(p, dev + ': תצפית');
    await nav('mash'); await check(p, dev + ': מש"קיות');
    await p.evaluate(() => { const n = Object.keys(X.byMash)[0]; go('card', { n }); }); await settle(p); await p.waitForTimeout(300); await check(p, dev + ': כרטיס');
    await p.evaluate(() => ACT.cmpOpen({ dataset: { n: ST.p.n } })); await settle(p); await check(p, dev + ': השוואת תצפיות'); await p.evaluate(() => closeDlg(null));
    await p.evaluate(() => go('sum', { n: ST.p.n })); await settle(p); await p.waitForTimeout(150); await check(p, dev + ': דף סיכום');
    await p.evaluate(() => { const o = X.valid.filter(o => o.dn && prevOf(o))[0]; ST.done = o.r; go('obs', { r: o.r }); }); await settle(p); await p.waitForTimeout(250); await check(p, dev + ': מסך סיום');
    await nav('home'); await p.evaluate(() => ACT.tour()); await check(p, dev + ': סיור'); await p.evaluate(() => ACT.tourEnd());
    await nav('rep', { rep: 'map' }); await p.evaluate(() => ACT.raSum({ dataset: { key: X.valid[0].ra } })); await settle(p); await check(p, dev + ': סיכום רשות'); await p.evaluate(() => closeDlg(null));
    for (const t of ['hub', 'who', 'nat', 'crit', 'dim', 'resp', 'obsv', 'month', 'follow', 'best', 'cmp', 'sc', 'boost', 'cohort', 'map']) { await nav('rep', { rep: t }); await p.waitForTimeout(150); await check(p, dev + ': דוחות/' + t); }
    for (const t of ['alerts', 'reco', 'risk', 'quality', 'log']) { await nav('care', { care: t }); await p.waitForTimeout(150); await check(p, dev + ': טיפול/' + t); }
    for (const t of ['users', 'reports', 'lists', 'usage', 'sys']) { await nav('adm', { adm: t }); await p.waitForTimeout(300); await check(p, dev + ': ניהול/' + t); }
    await nav('form'); await check(p, dev + ': טופס');
    await p.evaluate(() => { [1, 2, 3, 4, 5, 3].forEach((v, i) => { FORM.f.scores[i] = v; }); FORM.f.boost = Object.keys(X.people)[0]; FORM.f.boosts = [{ n: Object.keys(X.people)[1], f: 'טוב', note: '' }]; FORM.f.quotes = [{ t: 'ציטוט', s: true }]; render(); }); await settle(p); await check(p, dev + ': טופס עם ציונים, מתגברות וציטוטים');
    await p.evaluate(() => { const m = Object.keys(X.byMash).find(n => X.byMash[n].filter(o => o.dn && o.d <= D.today).length > 1); FORM.f.mashakit = m; render(); ACT.rdOpen({ dataset: {} }); }); await settle(p); await p.waitForTimeout(250); await check(p, dev + ': התצפית הקודמת לצד הטופס'); await p.evaluate(() => ACT.rdClose());
    await p.evaluate(() => ACT.fPreview()); await settle(p); await check(p, dev + ': תצוגה מקדימה'); await p.evaluate(() => closeDlg(null));
    await p.evaluate(() => ACT.bankOpen()); await settle(p); await check(p, dev + ': בנק המלצות');
    await p.evaluate(() => closeDlg(null));
    await p.evaluate(() => ACT.bankOpen({ dataset: { f: 'keep' } })); await settle(p); await check(p, dev + ': בנק ניסוחים לשימור');
    await p.evaluate(() => closeDlg(null));
    await p.evaluate(() => ACT.fCancel()); await settle(p); await check(p, dev + ': ביטול תצפית');
    await p.evaluate(() => closeDlg(null));
    await p.evaluate(() => { FORM.f.mashakit = Object.keys(X.byMash)[0]; draftWrite(); FORM.saved = true; go('home'); }); await settle(p); await check(p, dev + ': בית עם "תצפית באמצע"');
    await p.evaluate(() => { lsDel(DRAFT_KEY); go('form'); }); await settle(p);
    await p.evaluate(() => { FORM.dirty = false; FORM.saved = true; go('a11y'); }); await settle(p); await check(p, dev + ': הצהרת נגישות');
    await p.evaluate(() => ACT.appHow()); await settle(p); await check(p, dev + ': התקנה כאפליקציה');
    await p.evaluate(() => closeDlg(null));
    await p.evaluate(() => ACT.reportOpen()); await settle(p); await check(p, dev + ': דיווח תקלה');
    await p.evaluate(() => closeDlg(null));
    await nav('concl'); await p.waitForTimeout(150); await check(p, dev + ': מסקנות');
    await nav('rep', { rep: 'nat' }); await p.evaluate(() => ACT.fltOpen()); await settle(p); await check(p, dev + ': חלון סינון');
    await p.evaluate(() => closeDlg(null));
    await p.evaluate(() => ACT.gSearch()); await p.fill('#gsQ', 'מק'); await p.waitForTimeout(150); await check(p, dev + ': חיפוש');
    await p.evaluate(() => closeDlg(null));
    await p.evaluate(() => go('talk', { r: X.valid.filter(o => o.dn)[0].r })); await settle(p); await p.waitForTimeout(300); await check(p, dev + ': שיחת משוב');
    // מצב כהה — אותם מסכים עיקריים
    await p.evaluate(() => ACT.theme()); await settle(p);
    await nav('home'); await check(p, dev + ' כהה: בית');
    await p.evaluate(() => go('obs', { r: X.valid.filter(o => o.dn)[0].r })); await settle(p); await p.waitForTimeout(250); await check(p, dev + ' כהה: תצפית');
    await p.evaluate(() => { const n = Object.keys(X.byMash)[0]; go('card', { n }); }); await settle(p); await p.waitForTimeout(300); await check(p, dev + ' כהה: כרטיס');
    await p.evaluate(() => go('sum', { n: ST.p.n })); await settle(p); await check(p, dev + ' כהה: דף סיכום');
    for (const t of ['hub', 'who', 'nat', 'crit', 'month', 'boost', 'cmp']) { await nav('rep', { rep: t }); await p.waitForTimeout(150); await check(p, dev + ' כהה: דוחות/' + t); }
    for (const t of ['alerts', 'quality']) { await nav('care', { care: t }); await p.waitForTimeout(150); await check(p, dev + ' כהה: טיפול/' + t); }
    await nav('adm', { adm: 'sys' }); await p.waitForTimeout(300); await check(p, dev + ' כהה: ניהול/sys');
    await nav('form'); await check(p, dev + ' כהה: טופס');
    await p.evaluate(() => { const m = Object.keys(X.byMash).find(n => X.byMash[n].filter(o => o.dn && o.d <= D.today).length > 1); FORM.f.mashakit = m; render(); ACT.rdOpen({ dataset: {} }); }); await settle(p); await p.waitForTimeout(250); await check(p, dev + ' כהה: התצפית הקודמת לצד הטופס'); await p.evaluate(() => ACT.rdClose());
    await p.evaluate(() => { FORM.f.klass = 'ז1'; draftWrite(); FORM.saved = true; go('home'); }); await settle(p); await check(p, dev + ' כהה: בית עם "תצפית באמצע"');
    await p.evaluate(() => { lsDel(DRAFT_KEY); go('form'); }); await settle(p);
    await p.evaluate(() => { FORM.dirty = false; ACT.theme(); });
    await s.browser.close();
  }));
  // מסך הכניסה בקוד
  const g = await open({ T, S, email: '' }); await check(g.page, 'מסך כניסה'); await g.browser.close();

  Object.keys(found).forEach(id => {
    const f = found[id];
    console.log('  ✗ ' + id + ' (' + f.impact + '): ' + f.help + '\n     איפה: ' + f.where.slice(0, 6).join(', ') + (f.where.length > 6 ? ' ועוד ' + (f.where.length - 6) : '') +
      '\n     ' + f.nodes.join('\n     '));
  });
  console.log('\n' + (fail ? '✗ ' : '✓ ') + pass + ' עברו, ' + fail + ' נכשלו (נגישות)');
  process.exit(fail ? 1 : 0);
})().catch(e => { console.error('A11Y CRASHED:', e.message.split('\n').slice(0, 6).join('\n')); process.exit(1); });
