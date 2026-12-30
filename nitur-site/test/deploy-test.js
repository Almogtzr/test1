/* בדיקה לפריסה האוטומטית (tools/deploy-gas.js) מול API מדומה של גוגל. */
let pass = 0, fail = 0;
const ok = (c, m) => { if (c) pass++; else { fail++; console.log('  ✗ FAIL: ' + m); } };
const calls = [];
const project = { files: [
  { name: 'appsscript', type: 'JSON', source: '{}' },
  { name: 'Code', type: 'SERVER_JS', source: '// קוד הגיליון\nfunction onEditInstalled(e) {}' },
  { name: 'WebApp', type: 'SERVER_JS', source: "const WEB = { VERSION: '1.0' };" },
  { name: 'WebAppUI', type: 'HTML', source: '<old>' }
] };
global.fetch = async (url, o) => {
  o = o || {}; calls.push({ url, method: o.method || 'GET', body: o.body });
  const res = (j, st) => ({ ok: (st || 200) < 300, status: st || 200, json: async () => j, text: async () => JSON.stringify(j) });
  if (url.includes('oauth2')) return res({ access_token: 'AT' });
  if (url.endsWith('/content') && (o.method || 'GET') === 'GET') return res(project);
  if (url.endsWith('/content')) return res({});
  if (url.endsWith('/versions')) return res({ versionNumber: 42 });
  if (url.includes('/deployments/')) return res({ deploymentId: 'DEP', deploymentConfig: { versionNumber: 41 } });
  return res({ error: { message: 'unexpected' } }, 404);
};
process.env.CLASPRC_JSON = JSON.stringify({ tokens: { default: { client_id: 'c', client_secret: 's', refresh_token: 'r' } } });
process.env.GAS_SCRIPT_ID = 'SID'; process.env.GAS_DEPLOYMENT_ID = 'DEP';
const log = console.log; const out = []; console.log = (...a) => out.push(a.join(' '));
require('../tools/deploy-gas.js').then(() => {
  console.log = log;
  const put = calls.find(c => c.method === 'PUT' && c.url.endsWith('/content'));
  const files = put && JSON.parse(put.body).files;
  ok(files && files.length === 4, 'הפרויקט נשלח עם כל הקבצים');
  ok(files && files.find(f => f.name === 'Code').source === '// קוד הגיליון\nfunction onEditInstalled(e) {}', 'קוד הגיליון לא נגע');
  ok(files && /VERSION:\s*'\d/.test(files.find(f => f.name === 'WebApp').source) && files.find(f => f.name === 'WebApp').source.length > 1000, 'WebApp הוחלף בקובץ מהמאגר');
  ok(files && files.find(f => f.name === 'WebAppUI').source.includes('UI_VERSION'), 'WebAppUI הוחלף בממשק הבנוי');
  const dep = calls.find(c => c.method === 'PUT' && c.url.includes('/deployments/DEP'));
  ok(dep && JSON.parse(dep.body).deploymentConfig.versionNumber === 42, 'הפריסה הקיימת עברה לגרסה החדשה (הכתובת לא משתנה)');
  ok(calls.filter(c => c.url.includes('/projects/SID')).length >= 4 && out.some(l => /עודכן לגרסה/.test(l)), 'סדר הפעולות: קריאה, כתיבה, גרסה, פריסה');
  ok(out.some(l => /קוד הגיליון: שונה מהמאגר \(2 שורות/.test(l)), 'מדווח אם קוד הגיליון בפרויקט שונה מהמאגר');
  console.log((fail ? '✗ ' : '✓ ') + pass + ' עברו, ' + fail + ' נכשלו (פריסה אוטומטית)');
  process.exit(fail ? 1 : 0);
});
