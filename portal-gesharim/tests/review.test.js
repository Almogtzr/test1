// כללי ההמלצה למיון (תיקייה ושם), והחזרת נדחים שנמחקו. (חלון "מיון טיוטות" הוסר בגל 2: מסך הניהול מחליף אותו)
const fs=require('fs'),{makeEnv}=require('./mock');
const src=fs.readFileSync(process.argv[2],'utf8');
let pass=0,fail=0;const ok=(c,n,x)=>{if(c)pass++;else{fail++;console.log('❌',n,x!==undefined?JSON.stringify(x):'')}};
const H=['כותרת','קישור','קטגוריה','m','n','תיאור','pin','הוספה','צפיות','אחרונה','צm','צn','תגב','שגרה','יום','שעה','אחראי','תת','ארכיון','תיקייה'];
const u=k=>'https://docs.google.com/document/d/'+(k+'_'.repeat(30)).slice(0,25)+'/edit';
const row=(t,k,folder,o)=>{const r=Array(21).fill('');Object.assign(r,{0:t,1:u(k),3:false,4:false,18:false,19:folder,20:false},o||{});return r};
const blank=()=>['','','',false,false,'',false,'','','','','','','','','','','',false,'',false];
function env(){
  const e=makeEnv({
    'קישורים':[H,
      row('מפורסם','PUB','קיט שיווק',{2:'שיווק והורים',3:true,4:true}),
      row('גשרים פלוס - יחידה 3.2','LINK32','גשרים מדמח - שטח / ספריית ידע  / מסמכי לינקים לתלמידים / מסמך לינקים לכל שיעור'),
      row('אילת רבין קבוצה 1','EILAT','גשרים מדמח - שטח / תשפ"ו / דרום / אילת / רבין'),
      row('שאלון (תגובות)','RESP','מדידה והערכה / מדידה והערכה של התלמידים / שאלונים תשפ"ז'),
      row('זה״ת + מפגש 1.1','ZHT11','ניהול הדרכה / זה"ת תשפ"ז / שנה א'),
      row('משהו בשורש','ROOT','(תיקייה ראשית)'),
      row('בארכיון','ARCH','ניהול הדרכה',{18:true}),
      row('טופס תיעוד אופיר','FORM','הכשרות / הכשרת גשרים מדמ"ח / תובנות - מנהדים'),
      row('כבר לא לפורטל','IGN0','ניהול הדרכה',{20:true}),
      blank(),blank()
    ],
    'הגדרות':[['a','b','','קטגוריות'],['שם','פורטל','','תוכן ושיעורים'],['','','','זה"ת והכשרות'],['','','','כללי']]
  });
  e.g.Utilities=Object.assign({},e.g.Utilities,{getUuid:()=>'KEY1'});
  e.g.SpreadsheetApp.getUi=()=>({showModalDialog:h=>{e.dialog=h.html}});
  const names=Object.keys(e.g);
  e.A=new Function(...names,src+';return {reviewSuggest_,restoreRejected_}')(...names.map(n=>e.g[n]));
  return e;
}
const E=env(),A=E.A;
const S=(f,t)=>A.reviewSuggest_(f,t);
ok(S('גשרים מדמח - שטח / ספריית ידע  / מסמכי לינקים לתלמידים','x').rec==='y','רווחים כפולים בנתיב לא משנים את ההמלצה');
ok(S('גשרים מדמח - שטח / תשפ"ו / צפון / עכו','x').rec==='n','בית ספר משנה שעברה: לא מומלץ');
ok(S('מדידה והערכה / מדידה והערכה של התלמידים','שאלון (תגובות)').rec==='n','תגובות לטופס: לא מומלץ, גם בתיקייה מומלצת');
ok(S('ניהול הדרכה / זה"ת תשפ"ז / שנה א','זה״ת 1.1').sub==="זה\"ת שנה א'",'זה"ת שנה א מקבל תת-קטגוריה');
ok(S('תיקייה שלא קיימת','x').rec==='m'&&S('','x').cat==='כללי','תיקייה לא מוכרת: לבדוק, קטגוריה כללי');
// החזרת נדחים: מסמך ב"נסרקו" בלי שורה חוזר מסומן "לא לפורטל". קיים / נמחק מהדרייב / בפח: לא
{
  const E2=env(),L2=E2.sheets['קישורים'];
  const files={GONEBACK_aaaaaaaaaaaaaaaa:{n:'נדחה פעם',t:false},TRASH1_aaaaaaaaaaaaaaaaaa:{n:'בפח',t:true},SHEETX_aaaaaaaaaaaaaaaaaa:{n:'גיליון שנדחה',t:false,u:'https://docs.google.com/spreadsheets/d/SHEETX_aaaaaaaaaaaaaaaaaa/edit'}};
  E2.g.DriveApp=Object.assign({},E2.g.DriveApp,{getFileById:id=>{const f=files[id];if(!f)throw new Error('no');return{getName:()=>f.n,isTrashed:()=>f.t,getUrl:()=>f.u||'https://docs.google.com/document/d/'+id+'/edit'}}});
  const names=Object.keys(E2.g);
  const A2=new Function(...names,src+';return {restoreRejected_}')(...names.map(n=>E2.g[n]));
  const pubId=u('PUB').split('/d/')[1].split('/')[0];
  E2.sheets['נסרקו']=[['מזהה בדרייב','שם','נרשם','תיקייה'],[pubId,'מפורסם',new Date(),'(היה בגיליון)'],['GONEBACK_aaaaaaaaaaaaaaaa','x',new Date(2026,0,1),'ניהול הדרכה / ישן'],['TRASH1_aaaaaaaaaaaaaaaaaa','y',new Date(),'z'],['DELETED_aaaaaaaaaaaaaaaaa','w',new Date(),'z'],['SHEETX_aaaaaaaaaaaaaaaaaa','v',new Date(),'(היה בגיליון)']];
  const before=L2.filter(x=>x&&x[0]).length;
  const rr=A2.restoreRejected_();
  ok(rr.added===2&&rr.gone===2&&!rr.partial,'2 הוחזרו, 2 לא קיימים בדרייב',rr);
  const g=L2.find(x=>x&&x[0]==='נדחה פעם'),sx=L2.find(x=>x&&x[0]==='גיליון שנדחה');
  ok(g&&g[20]===true&&g[3]===false&&g[4]===false&&g[19]==='ניהול הדרכה / ישן'&&/document\/d\/GONEBACK_aaaaaaaaaaaaaaaa/.test(g[1]),'שורה מוחזרת: לא לפורטל, טיוטה, עם התיקייה והקישור',g);
  ok(sx&&sx[19]===''&&/spreadsheets/.test(sx[1]),'"(היה בגיליון)" לא נכתב כתיקייה, קישור אמיתי מהדרייב',sx);
  ok(L2.filter(x=>x&&x[0]).length===before+2,'שום מסמך קיים לא שוכפל');
  const rr2=A2.restoreRejected_();
  ok(rr2.added===0,'הרצה שנייה לא מוסיפה כלום',rr2);
  const ix=L2.indexOf(g),firstBlank=L2.findIndex((x,i)=>i>0&&!x[0]&&!x[1]);
  ok(firstBlank===-1||ix<firstBlank,'נכתב בשורה הפנויה הבאה, לא אחרי שורות ריקות',[ix,firstBlank]);
}
ok(!/function (openReview|reviewData|applyReview)\(/.test(src),'חלון המיון הישן הוסר');
console.log('\nמיון: '+pass+' עברו, '+fail+' נכשלו');process.exit(fail?1:0);
