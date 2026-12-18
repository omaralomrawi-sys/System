// End-to-end Smart import with the REAL Vision module on tests/vision/samples (skips if vision client missing)
const {chromium}=require('playwright');const path=require('path'),fs=require('fs');
const OUT=process.argv[2]||'/tmp/claude-0/s/328317368914/scratchpad/fb/web/index.html';const SAM=path.join(__dirname,'../vision/samples');const SH=path.join(__dirname,'out');
const res=[];const ok=(n,c,x='')=>{res.push([n,!!c,x]);console.log((c?'PASS':'FAIL'),n,x);};
(async()=>{
 const b=await chromium.launch();const p=await b.newPage({viewport:{width:1366,height:768}});const errs=[];p.on('pageerror',e=>errs.push(e.message));
 await p.addInitScript(()=>localStorage.setItem('idp.lang',JSON.stringify('en')));
 await p.goto('file://'+path.resolve(OUT));await p.waitForFunction(()=>window.__ready);
 if(!await p.evaluate(()=>typeof Vision!=='undefined'&&!!Vision.analyzePage)){console.log('SKIP: Vision client not present in build');await b.close();process.exit(3);}
 const pick=['s01_card_centered_a4.jpg','s03_four_cards.jpg','s06_card_rot180.jpg','s09_residence_front_back.jpg','s12_blank_page.jpg'].map(f=>SAM+'/'+f);
 await p.evaluate(()=>Smart.open({noPick:true}));
 const [fc]=await Promise.all([p.waitForEvent('filechooser'),p.click('.sm-lh .btn.sm >> nth=0')]);await fc.setFiles(pick);
 await p.waitForFunction(()=>Smart.st.items.length===5,null,{timeout:30000});
 const t0=Date.now();
 const r=await p.evaluate(async()=>{const out=[];for(const it of Smart.st.items){if(it.ignored){out.push({n:it.name,ign:true});continue;}const d=await Smart.analyse(it);out.push({n:it.name,err:it.error,docs:d.map(x=>({t:x.typeId,side:x.side,need:x.needsChoice,decided:x.decided,w:x.canvas.width,h:x.canvas.height,top:(x.top||[]).slice(0,2).map(c=>c.typeId+':'+c.side+':'+c.score)}))});}return out;});
 console.log(JSON.stringify(r,null,1));console.log('analysis ms',Date.now()-t0);
 ok('blank page excluded',r[4].ign);ok('card page -> 1 doc',r[0].docs&&r[0].docs.length===1);ok('four cards page -> 4 docs',r[1].docs&&r[1].docs.length===4,'found '+(r[1].docs&&r[1].docs.length));
 await p.screenshot({path:SH+'/real_review.png'});
 ok('no page errors',errs.length===0,errs.join('|'));fs.writeFileSync(SH+'/real_results.json',JSON.stringify({res,r}));await b.close();
})().catch(e=>{console.error('CRASH',e);process.exit(2);});
