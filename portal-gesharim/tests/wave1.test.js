// Wave 1 tests: owner-only maintenance functions, safe category emoji, no auto-sharing, ambiguous rows, views only for published docs, duplicates recommendation
const fs=require('fs'),{makeEnv}=require('./mock');
const src=fs.readFileSync(process.argv[2],'utf8');
let pass=0,fail=0;const ok=(c,n,x)=>{if(c)pass++;else{fail++;console.log('❌',n,x!==undefined?JSON.stringify(x):'')}};
const throws=(f,re,n)=>{try{f();ok(false,n,'לא נזרקה שגיאה')}catch(e){ok(!re||re.test(e.message),n,e.message)}};
function pick(js,names){
  return names.map(n=>{
    let i=js.indexOf('function '+n+'(');let isVar=false;
    if(i<0){i=js.indexOf('var '+n+'=');isVar=true}
    if(i<0)throw new Error('missing '+n);
    if(isVar){const e=js.indexOf(';\n',i);return js.slice(i,e+1)}
    let d=0,j=js.indexOf('{',i);for(;j<js.length;j++){if(js[j]==='{')d++;else if(js[j]==='}'){d--;if(!d)break}}
    return js.slice(i,j+1);
  }).join('\n');
}

// ---- 1. public surface: every top-level server function without _ is callable by anyone through google.script.run
const server=src.split('var PAGE_ = String.raw')[0];
const pub=[...server.matchAll(/^function ([A-Za-z0-9]+[^_\W])\(/gm)].map(m=>m[1]).sort();
const OPEN=['doGet','logClick','logSearch','submitDoc','reportIssue','adminData','adminApply','adminScan','adminDupOk','adminInbox','adminTool','adminLogin','adminLogout','onEditInstalled'];
const GUARD=['setup','importFolder','permissionsReport','viewsReport','onOpen','openPortal','openRequests','authorize','dailyScan','scanNow','updateAndScan','openIssues','backupNow','weeklyBackup','refreshPortal','weeklyDigest','showAdminLink','resetAdminKey','mailDigest','warmCache'];
const tail=src.split('var REVIEW_PAGE_')[1]||'';
const pubAll=pub.concat([...tail.matchAll(/^function ([A-Za-z0-9]+[^_\W])\(/gm)].map(m=>m[1])).filter((x,i,a)=>a.indexOf(x)===i).sort();
const known=OPEN.concat(GUARD).sort();
ok(JSON.stringify(pubAll.filter(f=>known.indexOf(f)<0))==='[]','אין פונקציה ציבורית חדשה שלא נבדקה',pubAll.filter(f=>known.indexOf(f)<0));
GUARD.forEach(f=>{const m=src.match(new RegExp('\\nfunction '+f+'\\(e\\) \\{\\n  ownerOnly_\\(e\\);'));ok(!!m,'שומר בשורה הראשונה: '+f)});

// ---- env
const H=['כותרת','קישור','קטגוריה','m','n','תיאור','pin','הוספה','צפיות','אחרונה','צm','צn','תגב','שגרה','יום','שעה','אחראי','תת','ארכיון','תיקייה','לא לפורטל'];
const row=o=>{const r=Array(21).fill('');Object.assign(r,o);return r};
const U=x=>'https://docs.google.com/document/d/'+x.repeat(25).slice(0,25)+'/edit';
function setup(user,triggers){
  const env=makeEnv({
    'קישורים':[H,row({0:'מפורסם',1:U('A'),2:'תוכן',3:true,4:true,8:3}),row({0:'טיוטה',1:U('B'),3:false,4:false}),row({0:'נדחה',1:U('C'),3:true,4:false,20:true}),row({0:'כפול',1:U('D'),3:true,4:true}),row({0:'כפול',1:U('D'),3:true,4:true})],
    'הגדרות':[['a','b','','קטגוריה','אימוג'],['שם','פורטל','','תוכן','<img src=x onerror=alert(1)>📚'],['ימים',14],['דרייב',false],['קישור','']],
    'בקשות':[['h'],[new Date(),'דנה','הצעה',U('Z'),'תוכן','שניהם','','אושר','','']],'דיווחים':[['h']]
  });
  let copies=0,shared=0;
  env.g.Session.getActiveUser=()=>({getEmail:()=>user||''});
  env.g.ScriptApp=Object.assign({},env.g.ScriptApp,{getProjectTriggers:()=>(triggers||[]).map(id=>({getUniqueId:()=>id,getHandlerFunction:()=>'dailyScan'})),newTrigger:()=>new Proxy({},{get:(t,k,r)=>()=>r})});
  const fget=env.g.DriveApp.getFileById;
  env.g.DriveApp=Object.assign({},env.g.DriveApp,{getFileById:id=>Object.assign(fget(id),{makeCopy(){copies++},setSharing(){shared++}}),getFolderById:()=>({isTrashed:()=>false,getFiles:()=>({hasNext:()=>false})}),createFolder:()=>({getId:()=>'F',getFiles:()=>({hasNext:()=>false})})});
  env.cache.pd_n='1';
  const names=Object.keys(env.g);
  const A=new Function(...names,src+';return {ownerOnly_,backupNow,weeklyBackup,updateAndScan,dailyScan,refreshPortal,permissionsReport,viewsReport,weeklyDigest,authorize,scanNow,getData_,catEmoji_,approveRequest_,adminRow_,logClick,reportIssue,doGet,ADMIN_,PAGE_,ensureColumns_,adminSnapshot_,warmCache_,healthSnapshot_,dailyScan_,DATA_CACHE_SEC}')(...names.map(n=>env.g[n]));
  return {env,A,L:env.sheets['קישורים'],c:()=>({copies,shared})};
}

// ---- 2. anonymous portal visitor
let {env,A,L,c}=setup('');
['backupNow','weeklyBackup','updateAndScan','dailyScan','refreshPortal','permissionsReport','viewsReport','weeklyDigest','authorize','scanNow'].forEach(f=>throws(()=>A[f](),/רק מתוך הגיליון/,'אנונימי חסום: '+f));
ok(c().copies===0,'אנונימי לא יצר אף גיבוי');
ok(env.cache.pd_n==='1','ניסיון רענון אנונימי לא ניקה את המטמון');
throws(()=>A.dailyScan({triggerUid:'999'}),/רק מתוך הגיליון/,'אירוע טריגר מזויף נחסם');
throws(()=>A.weeklyBackup({triggerUid:'999'}),/רק מתוך הגיליון/,'אירוע טריגר מזויף לגיבוי נחסם');
// someone from the same Workspace domain (getActiveUser returns their email) is still not the owner
({A}=setup('other@x'));
throws(()=>A.backupNow(),/רק מתוך הגיליון/,'משתמש אחר בארגון חסום');

// ---- 3. legit contexts
({A}=setup('',['123']));
let okRun=true;try{A.ownerOnly_({triggerUid:'123'})}catch(e){okRun=false}
ok(okRun,'טריגר אמיתי עובר');
({A,c}=setup('me@x'));
okRun=true;try{A.ownerOnly_()}catch(e){okRun=false}
ok(okRun,'הרצה מהעורך בידי הבעלים עוברת');
okRun=true;try{A.weeklyBackup()}catch(e){okRun=false;console.log(e)}
ok(okRun&&c().copies===1,'גיבוי מהעורך עובד',c());

// ---- 4. category emoji is plain text
({env,A,L}=setup(''));
ok(A.catEmoji_('<img src=x onerror=alert(1)>📚').indexOf('<')<0,'אימוג׳י עם תגית: התגיות מוסרות',A.catEmoji_('<img src=x onerror=alert(1)>📚'));
ok(A.catEmoji_('📚')==='📚','אימוג׳י רגיל נשמר');
const d=A.getData_(14);
ok(JSON.stringify(d.cm).indexOf('<')<0,'נתוני הפורטל בלי תגיות בשדה האימוג׳י',d.cm);
ok(/CM\[c\]=\{e:esc\(m\.e\|\|''\)/.test(A.PAGE_),'הדפדפן עושה escape לאימוג׳י');

// ---- 5. approving a request never opens Drive sharing
const R=env.sheets['בקשות'];
A.approveRequest_({getRange:(r,col,nr,nc)=>({getValues:()=>[R[r-1].slice(0,10)],setValue:v=>{R[r-1][col-1]=v}})},2);
ok(c().shared===0,'אישור בקשה לא שינה שיתוף');
ok(/פרטי/.test(R[1][8]),'נרשמה אזהרה שהמסמך פרטי',R[1][8]);

// ---- 6. ambiguous rows
const B=L.slice(1).map(r=>String(r[1]));
ok(A.adminRow_(B,5,U('D'))===5,'קישור כפול עם מספר שורה נכון: עובד');
ok(A.adminRow_(B,9,U('D'))===0,'קישור כפול והשורה זזה: מסרב');
ok(A.adminRow_(B,9,U('A'))===2,'קישור יחיד שזז: נמצא');

// ---- 7. views and reports only for published docs
A.logClick(U('B'));ok(!L[2][8],'צפייה בטיוטה לא נספרת',L[2][8]);
A.logClick(U('C'));ok(!L[3][8],'צפייה במסמך שנדחה לא נספרת',L[3][8]);
A.logClick(U('A'),'m');ok(L[1][8]===4&&L[1][10]===1,'צפייה במסמך מפורסם נספרת',L[1].slice(8,12));
ok(A.reportIssue({u:U('B'),msg:'שגיאה כאן'}).ok===false,'דיווח על טיוטה נדחה');
ok(A.reportIssue({u:U('A'),msg:'שגיאה כאן'}).ok===true,'דיווח על מסמך מפורסם מתקבל');

// ---- 8. admin page: key never in the portal button; empty key serves the shell only
ok(/b\.href=BASE\+'\?admin='/.test(A.PAGE_)&&!/'\?admin='\+\(k/.test(A.PAGE_),'כפתור ⚙️ בלי מפתח בקישור');
let html=A.doGet({parameter:{admin:''}}).html;
ok(/var KEY=''/.test(html)&&html.indexOf('"items"')<0,'כניסה בלי מפתח: רק מעטפת, בלי נתונים');
ok(/אין גישה/.test(A.doGet({parameter:{admin:'zz'}}).html),'מפתח שגוי: עמוד נעול');

// ---- 9. duplicates recommendation and bulk-publish warning (admin page script)
const ajs=A.ADMIN_.split('<script>')[1].split('</script>')[0];
const AD=new Function('S','DAY',pick(ajs,['HEBL','curYear','yearOf','yLabel','COPYRE','sigOf','stat','keepScore'])+';return {keepScore}');
const G=AD({now:new Date(2026,11,20).getTime()},864e5);
const it=(t,o)=>Object.assign({t,m:true,n:true,x:false,ig:false,v:0,upd:0,add:0,sg:null},o||{});
const orig=it('טופס תצפית מש"קית',{v:12,add:new Date(2025,0,1).getTime()}),copy=it('עותק של טופס תצפית מש"קית',{v:0,add:Date.now()});
ok(G.keepScore(orig)>G.keepScore(copy),'המקור מומלץ על פני "עותק של", גם כשהעותק פורסם אחרון');
ok(G.keepScore(it('מחוון תשפ"ז'))>G.keepScore(it('מחוון תשפ"ד',{v:40})),'השנה הנוכחית מומלצת על פני שנה ישנה, גם עם פחות צפיות');
ok(G.keepScore(it('מחוון',{v:9}))>G.keepScore(it('מחוון',{v:2})),'בשוויון: יותר צפיות');
ok(/window\.confirm\('⚠️ בבחירה יש/.test(ajs),'פרסום מרובה מזהיר על עותקים ושנים ישנות');

// ---- 10. performance and health
({env,A,L}=setup('me@x'));
let gv=0;const gr=env.g.SpreadsheetApp.getActiveSpreadsheet;
A.ensureColumns_(true);ok(env.props.schemaVer,'גרסת מבנה נשמרת');
const before=JSON.stringify(env.sheets['קישורים'][0]);env.sheets['קישורים'][0][20]='';
A.ensureColumns_();ok(env.sheets['קישורים'][0][20]==='','בלי שינוי גרסה: לא בודקים כותרות שוב (חוסך כשנייה בכל טעינה)');
A.ensureColumns_(true);ok(env.sheets['קישורים'][0][20]!=='','בהרצה מלאה (updateAndScan): הכותרות מתוקנות');
env.sheets['הגדרות'][3][1]=true;env.calls.drive=0;A.adminSnapshot_();
ok(env.calls.drive===3,'מסך הניהול לא בודק בדרייב מסמכים שנדחו',env.calls.drive);
env.calls.drive=0;A.adminSnapshot_();ok(env.calls.drive===0,'בדיקות הדרייב נשמרות בזיכרון');
ok(A.DATA_CACHE_SEC===21600,'נתוני הפורטל נשמרים 6 שעות');
delete env.cache.pd_n;ok(A.warmCache_()>0&&env.cache.pd_n,'החימום בונה את נתוני הפורטל מחדש');
env.sheets['הגדרות'][5]=['תיקייה','https://drive.google.com/drive/folders/BADBADBADBADBADBADBAD'];
env.g.DriveApp.getFolderById=()=>{throw new Error('no')};
A.dailyScan_();const hs=A.healthSnapshot_();
ok(hs.scan.err>0&&/תיקיית הסריקה/.test(hs.scan.msg),'סריקה שנכשלה נרשמת לבדיקת התקינות',hs.scan);
ok(A.adminSnapshot_().health.scan.err>0,'מסך הניהול מקבל את מצב התקינות');

console.log('\nגל 1: '+pass+' עברו, '+fail+' נכשלו');
process.exit(fail?1:0);
