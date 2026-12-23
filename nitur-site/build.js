const fs = require('fs'), path = require('path');
/* חותמת בנייה: תאריך ומזהה ה-commit, כדי לדעת איזו גרסה מודבקת בעורך */
function buildStamp() {
  const d = new Date().toISOString().slice(0, 10);
  let h = '';
  try { h = require('child_process').execSync('git rev-parse --short HEAD', { cwd: __dirname, stdio: ['ignore', 'pipe', 'ignore'] }).toString().trim(); } catch (e) {}
  return d + (h ? ' (' + h + ')' : '');
}
const dir = __dirname;
const order = ['core', 'compute', 'charts', 'views-main', 'views-form', 'views-people', 'views-reports', 'map', 'views-care', 'views-admin', 'filter', 'copy', 'ui', 'progress', 'rep-hub', 'concl', 'boot'];
const js = order.map(n => fs.readFileSync(path.join(dir, 'src', 'js', n + '.js'), 'utf8')).join('\n');
const css = fs.readFileSync(path.join(dir, 'src', 'styles.css'), 'utf8');
// הלוגו נטמע בקובץ עצמו (Apps Script מגיש קובץ HTML אחד)
const logo = 'data:image/webp;base64,' + fs.readFileSync(path.join(dir, 'src', 'assets', 'logo.webp')).toString('base64');
const logoMad = 'data:image/webp;base64,' + fs.readFileSync(path.join(dir, 'src', 'assets', 'logo-madmach.webp')).toString('base64');
let html = fs.readFileSync(path.join(dir, 'src', 'shell.html'), 'utf8').replace('/*CSS*/', () => css).replace('/*JS*/', () => js)
  .split('%%LOGO%%').join(logo).split('%%LOGO_MAD%%').join(logoMad)
  .split('%%BUILD%%').join(buildStamp());
if (html.indexOf('<' + '?') !== -1) throw new Error('הקובץ מכיל רצף של תבנית Apps Script');
if ((html.match(/<\/script>/g) || []).length !== 1) throw new Error('תג סגירת script מופיע בתוך הקוד');
const out = process.argv[2] || path.join(dir, 'dist', 'WebAppUI.html');
fs.writeFileSync(out, html);
fs.writeFileSync(path.join(dir, 'dist', 'bundle.js'), js);
console.log('built', out, Math.round(html.length / 1024) + 'KB');
