// core UI behaviour tests. usage: node core.js <web/index.html>
const {chromium}=require('playwright');const path=require('path');
const file='file://'+path.resolve(process.argv[2]);const out=process.argv[3]||'.';
let pass=0,fail=0;const ok=(c,m)=>{c?pass++:fail++;console.log((c?'PASS ':'FAIL ')+m);};
(async()=>{
 const b=await chromium.launch();const errs=[];
 const ctx=await b.newContext({viewport:{width:1366,height:768}});const p=await ctx.newPage();
 p.on('pageerror',e=>errs.push(e.message));p.on('console',m=>{if(m.type()==='error')errs.push(m.text())});
 await p.goto(file);await p.waitForFunction(()=>window.__ready);
 const ev=f=>p.evaluate(f);
 // default layout
 ok(await ev(()=>page().items.length)===4,'default layout has 4 frames');
 // frames true size in mm: rendered px / (MM*zoom)
 const sz=await ev(()=>{const f=document.querySelector('.frame');const r=f.getBoundingClientRect();return [r.width/View.scale(),r.height/View.scale(),page().items[0].w,page().items[0].h];});
 ok(Math.abs(sz[0]-sz[2])<0.6&&Math.abs(sz[1]-sz[3])<0.6,'frame rendered at true mm size '+sz.map(x=>x.toFixed(1)).join(','));
 // zoom 100% => 96dpi mm
 await ev(()=>View.setZoom(1));const w100=await ev(()=>document.querySelector('#page').getBoundingClientRect().width);
 ok(Math.abs(w100-210*96/25.4)<1,'100% zoom page width = '+w100.toFixed(1)+'px (210mm@96dpi=793.7)');
 await ev(()=>View.fit('page'));
 // select by click + drag move
 const f0=await p.$('.frame');const bb=await f0.boundingBox();
 const before=await ev(()=>({x:page().items[0].x,y:page().items[0].y}));
 await p.mouse.move(bb.x+bb.width/2,bb.y+bb.height/2);await p.mouse.down();await p.mouse.move(bb.x+bb.width/2+40,bb.y+bb.height/2+60,{steps:6});
 ok(await p.$('.dim')!==null,'distance/dimension labels shown while dragging');
 await p.mouse.up();
 const after=await ev(()=>({x:page().items[0].x,y:page().items[0].y,sel:S.sel.size}));
 ok(after.x!==before.x||after.y!==before.y,'drag moved frame ('+before.x+','+before.y+')→('+after.x+','+after.y+')');
 ok(after.sel===1,'click selected 1 item');
 await ev(()=>Hist.undo());const u=await ev(()=>({x:page().items[0].x,y:page().items[0].y}));
 ok(u.x===before.x&&u.y===before.y,'undo restores position');
 // linked pair moved together
 const pr=await ev(()=>{const a=page().items;return a[0].pair&&a[0].pair===a[1].pair;});ok(pr,'front/back linked as pair');
 // marquee multi-select
 const pg=await (await p.$('#page')).boundingBox();
 await p.mouse.move(pg.x+3,pg.y+3);await p.mouse.down();await p.mouse.move(pg.x+pg.width-3,pg.y+pg.height*0.6,{steps:5});await p.mouse.up();
 ok(await ev(()=>S.sel.size)===4,'marquee selected 4 frames');
 await p.screenshot({path:out+'/multi.png'});
 // align + distribute + group
 await ev(()=>{Layout.align(selItems(),'ch');Layout.group(selItems());});
 ok(await ev(()=>new Set(page().items.map(i=>i.grp)).size===1&&page().items[0].grp),'group assigns shared grp');
 await ev(()=>Hist.undo());await ev(()=>Hist.undo());
 // splitter resize
 const sp=await (await p.$('#split1')).boundingBox();
 const w0=await ev(()=>$('#side').offsetWidth);
 await p.mouse.move(sp.x+3,sp.y+200);await p.mouse.down();await p.mouse.move(sp.x-120,sp.y+200,{steps:6});await p.mouse.up();
 const w1=await ev(()=>$('#side').offsetWidth);ok(w1>w0+80,'side panel widened by dragging splitter '+w0+'→'+w1);
 const zf=await ev(()=>S.view.zoom);
 ok(await ev(()=>JSON.parse(localStorage.getItem('idp.ui')).sideW)===w1,'panel width persisted');
 await p.dblclick('#split1');ok(await ev(()=>$('#side').offsetWidth)===360,'double-click resets splitter');
 // split2
 const s2=await (await p.$('#split2')).boundingBox();const h0=await ev(()=>$('#paneBot').offsetHeight);
 await p.mouse.move(s2.x+100,s2.y+3);await p.mouse.down();await p.mouse.move(s2.x+100,s2.y-120,{steps:6});await p.mouse.up();
 const h1=await ev(()=>$('#paneBot').offsetHeight);ok(h1>h0+80,'bottom pane taller '+h0+'→'+h1);
 await p.dblclick('#split2');
 // collapse + full workspace
 await p.click('[data-collapse=paneBot]');ok(await ev(()=>$('#paneBot').classList.contains('collapsed')),'pane collapse works');await p.click('[data-collapse=paneBot]');
 await p.keyboard.press('Tab');ok(await ev(()=>document.body.classList.contains('fullws')),'Tab → full workspace');
 await p.waitForTimeout(150);const fw=await ev(()=>$('#work').clientWidth);ok(fw>1250,'work area fills window in full workspace ('+fw+')');
 await p.keyboard.press('Escape');
 // re-fit on window resize
 await p.setViewportSize({width:1000,height:700});await p.waitForTimeout(250);
 const pw=await ev(()=>({pw:$('#page').getBoundingClientRect().width,ww:$('#work').clientWidth,ph:$('#page').getBoundingClientRect().height,wh:$('#work').clientHeight}));
 ok(pw.pw<=pw.ww&&pw.ph<=pw.wh,'page re-fits after window resize '+JSON.stringify(pw));
 const ov=await ev(()=>{const t=$('#top');return t.scrollWidth<=t.clientWidth+1;});ok(ov,'top bar has no overflow at 1000px');
 await p.setViewportSize({width:820,height:600});await p.waitForTimeout(250);
 ok(await ev(()=>{const t=$('#top');return t.scrollWidth<=t.clientWidth+1;}),'top bar has no overflow at 820px');
 await p.screenshot({path:out+'/small.png'});
 for(const [w,h] of [[1366,768],[1920,1080],[2560,1440]]){await p.setViewportSize({width:w,height:h});await p.waitForTimeout(300);await p.screenshot({path:out+`/vp${w}.png`});
  ok(await ev(()=>{const t=$('#top');return t.scrollWidth<=t.clientWidth+1&&document.documentElement.scrollWidth<=innerWidth;}),`no overflow at ${w}x${h}`);}
 // theme + lang
 await p.click('#bTheme');await p.click('#bLang');await p.waitForTimeout(200);await p.setViewportSize({width:1366,height:768});await p.waitForTimeout(250);await p.screenshot({path:out+'/dark-en.png'});
 ok(await ev(()=>document.documentElement.dir==='ltr'&&document.documentElement.dataset.theme==='dark'),'EN LTR + dark applied');
 ok(errs.length===0,'no console errors '+errs.join('|'));
 console.log(`\n${pass} passed, ${fail} failed`);await b.close();process.exit(fail?1:0);
})();
