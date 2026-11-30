/* דמו עצמאי: קובץ HTML אחד שמריץ בדפדפן את הממשק האמיתי מול קוד השרת האמיתי
   (SheetCode.gs + WebApp.gs) וגיליון מדומה (test/workbook.js). בלי Node, בלי Apps Script.
   הנתונים נשמרים רק בזיכרון של הלשונית: רענון הדף מחזיר אותם להתחלה.
   שימוש: npm run demo  ->  demo/nitur-demo.html  (פותחים בלחיצה כפולה) */
const fs = require('fs'), path = require('path');
const ROOT = path.join(__dirname, '..');
const rd = p => fs.readFileSync(path.join(ROOT, p), 'utf8');
const lit = s => JSON.stringify(s).replace(/</g, '\\u003c').replace(new RegExp('\\u2028', 'g'), '\\u2028').replace(new RegExp('\\u2029', 'g'), '\\u2029');

/* עוטפים את קבצי החיקוי של Node כמודולים לדפדפן, בלי לשנות אותם */
const mod = (src, deps, extra) => '(function(){var module={exports:{}},exports=module.exports,process={env:{}};' +
  'var require=function(n){var d=' + deps + ';if(!(n in d))throw new Error("demo: require "+n);return d[n];};\n' +
  src + '\n' + (extra || '') + '\nreturn module.exports;})()';

const USERS = [
  ['almogt@cyber.org.il', 'אלמוג (מנהל)'],
  ['boss@cyber.org.il', 'boss (לפי מה שהוגדר בניהול)'],
  ['aviya@cyber.org.il', 'aviya (לפי מה שהוגדר בניהול)'],
  ['newbie@cyber.org.il', 'משתמש חדש (מתצפת)'],
  ['x@gmail.com', 'מחוץ לארגון (נכנס בקוד במייל)']
];

function demoJs() {
  return `
(function(){
var SIM = ${mod(rd('test/gas-sim.js'), '{vm:{},fs:{}}', 'module.exports.makeEnv=makeEnv;module.exports.hasDate=hasDate;')};
var WB = ${mod(rd('test/workbook.js'), '{"./gas-sim.js":SIM}')};
var GS = ${lit(rd('gas/SheetCode.gs') + '\n;\n' + rd('gas/WebApp.gs'))};
var wb = WB.build({}).wb;
var NAMES = null, FACTORY = null;
/* כל קריאה רצה בסביבה חדשה, כמו הרצה נפרדת ב-Apps Script (כמו Server.call ב-gas-sim.js) */
function gasCall(email, fn, args) {
  var env = SIM.makeEnv(wb, { email: email });
  if (!FACTORY) {
    NAMES = Object.keys(env);
    FACTORY = new Function(NAMES.join(','), GS + '\\n;return function(n){try{return eval(n);}catch(e){return null;}};');
  }
  var look = FACTORY.apply(null, NAMES.map(function (k) { return env[k]; }));
  var f = /^[A-Za-z_$][\\w$]*$/.test(fn) ? look(fn) : null;
  if (typeof f !== 'function') throw new Error('demo: אין פונקציה ' + fn);
  var out = f.apply(null, args || []);
  var bad = SIM.hasDate(out, fn);
  if (bad) throw new Error('ערך מוחזר מכיל Date: ' + bad);
  return out === undefined ? undefined : JSON.parse(JSON.stringify(out));
}
window.__gas = function (email, fn, args) {
  return new Promise(function (res) {
    try { res({ value: gasCall(email, fn, args) }); }
    catch (e) { console.warn('[demo]', fn, e); res({ err: e.message }); }
  });
};
window.__EMAIL = ${lit(USERS[0][0])};
function runner(ok, no) {
  return new Proxy({}, { get: function (t, name) {
    if (name === 'withSuccessHandler') return function (f) { return runner(f, no); };
    if (name === 'withFailureHandler') return function (f) { return runner(ok, f); };
    return function () {
      var args = JSON.parse(JSON.stringify(Array.prototype.slice.call(arguments)));
      setTimeout(function () {
        window.__gas(window.__EMAIL, name, args).then(function (r) {
          if (r.err) { if (no) no(new Error(r.err)); } else if (ok) ok(r.value);
        });
      }, 30);
    };
  }});
}
window.google = { script: { run: runner(null, null), history: { push: function () {}, setChangeHandler: function () {} } } };

/* פס הדמו: החלפת משתמש בלי לאבד את מה שהוזן */
document.addEventListener('DOMContentLoaded', function () {
  var USERS = ${lit(USERS)};
  var bar = document.createElement('div');
  bar.className = 'demobar no-print';
  bar.innerHTML = '<b>דמו</b><span class="dt">נתונים מדומים · רענון הדף מאפס הכל · מחובר בתור </span>' +
    '<select id="demoWho" aria-label="משתמש בדמו">' + USERS.map(function (u) { return '<option value="' + u[0] + '">' + u[1] + '</option>'; }).join('') +
    '<option value="?">כתובת אחרת…</option></select>';
  document.body.appendChild(bar);
  document.getElementById('demoWho').addEventListener('change', function (e) {
    var v = e.target.value;
    if (v === '?') { v = prompt('כתובת מייל:', '@cyber.org.il'); if (!v) { e.target.value = window.__EMAIL; return; } }
    window.__EMAIL = v.trim();
    if (typeof ST !== 'undefined') { ST.view = 'home'; ST.p = {}; }
    if (typeof _dlg !== 'undefined' && _dlg && typeof closeDlg === 'function') closeDlg(null);
    start();
  });
});
})();
`;
}

const CSS = `
.demobar{position:fixed;left:12px;bottom:12px;z-index:9999;background:#fff7d6;color:#3a2f00;border:1px solid #e3c766;
  border-radius:10px;padding:6px 10px;font:500 13px/1.4 'IBM Plex Sans Hebrew',system-ui,sans-serif;box-shadow:0 2px 8px rgba(0,0,0,.12);max-width:calc(100vw - 24px)}
.demobar b{margin-left:6px}
.demobar select{font:inherit;color:#1b1b1b;margin-right:4px;max-width:180px}
@media (max-width:760px){.demobar{bottom:auto;top:6px;left:8px;font-size:12px;padding:3px 8px}.demobar .dt{display:none}.demobar select{max-width:130px}}
`;

function build(out) {
  const html = rd('dist/WebAppUI.html');
  if (html.indexOf('<head>') === -1 || html.indexOf('</style>') === -1) throw new Error('demo: מבנה dist לא צפוי');
  const page = html
    .replace('<head>', () => '<head>\n<script>' + demoJs() + '</script>')
    .replace('</style>', () => CSS + '</style>')
    .replace('<title>ניטור תצפיות</title>', '<title>ניטור תצפיות — דמו</title>');
  fs.mkdirSync(path.dirname(out), { recursive: true });
  fs.writeFileSync(out, page);
  return out;
}

if (require.main === module) {
  const out = build(process.argv[2] || path.join(ROOT, 'demo', 'nitur-demo.html'));
  console.log('demo', out, Math.round(fs.statSync(out).size / 1024) + 'KB');
}
module.exports = { build, USERS };
