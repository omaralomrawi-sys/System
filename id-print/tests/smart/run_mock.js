// Logic tests of Smart with a MOCK Vision (colour-coded synthetic pages). Real-Vision tests: run_real.js
const {chromium}=require('playwright');const path=require('path');const fs=require('fs');
const OUT=process.argv[2]||'/tmp/claude-0/s/328317368914/scratchpad/fb/web/index.html';const SH=path.join(__dirname,'out');
const res=[];const ok=(n,c,x='')=>{res.push([n,!!c,x]);console.log((c?'PASS':'FAIL'),n,x);};
(async()=>{
 const b=await chromium.launch();const p=await b.newPage({viewport:{width:1366,height:768}});const errs=[];
 p.on('pageerror',e=>errs.push(e.message));p.on('console',m=>{if(m.type()==='error')errs.push(m.text())});
 await p.addInitScript(()=>{localStorage.setItem('idp.lang',JSON.stringify('en'));});
 await p.goto('file://'+path.resolve(OUT));await p.waitForFunction(()=>window.__ready);
 await p.evaluate(()=>{
  const T={10:'nat_id',20:'res_card',30:'passport_e',40:'driving_lic',50:'vehicle_reg'};
  Object.assign(Vision,{calls:0,
   async analyzePage(bmp,o){this.calls++;const c=document.createElement('canvas');c.width=bmp.width;c.height=bmp.height;const x=c.getContext('2d');x.drawImage(bmp,0,0);const px=x.getImageData(5,5,1,1).data;
    const typ=T[px[0]],side=px[1]===100?'front':px[1]===200?'back':null;const w=bmp.width,h=bmp.height;
    const cr=document.createElement('canvas');cr.width=w-120;cr.height=h-120;cr.getContext('2d').drawImage(c,60,60,w-120,h-120,0,0,cr.width,cr.height);
    return {page:{w,h,blank:false},docs:[{id:'d',quad:[[60,60],[w-60,60],[w-60,h-60],[60,h-60]],canvas:cr,sizePx:{w:cr.width,h:cr.height},sizeMm:null,classification:typ?{top:[{typeId:typ,side,score:.9,evidence:['mock evidence']}],decided:true}:{top:[{typeId:'nat_id',side:'front',score:.2,evidence:['weak']}],decided:false,reason:'mock unclear'}}],warnings:[]};},
   async warp(bmp,q){const x0=q[0][0],y0=q[0][1],w=q[1][0]-x0,h=q[3][1]-y0,c=document.createElement('canvas');c.width=w;c.height=h;c.getContext('2d').drawImage(bmp,x0,y0,w,h,0,0,w,h);return c;}});
 });
 // open the smart dialog and add files through the file chooser
 await p.evaluate(()=>Smart.open({noPick:true}));
 const files=fs.readdirSync(SH+'/pages').sort().map(f=>SH+'/pages/'+f);
 const [fc]=await Promise.all([p.waitForEvent('filechooser'),p.click('.sm-lh .btn.sm >> nth=0')]);await fc.setFiles(files);
 await p.waitForFunction(()=>Smart.st&&Smart.st.items.length===10,null,{timeout:20000});
 let st=await p.evaluate(()=>Smart.st.items.map(i=>({n:i.name,blank:i.blank,dup:i.dupOf,ign:i.ignored})));
 ok('10 pages loaded',st.length===10);ok('blank page detected & excluded',st[8].blank&&st[8].ign);ok('duplicate detected (#1) & ignored',st[9].dup===1&&st[9].ign,JSON.stringify(st[9]));
 ok('non-duplicates not flagged',st.slice(0,8).every(x=>!x.dup&&!x.blank));
 await p.screenshot({path:SH+'/s1_loaded.png'});
 // reorder: drag tile 3 onto tile 1, check, drag back
 await p.dragAndDrop('.sm-tile[data-i="2"]','.sm-tile[data-i="0"]');
 let order=await p.evaluate(()=>Smart.st.items.map(i=>i.name));ok('drag reorder moved item',order[0].startsWith('03')&&order.length===10,order.slice(0,3).join(','));
 await p.dragAndDrop('.sm-tile[data-i="0"]','.sm-tile[data-i="2"]');order=await p.evaluate(()=>Smart.st.items.map(i=>i.name));ok('reorder back',order[0].startsWith('01')&&order[2].startsWith('03'),order.slice(0,4).join(','));
 // analyse + review
 await p.click('.sm-tile[data-i="0"]');await p.waitForSelector('.sm-doc');await p.screenshot({path:SH+'/s2_review.png'});
 const g=await p.evaluate(async()=>{for(const it of Smart.st.items)if(!it.ignored)await Smart.analyse(it);Smart.refresh();return Smart.groups().map(g=>({t:g.typeId,n:g.items.length,pair:g.pair,check:g.check,sides:g.items.map(e=>e.d.side)}));});
 console.log(JSON.stringify(g));
 ok('nat_id paired front/back',g.some(x=>x.t==='nat_id'&&x.pair&&x.sides[0]==='f'&&x.sides[1]==='b'));ok('res_card paired',g.some(x=>x.t==='res_card'&&x.pair));ok('licence paired',g.some(x=>x.t==='driving_lic'&&x.pair));
 ok('passport single, vehicle single',g.some(x=>x.t==='passport_e'&&!x.pair)&&g.some(x=>x.t==='vehicle_reg'&&!x.pair));ok('no ambiguity flag with one person',g.every(x=>!x.check));
 // swap one pair
 await p.evaluate(()=>{const gs=Smart.groups().find(x=>x.pair&&x.typeId==='nat_id');const [a,c]=gs.items;[a.d.side,c.d.side]=[c.d.side,a.d.side];});
 const sw=await p.evaluate(()=>{const gs=Smart.groups().find(x=>x.pair&&x.typeId==='nat_id');return gs.items.map(e=>e.d.side).join('');});ok('front/back swap',sw==='fb','after swap regroup: '+sw);
 await p.evaluate(()=>{const gs=Smart.groups().find(x=>x.pair&&x.typeId==='nat_id');gs.items.forEach(e=>{e.d.side=e.d.side==='f'?'b':'f'});Smart.refresh();});
 await p.screenshot({path:SH+'/s3_groups.png'});
 // approve & distribute
 const before=await p.evaluate(()=>({frames:S.pages.reduce((a,q)=>a+q.items.length,0),pages:S.pages.length}));
 await p.click('#smApprove');await p.waitForSelector('text=Not enough room',{timeout:15000});ok('asks before adding a new page (no room, no shrinking)',true);await p.screenshot({path:SH+'/s3b_newpage.png'});await p.click('.btn.primary >> text=Add page');await p.waitForFunction(()=>!document.querySelector('.smart'),null,{timeout:30000});
 await p.waitForTimeout(500);
 const after=await p.evaluate(()=>({imgs:S.pages.flatMap(q=>q.items).filter(i=>i.img).length,frames:S.pages.reduce((a,q)=>a+q.items.length,0),pages:S.pages.length,
   types:S.pages.flatMap(q=>q.items).filter(i=>i.img).map(i=>i.typeId+':'+i.side).sort().join(','),orig:S.pages.flatMap(q=>q.items).filter(i=>i.img).every(i=>i.origImg&&S.imgs[i.origImg]),
   nat:(()=>{const it=S.pages[0].items.filter(i=>i.typeId==='nat_id'&&i.img);return it.map(i=>i.side)})()}));
 console.log(JSON.stringify(after));
 ok('8 documents placed',after.imgs===8&&after.pages===2,after.types);ok('existing default frames reused (nat/res)',after.frames===before.frames+(1+2+1),`frames ${before.frames}->${after.frames}`);
 ok('original page reachable for reset (origImg)',after.orig);
 await p.screenshot({path:SH+'/s4_distributed.png'});
 // single undo
 await p.keyboard.press('Control+z');await p.waitForTimeout(200);
 const und=await p.evaluate(()=>({imgs:S.pages.flatMap(q=>q.items).filter(i=>i.img).length,frames:S.pages.reduce((a,q)=>a+q.items.length,0)}));
 ok('ONE Ctrl+Z undoes the whole distribution',und.imgs===0&&und.frames===before.frames,JSON.stringify(und));
 // needs-choice flow
 await p.evaluate(()=>Smart.open({noPick:true}));
 const [fc2]=await Promise.all([p.waitForEvent('filechooser'),p.click('.sm-lh .btn.sm >> nth=0')]);await fc2.setFiles([SH+'/out_unk.png'].filter(()=>false).concat([SH+'/unk.png',SH+'/pages/01_nat_f.png']));
 await p.waitForFunction(()=>Smart.st&&Smart.st.items.length===2);
 await p.evaluate(async()=>{for(const it of Smart.st.items)await Smart.analyse(it);Smart.refresh();});
 const nc=await p.evaluate(()=>Smart.acceptedDocs().map(e=>({t:e.d.typeId,need:e.d.needsChoice})));
 ok('undecided doc flagged needs-choice & unknown (not guessed)',nc[0].t==='unknown'&&nc[0].need,JSON.stringify(nc));ok('decided doc ok',nc[1].t==='nat_id'&&!nc[1].need);
 await p.screenshot({path:SH+'/s5_needs.png'});
 await p.click('#smApprove');await p.waitForSelector('.modal-b p');const cf=await p.textContent('.modal-b p');ok('confirm warns about undecided type',/no chosen type/.test(cf),cf);
 await p.click('.btn.primary >> text=OK');await p.waitForFunction(()=>!Smart.st,null,{timeout:15000});
 const tray=await p.evaluate(()=>{const u=Img.used();return Object.keys(S.imgs).filter(k=>!u.has(k)&&S.imgs[k].name==='unk.png').length;});
 ok('undecided doc parked in tray (crop + source page, not placed)',tray===2,'tray images='+tray);
 const placedNat=await p.evaluate(()=>S.pages.flatMap(q=>q.items).filter(i=>i.img).length);ok('decided nat_id front still placed into the layout',placedNat===1,'placed='+placedNat);
 console.log('state after tray:',await p.evaluate(()=>[!!Smart.st,!!document.querySelector('.smart'),document.querySelectorAll('.modal-bg').length]));
 // occupied-frame consent: import the same nat front again -> must ask, never silently replace
 await p.evaluate(()=>Smart.open({noPick:true}));
 const [fc3]=await Promise.all([p.waitForEvent('filechooser'),p.click('.sm-lh .btn.sm >> nth=0')]);await fc3.setFiles([SH+'/pages/01_nat_f.png']);
 await p.waitForFunction(()=>Smart.st&&Smart.st.items.length===1);
 const imgBefore=await p.evaluate(()=>S.pages[0].items.find(i=>i.typeId==='nat_id'&&i.side==='f').img);
 await p.click('#smApprove');await p.waitForSelector('text=occupied',{timeout:15000});ok('occupied frame -> asks consent',true);
 await p.screenshot({path:SH+'/s6_occupied.png'});await p.click('.btn >> text=Skip');await p.waitForTimeout(500);
 const imgAfter=await p.evaluate(()=>S.pages[0].items.find(i=>i.typeId==='nat_id'&&i.side==='f').img);ok('Skip leaves occupied frame untouched',imgBefore===imgAfter);
 ok('no page errors',errs.length===0,errs.join(' | '));
 fs.writeFileSync(SH+'/mock_results.json',JSON.stringify(res));await b.close();process.exit(res.every(r=>r[1])?0:1);
})().catch(e=>{console.error('TEST CRASH',e);process.exit(2);});
