const { open, settle, build } = require('./e2e-lib.js');
const T = build();
T.wb.props.W_TRACK = JSON.stringify({ n: Object.fromEntries(T.roster.slice(0, 30).map(r => [r.name, 1])), p: {} });
(async () => {
  const which = process.argv[2] || 'desktop';
  const mobile = which === 'mobile';
  const s = await open({ T, viewport: mobile ? { width: 390, height: 844 } : { desktop: { width: 1366, height: 900 }, wide: { width: 1850, height: 1070 }, xwide: { width: 2560, height: 1300 }, tablet: { width: 820, height: 1100 } }[which], dpr: mobile ? 2 : 1, touch: mobile });
  const p = s.page;
  const shot = async (name, full) => { await settle(p); await p.screenshot({ path: __dirname + `/../shots/${which}-${name}.png`, fullPage: full !== false }); };
  const nav = async v => { await p.evaluate(v => go(v), v); await settle(p); };
  await shot('home');
  await nav('list'); await shot('list', false);
  await p.evaluate(() => go('obs', { r: X.valid[3].r })); await settle(p); await p.waitForTimeout(200); await shot('obs');
  await nav('mash'); await shot('mash', false);
  await p.evaluate(() => { const n = Object.keys(X.byMash).sort((a, b) => X.byMash[b].length - X.byMash[a].length)[0]; go('card', { n }); }); await shot('card');
  await nav('rep'); await shot('rep-hub'); await p.evaluate(() => { ST.tab.rep = 'nat'; render(); }); await shot('rep-nat');
  for (const t of ['crit', 'dim', 'resp', 'obsv', 'month', 'follow', 'mad', 'cmp', 'sc', 'boost', 'cohort', 'map', 'best']) { await p.evaluate(t => { ST.tab.rep = t; render(); }, t); await shot('rep-' + t, t === 'crit' || t === 'follow' || t === 'cohort' || t === 'boost'); }
  await p.evaluate(() => { ST.tab.rep = 'month'; ST.rep.month = monthly(X.valid).slice(-1)[0].key; render(); }); await shot('rep-month-one');
  await p.evaluate(() => { ST.rep.month = ''; ST.tab.rep = 'map'; render(); ACT.raSum({ dataset: { key: X.valid[0].ra } }); }); await shot('ra', false); await p.evaluate(() => { closeDlg(null); ST.tab.rep = 'nat'; render(); return chartCanvas(document.querySelector('#main .chart').closest('.sheet')).then(c => { document.body.insertAdjacentHTML('beforeend', '<img id="cv" style="position:fixed;inset:0;z-index:999;max-width:100%" src="' + c.toDataURL() + '">'); }); }); await shot('chart-img', false); await p.evaluate(() => { document.getElementById('cv').remove(); });
  await nav('concl'); await shot('concl'); await nav('a11y'); await shot('a11y');
  await nav('care'); await shot('care-alerts', false);
  for (const t of ['reco', 'risk', 'quality', 'log']) { await p.evaluate(t => { ST.tab.care = t; render(); }, t); await settle(p); await shot('care-' + t, false); }
  await p.evaluate(() => ACT.reportOpen()); await settle(p); await shot('report-dlg', false); await p.evaluate(() => closeDlg(null));
  await p.evaluate(() => { call('apiReport', 'תקלה', 'הכפתור "סיים תצפית" לא מגיב בטלפון אחרי שמילאתי את כל הציונים', 'טופס', 'שורה 12', 'iOS · Safari · 390px'); call('apiReport', 'הצעה לשיפור', 'כדאי להוסיף בדוח המתצפתים סינון לפי מחוז', 'דוחות', '', 'Windows · Chrome'); });
  await p.waitForTimeout(300);
  await nav('adm'); await settle(p); await shot('adm-users', false);
  await p.evaluate(() => { ST.tab.adm = 'sys'; render(); }); await shot('adm-sys');
  for (const t of ['reports', 'lists', 'usage']) { await p.evaluate(t => { ST.tab.adm = t; render(); }, t); await settle(p); await p.waitForTimeout(200); await shot('adm-' + t, false); }
  await nav('form'); await shot('form-empty');
  await p.evaluate(() => { const o = X.valid.filter(o => o.dn && o.m)[0]; Object.assign(FORM.f, { mashakit: o.m, rashut: o.ra, school: o.sc, shift: o.sh, klass: "ז'2", observer: o.ob }); FORM.f.scores = [5, 4, 3, 2, 5, null]; FORM.f.keep = 'פתיחה חדה שחיברה את התלמידים'; render(); }); await settle(p); await shot('form-full');
  await p.evaluate(() => { FORM.f.scores[5] = 4; render(); scrollTo(0, 900); }); await settle(p); await p.waitForTimeout(600); await shot('form-mid', false); await p.evaluate(() => { FORM.saved = true; });
  await nav('home'); await p.evaluate(() => ACT.gSearch()); await p.fill('#gsQ', (await p.evaluate(() => X.valid[0].m)).split(' ')[0]); await p.waitForTimeout(150); await shot('search', false);
  await p.keyboard.press('Escape'); await p.evaluate(() => { ST.tab.rep = 'crit'; go('rep'); }); await settle(p);
  await p.emulateMedia({ media: 'print' }); await shot('print-crit'); await p.emulateMedia({ media: 'screen' });
  await p.evaluate(() => go('talk', { r: X.valid.filter(o => o.dn).slice(-1)[0].r })); await settle(p); await p.waitForTimeout(300); await shot('talk');
  await p.evaluate(() => ACT.theme()); await nav('home'); await shot('dark-home');
  await p.evaluate(() => { const n = Object.keys(X.byMash).sort((a, b) => X.byMash[b].length - X.byMash[a].length)[0]; go('card', { n }); }); await shot('dark-card', false);
  await p.evaluate(() => { ST.tab.rep = 'crit'; go('rep'); }); await shot('dark-rep-crit', false);
  await nav('form'); await shot('dark-form', false);
  await p.evaluate(() => { FORM.dirty = false; ACT.theme(); });
  // 3.17
  const top = () => p.evaluate(() => Object.keys(X.byMash).sort((a, b) => X.byMash[b].length - X.byMash[a].length)[0]);
  await p.evaluate(() => { const o = X.valid.filter(o => o.dn && o.s && prevOf(o) && prevOf(o).s < o.s)[0]; ST.done = o.r; go('obs', { r: o.r }); }); await settle(p); await p.waitForTimeout(250); await shot('done', false);
  const nm = await top();
  await p.evaluate(n => go('sum', { n }), nm); await settle(p); await p.waitForTimeout(250); await shot('sum');
  await p.evaluate(n => { go('card', { n }); ACT.cmpOpen({ dataset: { n } }); }, nm); await settle(p); await p.waitForTimeout(250); await shot('cmp', false); await p.evaluate(() => closeDlg(null));
  await nav('form'); await p.evaluate(() => { const o = X.valid.filter(o => o.dn && o.m)[0]; Object.assign(FORM.f, { mashakit: o.m, rashut: o.ra, school: o.sc, shift: o.sh, klass: "ז'2", observer: o.ob, keep: 'פתיחה חדה שחיברה את התלמידים', improve: 'לתת יותר זמן לתרגול עצמאי', scores: [4, 4, 3, 5, 4, 4] }); render(); ACT.fPreview(); }); await settle(p); await shot('preview', false);
  await p.evaluate(() => { closeDlg(null); FORM.dirty = false; FORM.saved = true; }); await nav('home'); await p.evaluate(() => ACT.tour()); await shot('tour', false); await p.evaluate(() => ACT.tourEnd());
  console.log(s.errors.length ? s.errors.join('\n') : 'NO JS ERRORS (' + which + ')');
  await s.browser.close();
})().catch(e => { console.error('E2E FAILED:', e.message); process.exit(1); });
