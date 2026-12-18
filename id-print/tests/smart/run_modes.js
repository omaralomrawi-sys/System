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
 await p.evaluate(()=>{
  const T={10:'nat_id',20:'res_card',30:'passport_e',40:'driving_lic',50:'vehicle_reg'};
  window.Vision={calls:0,
   async analyzePage(bmp,o){this.calls++;const c=document.createElement('canvas');c.width=bmp.width;c.height=bmp.height;const x=c.getContext('2d');x.drawImage(bmp,0,0);const px=x.getImageData(5,5,1,1).data;
    const typ=T[px[0]],side=px[1]===100?'front':px[1]===200?'back':null;const w=bmp.width,h=bmp.height;
    const cr=document.createElement('canvas');cr.width=w-120;cr.height=h-120;cr.getContext('2d').drawImage(c,60,60,w-120,h-120,0,0,cr.width,cr.height);
    return {page:{w,h,blank:false},docs:[{id:'d',quad:[[60,60],[w-60,60],[w-60,h-60],[60,h-60]],canvas:cr,sizePx:{w:cr.width,h:cr.height},sizeMm:null,classification:typ?{top:[{typeId:typ,side,score:.9,evidence:['mock evidence']}],decided:true}:{top:[{typeId:'nat_id',side:'front',score:.2,evidence:['weak']}],decided:false,reason:'mock unclear'}}],warnings:[]};},
   async warp(bmp,q){const x0=q[0][0],y0=q[0][1],w=q[1][0]-x0,h=q[3][1]-y0,c=document.createElement('canvas');c.width=w;c.height=h;c.getContext('2d').drawImage(bmp,x0,y0,w,h,0,0,w,h);return c;}};
 });

 const files=fs.readdirSync(SH+'/pages').sort().slice(0,8).map(f=>SH+'/pages/'+f);
 async function run(mode){await p.evaluate(()=>{Hist.u=[];S.pages.forEach(q=>q.items.forEach(i=>{i.img=null;i.origImg=null}));S.pages=S.pages.slice(0,1);App.renderAll();});
  await p.evaluate(()=>Smart.open({noPick:true}));
  const [fc]=await Promise.all([p.waitForEvent('filechooser'),p.click('.sm-lh .btn.sm >> nth=0')]);await fc.setFiles(files);
  await p.waitForFunction(()=>Smart.st&&Smart.st.items.length===8);await p.click(`input[name=smmode] >> nth=${mode-1}`);
  await p.click('#smApprove');
  for(let i=0;i<6;i++){await p.waitForTimeout(500);if(!await p.evaluate(()=>!!Smart.st))break;
    for(const lab of ['Add page','Real size','Skip']){const b=await p.$(`.modal-bg:last-of-type .btn >> text=${lab}`);if(b){await b.click();break;}}}
  await p.waitForFunction(()=>!Smart.st,null,{timeout:20000});
  return p.evaluate(()=>({imgs:S.pages.flatMap(q=>q.items).filter(i=>i.img).length,frames:S.pages.reduce((a,q)=>a+q.items.length,0),pages:S.pages.length}));}
 let r=await run(6);ok('mode 6: only existing frames used (4 frames filled, none created)',r.frames===4&&r.imgs===4,JSON.stringify(r));
 await p.evaluate(()=>{Hist.undo();});
 r=await run(3);ok('mode 3: each page = one document (8 placed)',r.imgs===8,JSON.stringify(r));
 r=await run(5);ok('mode 5: original pages (8 placed, A4-ish sizes assumed 300dpi)',r.imgs===8,JSON.stringify(r));
 r=await run(4);ok('mode 4: extract & place in free spots (8 placed)',r.imgs===8,JSON.stringify(r));
 ok('no page errors',errs.length===0,errs.join('|'));fs.writeFileSync(SH+'/modes_results.json',JSON.stringify(res));await b.close();process.exit(res.every(r=>r[1])?0:1);
})().catch(e=>{console.error('CRASH',e);process.exit(2);});
