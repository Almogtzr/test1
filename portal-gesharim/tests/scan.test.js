// בדיקת הסריקה היומית על עץ תיקיות מדומה
const fs=require('fs'),{makeEnv}=require('./mock');
const src=fs.readFileSync(process.argv[2],'utf8');
let pass=0,fail=0;const ok=(c,n,x)=>{if(c)pass++;else{fail++;console.log('❌',n,x!==undefined?JSON.stringify(x):'')}};
const id=s=>(s+'_'.repeat(30)).slice(0,25).replace(/[^A-Za-z0-9_-]/g,'x');
// עץ: שורש > [ניהול הדרכה > [אקזיט], פ"ע (מוחרגת), שיחות אישיות]
function file(n,opt){opt=opt||{};return{id:id(n),name:n,mime:opt.mime||'application/vnd.google-apps.document',trashed:!!opt.trashed,target:opt.target}}
function folder(n,files,subs,opt){return{id:id(n),name:n,files:files||[],subs:subs||[],trashed:!!(opt&&opt.trashed)}}
const exitF=folder('FOLDEREXIT',[file('DOCEXIT1'),file('DOCEXIT2')]);
const manage=folder('FOLDERMANAGE',[file('DOCMANAGE'),file('DOCOLD'),file('DOCTRASH',{trashed:true}),file('SHORTCUT1',{mime:'shortcut',target:id('DOCTARGET')}),file('SHORTCUT2',{mime:'shortcut',target:id('MISSINGTARGET')})],[exitF]);
const pa=folder('FOLDERPA',[file('DOCSECRET')]);
const talks=folder('FOLDERTALKS',[file('DOCTALK'),file('DOCEXIT1')]); // DOCEXIT1 גם כאן: לא להוסיף פעמיים
const gone=folder('FOLDERGONE',[file('DOCGONE')],[],{trashed:true});
const root=folder('ROOTROOTROOT',[file('DOCROOT')],[manage,pa,talks,gone]);
const all={};(function walk(f){all[f.id]=f;f.files.forEach(x=>all[x.id]=x);f.subs.forEach(walk)})(root);
all[id('DOCTARGET')]={id:id('DOCTARGET'),name:'יעד של קיצור',mime:'application/vnd.google-apps.spreadsheet',trashed:false};
const it=a=>{let i=0;return{hasNext:()=>i<a.length,next:()=>a[i++]}};
const mkFolder=f=>({getId:()=>f.id,getName:()=>f.name,isTrashed:()=>f.trashed,getFolders:()=>it(f.subs.map(mkFolder)),getFiles:()=>it(f.files.map(mkFile))});
const mkFile=x=>({getId:()=>x.id,getName:()=>x.name,getUrl:()=>'https://docs.google.com/document/d/'+x.id+'/edit',getMimeType:()=>x.mime,isTrashed:()=>x.trashed,getTargetId:()=>x.target});
const H=['כותרת','קישור','קטגוריה','m','n','תיאור','pin','הוספה','צפיות','אחרונה','צm','צn','תגב','שגרה','יום','שעה','אחראי','תת','ארכיון'];
const env=makeEnv({
 'קישורים':[H,['ישן','https://docs.google.com/document/d/'+id('DOCOLD')+'/edit','כללי',true,true],...Array.from({length:5},()=>['','','',false,false,'',false])],
 'הגדרות':[['a','b'],['שם','פורטל'],['ימים',14],['דרייב',true],['קישור',''],['תיקייה','https://drive.google.com/drive/folders/'+id('ROOTROOTROOT')],[],[]],
 'בקשות':[['h']]
});
env.sheets['הגדרות'][0][6]='🚫';env.sheets['הגדרות'][1][6]='https://drive.google.com/drive/folders/'+id('FOLDERPA');
env.g.MimeType={SHORTCUT:'shortcut'};
env.g.DriveApp=Object.assign({},env.g.DriveApp,{getFolderById:i=>{const f=all[i];if(!f||!f.subs)throw new Error('no');return mkFolder(f)},getFileById:i=>{const x=all[i];if(!x||x.subs)throw new Error('no');return mkFile(x)}});
const names=Object.keys(env.g);
const A=new Function(...names,src+';return {scanDrive_,dailyScan:dailyScan_,removeEmptyLinkRows_,nextLinkRow_}')(...names.map(n=>env.g[n]));
let r=A.dailyScan();
const L=env.sheets['קישורים'],added=L.slice(2).map(x=>x[0]).filter(Boolean);
ok(L[2][0]!=='','החדשים נכתבים מיד אחרי השורה האחרונה, לא אחרי תיבות סימון ריקות',L.slice(0,4).map(x=>x[0]));
ok(r.added.length===6,'נוספו 6 מסמכים',added);
ok(added.includes('DOCROOT')&&added.includes('DOCMANAGE')&&added.includes('DOCEXIT1')&&added.includes('DOCTALK'),'מסמכים מכל התיקיות, כולל שיחות אישיות');
ok(!added.includes('DOCSECRET'),'תיקייה מוחרגת (פ"ע) לא נסרקת');
ok(!added.includes('DOCOLD'),'מסמך שכבר בגיליון לא נוסף שוב');
ok(!added.includes('DOCTRASH')&&!added.includes('DOCGONE'),'קבצים ותיקיות בפח לא נוספים');
ok(added.includes('יעד של קיצור')&&!added.includes('SHORTCUT1')&&!added.includes('SHORTCUT2'),'קיצור דרך נוסף לפי הקובץ שהוא מפנה אליו, ושבור מדולג');
ok(added.filter(x=>x==='DOCEXIT1').length===1,'קובץ שמופיע בשתי תיקיות נוסף פעם אחת');
const ex=L.find(x=>x[0]==='DOCEXIT2');
ok(ex[3]===false&&ex[4]===false&&ex[7] instanceof Date&&ex.length===20,'נוסף כטיוטה, עם תאריך, 20 עמודות');
ok(ex[19]==='FOLDERMANAGE / FOLDEREXIT','נתיב התיקייה נרשם',ex[19]);
ok(L.find(x=>x[0]==='DOCROOT')[19]==='(תיקייה ראשית)','קובץ בשורש מסומן כתיקייה ראשית');
ok(env.mails.length===1&&env.mails[0].to==='me@x'&&/6 מסמכים/.test(env.mails[0].subject),'נשלח מייל אחד אליך',env.mails.map(m=>m.subject));
ok(!('pd_n' in env.cache),'הזיכרון הזמני של הפורטל נוקה');
r=A.dailyScan();
ok(r.added.length===0&&env.mails.length===1,'ריצה שנייה: אין חדשים ואין מייל');
ok(/תיקיות/.test(env.props.lastScan),'נרשם זמן הסריקה האחרונה',env.props.lastScan);
const seen=env.sheets['נסרקו'];
ok(seen&&seen.length===8,'זיכרון הסריקה: כותרת + 6 שנוספו + 1 שהיה בגיליון',seen&&seen.length);
// מוחקים שורה של טיוטה שנדחתה ושל מסמך ישן: לא חוזרים בסריקה הבאה
const del=n=>{const i=L.findIndex(x=>x[0]===n);L.splice(i,1)};
del('DOCTALK');del('ישן');
r=A.dailyScan();
ok(r.added.length===0&&!L.some(x=>x[0]==='DOCTALK'||x[0]==='DOCOLD'),'מסמך שנמחקה השורה שלו לא מוצע שוב',r.added.map(x=>x[0]));
ok(env.sheets['נסרקו'].length===8,'בלי כפילויות בזיכרון הסריקה');
// מוחקים מהזיכרון: המסמך מוצע שוב
seen.splice(seen.findIndex(x=>x[1]==='DOCTALK'),1);
r=A.dailyScan();
ok(r.added.length===1&&r.added[0][0]==='DOCTALK','אחרי מחיקה מ"נסרקו" המסמך מוצע שוב');
env.sheets['הגדרות'][5][1]='https://drive.google.com/drive/folders/'+id('NOPE');
ok(!!A.scanDrive_().error,'תיקיית סריקה לא תקינה מחזירה הודעת שגיאה');
// שורות ריקות באמצע (רק תיבות סימון) נמחקות, והנתונים נשארים
const L2=env.sheets['קישורים'],before=L2.filter(x=>x&&x[1]).length;
L2.splice(3,0,['','','',false,false,'',false],['','','',false,false,'',false]);
const rm=A.removeEmptyLinkRows_();
ok(rm===2&&L2.filter(x=>x&&x[1]).length===before&&L2.slice(1).every(x=>x[1]),'ניקוי שורות ריקות: נמחקו 2 והנתונים נשמרו',rm);
console.log('\nסריקה: '+pass+' עברו, '+fail+' נכשלו');process.exit(fail?1:0);
