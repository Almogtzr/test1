// בדיקות מסך הניהול: הרשאות, נתונים, פעולות, והגנה מפני שימוש לרעה
const fs=require('fs'),{makeEnv}=require('./mock');
const src=fs.readFileSync(process.argv[2],'utf8');
let pass=0,fail=0;const ok=(c,n,x)=>{if(c)pass++;else{fail++;console.log('❌',n,x!==undefined?JSON.stringify(x):'')}};
const throws=(f,re,n)=>{try{f();ok(false,n,'לא נזרקה שגיאה')}catch(e){ok(!re||re.test(e.message),n,e.message)}};
const H=['כותרת','קישור','קטגוריה','m','n','תיאור','pin','הוספה','צפיות','אחרונה','צm','צn','תגב','שגרה','יום','שעה','אחראי','תת','ארכיון','תיקייה','לא לפורטל'];
const day=864e5,now=Date.now();
const row=o=>{const r=Array(21).fill('');Object.assign(r,o);return r};
const U=x=>'https://docs.google.com/document/d/'+x.repeat(25).slice(0,25)+'/edit';
function setupEnv(user){
  const env=makeEnv({
    'קישורים':[H,
      row({0:'מפורסם',1:U('A'),2:'תוכן',3:true,4:true,7:new Date(now-50*day),8:7,9:new Date(now-2*day),16:'אלמוג',17:"שנה א'"}),
      row({0:'טיוטה מהסריקה',1:U('B'),3:false,4:false,7:new Date(now-20*day),19:'ניהול / אקזיט'}),
      row({0:'עותק של טיוטה מהסריקה',1:U('C'),3:false,4:false,7:new Date(now-1*day),19:'ניהול / אקזיט'}),
      row({0:'לא רלוונטי',1:U('D'),3:false,4:false,20:true}),
      row({0:'בארכיון',1:U('E'),2:'תוכן',3:true,4:false,18:true}),
      row({0:'',1:'',3:false,4:false}), // שורת תיבות סימון ריקה (כמו בגיליון אמיתי)
      row({0:'',1:'',3:false,4:false}),
    ],
    'הגדרות':[['a','b','','קטגוריה','אימוג','אחראים','🚫','מנהלים'],['שם','פורטל'],['ימים',14,'','תוכן','📚','אלמוג'],['דרייב',false,'','נהלים','','דנה'],['קישור','https://script.google.com/x/exec'],['תיקייה',''],[],[]],
    'בקשות':[['h']],'דיווחים':[['h']]
  });
  let uu=0;
  env.g.Utilities.getUuid=()=>{uu++;return ('0123abcd-'+uu+'-4fe5-a6b7-89'+uu).padEnd(36,'f')};
  env.g.Session.getActiveUser=()=>({getEmail:()=>user||''});
  const names=Object.keys(env.g);
  const A=new Function(...names,src+';return {adminData,adminApply,adminDupOk,adminScan,adminKey_,isAdmin_,doGet,showAdminLink,resetAdminKey,nextLinkRow_,safeUrl_}')(...names.map(n=>env.g[n]));
  return {env,A,L:env.sheets['קישורים']};
}

// ---- הרשאות
let {env,A,L}=setupEnv('');
throws(()=>A.adminData(''),/אין גישה/,'בלי מפתח: אין גישה');
throws(()=>A.adminData('abc'),/אין גישה/,'מפתח לא תקין: אין גישה');
throws(()=>A.adminData('a'.repeat(64)),/אין גישה/,'כשעוד לא נוצר מפתח: אין גישה');
throws(()=>A.showAdminLink(),/no ui|רק מתוך הגיליון/,'בקשת הקישור האישי מתוך הפורטל נכשלת');
ok(!env.props.adminKey,'ניסיון כזה לא יוצר מפתח');
throws(()=>A.resetAdminKey(),/no ui|רק מתוך הגיליון/,'החלפת מפתח מתוך הפורטל נכשלת');
const key=A.adminKey_();
ok(/^[a-f0-9]{64}$/.test(key),'המפתח: 64 תווים אקראיים',key);
ok(A.adminKey_()===key,'המפתח נשמר ולא משתנה בכל קריאה');
throws(()=>A.adminData(key.slice(0,63)+(key[63]==='a'?'b':'a')),/אין גישה/,'מפתח שונה בתו אחד: אין גישה');
throws(()=>A.adminData(key.toUpperCase()),/אין גישה/,'אותיות גדולות: אין גישה');
throws(()=>A.adminData({toString:()=>key}),/אין גישה/,'אובייקט במקום מחרוזת: אין גישה');
throws(()=>A.adminApply('',[{k:'ign',r:3,u:U('B')}]),/אין גישה/,'פעולה בלי מפתח נחסמת');
ok(L[2][3]===false&&L[2][20]==='','פעולה שנחסמה לא שינתה כלום');
throws(()=>A.adminScan('x'),/אין גישה/,'סריקה בלי מפתח נחסמת');
throws(()=>A.adminDupOk('x','aa.bb',true),/אין גישה/,'סימון "לא כפול" בלי מפתח נחסם');

// ---- נתונים
let d=A.adminData(key);
ok(d.items.length===5,'5 מסמכים (שורות ריקות לא נספרות)',d.items.length);
const B=d.items.find(x=>x.t==='טיוטה מהסריקה');
ok(B&&B.r===3&&B.f==='ניהול / אקזיט'&&!B.m&&!B.n&&!B.ig&&B.type==='doc'&&B.id,'טיוטה עם תיקייה, שורה ומזהה',B);
ok(d.items.find(x=>x.t==='לא רלוונטי').ig===true,'"לא לפורטל" מסומן');
ok(d.items.find(x=>x.t==='מפורסם').lv>0&&d.items[0].o==='אלמוג'&&d.items[0].s==="שנה א'",'צפייה אחרונה, אחראי ותת-קטגוריה');
ok(d.cats.join()==='תוכן,נהלים'&&d.owners.join()==='אלמוג,דנה','קטגוריות ואחראים מההגדרות',[d.cats,d.owners]);
ok(JSON.stringify(d).indexOf(key)<0,'המפתח לא חוזר בנתונים');
ok(B.sg&&B.sg.def===true&&d.items.find(x=>x.t==='מפורסם').sg===null,'הצעת מיון לטיוטה (ברירת מחדל), ולא למפורסם',B.sg);
{const L0=env.sheets['קישורים'];L0.push(row({0:'ערכת שיח למשקית',1:U('F'),3:false,4:false,19:'איתור ומיון / כלים'}));
 const f=A.adminData(key).items.find(x=>x.t==='ערכת שיח למשקית');
 ok(f.sg&&f.sg.rec==='y'&&f.sg.c==='איתור ומיון'&&f.sg.a==='all'&&!f.sg.def,'כללי המיון: איתור ומיון למש"קית = מומלץ, לשניהם',f.sg);L0.pop();}

// ---- פעולות
let r=A.adminApply(key,[{k:'pub',r:3,u:U('B'),a:'m',c:'נהלים',s:'אקזיט'}]);
ok(L[2][3]===true&&L[2][4]===false&&L[2][2]==='נהלים'&&L[2][17]==='אקזיט','פרסום למש"קיות עם קטגוריה ותת-קטגוריה',L[2].slice(0,18));
ok(L[2][7] instanceof Date&&now-L[2][7]<5000,'טיוטה שמתפרסמת מקבלת תאריך הוספה של היום (מסומנת "חדש")');
ok(r.res.done===1&&r.res.miss===0&&r.items.find(x=>x.r===3).m===true,'מחזיר מצב מעודכן');
ok(!('pd_n' in env.cache),'הזיכרון הזמני של הפורטל נוקה');
env.cache.pd_n='1';
A.adminApply(key,[{k:'ign',r:4,u:U('C')}]);
ok(L[3][20]===true&&L[3][3]===false&&L[3][4]===false,'"לא לפורטל": מסומן ולא מפורסם');
ok(!('pd_n' in env.cache),'הזיכרון נוקה גם אחרי הסתרה');
A.adminApply(key,[{k:'unign',r:4,u:U('C')}]);ok(L[3][20]===false,'החזרה למיון');
A.adminApply(key,[{k:'pub',r:5,u:U('D'),a:'all',c:'תוכן'}]);ok(L[4][20]===false&&L[4][3]===true&&L[4][4]===true,'פרסום של מסמך שסומן "לא לפורטל" מנקה את הסימון');
A.adminApply(key,[{k:'arch',r:2,u:U('A')}]);ok(L[1][18]===true,'העברה לארכיון');
A.adminApply(key,[{k:'unarch',r:2,u:U('A')}]);ok(L[1][18]===false,'החזרה מהארכיון');
// שורה שזזה: מספר השורה לא תואם, אבל הקישור כן
L.splice(1,0,row({0:'שורה חדשה למעלה',1:U('Z')}));
r=A.adminApply(key,[{k:'draft',r:3,u:U('B')}]);
ok(r.res.done===1&&L[3][0]==='טיוטה מהסריקה'&&L[3][3]===false&&L[2][3]===true,'שורה שזזה נמצאת לפי הקישור, ולא נכתב לשורה הלא נכונה',[L[2].slice(0,5),L[3].slice(0,5)]);
r=A.adminApply(key,[{k:'ign',r:3,u:'https://evil.example/x'}]);
ok(r.res.miss===1&&r.res.done===0,'קישור שלא קיים בגיליון: לא משנה כלום');
r=A.adminApply(key,[{k:'pub',r:4,u:U('B'),a:'everyone'}]);ok(r.res.miss===1,'קהל לא תקין נדחה');
r=A.adminApply(key,[{k:'delete',r:4,u:U('B')}]);ok(r.res.miss===1,'פעולה לא מוכרת נדחית');
throws(()=>A.adminApply(key,'x'),/לא תקינה/,'בקשה שאינה רשימה נדחית');
throws(()=>A.adminApply(key,[]),/לא תקינה/,'רשימה ריקה נדחית');
throws(()=>A.adminApply(key,Array(301).fill({k:'arch',r:2,u:U('A')})),/לא תקינה/,'יותר מ-300 פעולות נדחות');
// עריכה
r=A.adminApply(key,[{k:'edit',r:4,u:U('B'),f:{t:'=HYPERLINK("x")',d:'+תיאור',c:'תוכן',s:'',o:'דנה',p:true,due:'2027-03-05',a:'n'}}]);
const e=L[3];
ok(e[0]==="'=HYPERLINK(\"x\")"&&e[5]==="'+תיאור",'טקסט שנראה כמו נוסחה נשמר כטקסט',[e[0],e[5]]);
ok(e[2]==='תוכן'&&e[16]==='דנה'&&e[6]===true&&e[3]===false&&e[4]===true,'עריכת קטגוריה, אחראי, הצמדה וקהל');
ok(e[12] instanceof Date&&e[12].getFullYear()===2027&&e[12].getMonth()===2&&e[12].getDate()===5,'תג"ב נשמר כתאריך');
A.adminApply(key,[{k:'edit',r:4,u:U('B'),f:{due:''}}]);ok(L[3][12]==='','מחיקת תג"ב');
r=A.adminApply(key,[{k:'edit',r:4,u:U('B'),f:{due:'05/03/2027'}}]);ok(r.res.miss===1,'תאריך בפורמט לא תקין נדחה');
r=A.adminApply(key,[{k:'edit',r:4,u:U('B'),f:{t:'   '}}]);ok(r.res.miss===1&&L[3][0]!=='','כותרת ריקה נדחית');
r=A.adminApply(key,[{k:'edit',r:4,u:U('B'),f:{t:'x'.repeat(500)}}]);ok(L[3][0].length===200,'כותרת ארוכה מקוצרת');
A.adminApply(key,[{k:'edit',r:4,u:U('B'),f:{a:''}}]);ok(L[3][3]===false&&L[3][4]===false,'החזרה לטיוטה מהעריכה');
// כמה פעולות יחד
r=A.adminApply(key,[{k:'ign',r:4,u:U('B')},{k:'ign',r:5,u:U('C')}]);
ok(r.res.done===2&&L[3][20]===true&&L[4][20]===true,'פעולה על כמה מסמכים יחד');
// נעילה תפוסה
env.g.LockService.getScriptLock=()=>({tryLock:()=>false,releaseLock(){}});
({env,A,L}=(()=>{const o=setupEnv('');o.env.g.LockService.getScriptLock=()=>({tryLock:()=>false,releaseLock(){}});return o})());
const key2=A.adminKey_();
// LockService נקרא בזמן ריצה מתוך env.g, לכן טוענים מחדש עם הנעילה התפוסה
{const names=Object.keys(env.g);const A2=new Function(...names,src+';return {adminApply}')(...names.map(n=>env.g[n]));
 throws(()=>A2.adminApply(key2,[{k:'arch',r:2,u:U('A')}]),/עסוק/,'כשהגיליון נעול: הודעה ברורה, בלי לכתוב');}

// ---- "זה לא כפול"
({env,A,L}=setupEnv(''));const k3=A.adminKey_();
let l=A.adminDupOk(k3,'abc.def',true);ok(l.length===1&&JSON.parse(env.props.dupOk)[0]==='abc.def','סימון "לא כפול" נשמר');
A.adminDupOk(k3,'abc.def',true);ok(JSON.parse(env.props.dupOk).length===1,'בלי כפילות ברשימה');
l=A.adminDupOk(k3,'abc.def',false);ok(l.length===0,'ביטול הסימון');
throws(()=>A.adminDupOk(k3,'<script>',true),/לא תקינה/,'מפתח קבוצה לא תקין נדחה');
for(let i=0;i<800;i++)A.adminDupOk(k3,'g'+i+'.h'+i,true);
ok(env.props.dupOk.length<=8600,'הרשימה לא חורגת ממגבלת גוגל',env.props.dupOk.length);

// ---- זיהוי לפי חשבון
({env,A}=setupEnv('me@x'));
ok(A.adminData('').items.length===5,'בעל הגיליון המחובר נכנס בלי מפתח');
({env,A}=setupEnv('Other@X'));
throws(()=>A.adminData(''),/אין גישה/,'חשבון אחר: אין גישה');
env.sheets['הגדרות'][2][7]='other@x';
ok(A.adminData('').items.length===5,'מייל שהוסף בהגדרות H נכנס (בלי תלות באותיות גדולות)');
env.sheets['הגדרות'][2][7]='';
throws(()=>A.adminData(''),/אין גישה/,'אחרי שהמייל הוסר: אין גישה');

// ---- הדפים
({env,A}=setupEnv(''));const k4=A.adminKey_();
let h=A.doGet({parameter:{admin:'nope'}}).html;
ok(/אין גישה/.test(h)&&h.indexOf('adminApply')<0&&h.indexOf('google.script.run')<0,'כניסה עם מפתח שגוי: דף נעול בלי קוד הניהול');
h=A.doGet({parameter:{admin:''}}).html;ok(/אין גישה/.test(h),'?admin בלי מפתח: דף נעול');
h=A.doGet({parameter:{admin:k4}}).html;
ok(h.indexOf("var KEY='"+k4+"'")>-1&&h.indexOf('__KEY__')<0&&h.indexOf('__BASE__')<0&&h.indexOf('__TITLE__')<0,'מפתח נכון: דף הניהול נטען');
h=A.doGet({parameter:{}}).html;
ok(h.indexOf(k4)<0&&h.indexOf("var ADM=''")>-1&&h.indexOf("BASE='https://script.google.com/x/exec'")>-1,'הפורטל הרגיל לא מכיל את המפתח');
({env,A}=setupEnv('me@x'));
ok(A.doGet({parameter:{}}).html.indexOf("var ADM='1'")>-1,'בעלים מחובר: כפתור הניהול מופיע בפורטל');
ok(A.safeUrl_("https://x/'+alert(1)+'")===''&&A.safeUrl_('https://script.google.com/a/macros/cyber.org.il/s/AKf_x-1/exec')!=='','כתובת לא בטוחה לא נכנסת לקוד הדף');

// ---- הוספה אחרי השורה האחרונה האמיתית (לא אחרי תיבות סימון ריקות)
({env,A,L}=setupEnv(''));
ok(A.nextLinkRow_({getLastRow:()=>L.length,getRange:(r,c,n,m)=>({getValues:()=>L.slice(r-1,r-1+n).map(x=>x.slice(c-1,c-1+m))})})===7,'השורה הפנויה אחרי המסמך האחרון (7), לא 9');

console.log('\nניהול: '+pass+' עברו, '+fail+' נכשלו');process.exit(fail?1:0);
