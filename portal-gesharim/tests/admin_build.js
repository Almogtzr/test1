// בונה את דף הניהול עם נתונים לדוגמה ושרת מדומה בדפדפן (google.script.run), לבדיקות תצוגה ושימוש
const fs=require('fs');const src=fs.readFileSync(process.argv[2],'utf8');
const PAGE=eval(src.slice(src.indexOf('var ADMIN_ = ')+'var ADMIN_ = '.length));
const D=JSON.parse(fs.readFileSync(__dirname+'/sample-data.json','utf8'));
const now=Date.now(),day=864e5;
const id=i=>('1'+String(i).padStart(4,'0')+'abcdefghijklmnopqrstuvwxyz').slice(0,28);
const U=(t,i)=>'https://docs.google.com/'+({doc:'document',slides:'presentation',sheet:'spreadsheets'}[t]||'document')+'/d/'+id(i)+'/edit';
let r=2;const items=[];
function add(o){const it=Object.assign({r:r++,t:'',u:'',ok:true,id:'',type:'doc',c:'',m:false,n:false,d:'',p:false,add:now-30*day,v:0,lv:0,vm:0,vn:0,due:'',rec:'',day:'',time:'',o:'',s:'',x:false,f:'',ig:false,upd:0},o);
  if(!it.u){it.u=U(it.type,it.r);it.id=id(it.r)}items.push(it);return it}
// מפורסמים מהנתונים האמיתיים
D.links.forEach((l,i)=>add({t:l.t,u:l.u,id:(l.u.match(/\/d\/([\w-]{20,})/)||l.u.match(/folders\/([\w-]{20,})/)||[])[1]||'',type:l.type,c:l.c,m:l.a!=='n',n:l.a!=='m',d:i%4?l.d:'',p:l.p,
  add:now-(10+i*9)*day,v:(i*13)%41,lv:i%5?now-(i%9)*day:0,vm:(i*7)%20,vn:(i*3)%15,o:i%3?'':'אלמוג',s:i<4?"שנה א'":'',f:['ניהול הדרכה','תוכן / שנה א','אקזיט טיקט'][i%3],upd:now-i*3*day}));
items[2].due=new Date(now-3*day).toISOString().slice(0,10);items[3].rec='כל שבוע';items[3].day='חמישי';items[3].time='14:00';items[5].x=true;
// טיוטות מהסריקה
const folders=['גשרים מדמח - שטח / ספריית ידע  / מסמכי לינקים לתלמידים / מסמך לינקים לכל שיעור','ניהול הדרכה / תצפיות','ניהול הדרכה / תצפיות','שיחות אישיות','נשר','תוכן / שנה א / מפגשים','תוכן / שנה ב','אקזיט טיקט','(תיקייה ראשית)'];
const names=['טופס תצפית מש"קית','ניטור תצפיות תשפ"ז','טבלת שיחות אישיות','מעקב מניעת נשר','מפגש 3 - מבוא לאלגוריתמים','מפגש 4 - מבוא לאלגוריתמים','מחוון אקזיט טיקט שנה ב','סיכום ישיבת צוות','רשימת בתי ספר תשפ"ז','מצגת פתיחת שנה','דף עזר למורה','לוח זמנים שנתי'];
for(let i=0;i<34;i++)add({t:names[i%names.length]+(i>=names.length?' ('+Math.floor(i/names.length)+')':''),type:['doc','sheet','slides','doc','slides','slides','doc','doc','sheet','slides','doc','sheet'][i%12],f:folders[i%folders.length],add:now-(i%10)*day-i*36e5,upd:now-i*day});
items.forEach(it=>{if(!it.m&&!it.n)it.sg=it.f==='נשר'?{rec:'m',c:'שיחות אישיות ומניעת נשירה',s:'',a:'n',why:'חלק כבר בפורטל, לבדוק כפילויות',def:false}:it.f==='אקזיט טיקט'?{rec:'n',c:'',s:'',a:'',why:'תיקיית בית ספר משנה שעברה',def:false}:{rec:'m',c:'כללי',s:'',a:'all',why:'',def:true}});
// כפילויות
add({t:'עותק של טופס תצפית מש"קית',type:'doc',f:'ניהול הדרכה / תצפיות',add:now-2*day});
add({t:'ניטור תצפיות תשפ"ו',type:'sheet',f:'ארכיון ישן',add:now-200*day,upd:now-300*day});
add({t:'Copy of מצגת פתיחת שנה.pptx',type:'file',f:'הורדות',add:now-day});
const same=items.find(x=>x.t==='טבלת שיחות אישיות');add({t:'טבלת שיחות אישיות - מעודכן',u:same.u,id:same.id,type:'sheet',f:'שיחות אישיות / ישן'});
add({t:'לא רלוונטי - טיוטה אישית',ig:true,f:'אישי',rj:now-3*day,why:'אישי / פנימי'});add({t:'בדיקה',ig:true,type:'sheet',f:'אישי',rj:now-40*day,why:'ישן'});add({t:'נדחה לפני גל 2',ig:true,f:'אישי'});
add({t:'קישור שבור',u:'javascript:void(0)',ok:false,type:'link',f:''});
const snap={title:'פורטל גשרים מדמ"ח',items,cats:D.cats,cm:{'תוכן ושיעורים':{e:'📚',c:''},'אקזיט טיקט':{e:'🎯',c:''},'נהלים ותפקיד':{e:'📋',c:''},'תצפיות ומשוב':{e:'👀',c:''}},
  owners:['אלמוג','דנה'],dupOk:[],ver:'v16 · גל 2',hdrOk:true,health:{},
  reqs:[{r:2,at:now-2*36e5,name:'נועה כהן',t:'מערך שיעור סייבר 5',u:'https://docs.google.com/document/d/1AAAAAAAAAAAAAAAAAAAAAAAAA/edit',c:'תוכן ושיעורים',a:'מש"קיות',d:'מערך מעודכן עם הסרטון החדש',st:'ממתין',note:'',due:'',miss:false},
    {r:3,at:now-26*36e5,name:'רון לוי',t:'חסר: טופס החזר הוצאות',u:'',c:'כללי',a:'שניהם',d:'לא מוצא את הטופס העדכני',st:'ממתין',note:'חסר מסמך',due:'',miss:true},
    {r:4,at:now-5*day,name:'דנה',t:'קישור חיצוני',u:'https://bit.ly/xyz',c:'כללי',a:'שניהם',d:'',st:'ממתין',note:'',due:'',miss:false},
    {r:5,at:now-9*day,name:'אבי',t:'מצגת ישנה',u:'https://docs.google.com/presentation/d/1BBBBBBBBBBBBBBBBBBBBBBBBB/edit',c:'כללי',a:'שניהם',d:'',st:'נדחה',note:'נדחה 11/12',due:'',miss:false}],
  iss:[{r:2,at:now-3*36e5,t:'טופס תצפית מש"קית',u:'https://docs.google.com/document/d/10002abcdefghijklmnopqrstu/edit',o:'אלמוג',name:'שרה',msg:'אין לי הרשאה',st:'פתוח'}],lastScan:'17/12 06:00 · 42 תיקיות · 3 חדשים',pending:2,issues:1,sheet:'https://docs.google.com/spreadsheets/d/X/edit',gid:{links:0,req:11,iss:12},portal:'https://script.google.com/x/exec',now};
// שרת מדומה: מבצע את הפעולות על העותק, עם השהיה קטנה כמו בגוגל
const stub=`<script>(function(){var S=${JSON.stringify(snap).replace(/</g,'\\u003c')};window.__CALLS=[];
function find(op){return S.items.find(function(x){return x.r===op.r&&x.u===op.u})||S.items.find(function(x){return x.u===op.u})}
var H={adminLogin:function(){return 't'+'ab12'.repeat(12)},adminLogout:function(){return true},adminData:function(){return S},
adminInbox:function(kind,r,at,act){var L=kind==='req'?S.reqs:S.iss,x=L.find(function(y){return y.r===r&&y.at===at});if(!x)throw new Error('השורה זזה בגיליון. רעננו את הדף.');
 x.st=kind==='req'?({ok:'אושר',no:'נדחה',reopen:'ממתין'}[act]):({done:'טופל',open:'פתוח'}[act]);S.pending=S.reqs.filter(function(y){return y.st==='ממתין'}).length;S.issues=S.iss.filter(function(y){return y.st==='פתוח'}).length;return S},
adminTool:function(n){if(n==='status')return {triggers:[{k:'dailyScan',n:'🔎 סריקה יומית (6:00)',on:true},{k:'mailDigest',n:'📨 מייל מסכם (כל שעה)',on:false}],health:{},quota:97};
 if(n==='digest')return {digest:[{name:'מש"קיות',body:'שלום לכולן 👋\\nחדש השבוע...'},{name:'מנה"דים',body:'שלום 👋\\nחדש השבוע...'}]};
 if(n==='perm')return {perm:{rows:[['טופס תצפית','תוכן','','me@x',4,'a,b,c,d','כל מי שיש לו קישור · עריכה','🔴 כל מי שיש לו קישור יכול לערוך','https://docs.google.com/document/d/1/edit']],skipped:0}};
 if(n==='rekey')return {key:'f'.repeat(64),tok:'t'+'cd34'.repeat(12),link:'https://script.google.com/x/exec?admin='+'f'.repeat(64)};
 return {msg:'✓ בוצע'}},adminScan:function(){S.lastScan='עכשיו';var x=JSON.parse(JSON.stringify(S));x.scan={added:0};return x},
adminDupOk:function(g,on){S.dupOk=S.dupOk.filter(function(k){return k!==g});if(on)S.dupOk.push(g);return S.dupOk},
adminApply:function(ops){var res={done:0,miss:0};ops.forEach(function(op){var it=find(op);if(!it){res.miss++;return}res.done++;var k=op.k;
 if(k==='pub'){if(!it.m&&!it.n)it.add=Date.now();it.m=op.a==='m'||op.a==='all';it.n=op.a==='n'||op.a==='all';if(op.c!=null)it.c=op.c;if(op.s!=null)it.s=op.s;it.ig=false}
 else if(k==='draft'){it.m=it.n=false}else if(k==='ign'){it.m=it.n=false;it.ig=true;it.rj=Date.now();it.why=op.why||''}else if(k==='unign'){it.ig=false;it.why=''}else if(k==='why')it.why=op.why;else if(k==='arch')it.x=true;else if(k==='unarch')it.x=false;
 else if(k==='edit'){var f=op.f;for(var n in f)if(n!=='a')it[n]=f[n];if(f.a!=null){it.m=f.a==='m'||f.a==='all';it.n=f.a==='n'||f.a==='all'}}});
 var x=JSON.parse(JSON.stringify(S));x.res=res;return x}};
function runner(ok,fail){var o={withSuccessHandler:function(f){return runner(f,fail)},withFailureHandler:function(f){return runner(ok,f)}};
 Object.keys(H).forEach(function(k){o[k]=function(){var a=[].slice.call(arguments);window.__CALLS.push([k].concat(a.slice(1)));
  var args=k==='adminLogin'?a:a.slice(1);setTimeout(function(){if(k!=='adminLogin'&&k!=='adminLogout'&&!/^t[a-f0-9]{48}$/.test(a[0]))return fail&&fail(new Error('אין גישה'));if(k==='adminLogin'&&a[0]!=='KEYKEY')return fail&&fail(new Error('אין גישה'));try{ok&&ok(JSON.parse(JSON.stringify(H[k].apply(null,args))))}catch(e){fail&&fail(e)}},120)}});return o}
window.google={script:{run:runner(),history:{replace:function(){window.__REPLACED=1}}}};})();</script>`;
const html=PAGE.replace('__KEY__','KEYKEY').replace('__BASE__','https://script.google.com/x/exec').replace(/__TITLE__/g,'פורטל גשרים מדמ"ח').replace('<script>',stub+'<script>');
fs.writeFileSync('a_admin.html',html);
console.log('admin page built:',items.length,'items');
