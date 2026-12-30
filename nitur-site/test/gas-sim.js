/* חיקוי מינימלי של סביבת Apps Script, כדי להריץ את קוד השרת האמיתי
   (קוד הגיליון + WebApp.gs) מול גיליון מדומה במבנה האמיתי. */
process.env.TZ = 'Asia/Jerusalem';
const vm = require('vm');
const fs = require('fs');

function chain(target) {
  return new Proxy(target, {
    get(t, k) {
      if (k in t) return t[k];
      if (typeof k === 'symbol') return undefined;
      return function () { return chainSelf(t); };
    }
  });
}
function chainSelf(t) { return t.__proxy || t; }

let MTIME = Date.now();
function touch() { MTIME = Math.max(MTIME + 1, Date.now()); }

class Sheet {
  constructor(name, rows, maxRows, maxCols) {
    this.name = name;
    this.cells = rows.map(r => r.slice());
    this.formulas = {};
    const w = this.cells.reduce((m, r) => Math.max(m, r.length), 0);
    this.maxCols = Math.max(maxCols || 0, w, 1);
    this.maxRows = Math.max(maxRows || 0, this.cells.length, 1);
    this.onFlush = null;
    this.failAt = 0;      // בדיקות: אחרי כמה פעולות כתיבה הגיליון "נופל" (0 = לא נופל)
    this.writes = 0;
    this.__proxy = chain(this);
    return this.__proxy;
  }
  getName() { return this.name; }
  _op() { this.writes++; if (this.failAt && --this.failAt === 0) { this.failAt = 1; throw new Error('sim: הכתיבה נקטעה'); } }
  getSheetId() { return 12345; }
  getMaxRows() { return this.maxRows; }
  getMaxColumns() { return this.maxCols; }
  _has(v) { return !(v === '' || v === null || v === undefined); }
  getLastRow() {
    for (let r = this.cells.length - 1; r >= 0; r--) {
      if ((this.cells[r] || []).some(v => this._has(v))) return r + 1;
    }
    return 0;
  }
  getLastColumn() {
    let m = 0;
    this.cells.forEach(r => { for (let c = r.length - 1; c >= 0; c--) if (this._has(r[c])) { if (c + 1 > m) m = c + 1; break; } });
    return m;
  }
  _get(r, c) { const row = this.cells[r - 1]; const v = row ? row[c - 1] : ''; return v === undefined || v === null ? '' : (v instanceof Date ? new Date(v.getTime()) : v); }
  _set(r, c, v) {
    if (r > this.maxRows || c > this.maxCols) throw new Error('הטווח חורג מגבולות הגיליון (' + this.name + ' ' + r + ',' + c + ')');
    while (this.cells.length < r) this.cells.push([]);
    const row = this.cells[r - 1];
    while (row.length < c) row.push('');
    /* כמו בגיליון: מחרוזת מתפרשת כאילו הוקלדה ביד */
    if (typeof v === 'string' && v.charAt(0) === '=') { this.formulas[r + ',' + c] = v; row[c - 1] = ''; }
    else {
      delete this.formulas[r + ',' + c];
      if (typeof v === 'string' && v.charAt(0) === "'") v = v.slice(1);
      else if (typeof v === 'string' && /^\d{1,2}\/\d{1,2}$/.test(v)) { const q = v.split('/'); v = new Date(new Date().getFullYear(), q[0] - 1, +q[1]); }
      else if (typeof v === 'string' && v !== '' && /^-?\d+(\.\d+)?$/.test(v)) v = Number(v);
      row[c - 1] = v;
    }
    touch();
  }
  getRange(r, c, nr, nc) {
    if (typeof r === 'string') throw new Error('A1 not supported in sim');
    return new Range(this, r, c, nr === undefined ? 1 : nr, nc === undefined ? 1 : nc);
  }
  getDataRange() { return new Range(this, 1, 1, Math.max(this.getLastRow(), 1), Math.max(this.getLastColumn(), 1)); }
  appendRow(vals) { const r = this.getLastRow() + 1; if (r > this.maxRows) this.maxRows = r; vals.forEach((v, i) => this._set(r, i + 1, v)); }
  insertRowsAfter(after, n) { this.maxRows += n; touch(); }
  insertColumnAfter() { this.maxCols += 1; touch(); }
  insertColumnsAfter(after, n) { this.maxCols += n; touch(); }
  deleteRows(start, n) { this.cells.splice(start - 1, n); this.maxRows = Math.max(this.maxRows - n, 1); touch(); }
  deleteRow(r) { this.deleteRows(r, 1); }
}

class Range {
  constructor(sh, r, c, nr, nc) {
    if (r < 1 || c < 1 || nr < 1 || nc < 1) throw new Error('טווח לא תקין: ' + [r, c, nr, nc].join(','));
    if (r + nr - 1 > sh.maxRows || c + nc - 1 > sh.maxCols) throw new Error('הטווח חורג מגבולות הגיליון: ' + sh.name + ' ' + [r, c, nr, nc].join(',') + ' (max ' + sh.maxRows + 'x' + sh.maxCols + ')');
    this.sh = sh; this.r = r; this.c = c; this.nr = nr; this.nc = nc;
    this.__proxy = chain(this);
    return this.__proxy;
  }
  getValues() { const o = []; for (let i = 0; i < this.nr; i++) { const row = []; for (let j = 0; j < this.nc; j++) row.push(this.sh._get(this.r + i, this.c + j)); o.push(row); } return o; }
  getValue() { return this.sh._get(this.r, this.c); }
  getFormulas() { const o = []; for (let i = 0; i < this.nr; i++) { const row = []; for (let j = 0; j < this.nc; j++) row.push(this.sh.formulas[(this.r + i) + ',' + (this.c + j)] || ''); o.push(row); } return o; }
  getFormula() { return this.sh.formulas[this.r + ',' + this.c] || ''; }
  setValues(v) {
    this.sh._op();
    if (v.length !== this.nr || v.some(x => x.length !== this.nc)) throw new Error('מספר השורות/העמודות בנתונים אינו תואם לטווח');
    for (let i = 0; i < this.nr; i++) for (let j = 0; j < this.nc; j++) this.sh._set(this.r + i, this.c + j, v[i][j]);
    return this.__proxy;
  }
  setValue(v) {
    this.sh._op();
    if (v !== null && typeof v === 'object' && !(v instanceof Date)) throw new Error('setValue: סוג לא נתמך');
    for (let i = 0; i < this.nr; i++) for (let j = 0; j < this.nc; j++) this.sh._set(this.r + i, this.c + j, v);
    return this.__proxy;
  }
  clearContent() {
    this.sh._op();
    for (let i = 0; i < this.nr; i++) for (let j = 0; j < this.nc; j++) { delete this.sh.formulas[(this.r + i) + ',' + (this.c + j)]; const row = this.sh.cells[this.r + i - 1]; if (row && row.length >= this.c + j) row[this.c + j - 1] = ''; }
    touch(); return this.__proxy;
  }
  getRow() { return this.r; } getColumn() { return this.c; }
  getNumRows() { return this.nr; } getNumColumns() { return this.nc; }
}

class Workbook {
  constructor() { this.sheets = {}; this.order = []; this.props = {}; this.cache = {}; this.mail = []; this.cacheExp = {}; this.driveCalls = 0; this.drive = { folders: [], copies: [] }; this.books = { '1DjKCO0gbsplARuqtQE6L8dHw1rF_NklHdtKoG6BQBbc': { getSheetByName: () => null, getSheets: () => [] } };   // קובץ השיוך: נפתח, ריק
     this.copyHook = null; this.fetch = null; this.fetchLog = []; this.driveFails = ''; this.trigSeq = 0;
    this.triggers = [{ fn: 'dailyMaintenance', id: 'OWN1', spec: { hour: 5 } }, { fn: 'onEditInstalled', id: 'OWN2', spec: {} }]; this.mailFails = ''; this.mailQuota = 100; this.tz = ''; this.__proxy = chain(this); return this.__proxy; }
  add(sh) { this.sheets[sh.getName()] = sh; this.order.push(sh.getName()); return sh; }
  getSheetByName(n) { return this.sheets[n] || null; }
  insertSheet(n) { return this.add(new Sheet(n, [[]], 1000, 26)); }
  getSheets() { return this.order.map(n => this.sheets[n]); }
  getId() { return 'FAKE_ID'; }
  getUrl() { return 'https://docs.google.com/spreadsheets/d/FAKE_ID/edit'; }
  getName() { return 'ניטור תצפיות - בדיקה'; }
  getSpreadsheetTimeZone() { return this.tz || 'Asia/Jerusalem'; }
  toast() { /* בהקשר אתר אין ממשק */ }
}

function tzParts(d, tz) {
  const o = {};
  new Intl.DateTimeFormat('en-GB', { timeZone: tz, year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' })
    .formatToParts(d).forEach(p => { o[p.type] = p.value; });
  return o;
}
function fmtDate(d, tz, f) {
  const o = tzParts(d, tz || 'Asia/Jerusalem');
  return f.replace('yyyy', o.year).replace('MM', o.month).replace('dd', o.day).replace('HH', o.hour).replace('mm', o.minute);
}
function parseDate(str, tz, f) {
  const m = str.match(/^(\d{4})-(\d{2})-(\d{2}) (\d{2}):(\d{2})$/);
  if (!m || f !== 'yyyy-MM-dd HH:mm') throw new Error('sim: parseDate format');
  const want = Date.UTC(+m[1], m[2] - 1, +m[3], +m[4], +m[5]);
  let t = want;
  for (let i = 0; i < 3; i++) {
    const o = tzParts(new Date(t), tz);
    t += want - Date.UTC(+o.year, o.month - 1, +o.day, +o.hour, +o.minute);
  }
  return new Date(t);
}

/* גיבוי: עותק אמיתי של כל הגיליונות, שאפשר לפתוח ב-openById. wb.copyHook(עותק) משבש אותו בבדיקות */
function copyBook(wb, name, folder) {
  if (wb.driveFails) throw new Error(wb.driveFails);
  const id = 'COPY' + wb.drive.copies.length, b = new Workbook();
  const f = { id, name, folder: folder.name, url: 'https://docs.google.com/spreadsheets/d/' + id, made: Date.now(), trashed: false };
  b.tz = wb.tz; b.getId = () => id; b.getUrl = () => f.url; b.getName = () => name;
  wb.getSheets().forEach(s => { const c = new Sheet(s.getName(), s.cells, s.maxRows, s.maxCols); Object.assign(c.formulas, s.formulas); b.add(c); });
  wb.books[id] = b; wb.drive.copies.push(f);
  if (wb.copyHook) wb.copyHook(b);
  return driveFile(wb, f);
}
function driveFile(wb, f) {
  return { getId: () => f.id, getName: () => f.name, getUrl: () => f.url, isTrashed: () => f.trashed, getDateCreated: () => new Date(f.made), setTrashed: v => { f.trashed = v; } };
}

function makeEnv(wb, state) {
  const propsOf = bucket => ({
    getProperty: k => (k in bucket ? bucket[k] : null),
    setProperty: (k, v) => { bucket[k] = String(v); },
    deleteProperty: k => { delete bucket[k]; },
    getKeys: () => Object.keys(bucket),
    getProperties: () => Object.assign({}, bucket)
  });
  // תוקף לפי שניות, כמו ב-Apps Script. wb.cacheExp[k] = 0 מדמה שהזמן עבר.
  const alive = k => { if (!(k in wb.cache)) return false; const x = wb.cacheExp[k]; if (x !== undefined && Date.now() > x) { delete wb.cache[k]; delete wb.cacheExp[k]; return false; } return true; };
  const exp = (k, ttl) => { if (ttl) wb.cacheExp[k] = Date.now() + ttl * 1000; else delete wb.cacheExp[k]; };
  const cache = {
    get: k => (alive(k) ? wb.cache[k] : null),
    put: (k, v, ttl) => { if (Buffer.byteLength(String(v)) > 100000) throw new Error('Cache: ערך גדול מ-100KB'); wb.cache[k] = String(v); exp(k, ttl); },
    getAll: keys => { const o = {}; keys.forEach(k => { if (alive(k)) o[k] = wb.cache[k]; }); return o; },
    putAll: (obj, ttl) => { Object.keys(obj).forEach(k => { if (Buffer.byteLength(String(obj[k])) > 100000) throw new Error('Cache: ערך גדול מ-100KB'); }); Object.keys(obj).forEach(k => { wb.cache[k] = String(obj[k]); exp(k, ttl); }); },
    remove: k => { delete wb.cache[k]; delete wb.cacheExp[k]; }
  };
  const anyChain = () => chain({});
  return {
    console, JSON, Math, Date, String, Number, Object, Array, RegExp, isNaN, isFinite, parseInt, parseFloat, Error, Boolean,
    SpreadsheetApp: chain({
      getActive: () => wb, getActiveSpreadsheet: () => wb,
      flush: () => { wb.getSheets().forEach(s => { if (s.onFlush) s.onFlush(s); }); },
      // ui: true = הרצה מתוך הגיליון (תפריט). בטריגר ובאתר אין ממשק
      getUi: () => { if (!state.ui) throw new Error('Cannot call SpreadsheetApp.getUi() from this context.'); return { ButtonSet: {}, Button: {}, alert: () => {} }; },
      openById: id => { if (wb.books && wb.books[id]) return wb.books[id]; throw new Error('sim: openById לא נתמך'); },
      ProtectionType: {}, BorderStyle: {}, CopyPasteType: {}, InterpolationType: {}
    }),
    Session: { getActiveUser: () => ({ getEmail: () => state.email }), getEffectiveUser: () => ({ getEmail: () => 'almogt@cyber.org.il' }), getScriptTimeZone: () => 'Asia/Jerusalem' },
    PropertiesService: { getDocumentProperties: () => propsOf(wb.props), getScriptProperties: () => propsOf(wb.props), getUserProperties: () => propsOf({}) },
    CacheService: { getDocumentCache: () => cache, getScriptCache: () => cache },
    LockService: { getDocumentLock: () => ({ tryLock: () => true, releaseLock: () => {}, waitLock: () => {} }) },
    Utilities: { formatDate: fmtDate, parseDate: parseDate, sleep: () => {}, getUuid: () => globalThis.crypto.randomUUID(),
      newBlob: (data, type, name) => ({ data: String(data), type, name,
        getAs: t => ({ type: t, src: String(data), name: '', setName(n) { this.name = n; return this; } }) }) },
    // רשת: התשובות מוגדרות בבדיקה (wb.fetch), וכל בקשה נרשמת
    UrlFetchApp: {
      fetch: (url, opt) => {
        wb.fetchLog.push({ url, opt: opt || {} });
        const r = wb.fetch ? wb.fetch(url, opt || {}) : { code: 404, body: '' };
        return { getResponseCode: () => r.code, getContentText: () => r.body };
      }
    },
    MailApp: {
      sendEmail: o => { if (wb.mailFails) throw new Error(wb.mailFails); wb.mail.push(JSON.parse(JSON.stringify(o))); },
      getRemainingDailyQuota: () => wb.mailQuota
    },
    DriveApp: {
      getFileById: id => { const cp = wb.drive.copies.find(f => f.id === id); if (cp) return driveFile(wb, cp); wb.driveCalls++; return { makeCopy: (name, folder) => copyBook(wb, name, folder), getLastUpdated: () => new Date(MTIME) }; },
      getFoldersByName: name => { const l = wb.drive.folders.filter(f => f.name === name); let i = 0; return { hasNext: () => i < l.length, next: () => l[i++] }; },
      createFolder: name => { const f = { name, getUrl: () => 'https://drive.google.com/drive/folders/F1', getFiles: () => { const c = wb.drive.copies.filter(x => x.folder === name); let i = 0; return { hasNext: () => i < c.length, next: () => driveFile(wb, c[i++]) }; } }; wb.drive.folders.push(f); return f; }
    },
    HtmlService: chain({ createHtmlOutputFromFile: anyChain, createHtmlOutput: anyChain, XFrameOptionsMode: { ALLOWALL: 1, DEFAULT: 0 } }),
    ScriptApp: {
      getService: () => ({ getUrl: () => 'https://script.google.com/macros/s/FAKE/exec' }),
      getScriptId: () => 'SCRIPT1', getOAuthToken: () => 'oauth-token',
      WeekDay: { SUNDAY: 'SUNDAY', MONDAY: 'MONDAY' },
      getProjectTriggers: () => wb.triggers.map(t => ({ getHandlerFunction: () => t.fn, getUniqueId: () => t.id, _t: t })),
      deleteTrigger: x => { wb.triggers = wb.triggers.filter(t => t !== x._t); },
      newTrigger: fn => { const t = { fn: fn, id: 'T' + (++wb.trigSeq), spec: {} }; const b = {
        timeBased: () => b, everyMinutes: n => { t.spec.every = n + 'm'; return b; }, everyHours: n => { t.spec.every = n + 'h'; return b; },
        everyDays: n => { t.spec.every = n + 'd'; return b; }, atHour: h => { t.spec.hour = h; return b; }, onWeekDay: d => { t.spec.day = d; return b; },
        inTimezone: z => { t.spec.tz = z; return b; }, nearMinute: () => b, create: () => { wb.triggers.push(t); return { getUniqueId: () => t.id }; } }; return b; }
    },
    SlidesApp: chain({
      PredefinedLayout: { BLANK: 'BLANK' }, ShapeType: { RECTANGLE: 'RECTANGLE' }, ParagraphAlignment: { END: 'END' },
      create: name => {
        const any = new Proxy(function () {}, { get: (t, k) => (k === 'then' || typeof k === 'symbol') ? undefined : any, apply: () => any });
        const P = { name, slides: [] }; if (!Object.prototype.hasOwnProperty.call(wb, 'decks')) wb.decks = []; wb.decks.push(P);
        const id = 'DECK' + wb.decks.length;
        return { getSlides: () => P.slides.map(() => ({ remove: () => {} })),
          appendSlide: () => { const sl = { texts: [], shapes: 0 }; P.slides.push(sl);
            return { insertTextBox: t => { sl.texts.push(String(t)); return any; }, insertShape: () => { sl.shapes++; return any; }, getBackground: () => any }; },
          saveAndClose: () => {}, getId: () => id, getUrl: () => 'https://docs.google.com/presentation/d/' + id };
      }
    }), Charts: chain({ ChartType: {} }), Logger: { log: () => {} }
  };
}

function hasDate(v, path) {
  if (v instanceof Date) return path;
  if (v && typeof v === 'object') {
    for (const k of Object.keys(v)) { const hit = hasDate(v[k], path + '.' + k); if (hit) return hit; }
  }
  return null;
}

class Server {
  constructor(wb, files) {
    this.wb = wb;
    this.scripts = files.map(f => new vm.Script(fs.readFileSync(f, 'utf8'), { filename: f }));
    this.calls = [];
  }
  /* כל קריאה רצה בהקשר חדש, כמו הרצה נפרדת ב-Apps Script */
  call(email, fn, args, ui) {
    const state = { email: email, ui: !!ui };
    const ctx = vm.createContext(makeEnv(this.wb, state));
    this.scripts.forEach(s => s.runInContext(ctx));
    const f = vm.runInContext('typeof ' + fn + ' === "function" ? ' + fn + ' : null', ctx);
    if (!f) throw new Error('sim: אין פונקציה ' + fn);
    const t0 = Date.now();
    const out = f.apply(null, args || []);
    const bad = hasDate(out, fn);
    if (bad) throw new Error('ערך מוחזר מכיל Date (לא נתמך ב-google.script.run): ' + bad);
    const json = out === undefined ? undefined : JSON.parse(JSON.stringify(out));
    this.calls.push({ fn, ms: Date.now() - t0, bytes: out === undefined ? 0 : JSON.stringify(out).length });
    return json;
  }
  /* הרצה כמו שגוגל מריץ טריגר: בלי ממשק, עם אירוע שיש בו המזהה של הטריגר */
  trigger(fn) {
    const t = this.wb.triggers.filter(x => x.fn === fn)[0];
    if (!t) throw new Error('sim: אין טריגר ' + fn);
    return this.call('', fn, [{ triggerUid: t.id }]);
  }
}

module.exports = { Sheet, Workbook, Server, touch };
