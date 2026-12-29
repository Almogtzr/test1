/* מעבר ביקורת: צילומי מסך מנקודת המבט של משתמשים שונים (לא חלק מ-npm test).
   node test/review.js  ->  shots/review/*.png  +  shots/review/*.html (מיילים) */
const { open, settle, build, Server, OUT } = require('./e2e-lib.js');
const fs = require('fs');
const DIR = OUT + 'shots/review/';
fs.mkdirSync(DIR, { recursive: true });

(async () => {
  const T = build(); T.wb.props.W_OPEN = '1';
  const S = new Server(T.wb, [OUT + 'gas/SheetCode.gs', OUT + 'gas/WebApp.gs']);
  const errs = [];
  const shot = async (p, name, full) => { await settle(p); await p.waitForTimeout(250); await p.screenshot({ path: DIR + name + '.png', fullPage: !!full }); };

  // ---- מפקדת / מנה"ד בטלפון (משתמש רגיל, נכנסת בקוד) ----
  let s = await open({ T, S, email: 'mefakedet@gmail.com', viewport: { width: 390, height: 844 }, touch: true }); let p = s.page;
  await shot(p, 'm-home', true);
  await p.evaluate(() => go('form', {})); await shot(p, 'm-form', true);
  await p.evaluate(() => { FORM.dirty = false; FORM.saved = true; go('list'); }); await shot(p, 'm-list');
  await p.evaluate(() => go('obs', { r: X.valid.filter(o => o.dn)[0].r })); await p.waitForTimeout(300); await shot(p, 'm-obs', true);
  await p.evaluate(() => go('talk', { r: X.valid.filter(o => o.dn)[0].r })); await p.waitForTimeout(300); await shot(p, 'm-talk', true);
  await p.evaluate(() => go('mash')); await shot(p, 'm-mash');
  await p.evaluate(() => { const n = Object.keys(X.byMash)[3]; go('card', { n }); }); await p.waitForTimeout(400); await shot(p, 'm-card', true);
  for (const t of ['nat', 'crit', 'dim', 'resp', 'obsv', 'month', 'cmp', 'sc', 'map']) { await p.evaluate(t => { ST.tab.rep = t; go('rep'); }, t); await shot(p, 'm-rep-' + t, true); }
  await p.evaluate(() => go('care')); await shot(p, 'm-care', true);
  errs.push(...s.errors); await s.ctx.close();

  // ---- מנה"ד במחשב ----
  s = await open({ T, S, email: 'manhad@cyber.org.il' }); p = s.page;
  await shot(p, 'd-home', true);
  for (const t of ['nat', 'crit', 'dim', 'resp', 'obsv', 'month', 'follow']) { await p.evaluate(t => { ST.tab.rep = t; go('rep'); }, t); await shot(p, 'd-rep-' + t, true); }
  for (const t of ['alerts', 'reco', 'risk', 'quality']) { await p.evaluate(t => { ST.tab.care = t; go('care'); }, t); await shot(p, 'd-care-' + t, true); }
  await p.evaluate(() => go('form', {})); await shot(p, 'd-form', true);
  errs.push(...s.errors); await s.ctx.close();

  // ---- מיילים: משוב למש"קית, סיכום שבועי, סיכום למנה"ד ----
  const a = S.call('almogt@cyber.org.il', 'apiInit');
  const o = a.obs.filter(x => x.dn && x.s !== null)[0];
  T.wb.mail.push({ to: 'mash@gmail.com', subject: 'משוב', htmlBody: S.call('almogt@cyber.org.il', 'apiFbDraft', [o.r, o.m + '|' + o.d]).html });
  S.call('almogt@cyber.org.il', 'apiManhadEmailsSave', [[...new Set(a.obs.map(x => x.mn).filter(Boolean))].slice(0, 2).map((n, i) => ({ name: n, email: 'mn' + i + '@gmail.com' }))]);
  try { S.call('almogt@cyber.org.il', 'wRunWeekly_'); } catch (e) { console.log('weekly:', e.message); }
  T.wb.mail.forEach((m, i) => fs.writeFileSync(DIR + 'mail-' + i + '.html', '<meta charset="utf-8"><p style="font:12px Arial;color:#888">To: ' + m.to + ' · ' + m.subject + '</p>' + m.htmlBody));
  const b = await require('playwright').chromium.launch();
  const pg = await b.newPage({ viewport: { width: 700, height: 900 } });
  for (let i = 0; i < T.wb.mail.length; i++) { await pg.goto('file://' + DIR + 'mail-' + i + '.html'); await pg.screenshot({ path: DIR + 'mail-' + i + '.png', fullPage: true }); }
  await b.close();
  console.log(T.wb.mail.map((m, i) => i + ': ' + m.to + ' — ' + m.subject).join('\n'));
  console.log(errs.length ? 'ERRORS:\n' + errs.join('\n') : 'NO JS ERRORS');
  process.exit(0);
})().catch(e => { console.error(e); process.exit(1); });
