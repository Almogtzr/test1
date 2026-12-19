// דף הניהול בדפדפן: כל לשונית בנייד ובמחשב (בהיר/כהה), ותרחיש עבודה מלא. צילומים נשמרים ל-shots/
const {chromium,devices}=require('playwright');const fs=require('fs');
const out=process.argv[2]||'shots';fs.mkdirSync(out,{recursive:true});
let pass=0,fail=0;const ok=(c,n,x)=>{if(c)pass++;else{fail++;console.log('❌',n,x!==undefined?JSON.stringify(x):'')}};
(async()=>{
 const b=await chromium.launch(),url='file://'+process.cwd()+'/a_admin.html';
 for(const [name,o] of [['desk',{viewport:{width:1280,height:900}}],['dark',{viewport:{width:1280,height:900},colorScheme:'dark'}],['mob',{...devices['iPhone 13']}]]){
  const p=await (await b.newContext(o)).newPage(),errs=[];p.on('pageerror',e=>errs.push(e.message));p.on('console',m=>{if(m.type()==='error'&&!/thumbnail|ERR_|Failed to load/.test(m.text()))errs.push(m.text())});
  await p.route(/drive\.google\.com|fonts\./,r=>r.abort());
  await p.goto(url);await p.waitForSelector('.kpi');
  for(const t of ['ov','pend','ign','dup','live']){await p.click('[data-tab='+t+']');await p.waitForTimeout(150);await p.screenshot({path:out+'/'+name+'_'+t+'.png',fullPage:name!=='mob'});}
  ok(!errs.length,name+': אין שגיאות',errs);
  const sw=await p.evaluate(()=>document.documentElement.scrollWidth-innerWidth);ok(sw<=0,name+': אין גלילה לרוחב',sw);
 }
 // ---- תרחיש עבודה
 const p=await (await b.newContext({viewport:{width:1280,height:900}})).newPage(),errs=[];p.on('pageerror',e=>errs.push(e.message));
 await p.route(/drive\.google\.com|fonts\./,r=>r.abort());
 await p.goto(url);await p.waitForSelector('.kpi');
 const n=async id=>Number(await p.textContent('#'+id));
 const pend0=await n('n-pend');ok(pend0>30,'מונה "מחכים למיון"',pend0);
 ok(await n('n-dup')>=3,'נמצאו קבוצות כפילויות',await n('n-dup'));
 // תמונה שלא נטענה מוחלפת באייקון
 await p.click('[data-tab=pend]');await p.waitForTimeout(200);
 ok(await p.$$eval('.it .th.ti',x=>x.length)>5,'תמונות שלא נטענו מוחלפות באייקון');
 // פרסום בלי לבחור קהל: הודעה, בלי פעולה
 const first=p.locator('.it').first(),t1=await first.locator('.tt').textContent();
 await first.locator('[data-op=pub]').click();
 ok(/למי לפרסם/.test(await p.textContent('#toast')),'פרסום בלי קהל: מבקש לבחור');
 await first.locator('[data-aud=m]').click();
 await first.locator('[data-cat]').selectOption({index:1});
 await first.locator('[data-op=pub]').click();
 ok(/פורסם/.test(await p.textContent('#toast')),'הודעת פרסום');
 await p.waitForTimeout(400);
 ok(await n('n-pend')===pend0-1,'המונה ירד ב-1');
 let calls=await p.evaluate(()=>window.__CALLS.filter(c=>c[0]==='adminApply'));
 ok(calls.length===1&&calls[0][1][0].k==='pub'&&calls[0][1][0].a==='m'&&calls[0][1][0].c,'נשלחה פעולת פרסום עם קהל וקטגוריה',calls);
 // ביטול
 await p.click('#undo');await p.waitForTimeout(400);
 ok(await n('n-pend')===pend0,'"ביטול" מחזיר את המסמך למיון');
 // סינון לפי תיקייה + בחירה מרובה
 const fo=await p.$$eval('#pf option',x=>x.map(o=>o.value).find(v=>v==='שיחות אישיות'));await p.selectOption('#pf',fo);await p.waitForTimeout(100);
 const cnt=await p.$$eval('.it',x=>x.length);ok(cnt>=1&&cnt<10,'סינון לפי תיקייה',cnt);
 await p.check('#selall');
 ok(!(await p.isHidden('#bulk')),'סרגל הפעולות מופיע כשבוחרים');
 await p.click('#bulk [data-bulk=pub]');ok(/למי לפרסם/.test(await p.textContent('#toast')),'פרסום מרובה בלי קהל: מבקש לבחור');
 await p.click('#bulk [data-baud=n]');await p.selectOption('#bc',{index:2});
 await p.click('#bulk [data-bulk=pub]');await p.waitForTimeout(400);
 ok(await n('n-pend')===pend0-cnt,'פרסום מרובה',[await n('n-pend'),pend0,cnt]);
 ok(await p.isHidden('#bulk'),'הסרגל נעלם אחרי הפעולה');
 // לא לפורטל + הלשונית שלהם
 await p.selectOption('#pf','');await p.waitForTimeout(100);
 const t2=await p.locator('.it').first().locator('.tt').textContent();
 await p.locator('.it').first().locator('[data-op=ign]').click();await p.waitForTimeout(400);
 await p.click('[data-tab=ign]');await p.waitForTimeout(100);
 ok((await p.$$eval('.it .tt',x=>x.map(y=>y.textContent))).includes(t2),'המסמך מופיע ב"לא לפורטל"');
 await p.locator('.it',{hasText:t2}).locator('[data-op=unign]').click();await p.waitForTimeout(400);
 ok(!(await p.$$eval('.it .tt',x=>x.map(y=>y.textContent))).includes(t2),'החזרה למיון');
 // כפילויות
 await p.click('[data-tab=dup]');await p.waitForTimeout(150);
 const why=await p.$$eval('.grp header .tag',x=>x.map(y=>y.textContent));
 ok(why.some(w=>/אותו קובץ/.test(w))&&why.some(w=>/עותקים/.test(w))&&why.some(w=>/גרסאות/.test(w)),'סוגי כפילויות: אותו קובץ, עותקים, גרסאות',why);
 const titles=await p.$$eval('.grp',g=>g.map(x=>[...x.querySelectorAll('.tt')].map(y=>y.textContent)));
 ok(!titles.some(g=>g.some(t=>/מפגש 3/.test(t))&&g.some(t=>/מפגש 4/.test(t))),'"מפגש 3" ו"מפגש 4" לא נחשבים כפולים',titles);
 const g0=await p.$$eval('.grp',x=>x.length);
 await p.locator('.grp').first().locator('[data-keep]').first().click();await p.waitForTimeout(400);
 ok(await p.$$eval('.grp',x=>x.length)===g0-1,'"להשאיר רק את זה" סוגר את הקבוצה');
 await p.locator('.grp').first().locator('[data-dupok]').click();await p.waitForTimeout(400);
 ok(await p.$$eval('.grp',x=>x.length)===g0-2,'"זה לא כפול" מסתיר את הקבוצה');
 ok((await p.evaluate(()=>window.__CALLS.filter(c=>c[0]==='adminDupOk'))).length===1,'"לא כפול" נשמר בשרת');
 await p.click('[data-showdis]');ok(await p.$$eval('.grp',x=>x.length)===1,'אפשר לראות קבוצות שהוסתרו');
 // עריכה
 await p.click('[data-tab=live]');await p.waitForTimeout(150);
 const nl=await p.$$eval('.lr',x=>x.length);
 await p.selectOption('#lfl','any');ok(await p.$$eval('.lr',x=>x.length)<nl,'סינון "דורש טיפול"');
 await p.selectOption('#lfl','');
 await p.locator('.lr').first().locator('[data-edit]').click();
 ok(!(await p.isHidden('#em')),'חלון העריכה נפתח');
 await p.fill('#ef [name=t]','כותרת חדשה <b>x</b>');await p.click('#eaud [data-a=n]');await p.fill('#ef [name=due]','2027-01-10');
 await p.click('#ef [type=submit]');await p.waitForTimeout(400);
 const ed=(await p.evaluate(()=>window.__CALLS.filter(c=>c[0]==='adminApply'))).pop()[1][0];
 ok(ed.k==='edit'&&ed.f.t==='כותרת חדשה <b>x</b>'&&ed.f.a==='n'&&ed.f.due==='2027-01-10'&&!('d' in ed.f),'נשלחים רק השדות שהשתנו',ed);
 ok(await p.$$eval('.lr .tt',x=>x.some(y=>y.textContent==='כותרת חדשה <b>x</b>')),'כותרת עם HTML מוצגת כטקסט');
 await p.locator('.lr').first().locator('[data-edit]').click();await p.keyboard.press('Escape');ok(await p.isHidden('#em'),'Escape סוגר את החלון');
 // סריקה
 await p.click('#scanbtn');await p.waitForTimeout(400);ok(/אין מסמכים חדשים/.test(await p.textContent('#toast')),'סריקה עכשיו');
 // מפתח שגוי: מסך נעול
 await p.evaluate(()=>{KEY='bad'});await p.click('#scanbtn');await p.waitForTimeout(400);
 ok(/אין גישה/.test(await p.textContent('main')),'מפתח שהוחלף: מסך נעול');
 ok(!errs.length,'תרחיש: אין שגיאות',errs);
 // נגישות
 const axe=fs.readFileSync(require.resolve('axe-core/axe.min.js'),'utf8');
 for(const [name,o] of [['נייד בהיר',{...devices['iPhone 13']}],['מחשב כהה',{viewport:{width:1280,height:900},colorScheme:'dark'}]]){
  const q=await (await b.newContext(o)).newPage();await q.route(/drive\.google\.com|fonts\./,r=>r.abort());await q.goto(url);await q.waitForSelector('.kpi');
  for(const t of ['ov','pend','ign','dup','live']){await q.click('[data-tab='+t+']');await q.waitForTimeout(150);
   if(t==='pend')await q.locator('.it [data-sel]').first().check();
   await q.addScriptTag({content:axe});
   const r=await q.evaluate(async()=>{const x=await axe.run(document,{runOnly:['wcag2a','wcag2aa']});return x.violations.map(v=>v.id+' x'+v.nodes.length+' '+v.nodes.slice(0,2).map(n=>n.target.join(' ')+' :: '+(n.any[0]&&n.any[0].message||'')).join(' | '))});
   ok(!r.length,'נגישות '+name+' '+t,r);
  }
 }
 await b.close();
 console.log('\nמסך ניהול בדפדפן: '+pass+' עברו, '+fail+' נכשלו');process.exit(fail?1:0);
})();
