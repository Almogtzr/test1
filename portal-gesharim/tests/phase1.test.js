// Phase 1 tests: Hebrew-aware search, "did you mean", search log, and admin relevance signals
const fs=require('fs'),{makeEnv}=require('./mock');
const src=fs.readFileSync(process.argv[2],'utf8');
let pass=0,fail=0;const ok=(c,n,x)=>{if(c)pass++;else{fail++;console.log('❌',n,x!==undefined?JSON.stringify(x):'')}};

// pull named functions/vars out of a page script by brace matching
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
const env=makeEnv({'קישורים':[['כותרת','קישור']],'הגדרות':[['a','b']]});
const names=Object.keys(env.g);
const A=new Function(...names,src+';return {PAGE_,ADMIN_,logSearch,searchSummary_}')(...names.map(n=>env.g[n]));
const pjs=A.PAGE_.split('<script>')[1].split('</script>')[0];
const P=new Function(pick(pjs,['FIN','norm','PRE','SYN','variants','score','ed1','lev','hayOf','wordHit','TOFIN','didYouMean'])+';return {norm,variants,wordHit,didYouMean,score}')();

const L=t=>({t,d:'',c:'תוכן ושיעורים',s:'',o:''});
const docs=[L('מחוון הערכה לשיעור'),L('תצפית מנה"ד - טופס'),L('מערך שיעור 3.2'),L('אקזיט טיקט שבועי')];
const find=q=>{const w=P.norm(q).split(' ').filter(String);return docs.filter(l=>w.every(x=>P.wordHit(l,x))).map(l=>l.t)};
ok(find('בשיעור').includes('מחוון הערכה לשיעור'),'אות שימוש: "בשיעור" מוצא "לשיעור"',find('בשיעור'));
ok(find('והמחוון').includes('מחוון הערכה לשיעור'),'שתי אותיות שימוש: "והמחוון"',find('והמחוון'));
ok(find('תצפיח').length===1,'טעות הקלדה אחת במילה ארוכה',find('תצפיח'));
ok(find('מחוו').length===1,'חלק ממילה עדיין עובד');
ok(find('בית').length===0,'מילה קצרה לא מקבלת סלחנות (בלי תוצאות שווא)',find('בית'));
ok(find('ב').length===0&&find('שיעור 3').length===1,'אות או ספרה בודדת: רק תחילת מילה');
ok(P.didYouMean(['אקזיד'],docs)==='אקזיט','אולי התכוונת: מתקן מילה',P.didYouMean(['אקזיד'],docs));
ok(P.didYouMean(['שיעור'],docs)==='','מילה קיימת: אין הצעה');
ok(P.didYouMean(['אגזיד'],docs)==='אקזיט','שתי טעויות במילה ארוכה',P.didYouMean(['אגזיד'],docs));
const dm=q=>P.didYouMean(P.norm(q).split(' '),docs);
ok(dm('מחון')==='מחוון','מילה קצרה עם אות חסרה, מוצגת עם אות סופית',dm('מחון'));
ok(dm('מחון שבועים')==='מחוון שבועים'||dm('מחון שבועים')==='','צירוף: הצעה רק אם יש מסמך שמתאים לשתיהן',dm('מחון שבועים'));
ok(dm('מנהד טופז')==='מנה"ד טופס','ההצעה כתובה כמו במסמך (עם גרשיים)',dm('מנהד טופז'));
ok(P.didYouMean(['זברה'],docs)==='','מילה רחוקה: אין הצעה',P.didYouMean(['זברה'],docs));
// plurals, synonyms and ranking (wave 1)
const docs2=[L('אקזיט טיקט שבועי'),L('מצגת פתיחה'),{t:'מחוון',d:'נספח לאקזיט',c:'תוכן ושיעורים',s:'',o:''},L('טופס תצפית')];
const find2=q=>{const w=P.norm(q).split(' ').filter(String);return docs2.filter(l=>w.every(x=>P.wordHit(l,x))).map(l=>l.t)};
ok(find2('טיקטים').includes('אקזיט טיקט שבועי'),'רבים: "טיקטים" מוצא "טיקט"',find2('טיקטים'));
ok(find2('מצגות').includes('מצגת פתיחה'),'רבים: "מצגות" מוצא "מצגת"',find2('מצגות'));
ok(find2('exit').includes('אקזיט טיקט שבועי'),'מילה נרדפת: exit מוצא אקזיט',find2('exit'));
ok(find2('יציאה').length>=1,'מילה נרדפת: יציאה מוצא אקזיט',find2('יציאה'));
const w=['אקזיט'];
ok(P.score(docs2[0],w)>P.score(docs2[2],w),'דירוג: התאמה בכותרת לפני התאמה בתיאור',[P.score(docs2[0],w),P.score(docs2[2],w)]);
ok(P.score({t:'טופס כללי',d:'',c:'תצפיות ומשוב',s:'',o:''},['תצפית'])<10,'התאמה רק בשם הקטגוריה לא נחשבת התאמה מובילה');

// search log
A.logSearch('מחוון','m',3);A.logSearch('  מחוון ','all',3);A.logSearch('קורונה','n',0);A.logSearch('קורונה','n',0);
A.logSearch('x','m',1);A.logSearch('=HYPERLINK("x")','m',0);A.logSearch(null);A.logSearch('a'.repeat(200),'zz','abc');
const S=env.sheets['חיפושים'];
ok(S&&S.length===7,'נרשמו רק חיפושים של 2 תווים ומעלה',S&&S.length);
ok(S[6][1].length===60&&S[6][2]==='all'&&S[6][3]===0,'אורך מוגבל, קהל לא מוכר = all, מספר לא תקין = 0',S[6]);
ok(String(S[5][1]).startsWith("'="),'נוסחה בחיפוש לא מתבצעת בגיליון',S[5][1]);
const sum=A.searchSummary_(env.g.SpreadsheetApp.getActiveSpreadsheet());
ok(sum.total===6&&sum.top[0].q==='מחוון'&&sum.top[0].n===2,'הכי מחפשים, בלי הבדל רווחים',sum);
ok(sum.zero.length===3&&sum.zero[0].q==='קורונה'&&sum.zero[0].n===2,'חיפושים בלי תוצאות',sum.zero);
S[1][0]=new Date(Date.now()-90*864e5);
ok(A.searchSummary_(env.g.SpreadsheetApp.getActiveSpreadsheet()).total===5,'רק 60 הימים האחרונים');

// admin relevance signals
const ajs=A.ADMIN_.split('<script>')[1].split('</script>')[0];
const AD=new Function('S','DAY',pick(ajs,['HEBL','curYear','yearOf','yLabel','COPYRE','sigOf'])+';return {yearOf,yLabel,sigOf,curYear}');
const now=new Date(2026,11,20).getTime(),G=AD({now},864e5);
ok(G.curYear()===5787,'דצמבר 2026 = תשפ"ז',G.curYear());
ok(AD({now:new Date(2027,7,1).getTime()},864e5).curYear()===5787&&AD({now:new Date(2027,8,2).getTime()},864e5).curYear()===5788,'השנה מתחלפת בספטמבר');
ok(G.yearOf('מערך שיעור תשפ"ד')===5784&&G.yearOf('תשפ״ז - לוח')===5787&&G.yearOf('סיכום התשפה')===5785,'שנים עבריות בכתיבים שונים');
ok(G.yearOf('תש"פ סיכום')===5780&&G.yearOf('תשובות לשאלון')===0&&G.yearOf('תשע נקודות')===0,'לא מזהה מילים רגילות כשנה');
ok(G.yearOf('דוח 2022')===5782&&G.yearOf('טלפון 0520221234')===0,'שנה לועזית, לא מספר טלפון');
ok(G.yLabel(5784)==='תשפ"ד'&&G.yLabel(5780)==='תש"פ','תווית שנה');
const sg=(t,o)=>G.sigOf(Object.assign({t,upd:0,sg:null},o||{}));
ok(sg('תכנית עבודה תשפ"ז').s>0&&sg('תכנית עבודה תשפ"ג').s<0,'שנה עדכנית מעלה, שנה ישנה מורידה');
ok(sg('עותק של מחוון').s<0&&sg('מחוון (1)').tags.some(x=>/עותק/.test(x[1])),'עותק מוריד ומסומן');
ok(sg('מסמך',{upd:now-10*864e5}).s===1&&sg('מסמך',{upd:now-800*864e5}).s===-1,'עדכון בדרייב');
ok(sg('מסמך',{sg:{rec:'y'}}).s===2&&sg('מסמך',{sg:{rec:'n'}}).s===-2&&sg('מסמך',{sg:{rec:'y',def:1}}).s===0,'המלצת הכללים נספרת, ברירת מחדל לא');

console.log('\nשלב 1: '+pass+' עברו, '+fail+' נכשלו');process.exit(fail?1:0);
