const {chromium}=require('playwright');const fs=require('fs'),path=require('path');
const OUT=process.env.IDP_OUT||'/tmp/claude-0/s/328317368914/scratchpad/fc';const shots=path.join(__dirname,'out');
const gt=JSON.parse(fs.readFileSync(shots+'/tilted.json'));const b64=fs.readFileSync(shots+'/tilted.jpg').toString('base64');
const res=[];const ok=(n,c,d)=>{res.push([n,!!c,d]);console.log((c?'PASS ':'FAIL ')+n+(d?'  '+d:''));};
(async()=>{
 const br=await chromium.launch();const p=await br.newPage({viewport:{width:1366,height:768}});const errs=[];
 p.on('pageerror',e=>errs.push(e.message));p.on('console',m=>{if(m.type()==='error')errs.push(m.text())});
 await p.goto('file://'+OUT+'/web/index.html');await p.waitForFunction(()=>window.__ready);
 await p.evaluate(async b=>{const blob=await (await fetch('data:image/jpeg;base64,'+b)).blob();const k=await Img.add(blob,{name:'tilted.jpg'});const it=page().items[0];Act.assign(it,k);window.__it=it.id;window.__k=k;App.renderAll();},b64);
 // 1. processBlob geometry
 const g=await p.evaluate(async q=>{const e=S.imgs[window.__k];const t0=performance.now();const o=await Editor.processBlob(e.blob,{quad:q.quad});const bm=await createImageBitmap(o);return{w:bm.width,h:bm.height,ms:performance.now()-t0};},gt);
 const ar=g.w/g.h,gar=gt.cw/gt.ch;ok('processBlob quad→size',Math.abs(g.w-gt.cw)/gt.cw<.02&&Math.abs(g.h-gt.ch)/gt.ch<.02,`got ${g.w}x${g.h} expected ~${gt.cw}x${gt.ch}, aspect ${ar.toFixed(3)} vs ${gar.toFixed(3)}, ${Math.round(g.ms)} ms`);
 // content check: output corners should be card colours (not black bg 60,70,85) -> sample 4 inner points
 const px=await p.evaluate(async q=>{const e=S.imgs[window.__k];const o=await Editor.processBlob(e.blob,{quad:q.quad});const bm=await createImageBitmap(o);const c=document.createElement('canvas');c.width=bm.width;c.height=bm.height;const x=c.getContext('2d');x.drawImage(bm,0,0);const s=(a,b)=>[...x.getImageData(a,b,1,1).data].slice(0,3);return{tl:s(14,14),br:s(bm.width-14,bm.height-14),mid:s(bm.width-60,60)};},gt);
 const bgish=v=>Math.abs(v[0]-60)<25&&Math.abs(v[1]-70)<25&&Math.abs(v[2]-85)<25;
 ok('no background leaks into warp',!bgish(px.tl)&&!bgish(px.br),JSON.stringify(px));
 const en=await p.evaluate(async q=>{const e=S.imgs[window.__k];const r={};for(const m of ['original','auto','gray','bw','scanner','deshadow','lighting']){const t0=performance.now();const o=await Editor.processBlob(e.blob,{quad:q.quad,enhance:{mode:m,sharpen:30,denoise:1}});r[m]=[o.size,Math.round(performance.now()-t0)];}return r;},gt);
 ok('all enhance modes run',Object.keys(en).length===7,JSON.stringify(en));
 // 2. UI
 await p.evaluate(()=>{Editor.open(getItem(window.__it));});await p.waitForSelector('.ed-stage');await p.waitForTimeout(700);
 await p.screenshot({path:shots+'/ed1_open.png'});
 const dim=await p.evaluate(()=>{const m=document.querySelector('.modal').getBoundingClientRect();return{w:m.width,h:m.height,t:m.top,b:m.bottom,vw:innerWidth,vh:innerHeight,sw:document.querySelector('.ed').scrollWidth,cw:document.querySelector('.ed').clientWidth};});
 ok('editor fits 1366x768',dim.t>=0&&dim.b<=dim.vh&&dim.w<=dim.vw,JSON.stringify(dim));
 const cr=await p.evaluate(()=>{const r=document.querySelector('.ed-stage').getBoundingClientRect();return{x:r.left,y:r.top,w:r.width,h:r.height};});
 const pad=26,sc=Math.min((cr.w-2*pad)/gt.W,(cr.h-2*pad)/gt.H),ox=(cr.w-gt.W*sc)/2,oy=(cr.h-gt.H*sc)/2;
 const scr=pt=>[cr.x+ox+pt[0]*sc,cr.y+oy+pt[1]*sc];
 for(let i=0;i<4;i++){const from=scr([[0,0],[gt.W,0],[gt.W,gt.H],[0,gt.H]][i]),to=scr(gt.quad[i]);await p.mouse.move(from[0]+(i===0?3:i===1?-3:i===2?-3:3),from[1]+(i<2?3:-3));await p.mouse.down();await p.mouse.move((from[0]+to[0])/2,(from[1]+to[1])/2,{steps:4});await p.mouse.move(to[0],to[1],{steps:4});if(i===2)await p.screenshot({path:shots+'/ed2_loupe.png'});await p.mouse.up();}
 await p.waitForTimeout(500);
 const info=await p.evaluate(()=>document.querySelector('.ed-size').textContent);
 const m=/(\d+)\s*×\s*(\d+)/.exec(info);const w=+m[1],h=+m[2];
 ok('manual 4-corner drag → output size',Math.abs(w-gt.cw)/gt.cw<.05&&Math.abs(h-gt.ch)/gt.ch<.05,info+` (expected ~${gt.cw}x${gt.ch})`);
 await p.screenshot({path:shots+'/ed3_quad.png'});
 // before/after toggles
 const snap=async()=>p.evaluate(()=>{const c=document.querySelector('.ed-prev');const d=c.getContext('2d').getImageData(0,0,c.width,c.height).data;let s=0;for(let i=0;i<d.length;i+=16)s+=d[i]+d[i+1]+d[i+2];return s;});
 await p.click('.ed .seg button[data-v=after]');
 await p.click('.ed [data-m=bw]');await p.waitForTimeout(500);const sAfter=await snap();await p.screenshot({path:shots+'/ed4_bw_after.png'});
 await p.click('.ed .seg button[data-v=before]');const sBefore=await snap();await p.click('.ed .seg button[data-v=split]');await p.waitForTimeout(100);await p.screenshot({path:shots+'/ed5_split.png'});
 ok('before/after differ when B&W selected',sAfter!==sBefore,`after=${sAfter} before=${sBefore}`);
 await p.click('.ed [data-m=scanner]');await p.waitForTimeout(400);
 // apply
 const orig=await p.evaluate(()=>window.__k);
 await p.click('.modal-f .btn.primary');await p.waitForFunction(()=>!document.querySelector('.modal'));await p.waitForTimeout(300);
 const st=await p.evaluate(()=>{const it=getItem(window.__it);const e=S.imgs[it.img];return{img:it.img,orig:it.origImg,w:e.w,h:e.h,hu:Hist.u.length};});
 ok('apply creates edited version, keeps original',st.orig===orig&&st.img!==orig,JSON.stringify(st));
 ok('applied image size matches card',Math.abs(st.w-gt.cw)/gt.cw<.05&&Math.abs(st.h-gt.ch)/gt.ch<.05,`${st.w}x${st.h}`);
 await p.screenshot({path:shots+'/ed6_applied.png'});
 // undo
 await p.evaluate(()=>Hist.undo());const u=await p.evaluate(()=>{const it=getItem(window.__it);return{img:it.img,orig:it.origImg};});
 ok('undo restores previous image',u.img===orig&&!u.orig,JSON.stringify(u));
 await p.evaluate(()=>Hist.redo());
 // reset via editor
 await p.evaluate(()=>{Editor.open(getItem(window.__it));});await p.waitForSelector('.ed-stage');await p.waitForTimeout(500);
 await p.click('.modal-f .btn:first-child');await p.waitForFunction(()=>!document.querySelector('.modal'));
 const r=await p.evaluate(()=>{const it=getItem(window.__it);return{img:it.img,orig:it.origImg};});
 ok('reset to original returns the original key',r.img===orig&&!r.orig,JSON.stringify(r));
 // repeated edit starts from original: edit twice, origImg stays the pristine key
 await p.evaluate(()=>{Editor.open(getItem(window.__it));});await p.waitForSelector('.ed-stage');await p.waitForTimeout(400);await p.click('.ed [data-m=auto]');await p.click('.modal-f .btn.primary');await p.waitForFunction(()=>!document.querySelector('.modal'));await p.waitForTimeout(300);
 await p.evaluate(()=>{Editor.open(getItem(window.__it));});await p.waitForSelector('.ed-stage');await p.waitForTimeout(400);await p.click('.ed [data-m=gray]');await p.click('.modal-f .btn.primary');await p.waitForFunction(()=>!document.querySelector('.modal'));await p.waitForTimeout(300);
 const rr=await p.evaluate(()=>{const it=getItem(window.__it);return{orig:it.origImg,origKey:S.imgs[it.img].origKey};});
 ok('repeated edits never compound (origImg stays pristine)',rr.orig===orig&&rr.origKey===orig,JSON.stringify(rr));
 // keyboard: open, select corner, arrow, Esc cancels
 const before=await p.evaluate(()=>getItem(window.__it).img);
 await p.evaluate(()=>{Editor.open(getItem(window.__it));});await p.waitForSelector('.ed-stage');await p.waitForTimeout(400);await p.keyboard.press('Escape');await p.waitForTimeout(200);
 ok('Esc cancels without change',await p.evaluate(b=>getItem(window.__it).img===b,before));
 // RTL/LTR + dark, smaller viewport
 await p.setViewportSize({width:1366,height:768});await p.evaluate(()=>{setLang('en');theme='dark';applyTheme();Editor.open(getItem(window.__it));});await p.waitForSelector('.ed-stage');await p.waitForTimeout(600);await p.screenshot({path:shots+'/ed7_en_dark.png'});
 const d2=await p.evaluate(()=>{const m=document.querySelector('.modal').getBoundingClientRect();const f=document.querySelector('.modal-f').getBoundingClientRect();return{b:m.bottom,vh:innerHeight,fb:f.bottom};});ok('EN/dark fits',d2.b<=d2.vh&&d2.fb<=d2.vh,JSON.stringify(d2));
 await p.keyboard.press('Escape');
 await p.setViewportSize({width:1280,height:720});await p.evaluate(()=>{Editor.open(getItem(window.__it));});await p.waitForSelector('.ed-stage');await p.waitForTimeout(500);await p.screenshot({path:shots+'/ed8_1280x720.png'});
 const d3=await p.evaluate(()=>{const f=document.querySelector('.modal-f').getBoundingClientRect();return{fb:f.bottom,vh:innerHeight};});ok('fits 1280x720',d3.fb<=d3.vh,JSON.stringify(d3));
 ok('no page errors',errs.length===0,errs.slice(0,3).join(' | '));
 fs.writeFileSync(shots+'/results.json',JSON.stringify(res,null,1));await br.close();
})();
