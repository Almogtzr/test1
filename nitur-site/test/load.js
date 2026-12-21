/* סימולציית עומס: 20 משתמשים פעילים במקביל במשך שעה.
   ה-Node מריץ קריאה אחת בכל פעם, ולכן "במקביל" כאן = שזירה של כל הקריאות לפי הזמן.
   כל קריאה נמדדת לפי הפעולות היקרות שהיא עושה בפועל בקוד השרת האמיתי:
   קריאה מלאה של הגיליון, קריאות וכתיבות קטנות, ובדיקת "מתי שונה" בדרייב.
   ההערכה בשניות לפי זמנים אופייניים ב-Apps Script (ראו COST). */
const { Server, Sheet } = require('./gas-sim.js');
const { build } = require('./workbook.js');
const path = require('path');
const OUT = path.join(__dirname, '..') + '/';

const USERS = +(process.env.LOAD_USERS || 20), MINUTES = +(process.env.LOAD_MIN || 60);
// שמירה אוטומטית: 3 שניות אחרי שמפסיקים להקליד, ולפחות כל 20 שניות — כלומר עד 3 בדקה למי שמקליד
const SAVES_PER_MIN = +(process.env.LOAD_SAVES || 3);
const COST = { bigRead: 2500, col: 300, smallOp: 60, cell: 40, drive: 500, base: 150 };  // מילישניות, הערכה

// ---- מונים: נספרים בכל קריאה ----
let C = null;
const origGetRange = Sheet.prototype.getRange;
Sheet.prototype.getRange = function (r, c, nr, nc) {
  if (C) { if ((nr || 1) > 50 && this.name === 'ניטור תצפיות') { if ((nc || 1) > 3) C.big++; else C.col++; } else C.small++; }
  return origGetRange.apply(this, arguments);
};
const origSet = Sheet.prototype._set;
Sheet.prototype._set = function () { if (C) C.cells++; return origSet.apply(this, arguments); };

let seed = 7;
const R = () => (seed = (seed * 16807) % 2147483647) / 2147483647;

const T = build();
T.wb.props.W_OPEN = '1';
const S = new Server(T.wb, [OUT + 'gas/SheetCode.gs', OUT + 'gas/WebApp.gs']);
const emails = Array.from({ length: USERS }, (_, i) => i === 0 ? 'almogt@cyber.org.il' : 'user' + i + '@cyber.org.il');
const stats = {};
let bigTotal = 0;
function run(who, fn, args) {
  C = { big: 0, col: 0, small: 0, cells: 0 };
  const d0 = T.wb.driveCalls;
  let out, err = null;
  try { out = S.call(who, fn, args); } catch (e) { err = e; }
  const drive = T.wb.driveCalls - d0;
  const ms = COST.base + C.big * COST.bigRead + C.col * COST.col + C.small * COST.smallOp + C.cells * COST.cell + drive * COST.drive;
  bigTotal += C.big;
  const s = stats[fn] || (stats[fn] = { n: 0, ms: [], big: 0, err: 0 });
  s.n++; s.ms.push(ms); s.big += C.big; if (err) s.err++;
  C = null;
  if (err) return null;
  return out;
}

const init = run(emails[0], 'apiInit');
const roster = init.roster.filter(r => !r.sus).map(r => r.n);
const today = init.today;
const forms = {};   // משתמש -> טופס פתוח
const active = emails.slice(1, 7);   // שישה משתמשים מזינים תצפיות כל הזמן

for (let m = 0; m < MINUTES; m++) {
  T.wb.cacheExp['W2_DRV'] = 0;     // עברה דקה: בדיקת הדרייב פגה
  emails.forEach(e => {
    if (R() < 0.25) { run(e, 'apiInit'); run(e, 'apiPing', ['w']); }
    if (R() < 0.3) { const o = init.obs[Math.floor(R() * init.obs.length)]; run(e, 'apiObservation', [o.r, o.m + '|' + o.d]); }
  });
  active.forEach((e, i) => {
    let F = forms[e];
    if (!F) F = forms[e] = { start: m, row: null, fp: null, v: null, f: { mashakit: roster[(m * 7 + i * 3) % roster.length], date: today, klass: 'ז' + (i + 1) } };
    const age = m - F.start;
    const finish = age >= 12;
    for (let k = 0; k < (finish ? 1 : SAVES_PER_MIN); k++) {
      F.f.keep = 'פתיחה טובה '.repeat(age * SAVES_PER_MIN + k + 1);
      const res = run(e, 'apiSave', [{ row: F.row, fp: F.fp, v: F.v, finish: false, f: F.f }]);
      if (res && res.obs) { F.row = res.obs.r; F.fp = res.obs.m + '|' + res.obs.d; F.v = res.obs.x.v; }
    }
    if (finish) delete forms[e];
  });
  if (R() < 0.3) { const o = init.obs.filter(x => x.dn)[Math.floor(R() * 50)]; if (o) run(emails[0], 'apiSetFeedback', [o.r, o.m + '|' + o.d, 'כן']); }
}

// ---- נכונות: מה שבמטמון אחרי כל העדכונים = מה שכתוב בגיליון ----
const strip = l => JSON.stringify(l.map(o => { const c = Object.assign({}, o); delete c.e; delete c.x; return c; }).sort((a, b) => a.r - b.r));
const cached = S.call(emails[3], 'apiInit').obs;
const fresh = S.call(emails[0], 'apiRefresh').obs;
const same = strip(cached) === strip(fresh);
console.log((same ? '✓' : '✗') + ' המטמון זהה לגיליון אחרי ' + (stats.apiSave ? stats.apiSave.n : 0) + ' שמירות (' + fresh.length + ' תצפיות)');

// ---- דוח ----
const pct = (a, p) => { const s = a.slice().sort((x, y) => x - y); return s[Math.min(s.length - 1, Math.floor(s.length * p))]; };
console.log('\nעומס: ' + USERS + ' משתמשים, ' + MINUTES + ' דקות, עד ' + SAVES_PER_MIN + ' שמירות אוטומטיות בדקה לכל מי שמזין');
console.log('פעולה'.padEnd(18) + 'קריאות'.padStart(8) + 'חציון'.padStart(9) + 'p95'.padStart(9) + 'קריאות גיליון מלאות'.padStart(22) + 'שגיאות'.padStart(8));
let all = [];
Object.keys(stats).forEach(k => {
  const s = stats[k]; all = all.concat(s.ms);
  console.log(k.padEnd(18) + String(s.n).padStart(8) + ((pct(s.ms, 0.5) / 1000).toFixed(1) + 'ש').padStart(9) + ((pct(s.ms, 0.95) / 1000).toFixed(1) + 'ש').padStart(9) + String(s.big).padStart(22) + String(s.err).padStart(8));
});
const busy = all.reduce((a, b) => a + b, 0) / 1000;
console.log('\nקריאות מלאות של הגיליון בשעה: ' + bigTotal + ' · זמן שרת כולל: ' + Math.round(busy / 60) + ' דקות מתוך ' + MINUTES +
  ' · בממוצע ' + (busy / MINUTES / 60).toFixed(2) + ' ריצות במקביל');
module.exports = { stats, bigTotal, busy };
if (require.main === module) {
  const p95init = pct(stats.apiInit.ms, 0.95) / 1000;
  const errs = Object.keys(stats).reduce((a, k) => a + stats[k].err, 0);
  const LIMIT = { p95init: +(process.env.LOAD_P95 || 99), big: +(process.env.LOAD_BIG || 1e9) };
  const okAll = same && errs === 0 && p95init <= LIMIT.p95init && bigTotal <= LIMIT.big;
  console.log((okAll ? '✓' : '✗') + ' עומס: שגיאות ' + errs + ', p95 טעינה ' + p95init.toFixed(1) + 'ש, קריאות מלאות ' + bigTotal);
  process.exit(okAll ? 0 : 1);
}
