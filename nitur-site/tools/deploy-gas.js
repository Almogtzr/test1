/* פריסה אוטומטית ל-Apps Script (רצה ב-GitHub Actions אחרי שכל הבדיקות עברו).
   מחליפה בפרויקט רק את שני הקבצים WebApp ו-WebAppUI. שאר הקבצים (קוד הגיליון ועוד) לא נוגעים.
   אחר כך יוצרת גרסה ומעבירה אליה את הפריסה הקיימת, כך שהכתובת של האתר לא משתנה.

   משתני סביבה:
     CLASPRC_JSON   — התוכן של ‎~/.clasprc.json‎ (אחרי clasp login), סוד ב-GitHub
     GAS_SCRIPT_ID  — מזהה הסקריפט (הגדרות הפרויקט ← מזהה סקריפט)
     GAS_DEPLOYMENT_ID — מזהה הפריסה (החלק AKfycb… בכתובת האתר)
   בלי CLASPRC_JSON — יוצאים בשקט (הפריסה האוטומטית עוד לא הוגדרה). */
const fs = require('fs');
const path = require('path');

const ROOT = path.join(__dirname, '..');
const RC = process.env.CLASPRC_JSON || '';
const SCRIPT_ID = (process.env.GAS_SCRIPT_ID || '').trim();
const DEP_ID = (process.env.GAS_DEPLOYMENT_ID || '').trim();
const DRY = process.argv.includes('--dry');
const TEST = process.env.GAS_ENV === 'test';   // סביבת הניסיון: פרויקט נפרד, על עותק של הגיליון
const PROD_ID = (process.env.GAS_PROD_SCRIPT_ID || '').trim();

function die(msg) { console.error('✗ ' + msg); process.exit(1); }

function creds() {
  let j;
  try { j = JSON.parse(RC); } catch (e) { die('CLASPRC_JSON אינו JSON תקין.'); }
  // clasp 3: { tokens: { default: { client_id, client_secret, refresh_token } } }
  if (j.tokens) {
    const t = j.tokens.default || j.tokens[Object.keys(j.tokens)[0]];
    if (t && t.refresh_token) return { id: t.client_id, secret: t.client_secret, refresh: t.refresh_token };
  }
  // clasp 2: { token: { refresh_token }, oauth2ClientSettings: { clientId, clientSecret } }
  if (j.token && j.token.refresh_token && j.oauth2ClientSettings) {
    return { id: j.oauth2ClientSettings.clientId, secret: j.oauth2ClientSettings.clientSecret, refresh: j.token.refresh_token };
  }
  die('לא נמצאו ב-CLASPRC_JSON פרטי לקוח ו-refresh_token. התחבר מחדש עם clasp בגרסה 3 (npx @google/clasp@3 login) והעתק שוב את הקובץ.');
}

async function token(c) {
  const r = await fetch('https://oauth2.googleapis.com/token', {
    method: 'POST', headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({ client_id: c.id, client_secret: c.secret, refresh_token: c.refresh, grant_type: 'refresh_token' })
  });
  const j = await r.json();
  if (!j.access_token) die('גוגל סירב לחדש את ההרשאה (' + (j.error_description || j.error || r.status) + '). צריך להריץ שוב clasp login ולעדכן את הסוד CLASPRC_JSON.');
  return j.access_token;
}

async function api(tok, method, p, body) {
  const r = await fetch('https://script.googleapis.com/v1/projects/' + SCRIPT_ID + p, {
    method, headers: { Authorization: 'Bearer ' + tok, 'Content-Type': 'application/json' },
    body: body ? JSON.stringify(body) : undefined
  });
  const txt = await r.text();
  if (!r.ok) {
    let m = txt; try { m = JSON.parse(txt).error.message; } catch (e) { }
    die('Apps Script API ' + method + ' ' + p + ' → ' + r.status + ': ' + m);
  }
  return txt ? JSON.parse(txt) : {};
}

module.exports = (async () => {
  if (!RC) { console.log('— פריסה אוטומטית לא מוגדרת (אין סוד CLASPRC_JSON). מדלגים.'); return; }
  if (TEST && !SCRIPT_ID && !DEP_ID) { console.log('— סביבת ניסיון לא מוגדרת. מדלגים.'); return; }
  if (!SCRIPT_ID || !DEP_ID) die('חסר GAS_SCRIPT_ID או GAS_DEPLOYMENT_ID.');
  if (TEST && (!PROD_ID || SCRIPT_ID === PROD_ID)) die('סביבת הניסיון מצביעה על הפרויקט של האתר החי. לא מעדכנים.');

  let web = fs.readFileSync(path.join(ROOT, 'gas/WebApp.gs'), 'utf8');
  const ui = fs.readFileSync(path.join(ROOT, 'dist/WebAppUI.html'), 'utf8');
  const v1 = (web.match(/VERSION:\s*'([^']+)'/) || [])[1];
  const v2 = (ui.match(/UI_VERSION\s*=\s*'([^']+)'/) || [])[1];
  if (!v1 || v1 !== v2) die('הגרסאות לא תואמות: שרת ' + v1 + ', ממשק ' + v2 + '. לא מעדכנים.');
  if (/%%BUILD%%|%%LOGO%%/.test(ui)) die('הממשק לא נבנה (נמצא %%BUILD%%). לא מעדכנים.');

  if (TEST) {
    if (!web.includes("ENV: 'prod'")) die("לא נמצא ENV: 'prod' ב-WebApp.gs. לא מעדכנים.");
    web = web.replace("ENV: 'prod'", "ENV: 'test'");
  }

  const tok = await token(creds());
  const dep = await api(tok, 'GET', '/deployments/' + DEP_ID);
  const content = await api(tok, 'GET', '/content');
  const files = (content.files || []).slice();
  if (!files.some(f => f.name === 'appsscript')) die('לא התקבל תוכן הפרויקט. לא מעדכנים.');
  const cur = (files.find(f => f.name === 'WebApp') || {}).source || '';
  const curV = (cur.match(/VERSION:\s*'([^']+)'/) || [])[1] || '?';
  const curUi = (files.find(f => f.name === 'WebAppUI') || {}).source || '';
  // קוד הגיליון מודבק ידנית ולא מתעדכן מכאן. רק מדווחים אם הוא זהה לזה שבמאגר
  const norm = t => String(t || '').replace(/\r/g, '').split('\n').map(l => l.trimEnd()).join('\n').trim();
  const sheet = files.find(f => f.type === 'SERVER_JS' && f.name !== 'WebApp' && /function onEditInstalled\b/.test(f.source || ''));
  const mine = fs.readFileSync(path.join(ROOT, 'gas/SheetCode.gs'), 'utf8');
  console.log('קוד הגיליון: ' + (!sheet ? 'לא נמצא בפרויקט' : norm(sheet.source) === norm(mine) ? 'זהה למאגר' : 'שונה מהמאגר (' + norm(sheet.source).split('\n').length + ' שורות, במאגר ' + norm(mine).split('\n').length + ')'));
  // הקוד שבפרויקט והגרסה שהאתר מגיש הם שני דברים. פריסה שנקטעה באמצע משאירה קוד חדש ואתר ישן
  const depV = (dep.deploymentConfig || {}).versionNumber;
  const same = cur === web && curUi === ui;
  let served = false;
  if (same && depV) {
    const sf = (await api(tok, 'GET', '/content?versionNumber=' + depV)).files || [];
    const src = n => norm((sf.find(f => f.name === n) || {}).source);
    served = src('WebApp') === norm(web) && src('WebAppUI') === norm(ui);
    if (!served) console.log('הקוד כבר בפרויקט, אבל האתר עדיין מגיש את גרסה ' + depV + '. משלימים את הפריסה.');
  }
  if (served) { console.log('✓ באתר כבר רצה גרסה ' + v1 + ', אין מה לעדכן.'); return; }

  [['WebApp', 'SERVER_JS', web], ['WebAppUI', 'HTML', ui]].forEach(([name, type, source]) => {
    const at = files.findIndex(f => f.name === name);
    const file = { name, type, source };
    if (at >= 0) files[at] = file; else files.push(file);
  });
  const desc = 'גרסה ' + v1 + ' · ' + (process.env.GITHUB_SHA || '').slice(0, 7) + ' · עדכון אוטומטי';
  console.log('מעדכן: ' + curV + ' → ' + v1 + ' (פריסה ' + DEP_ID.slice(0, 12) + '…, גרסת פריסה נוכחית ' + (dep.deploymentConfig || {}).versionNumber + ')');
  if (DRY) { console.log('— dry run: לא נכתב דבר.'); return; }

  if (!same) await api(tok, 'PUT', '/content', { files });
  const ver = await api(tok, 'POST', '/versions', { description: desc });
  const move = () => api(tok, 'PUT', '/deployments/' + DEP_ID, {
    deploymentConfig: { scriptId: SCRIPT_ID, versionNumber: ver.versionNumber, manifestFileName: 'appsscript', description: desc }
  });
  await move();
  // קוראים בחזרה מגוגל: הקוד שנשמר והגרסה שהפריסה מצביעה עליה
  const back = (await api(tok, 'GET', '/content')).files || [];
  const src = n => norm((back.find(f => f.name === n) || {}).source);
  if (src('WebApp') !== norm(web) || src('WebAppUI') !== norm(ui)) die('הקוד שנשמר בגוגל לא זהה למה שנשלח.');
  // גוגל מחזיר לפעמים את הגרסה הקודמת כמה שניות אחרי העדכון: בודקים שוב, ובאמצע שולחים שוב
  let at = 0;
  for (let i = 0; i < 10; i++) {
    at = ((await api(tok, 'GET', '/deployments/' + DEP_ID)).deploymentConfig || {}).versionNumber;
    if (at === ver.versionNumber) break;
    await new Promise(r => setTimeout(r, +(process.env.GAS_WAIT_MS || 4000)));
    if (i === 4) await move();
  }
  if (at !== ver.versionNumber) die('הפריסה לא עברה לגרסה ' + ver.versionNumber + ' (האתר עדיין בגרסה ' + at + ').');
  console.log('✓ ' + (TEST ? 'סביבת הניסיון עודכנה' : 'האתר עודכן') + ' לגרסה ' + v1 + ' (גרסת Apps Script ' + ver.versionNumber + '). הכתובת לא השתנתה.');
})().catch(e => die(e && e.message || String(e)));
