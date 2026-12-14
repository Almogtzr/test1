// בדיקת מיון הטיוטות: המלצות לפי תיקייה ושם, ושמירה (פרסום ומחיקה) לפי קישור
const fs=require('fs'),{makeEnv}=require('./mock');
const src=fs.readFileSync(process.argv[2],'utf8');
let pass=0,fail=0;const ok=(c,n,x)=>{if(c)pass++;else{fail++;console.log('❌',n,x!==undefined?JSON.stringify(x):'')}};
const H=['כותרת','קישור','קטגוריה','m','n','תיאור','pin','הוספה','צפיות','אחרונה','צm','צn','תגב','שגרה','יום','שעה','אחראי','תת','ארכיון','תיקייה'];
const u=k=>'https://docs.google.com/document/d/'+(k+'_'.repeat(30)).slice(0,25)+'/edit';
const row=(t,k,folder,o)=>{const r=Array(20).fill('');Object.assign(r,{0:t,1:u(k),3:false,4:false,18:false,19:folder},o||{});return r};
const blank=()=>['','','',false,false,'',false,'','','','','','','','','','','',false,''];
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
      blank(),blank()
    ],
    'הגדרות':[['a','b','','קטגוריות'],['שם','פורטל','','תוכן ושיעורים'],['','','','זה"ת והכשרות'],['','','','כללי']]
  });
  e.g.Utilities=Object.assign({},e.g.Utilities,{getUuid:()=>'KEY1'});
  e.g.SpreadsheetApp.getUi=()=>({showModalDialog:h=>{e.dialog=h.html}});
  const names=Object.keys(e.g);
  e.A=new Function(...names,src+';return {reviewData,applyReview,reviewSuggest_,openReview,REVIEW_PAGE_}')(...names.map(n=>e.g[n]));
  return e;
}
const E=env(),A=E.A;
A.openReview();const K='KEY1';
ok(/var KEY="KEY1"/.test(E.dialog),'המסך מקבל קוד חד-פעמי');
const S=(f,t)=>A.reviewSuggest_(f,t);
ok(S('גשרים מדמח - שטח / ספריית ידע  / מסמכי לינקים לתלמידים','x').rec==='y','רווחים כפולים בנתיב לא משנים את ההמלצה');
ok(S('גשרים מדמח - שטח / תשפ"ו / צפון / עכו','x').rec==='n','בית ספר משנה שעברה: לא מומלץ');
ok(S('מדידה והערכה / מדידה והערכה של התלמידים','שאלון (תגובות)').rec==='n','תגובות לטופס: לא מומלץ, גם בתיקייה מומלצת');
ok(S('ניהול הדרכה / זה"ת תשפ"ז / שנה א','זה״ת 1.1').sub==="זה\"ת שנה א'",'זה"ת שנה א מקבל תת-קטגוריה');
ok(S('תיקייה שלא קיימת','x').rec==='m'&&S('','x').cat==='כללי','תיקייה לא מוכרת: לבדוק, קטגוריה כללי');
const d=A.reviewData(K),ids=d.items.map(x=>x.t);
ok(d.items.length===6&&!ids.includes('מפורסם')&&!ids.includes('בארכיון'),'רק טיוטות (לא מפורסם, לא ארכיון)',ids);
ok(d.cats.length===3&&d.cats[0]==='תוכן ושיעורים','רשימת הקטגוריות מההגדרות',d.cats);
const it=t=>d.items.find(x=>x.t===t);
ok(it('גשרים פלוס - יחידה 3.2').rec==='y'&&it('גשרים פלוס - יחידה 3.2').cat==='תוכן ושיעורים','המלצה מצורפת לכל טיוטה');
const L=E.sheets['קישורים'];
const r=A.applyReview([
  {id:it('גשרים פלוס - יחידה 3.2').id,act:'in',cat:'תוכן ושיעורים',sub:'קישורים לכל שיעור',m:true,n:true},
  {id:it('זה״ת + מפגש 1.1').id,act:'in',cat:'זה"ת והכשרות',sub:"זה\"ת שנה א'",m:false,n:true},
  {id:it('משהו בשורש').id,act:'in',cat:'כללי',sub:'',m:false,n:false}, // בלי קהל: לא מתפרסם
  {id:it('אילת רבין קבוצה 1').id,act:'out'},{id:it('שאלון (תגובות)').id,act:'out'},{id:it('טופס תיעוד אופיר').id,act:'out'},
  {id:'לא-קיים',act:'out'}
],K);
ok(r.inn===2&&r.out===3,'2 נכנסו, 3 נמחקו, מזהה לא קיים מדולג',r);
const t=L.filter(x=>x&&x[0]).map(x=>x[0]);
ok(!t.includes('אילת רבין קבוצה 1')&&!t.includes('שאלון (תגובות)')&&!t.includes('טופס תיעוד אופיר'),'השורות שנדחו נמחקו',t);
ok(t.includes('מפורסם')&&t.includes('בארכיון')&&t.includes('משהו בשורש'),'שאר השורות נשארו',t);
const z=L.find(x=>x[0]==='זה״ת + מפגש 1.1');
ok(z[2]==='זה"ת והכשרות'&&z[3]===false&&z[4]===true&&z[17]==="זה\"ת שנה א'",'פורסם עם קטגוריה, קהל ותת-קטגוריה',z.slice(0,5));
ok(L.find(x=>x[0]==='משהו בשורש')[3]===false,'נכנס בלי קהל נשאר טיוטה');
ok(L.find(x=>x[0]==='מפורסם')[2]==='שיווק והורים','מסמך שלא נבחר לא השתנה');
let threw=false;try{A.applyReview([{id:'x',act:'out'}],'ניחוש')}catch(e){threw=true}
ok(threw,'בלי הקוד של המסך (קריאה מאתר הפורטל): חסום');
let threw2=false;try{A.reviewData()}catch(e){threw2=true}
ok(threw2,'גם קריאת הנתונים חסומה בלי קוד');
// הדף עצמו: JS תקין
const js=A.REVIEW_PAGE_.split('<script>')[1].split('</script>')[0];
let bad=null;try{new Function(js)}catch(e){bad=e.message}
ok(!bad,'הסקריפט של מסך המיון תקין',bad);
console.log('\nמיון: '+pass+' עברו, '+fail+' נכשלו');process.exit(fail?1:0);
