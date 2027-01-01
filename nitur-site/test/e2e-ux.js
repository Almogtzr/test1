/* חוויית השימוש של גרסה 3.17, בדפדפן אמיתי מול קוד השרת (בסימולציה).
   הרצה: node test/e2e-ux.js   (חלק מ-npm test) */
const { open, settle, build, Server, OUT } = require('./e2e-lib.js');
const { chromium } = require('playwright');
let pass = 0, fail = 0;
const ok = (c, m) => { if (c) pass++; else { fail++; console.log('  ✗ FAIL: ' + m); } };
const sec = t => console.log('\n— ' + t);
const txt = (p, s) => p.locator(s).first().innerText();
const srv = T => new Server(T.wb, [OUT + 'gas/SheetCode.gs', OUT + 'gas/WebApp.gs']);
const PHONE = { viewport: { width: 390, height: 844 }, touch: true };

(async () => {
  const browser = await chromium.launch(), errs = [];
  const T = build(); T.wb.props.W_TRACK = JSON.stringify({ n: Object.fromEntries(T.roster.slice(0, 30).map(r => [r.name, 1])), p: {} });
  const S = srv(T);
  const goer = p => async (v, prm, tab) => { await p.evaluate(([v, prm, tab]) => { if (tab) ST.tab.rep = tab; if (FORM) { FORM.saved = true; FORM.dirty = false; } go(v, prm || {}, { force: true }); }, [v, prm, tab]); await settle(p); };

  const wide = async () => {
    const s = await open({ browser, T, S }), p = s.page, goTo = goer(p); await settle(p);
    sec('ברכה (2)');
    ok(await p.evaluate(() => [6, 13, 19, 23, 3].map(dayPart).join() === 'בוקר טוב,צהריים טובים,ערב טוב,לילה טוב,לילה טוב'), 'הברכה לפי השעה');
    const g = await p.evaluate(() => {
      const real = isMine, l = X.valid.filter(o => o.dn), set = l.filter(o => o.fb !== 'כן').slice(0, 2), dr = X.drafts; X.drafts = [];
      window.isMine = o => set.includes(o); const h = document.createElement('div'); h.innerHTML = greetHtml(); window.isMine = real; X.drafts = dr; return h.textContent;
    });
    ok(g === 'יש לך 2 משובים לסמן.', 'מה מחכה לי: ' + g);

    sec('לוח שנה (5)');
    const day = await p.evaluate(() => { const b = $('.cal .cd[data-act]:last-of-type') || $('.cal .cd[data-act]'), d = b.dataset.x.slice(4); b.click(); return { d, n: X.valid.filter(o => o.d === d).length }; }); await settle(p);
    ok(await p.evaluate(x => ST.view === 'list' && listRows().length === x.n && listRows().every(o => o.d === x.d), day), 'לחיצה על יום פותחת בדיוק את התצפיות שלו (' + day.n + ')');
    ok(await p.locator('.qf-b.x').count() === 1, 'הסינון של היום מוצג כתג');
    await p.click('.qf-b.x'); await settle(p);
    ok(await p.evaluate(() => listRows().length === X.valid.length || listRows().length > 100), 'הסרת התג מחזירה את כל התצפיות');

    sec('סינון מהיר ועמודות (27, 29)');
    for (const [k, v] of [['st', 'low'], ['when', 'm'], ['st', 'nofb']]) {
      const sel = `.qf-b[data-k="${k}"][data-val="${v}"]`, n = +(await txt(p, sel + ' span')); await p.click(sel); await settle(p);
      ok(await p.evaluate(() => listRows().length) === n && await p.getAttribute(sel, 'aria-pressed') === 'true', 'תצפיות, כפתור ' + v + ': המספר עליו (' + n + ') הוא מספר השורות');
      await p.click(sel); await settle(p);
    }
    await goTo('mash');
    for (const v of ['never', 'low', 'mon', 'nomd']) {
      const sel = `.qf-b[data-val="${v}"]`, n = +(await txt(p, sel + ' span')); await p.click(sel); await settle(p);
      ok(await p.evaluate(() => mashRows().length) === n, 'מש"קיות, כפתור ' + v + ': ' + n);
      await p.click(sel); await settle(p);
    }
    const th = () => p.locator('#main table.t >> nth=0').locator('thead th').count(), c0 = await th();
    await p.click('[data-act="colsOpen"]'); const off = await p.locator('.cols-l input:not(:disabled)').first().getAttribute('value');
    ok(await p.locator('.cols-l input:disabled').count() >= 1, 'עמודת השם תמיד מוצגת');
    await p.uncheck(`.cols-l input[value="${off}"]`); await p.click('[data-act="colsSave"]'); await settle(p);
    ok(await th() === c0 - 1 && /מתוך/.test(await txt(p, '.colb')), 'עמודה שהוסתרה נעלמת מהטבלה');
    await p.reload(); await p.waitForFunction(() => document.getElementById('gate').hidden); await settle(p); await goTo('mash');
    ok(await th() === c0 - 1, 'הבחירה נשמרת אחרי רענון');
    await p.click('[data-act="colsOpen"]'); await p.click('[data-act="colsAll"]'); await settle(p);
    ok(await th() === c0, '"כל העמודות" מחזיר הכל');

    sec('כרטיס: גשר, השוואה, דף סיכום (16, 17, 20)');
    const n = await p.evaluate(() => Object.keys(X.byMash).sort((a, b) => X.byMash[b].length - X.byMash[a].length)[0]), tot = await p.evaluate(n => X.ms[n].total, n);
    await goTo('card', { n });
    ok(await p.locator('.bridge .br-s').count() === Math.min(tot, await p.locator('.bridge .br-s').count()) && await p.locator('.bridge .br-s').count() > 1, 'הגשר מציג את התצפיות');
    await p.click('[data-act="cmpOpen"]'); await settle(p);
    ok(await p.locator('.cmp-r').count() === await p.evaluate(() => D.cfg.criteria.length), 'השוואה: כל הקריטריונים זה מול זה');
    const same = await p.evaluate(() => { const o = X.byRow[+$('#cmpa').value], w = X.byRow[+$('#cmpb').value], c = [...$$('.cmp-r')[0].querySelectorAll('.cmp-c b')].map(e => +e.textContent); return !o || !w || (c[0] === o.c[0] && c[1] === w.c[0]); });
    ok(same, 'השוואה: המספרים הם של התצפיות שנבחרו');
    const second = await p.locator('#cmpa option').nth(1).getAttribute('value'); await p.selectOption('#cmpa', second); await settle(p);
    ok(await p.inputValue('#cmpa') === second, 'אפשר להחליף תצפית');
    await p.evaluate(() => closeDlg(null));
    await goTo('sum', { n }); await p.waitForTimeout(150);
    ok((await txt(p, '.sum h1')).trim() === n && await p.locator('.sum .br-s').count() > 1, 'דף סיכום על המש"קית');
    const pdf = await p.pdf({ format: 'A4', preferCSSPageSize: true }), pages = (pdf.toString('latin1').match(/\/Type\s*\/Page[^s]/g) || []).length;
    ok(pages === 1, 'דף הסיכום מודפס בעמוד אחד (' + pages + ')');

    sec('תצפית, סיום, טופס (8, 11, 13, 21)');
    const o = await p.evaluate(() => { const o = X.valid.filter(o => o.dn && o.s && prevOf(o) && prevOf(o).s !== null && prevOf(o).s !== o.s)[0]; return { r: o.r, m: o.m, s: o.s, d: Math.round(Math.abs(o.s - prevOf(o).s) * 10) / 10 }; });
    await goTo('obs', { r: o.r });
    ok(await p.locator('.ohero').count() === 1 && (await txt(p, '.o-dl')).includes(String(o.d)), 'תצפית: השינוי מהפעם הקודמת (' + o.d + ')');
    await p.evaluate(r => { ST.done = r; render(); }, o.r); await settle(p);
    ok((await txt(p, '.done')).includes(o.m), 'מסך סיום עם שם המש"קית'); await p.click('[data-act="doneOff"]'); await settle(p);
    ok(await p.locator('.done').count() === 0, '"לתצפית המלאה" סוגר את מסך הסיום');
    await goTo('form'); await p.evaluate(n => { ACT.pkMashSet ? 0 : 0; FORM.f.mashakit = n; render(); }, n); await settle(p);
    const was = await p.evaluate(n => { const l = X.valid.filter(o => o.m === n && o.dn).sort((a, b) => a.d < b.d ? 1 : -1)[0]; return l.c[1]; }, n);
    const mark = await p.locator('.rub[data-rub="1"] [data-was="1"]').count();
    ok(mark === (typeof was === 'number' ? 1 : 0) && (!mark || (await p.getAttribute('.rub[data-rub="1"] [data-was="1"]', 'class')).includes('rv' + was)), 'הציון הקודם (' + was + ') מסומן על הסולם');
    await p.evaluate(() => { FORM.f.keep = 'שימור לבדיקה'; FORM.f.quotes = [{ t: 'ציטוט פנימי', s: true }]; render(); }); await p.click('[data-act="fPreview"]:visible'); await settle(p);
    const pv = await txt(p, '.pv'); ok(pv.includes(n) && pv.includes('שימור לבדיקה') && !pv.includes('ציטוט פנימי'), 'תצוגה מקדימה: המשוב, בלי מה שלא נשלח למש"קית');
    await p.evaluate(() => { closeDlg(null); FORM.saved = true; FORM.dirty = false; lsDel(DRAFT_KEY); });

    sec('דוחות (33, 34, 35, 37)');
    await goTo('home'); await p.click('.rail [data-nav="rep"]'); await settle(p);
    const L = await p.evaluate(() => repList());
    ok(await p.locator('.hub-c').count() === L.length && L.length === 15, 'דף הפתיחה: כרטיס לכל אחד מ-' + L.length + ' הדוחות');
    for (const t of L) {
      const card = (await txt(p, `.hub-c[data-t="${t}"] .hub-s`)).trim();
      await p.click(`.hub-c[data-t="${t}"]`); await settle(p); if (t === 'best') await p.waitForTimeout(150);
      const say = (await txt(p, '#main .say')).trim(), bad = /undefined|NaN|null|—/.test(say);
      ok(say.length > 12 && !bad && (say === card || t === 'cmp' || t === 'best'), 'משפט מסקנה בדוח ' + t + ': ' + say);
      await p.click('.back[data-t="hub"]'); await settle(p);
    }
    sec('3.20: במי לצפות');
    await p.click('.hub-c[data-t="who"]'); await settle(p);
    const w = await p.evaluate(() => { const W = whoNext(), L = W.list; return {
      n: L.length, sum: Object.values(W.by).reduce((a, b) => a + b.length, 0), uniq: new Set(L.concat(W.rest).map(r => r.n)).size === L.length + W.rest.length,
      never: X.universe.filter(n => !X.ms[n].total).every(n => L.some(r => r.n === n && r.k === 'never')),
      low: X.universe.filter(n => { const s = X.ms[n]; return s.lastScore !== null && s.lastScore < 65; }).every(n => L.concat(W.rest).some(r => r.n === n && r.k === 'low')),
      rest: L.every(r => !r.st.total || r.st.age > 14) && W.rest.every(r => r.st.age <= 14), sorted: L.every((r, i) => !i || L[i - 1].pts >= r.pts), why: L.every(r => r.why.length), k: Object.keys(W.by).filter(k => W.by[k].length), f: L[0].n }; });
    ok(w.n > 0 && w.sum === w.n && w.uniq, 'כל מש"קית מופיעה פעם אחת, תחת סיבה עיקרית אחת (' + w.n + ')');
    ok(w.never && w.low, 'כל מי שטרם נצפתה וכל מי שהציון האחרון שלה נמוך נמצאות בדוח'); ok(w.rest, 'מי שנצפתה ב-14 הימים האחרונים לא מומלצת עכשיו'); ok(w.sorted && w.why, 'הסדר לפי המשקל, ולכל אחת יש סיבה');
    ok((await txt(p, '.who-c')).includes(w.f), 'הראשונה ברשימה היא הכרטיס הראשון');
    for (const k of w.k) { await p.click(`[data-act="whoK"][data-val="${k}"]`); await settle(p); const m = +(await txt(p, `[data-act="whoK"][data-val="${k}"]`)).match(/\((\d+)\)/)[1]; ok(await p.evaluate(() => TBLS.find(t => t.id === 'who' || t.cols.some(c => c.k === 'why')).data.length) === m, 'סינון לפי סיבה ' + k + ': ' + m); }
    await p.click('[data-act="whoK"][data-val="all"]'); await settle(p);
    const pc = await p.evaluate(() => [1, 2, 3, 4].map(i => whoNext().list.filter(r => r.pr === i).length));
    // 3.31: הכללים שאלמוג קבע. כל מקרה נבנה על מש"קית אחת, והמצב מוחזר בסוף
    const R31 = await p.evaluate(() => {
      const ob = D.obs, ro = D.roster, n = X.universe.find(x => X.ms[x].total), base = ob.find(o => o.m === n && o.s !== null && o.dn), out = {};
      const day = k => { const d = toD(D.today); d.setDate(d.getDate() - k); return isoOf(d); };
      const run = (sc, mc, tr, cr) => { D.obs = ob.filter(o => o.m !== n).concat(sc.map((s, i) => Object.assign({}, base, { r: 90000 + i, s: s, c: cr || [3, 3, 3, 3, 3, 3], fo: '', sh: 'Shift2Tech', d: day(20 + 5 * (sc.length - i)) })));
        D.roster = ro.map(r => r.n === n ? Object.assign({}, r, { mc: mc || "ט'", tr: tr || 'גשרים' }) : r); recompute(); const r = whoNext().list.find(x => x.n === n); return r ? { k: r.k, pts: r.pts, pr: r.pr, why: r.why.join(' | ') } : null; };
      out.old = run([]); out.new1 = run([], "יא'"); out.new2 = run([], 'מחזור י"א'); out.ten = run([], "י'"); out.newLow = run([50, 50], "יא'");
      out.s64 = run([64, 64]); out.s65 = run([65, 65]); out.s67 = run([67, 67]); out.d15 = run([90, 75]); out.d16 = run([90, 74]); out.both = run([85, 60]); out.twice = run([60, 60]); out.weak = run([85, 60], '', '', [2, 2, 2, 3, 3, 3]);
      out.mad = run([80, 80], "ט'", 'מדמ"ח'); out.nomad = run([80, 80]); out.madN = run([], "ט'", 'מדמ"ח');
      D.obs = ob; D.roster = ro; recompute(); return out; });
    ok(R31.new1.pr === 3 && R31.new2.pts === R31.new1.pts && /חדשה בתוכנית/.test(R31.new1.why) && R31.old.pr <= 2 && R31.old.pts > R31.new1.pts && R31.ten.pts === R31.old.pts, 'מחזור י"א: חדשה, עדיפות בינונית, אחרי ותיקה שטרם נצפתה');
    ok(R31.newLow.k === 'low' && R31.newLow.pr === 1, 'חדשה שנצפתה עם ציונים נמוכים: הכללים הרגילים');
    ok(R31.s64.k === 'low' && [R31.s65, R31.s67].every(x => !x || (x.k !== 'low' && !/מתחת/.test(x.why))), 'הסף הוא מתחת ל-65, לא כולל 65');
    ok((!R31.d15 || R31.d15.k !== 'drop') && R31.d16.k === 'drop' && R31.d16.pts >= 40 && R31.both.k === 'low' && /ירידה/.test(R31.both.why) && R31.both.pts === 45 && R31.twice.pts === 63 && R31.twice.pr === 1, 'ירידה של יותר מ-15 היא סיבה בפני עצמה. יחד עם ציון נמוך נספר פעם אחת, ופעמיים ברצף דחוף');
    ok(R31.weak.pts === R31.both.pts && /לבדוק במיוחד/.test(R31.weak.why), 'קריטריונים חלשים מוצגים בלי נקודות');
    ok(JSON.stringify(R31.mad) === JSON.stringify(R31.nomad) && R31.madN.pts === R31.old.pts, 'מסלול מדמ"ח לא משנה את העדיפות');
    const A33 = await p.evaluate(() => { const ro = D.roster, nm = D.newMash, n = X.universe.find(x => !X.ms[x].total); const t = mc => { D.roster = ro.map(r => r.n === n ? Object.assign({}, r, { mc }) : r); D.newMash = { [n]: isoOf(new Date(toD(D.today).getTime() - 30 * 864e5)) }; recompute(); return (X.alerts.find(a => a.kind === 'new' && a.m === n) || {}).sev; }; const o = [t("יא'"), t("ט'")]; D.roster = ro; D.newMash = nm; recompute(); return o; });
    ok(A33.join() === '2,1', 'התראה אחרי 30 יום: מחזור י"א "לטיפול", מחזור אחר "קריטי"');
    // 3.32: הניקוד מוסבר, וההסבר מסתכם בדיוק לניקוד
    const X32 = await p.evaluate(() => { const W = whoNext(), A = Object.values(W.all); return { all: A.length === X.universe.length, sum: A.every(r => r.parts.reduce((s, x) => s + x.p, 0) === r.pts && Number.isInteger(r.pts)), none: (A.find(r => !r.k) || {}).n, wait: (W.rest[0] || {}).n, top: W.list[0].n, parts: W.list[0].parts, pts: W.list[0].pts }; });
    ok(X32.all && X32.sum, 'לכל מש"קית יש פירוט, וסכום הסיבות שווה לניקוד');
    const c1 = await txt(p, '.who-c'); ok(X32.parts.every(x => c1.includes(x.t) && c1.includes(x.p ? '+' + x.p : '0')) && c1.includes(X32.pts + ' נקודות'), 'בהמלצה הראשונה: כל סיבה עם הנקודות שלה');
    ok(await p.evaluate(() => { const r = $('#main table.t tbody tr'), w = whoNext().all[r.dataset.n]; return w.parts.every(x => r.textContent.includes(x.t)) && r.textContent.includes(w.pts); }), 'גם בטבלה');
    await p.click('[data-act="whoHow"]'); await p.waitForSelector('.who-gd');
    const gd = await txt(p, '.who-gd'); ok(await p.evaluate(g => [WHO_W.never, WHO_W.fresh, WHO_W.goal, WHO_LOW, WHO_DROP, WHO_REST, 60, 45, 20].every(v => g.includes(String(v))), gd) && /י"א/.test(gd) && /מדמ"ח/.test(gd), 'הסבר כללי על המחוון');
    await p.click('.dlg .df [data-act="dlgClose"]'); await settle(p);
    for (const [n, re] of [[X32.top, /מקום 1 מתוך \d+/], [X32.wait, /עוד מוקדם לחזור אליה/], [X32.none, /אין כרגע צורך/]]) { if (!n) continue; await p.evaluate(n => go('card', { n }), n); await settle(p); ok(re.test(await txt(p, '.who-x')), 'בכרטיס: ' + re.source); if (n === X32.top) ok(await p.evaluate(() => { const r = $$('.who-x .who-r1').map(e => e.getBoundingClientRect()); return r.length > 1 && r.every((b, i) => Math.abs(b.right - r[0].right) < 2 && b.height < 60 && (!i || b.top >= r[i - 1].bottom - 1)); }), 'השורות והסכום מיושרים זה מתחת לזה'); }
    await p.evaluate(() => { ST.tab.rep = 'who'; go('rep'); }); await settle(p);
    ok(pc.reduce((a, b) => a + b, 0) === w.n && await p.evaluate(() => whoNext().list.every((r, i, L) => !i || L[i - 1].pr <= r.pr)), 'עדיפות לכל מש"קית, מהדחופה לרגילה: ' + pc);
    ok(await p.evaluate(() => { const at = whoPri; return at(60) === 1 && at(59) === 2 && at(45) === 2 && at(44) === 3 && at(20) === 3 && at(19) === 4; }), 'גבולות העדיפות');
    for (let i = 1; i <= 4; i++) if (pc[i - 1]) {
      const b = `[data-act="whoP"][data-val="${i}"]`; ok(+(await txt(p, b + ' b')) === pc[i - 1], 'עדיפות ' + i + ': המספר בכפתור'); await p.click(b); await settle(p);
      ok(await p.locator('#main table.t tbody tr').count() === Math.min(40, pc[i - 1]) && await p.locator(`#main table.t tbody tr:not([data-pr="${i}"]),.who-c:not(.pr${i})`).count() === 0 && await p.getAttribute(b, 'aria-pressed') === 'true', 'עדיפות ' + i + ': רק היא מוצגת'); await p.click(b); await settle(p);
    }
    if (await p.locator('[data-act="whoRa"]').count()) {
      const r0 = p.locator('[data-act="whoRa"]').first(), ra = await r0.getAttribute('data-key'), c = +(await r0.locator('b').innerText()); await r0.click(); await settle(p);
      ok(await p.locator('#main table.t tbody tr').count() === c && (await txt(p, '.fbar')).includes(ra), 'לחיצה על רשות מסננת אליה: ' + c); await p.click('[data-act="fltClear"]'); await settle(p);
    }
    const ne = await p.evaluate(() => X.universe.find(n => !X.ms[n].total)); await p.evaluate(n => { ST.flt['rep:who'] = { m: [n] }; render(); }, ne); await settle(p);
    ok(!ne || (await txt(p, '.who-c')).includes(ne), 'סינון למש"קית בלי אף תצפית עדיין מציג את ההמלצה'); await p.evaluate(() => { delete ST.flt['rep:who']; fltSave(); render(); }); await settle(p);
    await p.click('.who-c'); await settle(p); ok(await p.evaluate(n => ST.view === 'card' && ST.p.n === n, w.f), 'לחיצה על המלצה פותחת את הכרטיס שלה');
    await goTo('rep', {}, 'hub');
    const nat = await p.evaluate(() => repSay('nat')); ok(nat.includes(String(await p.evaluate(() => f1(X.nat.avg)))), 'המספר במשפט הוא הממוצע של הדוח');
    await p.click('.hub-c[data-t="nat"]'); await settle(p);
    const bars = await p.locator('#main .hit[data-x^="sc:"]').count(); let sum = 0;
    for (let i = 0; i < bars; i++) {
      const b = p.locator('#main .hit[data-x^="sc:"]').nth(i), lab = await b.getAttribute('aria-label'); await b.focus(); await p.keyboard.press('Enter'); await settle(p);
      const c = await p.evaluate(() => listRows().length); sum += c; ok(ok_num(lab, c), 'עמודה "' + lab + '" פותחת ' + c + ' תצפיות'); await goTo('rep', {}, 'nat');
    }
    ok(sum === await p.evaluate(() => X.valid.filter(o => o.s !== null).length), 'סכום כל העמודות = כל התצפיות עם ציון');
    const ra = await p.evaluate(() => { const r = X.valid[0].ra; ST.flt['rep:nat'] = { ra: [r] }; render(); return r; }); await settle(p);
    await p.locator('#main .hit[data-x^="mon:"]').last().click(); await settle(p);
    ok(await p.evaluate(r => ST.view === 'list' && (l => l.length > 0 && l.every(o => o.ra === r))(withFilter(fltOf('list'), listRows)), ra), 'הסינון של הדוח עובר לרשימה');
    await p.evaluate(() => { ST.flt = {}; fltSave(); ST.list.x = null; });
    await goTo('rep', {}, 'crit'); const seg = p.locator('.stack [data-x^="cr:"]').first(), sl = await seg.getAttribute('aria-label'); await seg.click(); await settle(p);
    ok(ok_num(sl.split(':').pop(), await p.evaluate(() => listRows().length)), 'צבע בהתפלגות פותח את התצפיות: ' + sl);
    await goTo('rep', {}, 'nat');
    const im = await p.evaluate(() => chartCanvas($('#main .chart').closest('.sheet')).then(c => { const d = c.getContext('2d').getImageData(0, 0, c.width, c.height).data; let k = 0; for (let i = 0; i < d.length; i += 4) if (d[i + 2] > 150 && d[i] < 90) k++; return { w: c.width, png: c.toDataURL().slice(0, 14), k }; }));
    ok(im.w > 400 && im.png === 'data:image/png' && im.k > 500, 'הגרף הופך לתמונה, עם העמודות הכחולות');
    await p.evaluate(() => { Object.defineProperty(navigator, 'clipboard', { value: undefined, configurable: true }); }); await p.click('#main .img-b >> nth=0'); await p.waitForSelector('.ch-img');
    ok(/\.png$/.test(await p.getAttribute('.dlg a[download]', 'download')), 'כשההעתקה חסומה: התמונה נפתחת, עם הורדה'); await p.evaluate(() => closeDlg(null));
    errs.push(...s.errors); await s.ctx.close();
  };
  const ok_num = (lab, c) => c === 1 ? /תצפית אחת|(^|\D)1(\D|$)/.test(lab) : new RegExp('(^|\\D)' + c + '(\\D|$)').test(lab);

  const phone = async () => {
    const T2 = build(), s = await open({ browser, T: T2, S: srv(T2), ...PHONE }), p = s.page, goTo = goer(p); await settle(p);
    sec('טלפון: בית מקוצר, פס פעולות, החלקה (40, 41, 42)');
    ok(await p.locator('.fold').count() >= 5 && await p.locator('.fold[open]').count() === 0, 'חלקי הבית מקופלים');
    await p.tap('.fold[data-fold] >> nth=1 >> summary'); await settle(p); await p.evaluate(() => render()); await settle(p);
    ok(await p.locator('.fold[open]').count() === 1, 'חלק שנפתח נשאר פתוח אחרי עדכון');
    ok(await p.evaluate(() => $('#thumb').hidden), 'בבית אין פס פעולות');
    const sw = async dx => { await p.evaluate(dx => { const m = $('#main'), x = dx > 0 ? 80 : 310, tgt = $('#main .hero, #main h1') || m; const t = X => new Touch({ identifier: 1, target: tgt, clientX: X, clientY: 200 }); tgt.dispatchEvent(new TouchEvent('touchstart', { bubbles: true, touches: [t(x)], changedTouches: [t(x)] })); tgt.dispatchEvent(new TouchEvent('touchend', { bubbles: true, touches: [], changedTouches: [t(x + dx)] })); }, dx); await settle(p); };
    await sw(150); ok(await p.evaluate(() => ST.view) === 'list', 'החלקה ימינה: תצפיות');
    ok(await p.evaluate(() => { const b = $('#thumb').getBoundingClientRect(); return !$('#thumb').hidden && b.bottom <= innerHeight && $$('#thumb button').every(x => x.offsetHeight >= 44); }), 'פס פעולות למטה, כפתורים בגודל אצבע');
    await sw(150); ok(await p.evaluate(() => ST.view) === 'mash', 'עוד החלקה: מש"קיות');
    await sw(150); ok(await p.evaluate(() => ST.view === 'rep' && ST.tab.rep === 'hub'), 'עוד החלקה: דוחות, בדף הפתיחה');
    await sw(-150); ok(await p.evaluate(() => ST.view) === 'mash', 'החלקה שמאלה חוזרת'); await sw(-40); ok(await p.evaluate(() => ST.view) === 'mash', 'תנועה קצרה לא מעבירה מסך');
    await goTo('rep', {}, 'nat'); await sw(150); ok(await p.evaluate(() => ST.tab.rep) === 'month', 'בתוך דוח: ללשונית הבאה');
    await p.tap('#thumb [data-t="hub"]'); await settle(p); ok(await p.locator('.hub-c').count() > 10, '"כל הדוחות" מפס הפעולות');
    const o = await p.evaluate(() => { const o = X.valid.filter(o => o.dn)[0]; return { r: o.r, m: o.m }; });
    await goTo('obs', { r: o.r }); await p.tap('#thumb button:last-child'); await settle(p); ok(await p.locator('.dlg .opt').count() >= 3, 'תצפית: "עוד" פותח את שאר הפעולות'); await p.evaluate(() => closeDlg(null));
    const bad = [];
    for (const w of [390, 1366]) { await p.setViewportSize({ width: w, height: 844 }); for (const [v, prm, t] of [['sum', { n: o.m }], ['card', { n: o.m }], ['obs', { r: o.r }], ['rep', {}, 'hub'], ['rep', {}, 'map']]) { await goTo(v, prm, t); const x = await p.evaluate(() => document.documentElement.scrollWidth - innerWidth); if (x > 1) bad.push(w + ' ' + v + ' ' + x); } }
    ok(!bad.length, 'בלי גלילה לצד במסכים החדשים ' + bad);
    errs.push(...s.errors); await s.ctx.close();
  };

  const other = async () => {
    const T3 = build(), S3 = srv(T3);
    sec('משתמש רגיל: בלי לוח שנה, עם סיור (5, 45)');
    const s = await open({ browser, T: T3, S: S3, email: 'guest.m@gmail.com', tour: true }), p = s.page; await p.waitForSelector('.tour-c');
    ok(await p.locator('.cal').count() === 0 && await p.evaluate(() => calHtml() === ''), 'לוח השנה לא מוצג למי שאינו המנהל');
    const seen = [];
    for (let i = 0; i < 4; i++) { seen.push(await txt(p, '.tour-c h2')); ok(await p.evaluate(() => { const c = $('.tour-c').getBoundingClientRect(); return c.left >= 0 && c.right <= innerWidth && c.top >= 0 && c.bottom <= innerHeight; }), 'צעד ' + (i + 1) + ' כולו במסך'); await p.click('.tour-c .btn.pri'); }
    ok(new Set(seen).size === 4 && await p.locator('.tour').count() === 0, 'ארבעה צעדים, ונסגר בסיום');
    await p.reload(); await p.waitForFunction(() => document.getElementById('gate').hidden); await p.waitForTimeout(1000);
    ok(await p.locator('.tour').count() === 0, 'הסיור לא חוזר בכניסה הבאה');
    errs.push(...s.errors); await s.ctx.close();
    sec('טעינה ומעברים (48, 49)');
    const m = await open({ browser, T: T3, S: S3, motion: true }), q = m.page; await settle(q);
    ok(await q.evaluate(() => { go('list'); return $('#main').classList.contains('enter') && getComputedStyle($('#main')).animationName !== 'none'; }), 'מעבר עדין בין מסכים');
    await q.waitForTimeout(700); ok(await q.evaluate(() => !$('#main').classList.contains('enter')), 'המעבר מסתיים ולא נשאר');
    await q.emulateMedia({ reducedMotion: 'reduce' }); ok(await q.evaluate(() => { go('mash'); const c = getComputedStyle($('#main')); return c.animationName === 'none' || parseFloat(c.animationDuration) < .01; }), 'בלי תנועה למי שביקש פחות תנועה');
    await q.evaluate(() => { window.__LAG = 1200; const o = X.valid.filter(o => o.dn)[0]; go('obs', { r: o.r }); }); ok(await q.locator('.skel[role="status"]').count() >= 1, 'בזמן טעינה: צורת התוכן'); await q.waitForTimeout(1600); ok(await q.locator('.skel').count() === 0, 'והתוכן מחליף אותה');
    errs.push(...m.errors); await m.ctx.close();
  };
  /* 3.18: מה שנמצא בסבב הניסיון */
  const rough = async () => {
    const T3 = build(), S3 = srv(T3), real = S3.call.bind(S3), cells = T3.wb.getSheetByName('ניטור תצפיות').cells;
    let bad = false; S3.call = (e, f, a) => { if (f === 'apiObservation' && bad) throw new Error('תקלה זמנית בקריאה.'); return real(e, f, a); };
    const init = () => { window.__SAVE_IDLE_MS = 300; window.__SAVE_MAX_MS = 900; };
    const s = await open({ browser, T: T3, S: S3, ...PHONE, init }), p = s.page; await settle(p);
    const saved = () => p.waitForFunction(() => ST.view === 'obs', null, { timeout: 8000 });
    sec('3.18: עריכה ראשונה, טעינה שנכשלה, חזרה לאותו מקום');
    const r = await p.evaluate(() => X.valid.find(o => o.dn && o.s !== null).r);
    await p.evaluate(r => go('form', { r }), r); await settle(p); await p.waitForFunction(() => FORM && !FORM.loading);
    await p.fill('#fPers', 'עריכה ראשונה'); await p.tap('.savebar .pri'); await saved();
    ok(cells[r - 1].includes('עריכה ראשונה'), 'עריכה ראשונה בגיליון שעמודות האתר עוד לא בו: נשמרת, בלי "מישהו אחר שמר"');
    ok((await p.innerText('.toasts')).includes('השינויים נשמרו'), 'עריכה: "השינויים נשמרו"');

    const d = cells.findIndex((x, i) => i > 4 && x[2] && x[38] === false) + 1; cells[d - 1][32] = 'טקסט קיים בטיוטה'; bad = true;
    await p.evaluate(d => { DETAIL = {}; go('form', { r: d }); }, d); await settle(p); await p.waitForFunction(() => FORM && !FORM.loading);
    ok(await p.locator('[data-act="fReload"]').count() === 1 && await p.locator('.savebar').count() === 0, 'טעינה שנכשלה: כפתור "טען שוב", בלי טופס ריק');
    await p.evaluate(() => { FORM.f.klass = "ז'9"; formTouch(); }); await p.waitForTimeout(1300);
    ok(cells[d - 1][32] === 'טקסט קיים בטיוטה', 'הטקסט שבגיליון לא נמחק בשמירה האוטומטית');
    bad = false; await p.tap('[data-act="fReload"]'); await settle(p); await p.waitForFunction(() => FORM && !FORM.loading);
    ok(await p.inputValue('#fKeep') === 'טקסט קיים בטיוטה', '"טען שוב" מביא את הטקסט');

    await p.evaluate(() => { FORM.saved = true; ST.list.st = 'low'; go('list', {}, { force: true }); }); await settle(p);
    await p.evaluate(() => window.scrollTo(0, 900)); await p.waitForTimeout(80); const y = await p.evaluate(() => scrollY);
    await p.evaluate(() => [...document.querySelectorAll('#main .li')].find(e => e.getBoundingClientRect().top > 150).click()); await settle(p);
    ok(await p.evaluate(() => scrollY) === 0, 'תצפית נפתחת מלמעלה');
    await p.tap('.back'); await settle(p);
    ok(y > 300 && Math.abs(await p.evaluate(() => scrollY) - y) < 50, 'חזרה לרשימה מאותו מקום');

    sec('3.18: הקלדה בזמן שהמשוב הקודם נטען');
    await p.evaluate(() => { DETAIL = {}; go('form'); }); await settle(p);
    await p.evaluate(() => { window.__LAG = 900; formSetMash(X.universe.find(n => X.ms[n].total >= 2)); render(); });
    ok(await p.locator('#fPrev .skel').count() === 1, 'המשוב הקודם עוד נטען');
    await p.focus('#fKeep'); await p.keyboard.type('פתחה את השיעור בשאלה, והכיתה הקשיבה', { delay: 45 });
    await p.waitForFunction(() => !document.querySelector('#fPrev .skel'), null, { timeout: 5000 }); await p.keyboard.type(' עד הסוף');
    ok(await p.evaluate(() => $('#fKeep').value === 'פתחה את השיעור בשאלה, והכיתה הקשיבה עד הסוף' && document.activeElement.id === 'fKeep' && FORM.f.keep === $('#fKeep').value), 'המשוב הקודם הופיע באמצע ההקלדה, והסמן לא זז');
    await p.evaluate(() => { window.__LAG = 0; FORM.saved = true; });

    sec('3.18: מסכים קטנים');
    await p.evaluate(() => { go('home', {}, { force: true }); go('form'); }); await settle(p);
    ok(await p.evaluate(() => [...document.querySelectorAll('#main input:not([type=checkbox]):not([type=radio]),#main select,#main textarea')].every(e => parseFloat(getComputedStyle(e).fontSize) >= 16)), 'כל השדות 16px ומעלה, ולכן אייפון לא מגדיל את הדף');
    for (const [w, h, t] of [[320, 568, 'mad'], [320, 568, 'map'], [344, 882, 'mad'], [1536, 730, 'boost']]) {
      await p.setViewportSize({ width: w, height: h }); await p.evaluate(t => { ST.tab.rep = t; go('rep'); }, t); await settle(p); await p.waitForTimeout(200);
      ok(await p.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth), 'בלי גלישה לצד: ' + t + ' ב-' + w);
    }
    errs.push(...s.errors); await s.ctx.close();
  };
  const prevRead = async () => {
    sec('3.19: התצפית הקודמת, מתוך הטופס');
    for (const [dev, o] of [['מחשב', { viewport: { width: 1366, height: 640 } }], ['טלפון', PHONE]]) {
      const T3 = build(), s = await open({ browser, T: T3, S: srv(T3), ...o }), p = s.page, ph = dev === 'טלפון'; await settle(p);
      const v = await p.evaluate(() => {
        const m = X.universe.find(n => (X.byMash[n] || []).filter(o => o.dn && o.d <= D.today).length >= 2), l = X.byMash[m].filter(o => o.dn && o.d <= D.today).sort((a, b) => a.d < b.d ? 1 : a.d > b.d ? -1 : b.r - a.r);
        go('form'); formSetMash(m); render(); return { m, r: l[0].r, r2: l[1].r, c: l[0].c, n: l.length, crit: D.cfg.criteria.map(c => c.label) };
      }); await settle(p); await p.waitForFunction(() => !document.querySelector('#fPrev .skel'));
      const x = await p.evaluate(r => DETAIL[r], v.r), x2 = await p.evaluate(r => new Promise(ok => { loadDetail(r); const t = setInterval(() => { if (DETAIL[r]) { clearInterval(t); ok(DETAIL[r]); } }, 30); }), v.r2);
      ok((await p.locator('.lp-b b').allInnerTexts()).join() === v.c.map(c => typeof c === 'number' ? c : c === '-' ? 'לא נצפה' : '—').join(), dev + ': בסיכום הציון של כל קריטריון');
      const sum = await txt(p, '.sheet.follow'); ok(sum.includes(x.improve.trim()) && sum.includes(x.keep.trim()), dev + ': בסיכום נקודות לשיפור ולשימור');

      await p.evaluate(() => { FORM.f.klass = "ז'7"; formTouch(); $('#fKeep').value = 'טקסט באמצע'; FORM.f.keep = 'טקסט באמצע'; window.__F = FORM; });
      await p.click('.lp-open'); await settle(p);
      const body = () => p.locator('#rdB').innerText();
      ok((await body()).includes(x.improve.trim()), dev + ': החלונית נפתחה עם המשוב המילולי');
      let b = await body(); ok(v.crit.every(c => b.includes(c)) && x.details.filter(d => d && d !== '-').every(d => b.includes(d.trim())), dev + ': בחלונית כל הקריטריונים והפירוט שלהם');
      ok(await p.evaluate(() => ST.view === 'form' && FORM === window.__F && !_dlg && $('#fKeep').value === 'טקסט באמצע'), dev + ': נשארים בטופס, ומה שהוזן במקום');
      ok(await p.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth), dev + ': בלי גלישה לצד');
      ok(await p.evaluate(() => { const r = $('#rd').getBoundingClientRect(); return innerWidth < 960 ? r.top > 200 && r.bottom <= innerHeight + 1 : [...document.querySelectorAll('.fgrid>*')].every(e => { const q = e.getBoundingClientRect(); return q.left >= r.right - 1 || q.right <= r.left + 1; }); }), dev + ': החלונית לא מכסה את הטופס');

      await p.evaluate(() => { $('#rdB').scrollTop = 120; });
      if (!ph) {
        await p.click('.rub[data-rub="1"] .rv4');
        await p.fill('#fImp', 'כתיבה כשהחלונית פתוחה');
        ok(await p.evaluate(() => FORM.f.scores[1] === 4 && FORM.f.improve === 'כתיבה כשהחלונית פתוחה' && !!RD), 'ממלאים ציון וטקסט כשהחלונית פתוחה');
        await p.evaluate(() => render()); await settle(p);
        ok(await p.evaluate(() => !!$('#rd') && Math.abs($('#rdB').scrollTop - 120) < 2), 'ציור מחדש של הטופס לא סוגר את החלונית ולא מזיז אותה');
      }
      await p.click(`#rdL [data-r="${v.r2}"]`); await settle(p); b = await body();
      ok(x2.improve ? b.includes(x2.improve.trim()) : true, dev + ': עוברים לתצפית מוקדמת יותר'); ok(await p.locator('#rdL button').count() === Math.min(8, v.n), dev + ': כל התצפיות הקודמות לבחירה');
      await p.evaluate(r => { delete DETAIL[r]; DETAIL[r] = { err: 'אין חיבור', details: [] }; rdFill(); }, v.r2);
      await p.click('[data-act="rdRetry"]'); await p.waitForFunction(r => DETAIL[r] && !DETAIL[r].err, v.r2); await settle(p);
      ok(!(await body()).includes('אין חיבור'), dev + ': טעינה שנכשלה: "נסה שוב" מביא את התצפית');
      if (ph) {
        await p.evaluate(() => $('#fKlass').focus()); await p.waitForTimeout(60);
        ok(!(await p.locator('#rd').count()), 'טלפון: כשמתחילים לכתוב החלונית מפנה מקום');
      } else { await p.keyboard.press('Escape'); ok(!(await p.locator('#rd').count()) && await p.evaluate(() => ST.view === 'form' && !document.body.classList.contains('rd-on')), 'Escape סוגר את החלונית, והטופס נשאר'); }
      await p.evaluate(() => $('#st5').scrollIntoView()); await p.click('.sb-prev'); await settle(p);
      ok(await p.locator('#rd').count() === 1 && await p.getAttribute('.sb-prev', 'aria-expanded') === 'true', dev + ': נפתחת גם מהסרגל, מכל מקום בטופס');
      await p.click('.rd-x'); await p.evaluate(() => $('.lp-c').scrollIntoView({ block: 'center' })); await p.click('.lp-b >> nth=4'); await settle(p);
      ok(await p.evaluate(() => { const a = $('[data-rdc="4"]').getBoundingClientRect(), c = $('#rdB').getBoundingClientRect(); return a.top >= c.top - 1 && a.top < c.bottom - 30; }), dev + ': לחיצה על ציון פותחת את הקריטריון שלו');
      const oth = await p.evaluate(m => X.universe.find(n => n !== m && X.ms[n].total), v.m);
      await p.evaluate(n => { formSetMash(n); render(); }, oth); await settle(p);
      ok(!(await p.locator('#rd').count()), dev + ': מש"קית אחרת — החלונית נסגרת');
      await p.click('.lp-open'); await p.evaluate(() => { FORM.saved = true; go('home', {}, { force: true }); }); await settle(p);
      ok(!(await p.locator('#rd').count()) && await p.evaluate(() => !document.body.classList.contains('rd-on')), dev + ': יציאה מהטופס סוגרת את החלונית');
      errs.push(...s.errors); await s.ctx.close();
    }
  };
  const who322 = async () => {
    sec('3.22: תפקידים ושמות, ומי שירדה מקובץ השיוך');
    const T4 = build(), map = T4.wb.getSheetByName('מיפוי'), hdr = map.cells[0][0] === 'מש"קית' ? 0 : 1;
    const mk = (n, i) => { const r = map.cells[hdr + 1].slice(); r[0] = n; r[1] = '77' + i; r[9] = 'לא מופיעה בקובץ השיוך'; map.appendRow(r); };
    mk('ירדה בלי תצפית', 1);
    const seen = T4.wb.getSheetByName('ניטור תצפיות').cells[4][2];
    map.cells.forEach((r, i) => { if (i > hdr && r[0] === seen) r[9] = 'לא מופיעה בקובץ השיוך'; });
    const S4 = srv(T4);
    for (const [dev, o] of [['מחשב', { viewport: { width: 1366, height: 800 } }], ['טלפון', PHONE]]) {
      const s = await open({ browser, T: T4, S: S4, ...o }), p = s.page; await settle(p);
      if (dev === 'מחשב') {
        ok(await p.evaluate(n => [n, 'ירדה בלי תצפית'].every(x => X.universe.indexOf(x) === -1 && !X.risk.some(s => s.n === x) && whoNext().list.concat(whoNext().rest).every(s => s.n !== x)), seen), 'מי שירדה לא בפעילות, לא בסיכון ולא בהמלצות');
        ok(await p.evaluate(n => X.valid.some(o => o.m === n) && responsibility('mn').every(r => r.names.indexOf('ירדה בלי תצפית') === -1), seen), 'התצפיות עליה נשארות, והכיסוי לא סופר אותה');
        await p.evaluate(n => go('card', { n }), seen); await settle(p);
        ok(/ירדה מקובץ השיוך/.test(await txt(p, '#main')), 'בכרטיס שלה כתוב שהיא לא בקובץ');
      }
      await p.evaluate(() => go('form')); await settle(p);
      const names = async () => p.evaluate(() => $$('.dlg .opt[data-i] b').map(b => b.textContent));
      const pickRole = async t => { await p.click('[data-act="pkRole"]'); await p.waitForSelector('.dlg .opts'); await p.locator('.dlg .opt[data-i]', { hasText: t }).first().click(); await settle(p); };
      const first = async () => p.evaluate(() => { const g = $$('.dlg .opts > *'), out = []; let n = 0; g.forEach(e => { if (e.classList.contains('grp')) n++; else if (n === 1) out.push(e.querySelector('b').textContent); }); return out; });
      for (const [role, f] of [['מנהד אזורי', 'mn'], ['מפקדת', 'mf']]) {
        await pickRole(role); await p.click('[data-act="pkObserver"]'); await p.waitForSelector('.dlg .opts');
        const f1 = await first(), all = await p.evaluate(f => uniq(D.roster.filter(r => !r.sus && !r.g).map(r => r[f])), f);
        ok(all.every(n => f1.indexOf(n) !== -1), dev + ': ' + role + ': כל השמות מקובץ השיוך מופיעים ראשונים');
        await p.click('.dlg [data-act="dlgClose"]'); await settle(p);
      }
      if (dev === 'טלפון') await p.click('[data-act="pkRole"]').then(() => p.waitForTimeout(250)).then(() => p.screenshot({ path: 'shots/ux-pick-role.png' })).then(() => p.click('.dlg [data-act="dlgClose"]'));
      await p.click('[data-act="pkRole"]'); ok(await p.evaluate(() => $('.dlg [data-new]').offsetHeight < 60), dev + ': כפתור ההוספה בגובה של שורה'); await p.click('.dlg [data-act="dlgClose"]'); await settle(p);
      // תפקיד חדש: כל הרשימה, ושם חדש
      const role = 'תפקיד ' + dev, nm = 'שם חדש ' + dev;
      await p.click('[data-act="pkRole"]'); await p.click('.dlg [data-new]'); await p.keyboard.type(role); await p.click('.dlg [data-custom]'); await settle(p);
      ok((await txt(p, '[data-act="pkRole"] .v')).trim() === role, dev + ': אפשר להוסיף תפקיד חדש');
      await p.click('[data-act="pkObserver"]'); await p.waitForSelector('.dlg .opts');
      const n = await names(), every = await p.evaluate(() => uniq(D.obs.map(o => o.ob)));
      ok(every.every(x => n.indexOf(x) !== -1) && n.length === new Set(n).size, dev + ': לתפקיד לא מוכר מוצעת כל הרשימה, בלי כפילויות');
      if (dev === 'טלפון') await p.screenshot({ path: 'shots/ux-pick-name.png' });
      await p.click('.dlg [data-new]'); await p.keyboard.type(nm); await p.keyboard.press('Enter'); await settle(p);
      ok((await txt(p, '[data-act="pkObserver"] .v')).trim() === nm, dev + ': אפשר להוסיף שם חדש, גם במקש Enter');
      const back = await p.evaluate(async ([role, nm]) => { const m = X.universe[0]; formSetMash(m); FORM.f.school = 'x'; const r = await call('apiSave', { f: FORM.f }); D = await call('apiRefresh'); recompute(); return [roleList().indexOf(role) !== -1, roleNames(role).join()]; }, [role, nm]);
      ok(back[0] && back[1] === nm, dev + ': אחרי שמירה התפקיד והשם מוצעים לכולם');
      await p.evaluate(() => { FORM.saved = true; }); errs.push(...s.errors); await s.ctx.close();
    }
  };
  const fb325 = async () => {
    sec('3.25: המשוב יוצא מהמייל של מי שצפה');
    const T5 = build(), S5 = srv(T5), who = 'tester@cyber.org.il';
    T5.wb.props.W_EDIT_ALL = '1';
    for (const [dev, o] of [['מחשב', { viewport: { width: 1366, height: 800 } }], ['טלפון', PHONE]]) {
      const phone = dev === 'טלפון';
      const a = await open({ browser, T: T5, S: S5, email: who, ...o }), p = a.page; await settle(p);
      if (phone) await p.evaluate(() => { window.isPhone = () => true; });
      const r = await p.evaluate(() => X.valid.filter(o => o.dn && o.fb !== 'כן')[0].r);
      await p.evaluate(r => go('obs', { r: r }), r); await settle(p);
      if (phone) { await p.locator('#thumb [data-act="obsMore"]').click(); await p.locator('.dlg [data-act="sendFb"]').click(); }
      else await p.locator('[data-act="sendFb"]').first().click();
      await p.waitForSelector('#sfTo'); await settle(p);
      ok(/מהמייל שלך/.test(await txt(p, '.dlg')) && await p.locator('[data-act="fbOpen"]').count() === (phone ? 2 : 4), dev + ': מוסבר שזה יוצא מהמייל של המשתמש, עם הדרכים לפתוח');
      ok(await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth), dev + ': בלי גלילה לצד');
      await p.fill('#sfTo', 'new.mash@gmail.com');
      await p.screenshot({ path: OUT + '/shots/ux-fb1-' + (phone ? 'phone' : 'desk') + '.png' });
      const L = await p.evaluate(() => {
        const short = { subject: 'נושא & עוד', text: 'שורה\nשנייה & כן' }, long = { subject: 'נ', text: 'א'.repeat(5000) }, me = D.user.email, out = {};
        for (const k of ['gmail', 'outlook', 'app']) out[k] = [fbLink(k, 'a+b@x.co', short), fbLink(k, 'a+b@x.co', long)];
        D.user.email = 'me@outlook.com'; out.live = fbLink('outlook', 'a@x.co', short).url; D.user.email = me;
        return out;
      });
      ok(['gmail', 'outlook', 'app'].every(k => L[k][0].full && !L[k][1].full && L[k][1].url.length < 1900 && L[k][1].url.indexOf('body=') === -1), dev + ': טקסט קצר נכנס למייל, ארוך לא נחתך אלא מועתק');
      ok(new URL(L.gmail[0].url).searchParams.get('body') === 'שורה\r\nשנייה & כן' && new URL(L.gmail[0].url).searchParams.get('to') === 'a+b@x.co' && /outlook\.live\.com/.test(L.live) && /^mailto:a%2Bb@x\.co\?/.test(L.app[0].url), dev + ': הקישורים תקינים, גם עם תווים מיוחדים');
      await p.evaluate(() => { document.addEventListener('click', e => { if (e.target.closest('a[data-act="fbOpen"]')) e.preventDefault(); }); FBD.k.text += '\n' + 'טקסט ארוך '.repeat(1500); window.__cp = null; const real = cpWrite; window.cpWrite = (c, ok, bad) => { window.__cp = c; real(c, ok, bad); }; });
      await p.click('[data-act="fbOpen"][data-k="app"]'); await p.waitForSelector('.fb-steps'); await settle(p);
      ok(await p.evaluate(() => !!__cp && /<table/.test(__cp.html)) && /כבר הועתק/.test(await txt(p, '.fb-steps')), dev + ': משוב ארוך מועתק מעוצב, ומוסבר איך להדביק');
      await p.screenshot({ path: OUT + '/shots/ux-fb2-' + (phone ? 'phone' : 'desk') + '.png' });
      await p.click('.dlg [data-act="dlgClose"]'); await settle(p);
      ok(await p.evaluate(r => X.byRow[r].fb !== 'כן', r), dev + ': "עוד לא שלחתי" לא מסמן');
      await p.evaluate(() => fbStep2('copy', '', false, false)); await p.waitForSelector('#cpTxt');
      ok((await p.inputValue('#cpTxt')).length > 1000, dev + ': כשההעתקה חסומה הטקסט מוצג להעתקה ידנית');
      errs.push(...a.errors); await a.ctx.close();
    }
    ok(!T5.wb.mail.length, 'שום משוב לא נשלח מהשרת');
  };
  const dev324 = async () => {
    sec('3.24: מחשב משותף, כניסה לזמן קצר וניתוק מכשיר');
    const T6 = build(), S6 = srv(T6), B = 'second@cyber.org.il';
    const s = await open({ browser, T: T6, S: S6, viewport: { width: 1366, height: 800 } }), p = s.page; await settle(p);
    await p.addInitScript(() => { let base = window.__EMAIL; Object.defineProperty(window, '__EMAIL', { get: () => window.name || base, set: v => { base = v; } }); /* לא תלוי בסדר הסקריפטים */ if (window.name) window.__LAG = 3000; });
    const seenA = await p.evaluate(() => { go('form'); FORM.f.keep = 'טיוטה פרטית'; FORM.dirty = true; draftWrite(); return [DRAFT_KEY, !!lsGet(DRAFT_KEY)]; });
    ok(seenA[1], 'הטיוטה נשמרה במכשיר');
    await p.evaluate(b => { window.onbeforeunload = null; FORM.saved = true; FORM = null; hereClear(); window.name = b; }, B);   // window.name שורד טעינה מחדש, גם תחת עומס
    await p.reload({ waitUntil: 'commit' }); await p.waitForTimeout(1800);
    const st = await p.evaluate(() => [window.__EMAIL, window.D ? D.user.email + (D.fromSnap ? ' snap' : ' server') : '', document.getElementById('app').hidden, !!localStorage.getItem('niturSnap')]);
    ok(!st[1] && st[2] && !st[3], (st[1] ? JSON.stringify(st) + ' ' : '') + 'מי שנכנס אחרי לא רואה את הנתונים השמורים, והם נמחקים');
    await p.waitForFunction(() => window.D && document.getElementById('gate').hidden, null, { timeout: 15000 }); await settle(p);
    ok(await p.evaluate(() => D.user.email.indexOf('second') === 0 && !draftLive() && !document.querySelector('.resume')), 'ולא רואה את הטיוטה של הקודם');
    await p.evaluate(() => { go('form'); FORM.f.keep = 'טיוטה של השני'; FORM.dirty = true; draftWrite(); FORM.saved = true; FORM = null; hereClear(); window.name = ''; });
    await p.reload(); await p.waitForFunction(() => window.D && !D.fromSnap && document.getElementById('gate').hidden, null, { timeout: 15000 }); await settle(p);
    ok(await p.evaluate(() => (draftLive() || { f: {} }).f.keep === 'טיוטה פרטית' && !!document.querySelector('.resume')), 'הראשון חוזר, והטיוטה שלו מחכה לו');
    // טיוטה מגרסה קודמת, בלי סימן של משתמש
    ok(await p.evaluate(() => { const d = lsGet(DRAFT_KEY), k = DRAFT_KEY; lsDel(k); lsSet('obs_draft_v2', d); draftOwner('second@cyber.org.il'); const no = (draftLive() || { f: {} }).f.keep !== 'טיוטה פרטית'; draftOwner(D.user.email); return no && draftLive().f.keep === 'טיוטה פרטית' && !lsGet('obs_draft_v2'); }), 'טיוטה מגרסה קודמת עוברת לבעלים שלה ולא נעלמת');
    ok(await p.evaluate(() => { const d = lsGet(DRAFT_KEY), k = DRAFT_KEY; lsDel(k); lsSet('obs_draft_v2', d); snapClear(); draftOwner('third@cyber.org.il'); const no = !draftLive(); draftOwner(D.user.email); return no && draftLive().f.keep === 'טיוטה פרטית'; }), 'גם כשהנתונים השמורים נמחקו לפני שמישהו אחר נכנס');
    errs.push(...s.errors);

    const g = await open({ browser, T: T6, S: S6, email: '', ...PHONE }), q = g.page;
    const login = async keep => {
      await q.fill('#lgEmail', 'guest.six@gmail.com'); await q.click('[data-act="loginSend"]'); await q.waitForSelector('#lgCode');
      if (keep === false) { await q.screenshot({ path: OUT + '/shots/ux-login.png' }); await q.uncheck('#lgKeep'); }
      await q.fill('#lgCode', /(\d{6})$/.exec(T6.wb.mail[T6.wb.mail.length - 1].subject)[1]); await q.click('[data-act="loginVerify"]');
      await q.waitForFunction(() => document.getElementById('gate').hidden, null, { timeout: 15000 }); await settle(q);
    };
    await login(false);
    ok(await q.evaluate(() => !localStorage.getItem('niturTok') && !!sessionStorage.getItem('niturTok') && !localStorage.getItem('niturSnap')), 'בלי "לזכור אותי": כלום לא נשאר במכשיר אחרי סגירה');
    await q.reload(); await q.waitForFunction(() => document.getElementById('gate').hidden, null, { timeout: 15000 });
    ok(true, 'ורענון לא מנתק');
    const a = await open({ browser, T: T6, S: S6, ...PHONE }), m = a.page; await settle(m);
    await m.evaluate(() => { ST.tab.adm = 'users'; go('adm'); }); await m.waitForSelector('[data-act="devOff"]'); await settle(m);
    ok(/guest\.six/.test(await txt(m, '#main')) && await m.evaluate(() => document.documentElement.scrollWidth <= innerWidth), 'המנהל רואה מי מחובר עם קוד, בלי גלילה לצד');
    await m.locator('[data-act="devOff"]').scrollIntoViewIfNeeded(); await m.screenshot({ path: OUT + '/shots/ux-devs.png' });
    await m.click('[data-act="devOff"]'); await m.locator('.dlg .btn.danger').click(); await m.waitForSelector('[data-act="devOff"]', { state: 'detached' });
    await q.reload(); await q.waitForSelector('#lgEmail', { timeout: 15000 });
    ok(true, 'אחרי הניתוק המכשיר חוזר למסך הכניסה');
    errs.push(...g.errors, ...a.errors); for (const c of [s, g, a]) await c.ctx.close();
  };
  const safe326 = async () => {
    sec('3.26: תשובה שאבדה, הודעת שגיאה אמיתית, סל מחזור');
    const T7 = build(), S7 = srv(T7), real = S7.call.bind(S7);
    let lose = 0;
    S7.call = (e, f, a, u) => { const v = real(e, f, a, u); if (f === 'apiSave' && lose > 0) { lose--; throw new Error('NetworkError: lost'); } return v; };
    const main7 = T7.wb.getSheetByName('ניטור תצפיות');
    const has = t => main7.cells.filter(r => r.some(c => c === t)).length;
    const a = await open({ browser, T: T7, S: S7, ...PHONE }), p = a.page; await settle(p);
    const start = async keep => { await p.evaluate(k => { go('form'); formSetMash(X.universe[0]); FORM.f.keep = k; formTouch(); }, keep); };
    await start('תשובה אבודה 1');
    lose = 1;
    await p.evaluate(() => autoSave()); await settle(p);
    ok(has('תשובה אבודה 1') === 1 && await p.evaluate(() => !FORM.row && /אין חיבור/.test(autoLine())), 'השמירה הגיעה לגיליון, אבל הדפדפן לא יודע');
    await p.evaluate(() => { FORM.f.keep = 'תשובה אבודה 2'; formTouch(); return autoSave(); }); await settle(p);
    ok(has('תשובה אבודה 1') === 0 && has('תשובה אבודה 2') === 1 && await p.evaluate(() => !!FORM.row && !FORM.dirty), 'השמירה הבאה ממשיכה את אותה שורה, בלי כפילות');
    lose = 1;
    await p.evaluate(() => { FORM.f.keep = 'תשובה אבודה 3'; formTouch(); return autoSave(); }); await settle(p);
    await p.evaluate(() => { FORM.f.keep = 'תשובה אבודה 4'; formTouch(); return autoSave(); }); await settle(p);
    ok(has('תשובה אבודה 4') === 1 && await p.evaluate(() => !FORM.autoErr), 'וגם בעדכון: בלי "מישהו אחר שמר"');
    // תשובה אבודה, ואז רענון
    await p.evaluate(() => { FORM.saved = true; lsDel(DRAFT_KEY); FORM = null; }); 
    await start('לפני רענון');
    lose = 1;
    await p.evaluate(() => autoSave()); await settle(p);
    const id = await p.evaluate(() => { clearTimeout(_draftT); FORM.f.keep = 'אחרי רענון'; FORM.dirty = true; draftWrite(); return FORM.id; });
    await p.reload(); await p.waitForFunction(() => window.D && !D.fromSnap && document.getElementById('gate').hidden, null, { timeout: 15000 }); await settle(p);
    await p.evaluate(() => { if (ST.view !== 'form') go('form', { resume: 1 }); if (FORM.offer) draftApply(FORM.offer); return autoSave(); }); await settle(p);
    ok(has('לפני רענון') === 0 && has('אחרי רענון') === 1 && await p.evaluate(id => FORM.id === id || FORM.oid === id, id), 'גם אחרי רענון של הדף: אותה תצפית, בלי כפילות');
    // הודעה אמיתית כשהשרת דוחה את הנתונים
    const msg = await p.evaluate(() => { FORM.f.date = '1999-01-01'; formTouch(); return autoSave().then(() => autoLine()); });
    ok(/לא הגיוני/.test(msg) && !/אין חיבור/.test(msg), 'נתון לא תקין: מוצגת הסיבה, לא "אין חיבור"');
    await p.evaluate(() => { FORM.f.date = D.today; FORM.dirty = true; return autoSave(); }); await settle(p);
    // מחיקת טיוטה, ושחזור מסל המחזור
    const r = await p.evaluate(() => FORM.row);
    await p.evaluate(() => ACT.fDiscard()); ok(/סל המחזור/.test(await txt(p, '.dlg')), 'בחלון המחיקה כתוב שאפשר לשחזר');
    await p.locator('.dlg .btn.danger').click(); await settle(p);
    ok(has('אחרי רענון') === 0, 'הטיוטה נמחקה');
    await p.evaluate(() => { ST.tab.care = 'trash'; go('care'); }); await p.waitForSelector('[data-act="trashBack"]'); await settle(p);
    ok(await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth), 'סל המחזור בטלפון בלי גלילה לצד');
    await p.screenshot({ path: OUT + '/shots/ux-trash-phone.png' });
    await p.locator('[data-act="trashBack"]').first().click(); await p.locator('.dlg .btn.primary, .dlg [data-act="dlgOk"]').first().click();
    await p.waitForSelector('[data-act="trashBack"]', { state: 'detached' }); await settle(p);
    ok(has('אחרי רענון') === 1 && await p.evaluate(r => !!X.byRow[r], r), 'והמנהל שחזר אותה בלחיצה');
    await p.setViewportSize({ width: 1366, height: 800 }); await p.evaluate(() => render()); await settle(p);
    await p.screenshot({ path: OUT + '/shots/ux-trash-desk.png' });
    errs.push(...a.errors); await a.ctx.close();
  };
  const ops327 = async () => {
    sec('3.27: תקינות, גיבויים, שחזור וסמסטרים');
    const TT = build({ obs: 25, edge: false }), SS = srv(TT), wb = TT.wb, a = await open({ browser, T: TT, S: SS }), p = a.page; await settle(p);
    const main = wb.getSheetByName('ניטור תצפיות');
    ok(await p.locator('#hlt').count() === 0 && await p.locator('#envbar').count() === 0, 'כשהכל תקין אין הודעות מיותרות');
    const openSys = async () => { await p.evaluate(() => { ST.health = ST.bk = null; ST.tab.adm = 'sys'; go('adm'); render(); }); await p.waitForSelector('#health .li'); await p.waitForSelector('#bk [data-act="bkNow"]'); await settle(p); };
    await openSys();
    await p.locator('[data-act="bkNow"]').click(); await p.waitForSelector('[data-act="bkCheck"]'); await settle(p);
    ok(wb.drive.copies.length === 1 && /האחרון שנבדק/.test(await txt(p, '#bk')), '"גבה עכשיו" שומר ובודק');
    const o = await p.evaluate(() => ({ r: X.valid[0].r, m: X.valid[0].m }));
    main.getRange(o.r, 1, 1, main.getLastColumn()).clearContent();
    await p.locator('[data-act="bkCheck"]').first().click(); await p.waitForSelector('[data-act="bkBack"]');
    ok(await p.locator('[data-act="bkBack"]').count() === 1 && (await txt(p, '.dlg')).includes(o.m), 'הבדיקה מראה בדיוק מה חסר');
    await p.screenshot({ path: OUT + '/shots/ux-bk-dlg.png' });
    await p.locator('[data-act="bkBack"]').click(); await p.locator('.dlg [data-act="dlgOk"]').click();
    await p.waitForFunction(() => /שוחזרה/.test(document.body.innerText)); await settle(p);
    ok(main.getRange(o.r, 1, 1, main.getLastColumn()).getValues()[0].includes(o.m), 'והתצפית חוזרת לגיליון');
    await p.locator('[data-act="restHow"]').click(); await settle(p);
    ok(/היסטוריית גרסאות/.test(await txt(p, '.dlg')), 'הסבר השחזור נפתח'); await p.screenshot({ path: OUT + '/shots/ux-restore.png' });
    await p.keyboard.press('Escape');

    await p.locator('[data-act="semAdd"]').click(); await settle(p);
    await p.locator('[data-sem="2"][data-k="n"]').fill('סמסטר קיץ'); await p.locator('[data-sem="2"][data-k="a"]').fill('2027-07-01'); await p.locator('[data-sem="2"][data-k="b"]').fill('2027-08-20');
    await p.locator('[data-act="semSave"]').click(); await p.waitForFunction(() => D.cfg.semesters.length === 3); await settle(p);
    ok(await p.locator('[data-sem="2"][data-k="b"]').inputValue() === '2027-08-20', 'סמסטר חדש נשמר ומוצג');

    for (let i = 20; i < 23; i++) wb.drive.copies.push({ id: 'OLD' + i, name: wb.getName() + ' — גיבוי 2025-0' + (i - 19) + '-0' + (i - 19), folder: 'גיבויים — ניטור תצפיות', url: 'u', made: i, trashed: false });
    for (let i = 0; i < 14; i++) wb.drive.copies.push({ id: 'N' + i, name: wb.getName() + ' — גיבוי ' + new Date(Date.now() - (i * 7 + 1) * 86400000).toISOString().slice(0, 10), folder: 'גיבויים — ניטור תצפיות', url: 'u', made: i, trashed: false });
    wb.props.W_ERR = JSON.stringify([{ t: Date.now(), w: 'תזכורות', m: 'Service invoked too many times for one day: email.', n: 3 }]);
    await openSys();
    await p.locator('#health summary').click();
    for (const [n, w, h] of [['desk', 1366, 900], ['phone', 390, 844]]) {
      await p.setViewportSize({ width: w, height: h }); await settle(p);
      ok(await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth), n + ': בלי גלילה לצד');
      await p.screenshot({ path: OUT + '/shots/ux-sys-' + n + '.png', fullPage: true });
    }
    await p.locator('[data-act="bkClean"]').click();
    ok(wb.drive.copies.every(c => !c.trashed), 'לפני האישור שום גיבוי לא זז');
    await p.locator('.dlg [data-act="dlgOk"]').click(); await p.waitForSelector('[data-act="bkClean"]', { state: 'detached' });
    ok(wb.drive.copies.filter(c => c.trashed).length > 2 && !wb.drive.copies[0].trashed, 'אחרי האישור, רק הישנים באשפה');
    await p.evaluate(() => { D.cfg.health = [{ k: 'errs', label: 'תקלות ב-7 ימים', st: 'bad', text: 'גיבוי — Drive' }]; D.cfg.env = 'test'; go('home'); }); await settle(p);
    ok(await p.locator('#hlt').count() === 1 && await p.locator('#envbar').isVisible(), 'הודעת תקלה בבית, ופס של סביבת ניסיון');
    await p.screenshot({ path: OUT + '/shots/ux-hlt-phone.png' });
    await p.locator('#hlt [data-act="sysOpen"]').click(); await p.waitForSelector('#health summary');
    await p.locator('#health summary').click(); await p.locator('[data-act="errClear"]').click(); await p.waitForSelector('#health summary', { state: 'detached' });
    ok(!wb.props.W_ERR, '"טיפלתי" מנקה את התקלות');
    errs.push(...a.errors); await a.ctx.close();
  };
  const a328 = async () => {
    sec('נגישות, שרת איטי וטופס בטלפון (3.28)');
    const a = await open({ browser, T: build()}), p = a.page; await settle(p); await p.evaluate(() => { window.__SLOW_MS = 700; });
    const inDlg = () => p.evaluate(() => $('.dlg').contains(document.activeElement));
    const titles = [];
    for (const v of ['home', 'list', 'mash', 'rep', 'care', 'adm']) { await p.evaluate(v => go(v), v); await settle(p); titles.push(await p.title()); }
    ok(new Set(titles).size === 6 && titles[0] === 'ניטור תצפיות' && titles[1] === 'תצפיות - ניטור תצפיות', 'כותרת דפדפן שונה בכל מסך: ' + titles.join(' | '));
    await p.evaluate(() => go('card', { n: Object.keys(X.byMash)[0] })); await settle(p);
    ok(await p.evaluate(() => $('#main h1').textContent === ST.p.n && document.title.indexOf(ST.p.n) === 0), 'כרטיס מש"קית: כותרת ראשית עם השם');

    // חלון: Tab ו-Shift+Tab נשארים בפנים, והמיקוד חוזר
    await p.locator('.rail [data-act="reportOpen"]').focus(); await p.keyboard.press('Enter'); await p.waitForTimeout(80);
    let stay = true; for (let i = 0; i < 12; i++) { await p.keyboard.press(i < 8 ? 'Tab' : 'Shift+Tab'); stay = stay && await inDlg(); }
    ok(stay, '12 לחיצות Tab נשארות בתוך החלון');
    ok(await p.evaluate(() => $('#app').inert && !$('#toasts').inert), 'הדף שמאחור מנוטרל, ההודעות לא');
    await p.keyboard.press('Escape');
    ok(await p.evaluate(() => !$('#app').inert && document.activeElement.dataset.act === 'reportOpen'), 'אחרי סגירה המיקוד חוזר לכפתור');
    await p.evaluate(() => { openDlg({ title: 'א', html: '<button class="btn">1</button>' }); openDlg({ title: 'ב', html: '<button class="btn">2</button>' }); closeDlg(null); });
    ok(await p.evaluate(() => !$('#app').inert && !$('.ov')), 'חלון שנפתח מתוך חלון: הדף חוזר לפעול');
    await p.evaluate(() => { go('care'); }); await settle(p);
    await p.locator('.tabs [data-t="risk"]').focus();
    await p.evaluate(() => { openDlg({ title: 'א', html: '<button class="btn">1</button>' }); render(); closeDlg(null); });
    ok(await p.evaluate(() => document.activeElement.dataset.t === 'risk'), 'גם אם המסך צויר מחדש, המיקוד חוזר לאותו כפתור');

    // שדות בחירה: החץ אף פעם לא על הטקסט
    const tight = [];
    for (const [v, t] of [['care', 'reco'], ['mash'], ['list'], ['rep', 'nat'], ['rep', 'crit'], ['adm', 'users'], ['adm', 'lists'], ['form']]) {
      await p.evaluate(([v, t]) => { if (t) ST.tab[v] = t; if (FORM) FORM.saved = true; go(v, {}, { force: true }); }, [v, t]); await settle(p);
      tight.push(...await p.evaluate(v => $$('#main select').filter(e => e.offsetParent && parseFloat(getComputedStyle(e).paddingLeft) < 30).map(e => v + ':' + (e.id || e.dataset.ch)), v));
    }
    ok(!tight.length, 'שדות בחירה עם מקום לחץ: ' + tight.join(', '));
    await p.evaluate(() => { if (FORM) FORM.saved = true; go('home', {}, { force: true }); }); await settle(p);

    // שרת שלא עונה
    const calls = async (fn, plan, ms) => p.evaluate(async ([fn, plan, ms]) => {
      const real = google.script.run; let n = 0, seen = '';
      const run = { ok: null, no: null, withSuccessHandler(f) { const r = Object.create(run); Object.assign(r, this); r.ok = f; return r; }, withFailureHandler(f) { const r = Object.create(run); Object.assign(r, this); r.no = f; return r; } };
      run[fn] = function () { const a = plan[n++], me = this; if (a === 'ok') setTimeout(() => me.ok(n), 50); if (a === 'late') setTimeout(() => me.ok('late'), 1100); };
      google.script.run = run; TOK = '';
      const t = setInterval(() => { const e = $('#slow'); if (e && !e.hidden) seen = e.textContent; }, 40);
      const out = await Promise.race([call(fn).then(v => 'ok:' + v, e => 'err:' + e.message), new Promise(r => setTimeout(() => r('hang'), ms))]);
      clearInterval(t); google.script.run = real;
      return { out, n, seen, hid: !$('#slow') || $('#slow').hidden, busy: _pending };
    }, [fn, plan, ms]);
    let r = await calls('apiLog', ['', 'ok'], 4000);
    ok(r.out === 'ok:2' && r.n === 2 && /עונה לאט/.test(r.seen) && r.hid && !r.busy, 'קריאת צפייה שנתקעה: הודעה, ניסיון שני, והתשובה מגיעה ' + JSON.stringify(r));
    r = await calls('apiSave', ['late'], 4000);
    ok(r.out === 'ok:late' && r.n === 1 && /לא לסגור/.test(r.seen), 'שמירה איטית לא נשלחת פעמיים ' + JSON.stringify(r));
    r = await calls('apiSave', [''], 5000);
    ok(/לנסות שוב/.test(r.out) && r.n === 1 && r.hid && !r.busy, 'שמירה שלא נענתה: משתחררת עם הסבר ' + JSON.stringify(r));
    r = await calls('apiLog', ['', ''], 4000);
    ok(/לא ענה/.test(r.out) && r.n === 2, 'צפייה בלי תשובה: הסבר ' + JSON.stringify(r));
    r = await calls('apiDelete', ['ok'], 2000);
    ok(r.out === 'ok:1' && !r.seen, 'קריאה רגילה: בלי שום הודעה');
    errs.push(...a.errors); await a.ctx.close();

    // טופס בטלפון
    const b = await open({ browser, T: build(), ...PHONE, dpr: 2 }), q = b.page; await settle(q);
    await q.evaluate(() => go('form')); await settle(q);
    await q.evaluate(() => { const r = D.roster.find(r => r.n && r.ra && !r.g), f = FORM.f; Object.assign(f, { mashakit: r.n, rashut: r.ra, school: 'בית ספר', klass: 'ז1', shift: D.lists.shifts[0], lesson: 'שיעור 1', role: 'מנהד', observer: 'בודק' }); render(); }); await settle(q);
    ok(await q.locator('.folded').count() === 0, 'שלבים מלאים לא מתקפלים מול העיניים');
    const full = await q.evaluate(() => document.documentElement.scrollHeight), box = q.locator('.rub[data-rub="1"] .rv4');
    await box.scrollIntoViewIfNeeded(); await q.evaluate(() => scrollBy(0, 200)); await q.waitForTimeout(150);
    const y0 = (await box.boundingBox()).y; await box.tap(); await q.waitForTimeout(200);
    const y1 = (await box.boundingBox()).y;
    ok(Math.abs(y1 - y0) < 3, 'הקיפול לא מזיז את מה שנלחץ (' + y0 + ' ← ' + y1 + ')');
    ok(await q.locator('.folded').count() === 3 && await q.evaluate(() => FORM.f.scores[1] === 4 && FORM.f.klass === 'ז1'), 'שלושת השלבים שמעל התקפלו, והנתונים שמורים');
    ok(await q.evaluate(h => document.documentElement.scrollHeight < h - 500, full), 'הטופס התקצר');
    await q.screenshot({ path: OUT + '/shots/ux-form-fold.png' });
    await q.locator('#sp2').tap(); await q.waitForTimeout(700);
    ok(await q.locator('#fKlass').isVisible() && await q.locator('#sx2').getAttribute('aria-expanded') === 'true', 'לחיצה על מספר השלב פותחת אותו');
    await box.scrollIntoViewIfNeeded(); await q.evaluate(() => scrollBy(0, 200)); await box.tap();
    ok(await q.locator('#fKlass').isVisible(), 'שלב שנפתח ביד נשאר פתוח');
    await q.evaluate(() => { FORM.f.klass = ''; updSteps(); FORM.fold[2] = 1; updSteps(); });
    ok(await q.locator('#st2.folded').count() === 0, 'שלב שחסר בו משהו אף פעם לא מקופל');

    const h0 = (await q.locator('.savebar').boundingBox()).height;
    await q.locator('#fDet2').focus(); await q.waitForTimeout(100);
    const h1 = (await q.locator('.savebar').boundingBox()).height;
    ok(h1 < 70 && h1 < h0 && !await q.locator('.tabbar').isVisible() && await q.locator('.savebar [data-act="fSave"]').isVisible(), 'בזמן הקלדה: סרגל בשורה אחת, בלי תפריט, והגשה זמינה (' + h0 + ' ← ' + h1 + ')');
    await q.screenshot({ path: OUT + '/shots/ux-form-slim.png' });
    await q.evaluate(() => document.activeElement.blur()); await q.waitForTimeout(600);
    ok(await q.locator('.tabbar').isVisible(), 'אחרי ההקלדה הכל חוזר');
    await q.evaluate(() => scrollTo(0, 900)); await q.waitForTimeout(150);
    ok(await q.locator('.tabbar').isVisible(), 'קפיצה של האתר לא מסתירה את התפריט');
    await q.evaluate(() => { document.dispatchEvent(new Event('touchmove')); scrollBy(0, 120); }); await q.waitForTimeout(150);
    ok(!await q.locator('.tabbar').isVisible(), 'גלילה למטה באצבע מצמצמת');
    await q.evaluate(() => scrollBy(0, -60)); await q.waitForTimeout(150);
    ok(await q.locator('.tabbar').isVisible(), 'גלילה למעלה מחזירה');
    ok(await q.evaluate(() => document.documentElement.scrollWidth <= innerWidth), 'בלי גלילה לצד');
    await q.evaluate(() => { document.body.classList.add('fslim'); FORM.saved = true; FORM.dirty = false; go('home', {}, { force: true }); }); await settle(q); await q.evaluate(() => { scrollTo(0, 300); }); await q.waitForTimeout(150);
    ok(await q.locator('.tabbar').isVisible(), 'ביציאה מהטופס התפריט תמיד מוצג');
    errs.push(...b.errors); await b.ctx.close();
  };
  const one329 = async () => {
    sec('רשימה אחת של "את מי לצפות", וחמש ההתראות הדחופות (3.29)');
    const T9 = build(), S9 = srv(T9);
    const a = await open({ browser, T: T9, S: S9 }), p = a.page; await settle(p);
    const W = await p.evaluate(() => ({ n: whoNext().list.length, l: whoNext().list.map(r => r.n), al: X.alerts.length, crit: X.alerts.filter(x => x.sev === 1).length }));
    const card = await txt(p, '.act[data-k="reco"]');
    ok(card.includes(String(W.n)) && card.includes(W.l[0]), 'בית: אותו מספר ואותה ראשונה כמו בדוח');
    await p.locator('.act[data-k="reco"]').click(); await settle(p);
    const names = () => p.evaluate(() => $$('#main table.t tbody tr').map(r => r.dataset.n));
    ok((await names()).join() === W.l.join(), 'טיפול: אותו סדר כמו בדוח');
    ok(await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth), 'בלי גלילה לצד');
    await p.locator('[data-act="whoRep"]').click(); await settle(p);
    ok(await p.evaluate(() => ST.view === 'rep' && ST.tab.rep === 'who'), 'כפתור לדוח המלא');
    ok((await names())[0] === W.l[0], 'והראשונה בדוח היא אותה אחת');
    await p.evaluate(n => go('card', { n }), W.l[0]); await settle(p);
    ok(/כדאי לצפות בה|סיכון/.test(await txt(p, '#main')), 'הכרטיס שלה מסביר למה');
    await p.evaluate(() => { const n = whoNext().list.map(r => r.n).find(n => !X.ms[n].total); go('card', { n }); }); await settle(p);
    ok(await p.evaluate(() => $('#main .callout').textContent.includes(whoNext().list.find(r => r.n === ST.p.n).why[0])), 'בכרטיס אותה סיבה כמו ברשימה');

    await p.evaluate(() => { ST.tab.care = 'alerts'; go('care'); }); await settle(p);
    const cnt = () => p.locator('#main table.t tbody tr').count();
    ok(W.al > 5 && await cnt() === 5 && /חמש הדחופות/.test(await txt(p, '#main')), 'קודם חמש הדחופות');
    ok(await p.evaluate(() => { const o = { low2: 0, new: 1, fb: 2 }, l = X.alerts; return l.every((x, i) => !i || x.sev > l[i - 1].sev || (x.sev === l[i - 1].sev && o[x.kind] >= o[l[i - 1].kind])); }), 'הסדר: נמוך פעמיים, חדשה, משוב באיחור');
    await p.locator('[data-act="alAll"]').click(); await settle(p); ok(await cnt() === W.al, 'והכפתור מציג את כולן (' + W.al + ')');
    await p.locator('[data-act="alAll"]').click(); await settle(p); ok(await cnt() === 5, 'וחוזר לחמש');
    ok(await p.locator('#railN').textContent() === String(W.crit), 'למנהל התפריט מציג את כל הקריטיות');
    const mine = await p.evaluate(() => { const u = D.user, was = u.isAdmin; u.isAdmin = false; afterRender(); const r = [$('#railN').textContent, $('#railN').hidden, X.alerts.filter(x => x.sev === 1 && x.kind === 'fb' && isMine(x.o)).length]; u.isAdmin = was; return r; });
    ok(mine[2] ? mine[0] === String(mine[2]) : mine[1], 'לאחרים רק מה ששלהם: ' + mine.join());
    errs.push(...a.errors); await a.ctx.close();
  };
  /* 3.30: הדפדפן מבקש רק מה שהשתנה, והתוצאה זהה לטעינה מלאה */
  const delta330 = async () => {
    const a = await open({ browser }), p = a.page, S = a.S, who = 'almogt@cyber.org.il';
    const log = []; const orig = S.call.bind(S);
    S.call = (e, fn, args, ui) => { const r = orig(e, fn, args, ui); if (fn === 'apiInit' || fn === 'apiRefresh') log.push({ fn, sent: r.obs ? r.obs.length : -1, part: r.obsPart }); return r; };
    const same = async m => { const f = orig(who, 'apiInit').obs, d = await p.evaluate(() => JSON.parse(BASE.txt)), on = await p.evaluate(() => D.obs.map(o => [o.r, o.m, o.d, o.s, o.fb, o.dn, o.e].join('|')).sort().join('\n'));
      ok(JSON.stringify(d) === JSON.stringify(f) && on === f.map(o => [o.r, o.m, o.d, o.s, o.fb, o.dn, o.e].join('|')).sort().join('\n'), m + ' (' + d.length + ')'); };
    await p.evaluate(() => { D.obs[0].fb = 'שונה מקומית'; });   // שינוי במסך לא נכנס לבסיס
    await p.evaluate(() => reloadData(false)); await settle(p);
    ok(log[0].part && log[0].sent === 0, 'רענון בלי שינוי: לא נשלחת אף תצפית'); await same('והנתונים שלמים');
    const o = await p.evaluate(() => { const x = D.obs[5]; return { r: x.r, fp: x.m + '|' + x.d, fb: x.fb }; });
    orig('almogt@cyber.org.il', 'apiSetFeedback', [o.r, o.fp, o.fb === 'כן' ? 'לא' : 'כן']);
    await p.reload(); await p.waitForFunction(() => D && !D.fromSnap && D.obsH, null, { timeout: 15000 }); await settle(p);
    const l = log[log.length - 1];
    ok(l.part && l.sent > 0 && l.sent <= 50, 'פתיחה חוזרת: רק המקטע שהשתנה (' + l.sent + ')'); await same('פתיחה חוזרת מתחברת נכון');
    await p.evaluate(() => { BASE.txt = '[]'; }); const n0 = log.length;
    await p.evaluate(() => reloadData(false)); await settle(p);
    ok(log.length === n0 + 2 && !log[n0 + 1].part, 'אם החיבור לא מסתדר: טעינה מלאה'); await same('והנתונים שוב שלמים');
    errs.push(...a.errors); await a.ctx.close();
  };
  const res = await Promise.allSettled([delta330(), one329(), a328(), ops327(), safe326(), dev324(), fb325(), wide(), phone(), other(), rough(), prevRead(), who322()]);
  res.forEach(r => { if (r.status === 'rejected') ok(false, 'CRASHED: ' + r.reason.stack.split('\n').slice(0, 6).join('\n')); });
  await browser.close();
  ok(!errs.length, 'אין שגיאות JavaScript: ' + errs.slice(0, 3).join(' || '));
  console.log('\n' + (fail ? '✗ ' : '✓ ') + pass + ' עברו, ' + fail + ' נכשלו');
  process.exit(fail ? 1 : 0);
})();
