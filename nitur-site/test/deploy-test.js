/* בדיקה לפריסה האוטומטית (tools/deploy-gas.js) מול API מדומה של גוגל. */
let pass = 0, fail = 0;
const ok = (c, m) => { if (c) pass++; else { fail++; console.log('  ✗ FAIL: ' + m); } };
const calls = [];
let depV = 41;
const project = { files: [
  { name: 'appsscript', type: 'JSON', source: '{}' },
  { name: 'Code', type: 'SERVER_JS', source: '// קוד הגיליון\nfunction onEditInstalled(e) {}' },
  { name: 'WebApp', type: 'SERVER_JS', source: "const WEB = { VERSION: '1.0' };" },
  { name: 'WebAppUI', type: 'HTML', source: '<old>' }
] };
const files0 = () => project.files.find(f => f.name === 'WebApp').source.includes("ENV: 'prod'");
global.fetch = async (url, o) => {
  o = o || {}; calls.push({ url, method: o.method || 'GET', body: o.body });
  const res = (j, st) => ({ ok: (st || 200) < 300, status: st || 200, json: async () => j, text: async () => JSON.stringify(j) });
  if (url.includes('oauth2')) return res({ access_token: 'AT' });
  if (url.includes('/content?versionNumber=')) return res(global.SERVED || project);
  if (url.endsWith('/content') && (o.method || 'GET') === 'GET') return res(project);
  if (url.endsWith('/content')) { if (!global.LOSE) project.files = JSON.parse(o.body).files; return res({}); }
  if (url.endsWith('/versions')) return res({ versionNumber: 42 });
  if (url.includes('/deployments/') && o.method === 'PUT') { depV = JSON.parse(o.body).deploymentConfig.versionNumber; return res({}); }
  if (url.includes('/deployments/') && global.STALE > 0 && calls.some(c => c.method === 'PUT' && c.url.includes('/deployments/'))) { global.STALE--; return res({ deploymentId: 'DEP', deploymentConfig: { versionNumber: 36 } }); }
  if (url.includes('/deployments/')) return res({ deploymentId: 'DEP', deploymentConfig: { versionNumber: depV } });
  return res({ error: { message: 'unexpected' } }, 404);
};
process.env.CLASPRC_JSON = JSON.stringify({ tokens: { default: { client_id: 'c', client_secret: 's', refresh_token: 'r' } } });
process.env.GAS_WAIT_MS = '1'; process.env.GAS_SCRIPT_ID = 'SID'; process.env.GAS_DEPLOYMENT_ID = 'DEP';
const log = console.log; const out = []; console.log = (...a) => out.push(a.join(' '));
require('../tools/deploy-gas.js').then(async () => {
  console.log = log;
  ok(files0(), 'האתר החי מסומן כאתר ולא כניסיון');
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
  // סביבת הניסיון: אותו כלי, פרויקט אחר
  const orig = JSON.stringify([{ name: 'appsscript', type: 'JSON', source: '{}' }]);
  const run = async (env, start) => {
    Object.assign(process.env, { GAS_ENV: 'test', GAS_PROD_SCRIPT_ID: 'SID', GAS_SCRIPT_ID: '', GAS_DEPLOYMENT_ID: '' }, env);
    project.files = JSON.parse(start || orig); calls.length = 0; out.length = 0;
    delete require.cache[require.resolve('../tools/deploy-gas.js')];
    const exit = process.exit, err = console.error; let code = 0;
    process.exit = c => { code = c; throw new Error('EXIT'); };
    console.log = console.error = (...a) => out.push(a.join(' '));
    try { await require('../tools/deploy-gas.js'); } catch (e) { if (e.message !== 'EXIT') throw e; }
    process.exit = exit; console.log = log; console.error = err;
    return { code, wrote: calls.some(c => c.method === 'PUT') };
  };
  let r = await run({});
  ok(!r.code && !r.wrote && out.some(l => /לא מוגדרת/.test(l)), 'סביבת ניסיון שלא הוגדרה: מדלגים בלי שגיאה');
  r = await run({ GAS_SCRIPT_ID: 'SID', GAS_DEPLOYMENT_ID: 'DEP' });
  ok(r.code === 1 && !r.wrote, 'סביבת ניסיון שמצביעה על האתר החי: נעצרת לפני כל כתיבה');
  r = await run({ GAS_SCRIPT_ID: 'TID', GAS_DEPLOYMENT_ID: 'TDEP' });
  const tw = project.files.find(f => f.name === 'WebApp').source;
  ok(!r.code && tw.includes("ENV: 'test'") && !tw.includes("ENV: 'prod'") && calls.filter(c => c.url.includes('/projects/')).every(c => c.url.includes('/projects/TID')), 'סביבת הניסיון מתעדכנת בפרויקט שלה, ומסומנת כניסיון');
  // הרצה חוזרת: הקוד כבר בפרויקט
  const rerun = () => run({ GAS_SCRIPT_ID: 'TID', GAS_DEPLOYMENT_ID: 'TDEP' }, JSON.stringify(project.files));
  r = await rerun();
  ok(!r.code && !r.wrote && out.some(l => /אין מה לעדכן/.test(l)), 'הכל כבר מוגש: אין כתיבה');
  global.SERVED = { files: [{ name: 'WebApp', source: 'ישן' }] };
  r = await rerun(); global.SERVED = null;
  ok(!r.code && calls.some(c => c.method === 'PUT' && c.url.includes('/deployments/')) && !calls.some(c => c.method === 'PUT' && c.url.endsWith('/content')), 'פריסה שנקטעה: הרצה חוזרת משלימה אותה');
  global.STALE = 3; r = await run({ GAS_SCRIPT_ID: 'TID', GAS_DEPLOYMENT_ID: 'TDEP' });
  ok(!r.code && out.some(l => /עודכנה לגרסה/.test(l)), 'גוגל מחזיר גרסה ישנה לכמה שניות: מחכים');
  global.STALE = 99; r = await run({ GAS_SCRIPT_ID: 'TID', GAS_DEPLOYMENT_ID: 'TDEP' }); global.STALE = 0;
  ok(r.code === 1 && out.some(l => /עדיין בגרסה 36/.test(l)), 'הפריסה באמת לא זזה: נכשל');
  global.LOSE = true;
  r = await run({ GAS_SCRIPT_ID: 'TID', GAS_DEPLOYMENT_ID: 'TDEP' });
  ok(r.code === 1 && out.some(l => /לא זהה/.test(l)), 'אם גוגל לא שמר את הקוד: הפריסה נכשלת ולא מדווחת הצלחה');
  console.log((fail ? '✗ ' : '✓ ') + pass + ' עברו, ' + fail + ' נכשלו (פריסה אוטומטית)');
  process.exit(fail ? 1 : 0);
});
