/* סבב ניסיון: האתר כפי שמשתמשים פוגשים אותו. לא חלק מ-npm test.
   node test/explore.js crawl|clicks|data [phone|desk] */
const { open, settle, build, Server, OUT } = require('./e2e-lib.js');
const { Sheet } = require('./gas-sim.js');
const { chromium } = require('playwright');
const mode = process.argv[2], part = process.argv[3] || '';
/* שם, רוחב, גובה, מסך מגע */
const DEV = {
  phone: [['iPhone SE ישן', 320, 568, 1], ['Galaxy S24', 360, 780, 1], ['iPhone SE 3', 375, 667, 1], ['iPhone 15', 393, 852, 1], ['Pixel 8 Pro', 448, 998, 1], ['iPhone 17 Pro Max', 440, 956, 1], ['Fold סגור', 344, 882, 1], ['iPhone לרוחב', 844, 390, 1], ['Fold פתוח', 690, 829, 1], ['iPad Mini', 768, 1024, 1]],
  desk: [['iPad Pro לרוחב', 1194, 834, 1], ['נטבוק', 1024, 600, 0], ['מחשב 1280', 1280, 720, 0], ['נייד נפוץ', 1366, 768, 0], ['MacBook', 1440, 900, 0], ['Windows 125%', 1536, 864, 0], ['מסך מלא', 1920, 1080, 0], ['רחב במיוחד', 3440, 1440, 0]]
};
/* ברירת המחדל של open היא המנהל */
const ADMIN = undefined, USER = 'guest.m@gmail.com', VIEWER = 'viewer.v@gmail.com';
const ROLES = [['מנהל', ADMIN], ['משתמש', USER], ['צופה', VIEWER]];
const BASE = [['home'], ['list'], ['mash'], ['card', 'M'], ['card', 'NEVER'], ['obs', 'O'], ['obs', 'DRAFT'], ['talk', 'O'], ['sum', 'M'], ['form', 'NEW'], ['form', 'FULL'], ['a11y']]
  .concat(['hub', 'nat', 'crit', 'dim', 'resp', 'obsv', 'month', 'cmp', 'follow', 'sc', 'boost', 'cohort', 'map', 'mad', 'best'].map(t => ['rep', t]))
  .concat(['alerts', 'reco', 'risk', 'quality', 'log'].map(t => ['care', t]));
const ADM = [['concl']].concat(['users', 'reports', 'lists', 'usage', 'sys'].map(t => ['adm', t]));

function world() {
  const T = build(); T.wb.props.W_TRACK = JSON.stringify({ n: Object.fromEntries(T.roster.slice(0, 30).map(r => [r.name, 1])), p: {} });
  T.wb.add(new Sheet('משתמשי האתר', [['אימייל', 'שם', 'תפקיד', 'היקף', 'עודכן'], [VIEWER, 'ורד צופה', 'צופה', '', '']], 50, 5));
  return { T, S: new Server(T.wb, [OUT + 'gas/SheetCode.gs', OUT + 'gas/WebApp.gs']) };
}
async function show(p, [v, a]) {
  await p.evaluate(([v, a]) => {
    if (_dlg) closeDlg(null); if (FORM) { FORM.saved = true; FORM.dirty = false; } lsDel(DRAFT_KEY);
    const top = Object.keys(X.byMash).sort((x, y) => X.byMash[y].length - X.byMash[x].length)[0], o = X.valid.filter(o => o.dn && o.s !== null && prevOf(o))[0];
    let prm = {};
    if (v === 'rep' || v === 'care' || v === 'adm') ST.tab[v] = a;
    if (a === 'M') prm = { n: top }; if (a === 'O') prm = { r: o.r };
    if (a === 'NEVER') prm = { n: X.universe.find(n => !X.ms[n].total) }; if (a === 'DRAFT') prm = { r: (D.obs.find(o => !o.dn) || o).r };
    FORM = null; go(v, prm, { force: true });
    if (a === 'FULL' && FORM) { Object.assign(FORM.f, { mashakit: top, rashut: o.ra, school: o.sc, shift: o.sh, klass: "ז'2", scores: [1, 2, 3, 4, 5, '-'], keep: 'טקסט ארוך מאוד '.repeat(12), improve: 'לשפר', boost: X.universe[1], boosts: [{ n: X.universe[2], f: 'טוב', note: '' }], quotes: [{ t: 'ציטוט מהשיעור', s: true }] }); render(); FORM.saved = true; }
  }, [v, a]);
  await settle(p); await p.waitForTimeout(90);
}
/* מה משתמש היה שם לב אליו: גלישה, טקסט חתוך, כפתור קטן, כפתור מוסתר, ערך שבור */
const audit = p => p.evaluate(() => {
  const out = [], W = innerWidth, touch = navigator.maxTouchPoints > 0;
  const nm = e => (e.tagName.toLowerCase() + '.' + String(e.getAttribute('class') || '').split(' ')[0] + ' "' + (e.getAttribute('aria-label') || e.innerText || e.value || '').trim().slice(0, 28).replace(/\n/g, ' ') + '"');
  const vis = e => { const r = e.getBoundingClientRect(), c = getComputedStyle(e); return r.width > 0 && r.height > 0 && c.visibility !== 'hidden' && +c.opacity > .05; };
  const scr = e => { for (let q = e.parentElement; q && q.id !== 'main'; q = q.parentElement) if (/(auto|scroll|hidden)/.test(getComputedStyle(q).overflowX)) return true; return false; };
  if (document.documentElement.scrollWidth > W + 1) out.push('גלישה לצד ' + (document.documentElement.scrollWidth - W) + 'px');
  const t = document.querySelector('#main').innerText; const m = t.match(/.{0,20}(undefined|NaN|\bnull\b|\[object|Infinity|המסך לא נטען).{0,20}/); if (m) out.push('ערך שבור: ' + m[0]);
  document.querySelectorAll('#main *, #thumb *, .tabbar *').forEach(e => {
    if (e.closest('svg') || !vis(e)) return;
    const r = e.getBoundingClientRect(), c = getComputedStyle(e);
    const own = [...e.childNodes].some(n => n.nodeType === 3 && n.textContent.trim());
    if (own && !scr(e) && (r.left < -1 || r.right > W + 1)) out.push('מחוץ למסך: ' + nm(e));
    if (own && e.scrollWidth > e.clientWidth + 2 && /hidden|clip/.test(c.overflowX) && c.display !== 'inline' && !e.matches('.vh')) out.push('טקסט חתוך: ' + nm(e));
    if (own && parseFloat(c.fontSize) < 11.5) out.push('אותיות קטנות ' + c.fontSize + ': ' + nm(e));
    if (touch && W < 820 && e.matches('input:not([type=checkbox]):not([type=radio]),textarea,select') && parseFloat(c.fontSize) < 16) out.push('שדה שיגרום לזום באייפון ' + c.fontSize + ': ' + nm(e));
    if (touch && e.matches('button,select,input') && !e.disabled && !e.matches('.linkish,input[type=checkbox],input[type=radio]') && Math.min(r.height, r.width) < 30) out.push('קטן לאצבע ' + Math.round(r.width) + '×' + Math.round(r.height) + ': ' + nm(e));
  });
  const b = [...document.querySelectorAll('#main button,#main a[href],#main select')].filter(vis).slice(0, 160).map(e => [e, e.getBoundingClientRect()]);
  for (let i = 0; i < b.length; i++) for (let j = i + 1; j < b.length; j++) {
    const [x, a] = b[i], [y, d] = b[j]; if (x.contains(y) || y.contains(x) || x.closest('.savebar') !== y.closest('.savebar')) continue;
    const w = Math.min(a.right, d.right) - Math.max(a.left, d.left), h = Math.min(a.bottom, d.bottom) - Math.max(a.top, d.top); if (w > 4 && h > 4) out.push('חפיפה: ' + nm(x) + ' / ' + nm(y));
  }
  return [...new Set(out)];
});

async function crawl(browser) {
  const found = {}; let n = 0;
  const one = async ([name, w, h, touch]) => {
    for (const [role, email] of ROLES) {
      if (role !== 'מנהל' && !['Galaxy S24', 'נייד נפוץ'].includes(name)) continue;
      const { T, S } = world(), s = await open({ browser, T, S, email, viewport: { width: w, height: h }, touch: !!touch }), p = s.page; await settle(p);
      const list = BASE.concat(role === 'מנהל' ? ADM : []).filter(x => role !== 'צופה' || x[0] !== 'form');
      for (const x of list) {
        const e0 = s.errors.length; await show(p, x); n++;
        for (const f of (await audit(p)).concat(s.errors.slice(e0).map(e => 'שגיאה: ' + e.slice(0, 160)))) { const k = x.join('/') + ' | ' + f; (found[k] = found[k] || []).push(name + (role === 'מנהל' ? '' : ' ' + role)); }
      }
      await s.ctx.close();
    }
  };
  const q = DEV[part].slice(); await Promise.all([0, 1].map(async () => { while (q.length) await one(q.shift()); }));
  console.log(n + ' מסכים נבדקו'); Object.keys(found).sort().forEach(k => console.log(k + '   ← ' + found[k].join(', ')));
}

/* לוחצים על כל כפתור בכל מסך, כל פעם ממסך נקי */
async function clicks(browser) {
  const phone = part === 'phone'; let n = 0;
  const keyOf = 'window.__key = e => [e.dataset.act, e.dataset.v || "", e.dataset.t && !e.dataset.x ? e.dataset.t : "", e.dataset.st || "", e.dataset.k || "", e.dataset.val || ""].join("·");';
  await Promise.all(ROLES.map(async ([role, email]) => {
    const seen = {}, { T, S } = world(), s = await open({ browser, T, S, email, viewport: phone ? { width: 390, height: 844 } : { width: 1366, height: 768 }, touch: phone }), p = s.page; await settle(p);
    await p.evaluate(k => { window.print = () => {}; window.open = () => null; (0, eval)(k); }, keyOf);
    const list = BASE.concat(role === 'מנהל' ? ADM : []).filter(x => role !== 'צופה' || x[0] !== 'form');
    for (const x of list) {
      await show(p, x);
      const acts = await p.evaluate(() => [...new Set([...document.querySelectorAll('#main [data-act],#thumb [data-act]')].filter(e => !e.disabled && e.getClientRects().length).map(__key))]);
      const uniq = acts.filter(a => { const k = x[0] + a; if (seen[k]) return false; seen[k] = 1; return !/^(refresh|updApply|updRollback|updCheck)·/.test(a); }).slice(0, 40);
      for (const a of uniq) {
        await show(p, x); const e0 = s.errors.length; n++;
        const r = await p.evaluate(a => {
          const e = [...document.querySelectorAll('#main [data-act],#thumb [data-act]')].find(e => !e.disabled && e.getClientRects().length && __key(e) === a);
          if (!e) return 'gone'; window.__m = 0; const mo = new MutationObserver(l => { window.__m += l.length; }); mo.observe(document.body, { subtree: true, childList: true, attributes: true, characterData: true }); window.__mo = mo; window.__sy = scrollY; e.dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true })); return 'ok';
        }, a);
        await settle(p).catch(() => {}); await p.waitForTimeout(60);
        const z = await p.evaluate(() => { if (window.__mo) __mo.disconnect(); const d = document.querySelector('.dlg'), bad = (document.querySelector('#main').innerText + (d ? d.innerText : '')).match(/.{0,25}(undefined|NaN|\bnull\b|\[object|המסך לא נטען).{0,25}/); const ts = document.querySelector('.toasts'), t = ts ? ts.innerText : ''; if (ts) ts.innerHTML = ''; const R = d && d.getBoundingClientRect(); return { m: window.__m, sc: Math.abs(scrollY - window.__sy) > 5, bad: bad && bad[0], t, out: d && (R.left < -1 || R.right > innerWidth + 1 || R.bottom > innerHeight + 1), over: d && d.scrollWidth > d.clientWidth + 2 }; });
        const w = role + ' ' + x.join('/') + ' → ' + a + ': ';
        s.errors.slice(e0).forEach(e => console.log(w + 'שגיאה ' + e.slice(0, 200)));
        if (z.bad) console.log(w + 'ערך שבור ' + z.bad); if (r === 'ok' && !z.m && !z.sc) console.log(w + 'לחיצה בלי שום תגובה'); if (z.out) console.log(w + 'חלון יוצא מהמסך'); if (z.over) console.log(w + 'חלון נגלל לצד');
        if (/לא |שגיאה|נכשל/.test(z.t)) console.log(w + 'הודעה: ' + z.t.slice(0, 140));
        if (r === 'gone') console.log(w + 'לא נמצא שוב');
      }
    }
    await s.ctx.close();
  }));
  console.log(n + ' לחיצות');
}

/* חישוב עצמאי ישר מתאי הגיליון, מול מה שכתוב במסך */
async function data(browser) {
  const { T, S } = world(), C = T.wb.getSheetByName('ניטור תצפיות').cells, W = [.10, .15, .15, .15, .15, .30];
  const iso = d => d && d.getFullYear ? d.getFullYear() + '-' + ('0' + (d.getMonth() + 1)).slice(-2) + '-' + ('0' + d.getDate()).slice(-2) : '';
  const all = C.slice(4).map((r, i) => ({ r: i + 5, m: r[2], ra: r[11], sc: r[12], d: iso(r[18]), sh: r[14], ob: r[17], mc: r[5], fb: r[37], dn: r[38] === true, c: [0, 1, 2, 3, 4, 5].map(k => r[19 + 2 * k]) })).filter(o => o.m);
  all.forEach(o => { o.s = o.c.every(v => typeof v === 'number') ? Math.round(o.c.reduce((s, v, i) => s + v / 5 * W[i], 0) * 100) : null; });
  const V = all.filter(o => o.d), av = l => { l = l.filter(o => o.s !== null); return l.length ? l.reduce((s, o) => s + o.s, 0) / l.length : null; }, f = x => x === null ? '—' : String(Math.round(x * 10) / 10);
  const s = await open({ browser, T, S }), p = s.page; await settle(p); let bad = 0, good = 0;
  const eq = (name, ui, raw) => { if (String(ui).trim() === String(raw)) good++; else { bad++; if (bad < 45) console.log('  ✗ ' + name + ': במסך ' + ui + ', בחישוב ' + raw); } };
  const cells = () => p.evaluate(() => Object.fromEntries([...document.querySelectorAll('#main .ledger .cell')].map(c => [c.querySelector('.k').innerText.trim(), c.querySelector('.v').innerText.trim()])));
  const tbl = () => p.evaluate(() => { const t = document.querySelector('#main table.t'), h = [...t.querySelectorAll('thead th')].map(e => e.innerText.trim()); return [...t.querySelectorAll('tbody tr')].map(r => Object.fromEntries([...r.children].map((c, j) => [h[j], c.innerText.trim()]))); });
  const by = k => V.reduce((a, o) => { const q = typeof k === 'function' ? k(o) : o[k]; if (q) (a[q] = a[q] || []).push(o); return a; }, {});
  const low = V.filter(o => o.s !== null && o.s < 70).length;
  let c = await cells(); console.log('בית', JSON.stringify(c)); eq('בית: תצפיות', c['תצפיות'], V.length); eq('בית: ממוצע', c['ממוצע ציונים'], f(av(V))); eq('בית: נמוכים', c['ציונים מתחת ל-70'], low);
  await show(p, ['list']); console.log('רשימה: ' + await p.evaluate(() => listRows().length) + ' שורות; בגיליון ' + V.length + ' תקינות + ' + (all.length - V.length) + ' בלי תאריך');
  await show(p, ['rep', 'nat']); c = await cells(); console.log('דוח', JSON.stringify(c)); eq('דוח: תצפיות', c['תצפיות'], V.length); eq('דוח: ממוצע', c['ממוצע ציונים'], f(av(V)));
  const nt = await tbl(); [0, 1, 2, 3, 4, 5].forEach(i => { const v = V.map(o => o.c[i]).filter(x => typeof x === 'number'), q = Object.values(nt[i]); eq('קריטריון ' + i + ' מדידות', q[1], v.length); eq('קריטריון ' + i + ' ממוצע', q[2], Math.round(v.reduce((a, b) => a + b, 0) / v.length * 10) / 10); });
  for (const dim of ['ra', 'sh', 'mc', 'm', 'sc']) {
    await p.evaluate(d => { ST.rep.dim = d; }, dim); await show(p, ['rep', 'dim']); const rows = await tbl(), g = by(dim === 'sc' ? o => o.ra + '|' + o.sc : dim); eq('פילוח ' + dim + ': שורות', rows.length, Object.keys(g).length);
    if (dim !== 'sc') rows.forEach(r => { const n = Object.values(r)[0].split('\n')[0].trim(), l = g[n]; if (!l) return eq('פילוח ' + dim + ' ' + n, 'קיים', 'חסר'); const kn = Object.keys(r).find(x => /^תצפיות/.test(x)), a = Object.keys(r).find(x => /ממוצע|ציון/.test(x)); eq('פילוח ' + dim + ' ' + n + ' כמות', r[kn], l.length); eq('פילוח ' + dim + ' ' + n + ' ממוצע', r[a], f(av(l))); });
  }
  const names = by('m'); for (const n of Object.keys(names)) {
    await p.evaluate(n => go('card', { n }, { force: true }), n); await p.waitForTimeout(15); c = await cells(); const l = names[n].slice().sort((a, b) => a.d < b.d ? -1 : a.d > b.d ? 1 : a.r - b.r);
    eq('כרטיס ' + n + ' תצפיות', c['תצפיות'], l.length); eq('כרטיס ' + n + ' ממוצע', c['ממוצע'], f(av(l))); eq('כרטיס ' + n + ' אחרון', c['ציון אחרון'], f(l[l.length - 1].s));
  }
  for (const o of V.slice(0, 40)) { await p.evaluate(r => go('obs', { r }, { force: true }), o.r); await p.waitForTimeout(40); const t = await p.evaluate(() => ({ s: document.querySelector('.ohero .sc').innerText.trim(), n: document.querySelector('.ohero h1').innerText.trim(), c: [...document.querySelectorAll('.crit-row')].map(e => (e.querySelector('.val') || {}).innerText || '-') })); eq('תצפית ' + o.r + ' ציון', t.s, o.s === null ? 'חסר' : o.s); eq('תצפית ' + o.r + ' שם', t.n, o.m); eq('תצפית ' + o.r + ' קריטריונים', t.c.join(), o.c.map(v => typeof v === 'number' ? v : '-').join()); }
  const mons = by(o => o.d.slice(0, 7)), u = await p.evaluate(() => monthly(X.valid).map(m => [m.key, m.n, f1(m.avg)])); u.forEach(([k, n, a]) => eq('חודש ' + k, n + ' ' + a, mons[k].length + ' ' + f(av(mons[k]))));
  const seen = Object.keys(names), ros = new Set(T.roster.map(r => r.name)); console.log('נצפו לפי שם: ' + seen.length + ', מתוכן בשיוך: ' + seen.filter(n => ros.has(n)).length);
  for (const x of [['home'], ['mash'], ['rep', 'resp'], ['rep', 'nat'], ['concl']]) { await show(p, x); const q = await p.evaluate(() => document.querySelector('#main').innerText.match(/[^\n]*(נצפו|נצפתה)[^\n]*/g)); console.log(x.join('/'), (q || []).slice(0, 4).join(' ¦ ')); }
  console.log(good + ' תואמים, ' + bad + ' לא'); console.log('שגיאות: ' + s.errors.length);
}
(async () => { const b = await chromium.launch(), t = Date.now(); await ({ crawl, clicks, data })[mode](b); console.log('זמן ' + Math.round((Date.now() - t) / 1000) + ' שניות'); await b.close(); })().catch(e => { console.log('CRASH', e.stack.slice(0, 700)); process.exit(1); });
