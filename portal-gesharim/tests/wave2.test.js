// Wave 2 tests: login token, batched admin writes, rejection date/reason, header check, inbox (requests/issues), tools,
// "missing document" suggestions, per-name quota, hourly mail, privacy purge, resumable scan queue, portal/admin page scripts
const fs=require('fs'),{makeEnv}=require('./mock');
const src=fs.readFileSync(process.argv[2],'utf8');
let pass=0,fail=0;const ok=(c,n,x)=>{if(c)pass++;else{fail++;console.log('❌',n,x!==undefined?JSON.stringify(x):'')}};
const throws=(f,re,n)=>{try{f();ok(false,n,'לא נזרקה שגיאה')}catch(e){ok(!re||re.test(e.message),n,e.message)}};
const H=['כותרת','קישור','קטגוריה','m','n','תיאור','pin','הוספה','צפיות','אחרונה','צm','צn','תגב','שגרה','יום','שעה','אחראי','תת','ארכיון','תיקייה','לא לפורטל','נדחה בתאריך','סיבת דחייה'];
const day=864e5,now=Date.now();
const row=o=>{const r=Array(23).fill('');Object.assign(r,{3:false,4:false,18:false,20:false},o);return r};
const U=x=>'https://docs.google.com/document/d/'+x.repeat(25).slice(0,25)+'/edit';
const EXP='return {adminData,adminApply,adminInbox,adminTool,adminLogin,adminLogout,adminKey_,isAdmin_,submitDoc,reportIssue,mailDigestRun_,purgeOld_,saveScanQueue_,loadScanQueue_,scanDrive_,headersOk_,headerPrint_,ensureColumns_,getData_,flushChanges_,PAGE_,ADMIN_,SCHEMA_VER}';
function setup(){
  const env=makeEnv({
    'קישורים':[H,
      row({0:'טיוטה 1',1:U('A'),7:new Date(now-9*day),19:'ניהול'}),
      row({0:'טיוטה 2',1:U('B'),7:new Date(now-9*day),19:'ניהול'}),
      row({0:'טיוטה 3',1:U('C'),7:new Date(now-9*day),19:'ניהול'}),
      row({0:"'=SUM(1)",1:U('D'),2:'תוכן',3:true,4:true,8:5}), // published, title protected with '
      row({0:'נדחה ישן',1:U('E'),20:true}),
    ],
    'הגדרות':[['a','b','','קטגוריה'],['שם','פורטל','','תוכן'],['ימים',14,'','נהלים'],['דרייב',false],['קישור','https://script.google.com/x/exec'],['תיקייה',''],['♿ נגישות','דנה 050-0000000']],
    'בקשות':[['תאריך','שם','כותרת','קישור','קטגוריה','קהל','תיאור','סטטוס','הערות','תג"ב']],
    'דיווחים':[['תאריך','מסמך','קישור','אחראי','מדווח','הודעה','סטטוס']],
    'חיפושים':[['זמן','חיפוש']]
  });
  env.g.Session.getActiveUser=()=>({getEmail:()=>''});
  env.g.ScriptApp=Object.assign({},env.g.ScriptApp,{getProjectTriggers:()=>[{getHandlerFunction:()=>'dailyScan'},{getHandlerFunction:()=>'mailDigest'}]});
  // count writes to the links sheet
  env.writes=0;
  const sheetOrig=env.g.SpreadsheetApp.getActiveSpreadsheet;
  env.g.SpreadsheetApp=Object.assign({},env.g.SpreadsheetApp,{getActiveSpreadsheet:()=>{const ss=sheetOrig();return new Proxy(ss,{get:(t,k)=>k!=='getSheetByName'?t[k]:(n=>{const s=t.getSheetByName(n);if(!s||n!=='קישורים')return s;
    return new Proxy(s,{get:(t2,k2)=>k2!=='getRange'?t2[k2]:((...a)=>{const r=t2.getRange(...a);return new Proxy(r,{get:(t3,k3)=>{if(k3==='setValues'||k3==='setValue')env.writes++;return t3[k3]}})})})})})}});
  const names=Object.keys(env.g);
  const A=new Function(...names,src+';'+EXP)(...names.map(n=>env.g[n]));
  return {env,A,L:env.sheets['קישורים']};
}

// ---- 1. login token
{
  const {env,A}=setup();
  const key=A.adminKey_();
  throws(()=>A.adminLogin('a'.repeat(64)),/אין גישה/,'כניסה עם מפתח שגוי נחסמת');
  throws(()=>A.adminLogin('t'+'a'.repeat(48)),/אין גישה/,'אסימון לא יכול להוליד אסימון חדש');
  const tok=A.adminLogin(key);
  ok(/^t[a-f0-9]{48}$/.test(tok),'הכניסה מחזירה אסימון',tok);
  ok(A.adminData(tok).items.length===5,'האסימון פותח את מסך הניהול');
  ok(!A.isAdmin_('t'+'0'.repeat(48)),'אסימון מומצא לא עובד');
  env.props['tk_'+tok.slice(1)]=String(now-1000);
  ok(!A.isAdmin_(tok),'אסימון שפג תוקפו לא עובד');
  const tok2=A.adminLogin(key);A.adminLogout(tok2);
  ok(!A.isAdmin_(tok2),'יציאה מבטלת את האסימון מיד');
  for(let i=0;i<20;i++)A.adminLogin(key);
  ok(Object.keys(env.props).filter(k=>/^tk_/.test(k)).length<=12,'מספר האסימונים מוגבל',Object.keys(env.props).filter(k=>/^tk_/.test(k)).length);
  const r=A.adminTool(A.adminLogin(key),'rekey');
  ok(/^[a-f0-9]{64}$/.test(r.key)&&r.key!==key&&/\?admin=/.test(r.link),'החלפת מפתח מחזירה קישור חדש');
  ok(!A.isAdmin_(key),'המפתח הישן מפסיק לעבוד');
  ok(Object.keys(env.props).filter(k=>/^tk_/.test(k)).length===1&&A.isAdmin_(r.tok),'כל המכשירים התנתקו, חוץ מזה שהחליף');
}

// ---- 2. batched writes, rejection date and reason
{
  const {env,A,L}=setup();
  const key=A.adminKey_(),snap=A.adminData(key);
  const it=t=>snap.items.find(x=>x.t===t);
  env.writes=0;
  A.adminApply(key,['טיוטה 1','טיוטה 2','טיוטה 3'].map(t=>({k:'pub',r:it(t).r,u:it(t).u,a:'all',c:'תוכן'})));
  ok(L.slice(1,4).every(r=>r[3]===true&&r[4]===true&&r[2]==='תוכן'&&r[7] instanceof Date),'3 טיוטות פורסמו');
  ok(env.writes<=5,'פרסום 3 שורות סמוכות: כתיבה אחת לכל עמודה ששונתה',env.writes);
  ok(L[4][0]==="'=SUM(1)"&&L[4][8]===5,'שורה שלא נגעו בה לא נכתבה מחדש (הגנת נוסחה וצפיות נשמרו)');
  const s2=A.adminData(key),p=s2.items.find(x=>x.t==="=SUM(1)");
  env.writes=0;A.adminApply(key,[{k:'pub',r:p.r,u:p.u,a:'all'}]);
  ok(env.writes===0,'פרסום של מה שכבר מפורסם לא כותב כלום',env.writes);
  const d=s2.items.find(x=>x.t==='טיוטה 2');
  A.adminApply(key,[{k:'ign',r:d.r,u:d.u,why:'כפול'}]);
  ok(L[2][20]===true&&L[2][21] instanceof Date&&L[2][22]==='כפול','"לא לפורטל" שומר תאריך וסיבה (V, W)',L[2].slice(20));
  const s3=A.adminData(key),d3=s3.items.find(x=>x.t==='טיוטה 2');
  ok(d3.ig&&d3.rj>now-60000&&d3.why==='כפול','מסך הניהול מקבל את התאריך והסיבה');
  A.adminApply(key,[{k:'why',r:d3.r,u:d3.u,why:'ישן'}]);
  ok(L[2][22]==='ישן','שינוי סיבה');
  const x=A.adminApply(key,[{k:'why',r:s3.items[0].r,u:s3.items[0].u,why:'ישן'}]);
  ok(x.res.miss===1,'אי אפשר לתת סיבת דחייה למסמך שלא נדחה');
  A.adminApply(key,[{k:'ign',r:d3.r,u:d3.u,why:'=HYPERLINK("x")'}]);
  ok(L[2][22]==="'=HYPERLINK(\"x\")",'סיבה עם תו נוסחה מנוטרלת',L[2][22]);
  A.adminApply(key,[{k:'unign',r:d3.r,u:d3.u}]);
  ok(L[2][20]===false&&L[2][21]===''&&L[2][22]==='','החזרה למיון מנקה תאריך וסיבה');
  const bad=A.adminApply(key,[{k:'pub',r:d3.r,u:d3.u,a:'zz'},{k:'pub',r:99,u:U('Z'),a:'all'}]);
  ok(bad.res.miss===2&&bad.res.done===0,'פעולה לא תקינה או שורה לא קיימת: לא נכתב כלום',bad.res);
  // flushChanges_ groups consecutive rows
  const calls=[];const fake={getRange:(r,c,n)=>({setValues:v=>calls.push([r,c,n])})};
  A.flushChanges_(fake,{4:{2:true,3:true,4:true,9:false},5:{7:true}});
  ok(JSON.stringify(calls)==='[[2,4,3],[9,4,1],[7,5,1]]','רצפים נכתבים יחד, שורות רחוקות בנפרד',calls);
}

// ---- 3. header check
{
  const {env,A,L}=setup();
  const key=A.adminKey_();
  env.props.hdr=A.headerPrint_();
  ok(A.headersOk_(),'כותרות תקינות');
  const s=A.adminData(key);ok(s.hdrOk===true,'מסך הניהול מקבל את מצב הכותרות');
  L[0][2]='קטגוריה';L[0][3]='קטגוריה2';[L[0][2],L[0][3]]=[L[0][3],L[0][2]]; // columns swapped
  ok(!A.headersOk_()&&A.adminData(key).hdrOk===false,'הזזת עמודה מזוהה');
  throws(()=>A.adminApply(key,[{k:'draft',r:2,u:U('A')}]),/כותרות העמודות/,'שינויים ממסך הניהול נחסמים עד שהכותרות מתוקנות');
}

// ---- 4. suggestions: "missing document", per-name quota, uniform duplicate reply
{
  const {env,A}=setup();
  const R=env.sheets['בקשות'];
  ok(A.submitDoc({name:'נועה',title:'מערך שיעור 4',mode:'miss',url:'https://evil.com'}).ok,'"חסר לי מסמך" בלי קישור מתקבל');
  const m=R[R.length-1];
  ok(m[2]==='חסר: מערך שיעור 4'&&m[3]===''&&m[8]==='חסר מסמך','נרשם כ"חסר", בלי קישור (גם אם נשלח)',m);
  ok(!A.submitDoc({name:'נועה',title:'',mode:'miss'}).ok,'בלי תיאור של מה חסר: נחסם');
  for(let i=0;i<10;i++)A.submitDoc({name:'דני',title:'הצעה '+i,url:'https://docs.google.com/document/d/Q'+i+'QQQQQQQQQQQQQQQQQQQQQQ'});
  const dn=R.filter(r=>r[1]==='דני').length;
  ok(dn===8,'מכסה לשם אחד: 8 ביום',dn);
  ok(A.submitDoc({name:'רונית',title:'אחר',url:'https://docs.google.com/document/d/RRRRRRRRRRRRRRRRRRRRRRRRR'}).ok,'שם אחר עדיין יכול להציע');
  ok(!env.mails.length,'אין מייל מיידי על כל הצעה');
  for(let i=0;i<10;i++)A.reportIssue({u:U('D'),msg:'בעיה '+i,name:'רון'});
  ok(env.sheets['דיווחים'].filter(r=>r[4]==='רון').length===8,'מכסה לשם אחד גם בדיווחים');
}

// ---- 5. inbox: approve / reject requests, handle issues
{
  const {env,A,L}=setup();
  const key=A.adminKey_();
  A.submitDoc({name:'נועה',title:'מסמך מוצע',url:'https://docs.google.com/document/d/NNNNNNNNNNNNNNNNNNNNNNNNN',cat:'נהלים',aud:'n',desc:'תיאור'});
  A.submitDoc({name:'נועה',title:'תבנית',mode:'miss'});
  A.submitDoc({name:'אבי',title:'ספאם',url:'https://docs.google.com/document/d/SSSSSSSSSSSSSSSSSSSSSSSSS'});
  A.reportIssue({u:U('D'),msg:'לא נפתח',name:'רון'});
  let s=A.adminData(key);
  ok(s.reqs.length===3&&s.iss.length===1,'מסך הניהול מקבל את הבקשות והדיווחים',[s.reqs.length,s.iss.length]);
  ok(s.reqs.find(r=>r.t==='חסר: תבנית').miss===true,'בקשת "חסר" מסומנת');
  const q=s.reqs.find(r=>r.t==='מסמך מוצע'),n0=L.filter(r=>r[0]).length;
  throws(()=>A.adminInbox('',"req",q.r,q.at,'ok'),/אין גישה/,'בלי מפתח: חסום');
  throws(()=>A.adminInbox(key,'req',q.r,q.at+1,'ok'),/זזה/,'שורה שזזה (זמן לא תואם) לא מטופלת');
  s=A.adminInbox(key,'req',q.r,q.at,'ok');
  const added=L.find(r=>r[0]==='מסמך מוצע');
  ok(added&&added[2]==='נהלים'&&added[3]===false&&added[4]===true&&L.filter(r=>r[0]).length===n0+1,'אישור מפרסם בפורטל',added&&added.slice(0,5));
  ok(added&&!JSON.stringify(added).includes('נועה'),'שם המציעה לא נכנס לפורטל');
  ok(s.reqs.find(r=>r.t==='מסמך מוצע').st==='אושר','סטטוס: אושר');
  const mq=s.reqs.find(r=>r.miss);s=A.adminInbox(key,'req',mq.r,mq.at,'ok');
  ok(L.filter(r=>r[0]).length===n0+1&&/טופל/.test(s.reqs.find(r=>r.miss).note),'"חסר מסמך" מסומן כטופל, בלי שורה בפורטל');
  const sp=s.reqs.find(r=>r.t==='ספאם');s=A.adminInbox(key,'req',sp.r,sp.at,'no');
  ok(s.reqs.find(r=>r.t==='ספאם').st==='נדחה'&&!L.some(r=>r[0]==='ספאם'),'דחייה לא מפרסמת');
  const is=s.iss[0];s=A.adminInbox(key,'iss',is.r,is.at,'done');
  ok(s.iss[0].st==='טופל','דיווח סומן כטופל');
  s=A.adminInbox(key,'iss',is.r,is.at,'open');ok(s.iss[0].st==='פתוח','ואפשר לפתוח מחדש');
  throws(()=>A.adminInbox(key,'iss',is.r,is.at,'rm'),/לא תקינה/,'פעולה לא מוכרת נחסמת');
}

// ---- 6. tools
{
  const {env,A}=setup();
  const key=A.adminKey_();
  throws(()=>A.adminTool('','status'),/אין גישה/,'כלים בלי מפתח: חסום');
  throws(()=>A.adminTool(key,'eval'),/לא תקינה/,'כלי לא מוכר נחסם');
  const st=A.adminTool(key,'status');
  ok(st.triggers.find(t=>t.k==='mailDigest').on&&!st.triggers.find(t=>t.k==='weeklyBackup').on&&st.quota===100,'מצב הטריגרים ומכסת המייל',st);
  const dg=A.adminTool(key,'digest');ok(Array.isArray(dg.digest)&&dg.digest.length===2&&dg.digest.every(d=>d.name&&typeof d.body==='string'),'טיוטת עדכון שבועי לשני הקהלים');
  const rf=A.adminTool(key,'refresh');ok(/נבנו מחדש/.test(rf.msg),'רענון הפורטל');
  ok(!env.mails.length,'שום כלי לא שולח מייל');
}

// ---- 7. hourly mail: one mail for everything new, plain links, nothing when quiet
{
  const {env,A}=setup();
  env.props.mailAt=String(now-60000);
  A.submitDoc({name:'נועה',title:'מסמך',url:'https://evil.example/x'});
  A.submitDoc({name:'דנה',title:'חסר',mode:'miss'});
  A.reportIssue({u:U('D'),msg:'<script>x</script>',name:'רון'});
  env.props.sub_20000101='5';
  const r=A.mailDigestRun_();
  ok(r.sent===3&&env.mails.length===1,'מייל אחד על 3 פריטים',r);
  const h=env.mails[0].htmlBody;
  ok(!/href="https:\/\/evil/.test(h)&&/evil\.example/.test(h)&&/לא של גוגל|⚠️/.test(h),'קישור חיצוני מוצג כדומיין עם אזהרה, לא כקישור');
  ok(!/<script>/.test(h),'תוכן מהמשתמשים מנוטרל');
  ok(env.mails[0].to==='me@x','רק לבעלים');
  ok(!('sub_20000101' in env.props),'מונים יומיים ישנים נמחקים');
  ok(A.mailDigestRun_().sent===0&&env.mails.length===1,'אין חדש: אין מייל');
}

// ---- 8. privacy purge
{
  const {env,A}=setup();
  const old=new Date(now-200*day),mid=new Date(now-100*day),fresh=new Date(now-day);
  env.sheets['חיפושים'].push([mid,'א'],[mid,'ב'],[fresh,'ג']);
  env.sheets['בקשות'].push([old,"'+972",'x','','','','','אושר'],[old,'ממתינה','y','','','','','ממתין'],[fresh,'טרי','z','','','','','נדחה'],[old,"'=bad",'w','','','','','ממתין']);
  env.sheets['דיווחים'].push([old,'d','u','','רון','m','טופל'],[old,'d','u','','שרה','m','פתוח']);
  const r=A.purgeOld_();
  ok(r.searches===2&&env.sheets['חיפושים'].length===2&&env.sheets['חיפושים'][1][1]==='ג','חיפושים מעל 90 יום נמחקו',env.sheets['חיפושים']);
  const R=env.sheets['בקשות'];
  ok(R[1][1]===''&&R[2][1]==='ממתינה'&&R[3][1]==='טרי','שם נמחק רק בבקשה שטופלה ועברו 180 יום',R.map(x=>x[1]));
  ok(R[4][1]==="'=bad",'שמות אחרים לא נכתבו מחדש (ההגנה מנוסחה נשמרה)',R[4][1]);
  ok(env.sheets['דיווחים'][1][4]===''&&env.sheets['דיווחים'][2][4]==='שרה','בדיווחים: רק מה שטופל');
  ok(r.names===2,'נספרו 2 שמות',r);
}

// ---- 9. scan: resume queue and single-run flag
{
  const {env,A}=setup();
  const q=[];for(let i=0;i<900;i++)q.push({id:'F'+i+'_'.repeat(20),path:'תיקייה ארוכה מאוד / תת תיקייה '+i});
  A.saveScanQueue_(env.g.PropertiesService.getScriptProperties(),q);
  ok(Number(env.props.scanQ_n)>1,'תור ארוך נשמר בכמה חלקים',env.props.scanQ_n);
  const back=A.loadScanQueue_(env.g.PropertiesService.getScriptProperties());
  ok(back.length===900&&back[899][0]===q[899].id&&back[5][1]===q[5].path,'התור נטען בשלמותו');
  env.props.scanRunning=String(Date.now());
  ok(/סריקה אחרת רצה/.test(A.scanDrive_().error),'סריקה שנייה במקביל נחסמת');
  env.g.DriveApp.getFolderById=()=>{throw new Error('no')};
  env.props.scanRunning=String(Date.now()-8*60000);
  const r=A.scanDrive_();
  ok(!/סריקה אחרת/.test(r.error||'')&&env.props.scanRunning==='0','סימון ישן (ריצה שקרסה) לא חוסם, ומתאפס בסוף',r.error);
}

// ---- 10. pages
{
  const {A}=setup();
  const d=A.getData_();ok(d.a11y==='דנה 050-0000000','פרטי הקשר לנגישות עוברים לפורטל',d.a11y);
  const js=h=>h.split('<script>').slice(1).map(x=>x.split('</script>')[0]).join('\n');
  let e1=null;try{new Function(js(A.PAGE_).replace(/__DATA__/g,'{}'))}catch(e){e1=e.message}
  ok(!e1,'הסקריפט של הפורטל תקין',e1);
  let e2=null;try{new Function(js(A.ADMIN_).replace(/__[A-Z]+__/g,'""'))}catch(e){e2=e.message}
  ok(!e2,'הסקריפט של מסך הניהול תקין',e2);
  ok(/data-done/.test(A.PAGE_)&&/gesharim_done/.test(A.PAGE_),'פורטל: כפתור "מילאתי" נשמר בדפדפן');
  ok(/data-intent/.test(A.PAGE_)&&/data-mode="miss"/.test(A.PAGE_),'פורטל: קיצורי חיפוש ושני מצבי הצעה');
  ok(/data-a11y/.test(A.PAGE_)&&/בעיית נגישות/.test(A.PAGE_)&&/נמחק אוטומטית/.test(A.PAGE_),'פורטל: הצהרת נגישות, סיבת "בעיית נגישות" והודעת פרטיות');
  ok(!/הוצע ע"י|הוצע ע״י/.test(src),'"הוצע ע"י" הוסר');
  ok(/data-tab="inbox"/.test(A.ADMIN_)&&/data-tab="tools"/.test(A.ADMIN_),'מסך ניהול: לשוניות בקשות וכלים');
  ok(/adminLogin/.test(A.ADMIN_)&&/gesharim_tok/.test(A.ADMIN_)&&/history\.replace/.test(A.ADMIN_),'מסך ניהול: מחליף את המפתח באסימון ומסיר אותו מהכתובת');
  ok(!/st\('gesharim_adm',KEY\)/.test(A.ADMIN_),'המפתח עצמו לא נשמר במכשיר');
  const fit=new Function(js(A.ADMIN_).match(/var OPT_MAX=46;\n[\s\S]*?\n  return body[^\n]*\}/)[0]+';return fit')();
  const longPath='גשרים מדמח - שטח / ספריית ידע  / מסמכי לינקים לתלמידים / מסמך לינקים לכל שיעור (27)';
  ok(fit(longPath).length<=46&&/מסמך לינקים לכל שיעור \(27\)$/.test(fit(longPath))&&fit('קצר (3)')==='קצר (3)','רשימה נפתחת: תווית ארוכה מקוצרת (התיקייה האחרונה והמספר נשמרים)',fit(longPath));
  ok(fit('x'.repeat(200)).length<=46,'רשימה נפתחת: גם טקסט בלי תיקיות מקוצר');
  const menu=src.match(/function onOpen\(e\) \{[\s\S]*?\n\}/)[0];
  ok((menu.match(/\.addItem\(/g)||[]).length===2,'תפריט הגיליון: 2 פריטים');
}
console.log('\nגל 2: '+pass+' עברו, '+fail+' נכשלו');process.exit(fail?1:0);
