// Import-module tests. usage: OUT=<build dir> NODE_PATH=$(npm root -g) xvfb-run -a node run.js
const {chromium}=require('playwright');const fs=require('fs');const path=require('path');const http=require('http');
const OUT=process.env.OUT||path.resolve(__dirname,'../../dist');const SD=path.join(__dirname,'out');
const results=[];const rec=(m,name,ok,info='')=>{results.push({m,name,ok,info});console.log((ok?'PASS ':'FAIL ')+`[${m}] ${name} ${info}`);};
const b64=n=>fs.readFileSync(path.join(SD,n)).toString('base64');
const MIME={'a.jpg':'image/jpeg','b.png':'image/png','c.webp':'image/webp','d.bmp':'image/bmp','e.gif':'image/gif','f.tif':'image/tiff','three.pdf':'application/pdf','hundred.pdf':'application/pdf','bad.jpg':'image/jpeg'};
const FILES=Object.fromEntries(Object.keys(MIME).map(n=>[n,b64(n)]));
async function suite(page,mode){
  const R=(n,ok,i)=>rec(mode,n,!!ok,i||'');
  await page.evaluate(([F,M])=>{window.__mk=n=>{const b=atob(F[n]),a=new Uint8Array(b.length);for(let i=0;i<b.length;i++)a[i]=b.charCodeAt(i);return new File([a],n,{type:M[n]});};
    window.__reset=()=>{Img.clearAll();S.pages=Layout.defaultPages();S.cur=0;S.sel=new Set();Hist.u=[];Hist.r=[];App.renderAll();Panels.showTop();};},[FILES,MIME]);
  // ---- decodeFile
  const dec=await page.evaluate(async()=>{const o={};for(const n of ['a.jpg','b.png','c.webp','d.bmp','e.gif','f.tif','three.pdf']){const p=await Import.decodeFile(__mk(n));o[n]=p.map(x=>({kind:x.kind,w:x.w,h:x.h,mmW:x.mmW,mmH:x.mmH,i:x.index,tot:x.total,name:x.name,sz:x.blob.size,type:x.blob.type,dpi:x.dpi}));}
    try{await Import.decodeFile(__mk('bad.jpg'));o.bad='NO ERROR';}catch(e){o.bad='rejected';}return o;});
  R('jpg decode 640x400 + JFIF 300dpi → 54.19 mm',dec['a.jpg'][0].w===640&&dec['a.jpg'][0].h===400&&Math.abs(dec['a.jpg'][0].mmW-54.19)<.1,JSON.stringify(dec['a.jpg'][0]));
  R('png decode 500x320 + pHYs 254dpi → 50 mm',dec['b.png'][0].w===500&&Math.abs(dec['b.png'][0].mmW-50)<.2,JSON.stringify(dec['b.png'][0]));
  R('webp decode (re-encoded to PNG)',dec['c.webp'][0].w===400&&dec['c.webp'][0].type==='image/png',JSON.stringify(dec['c.webp'][0]));
  R('bmp decode',dec['d.bmp'][0].w===300&&dec['d.bmp'][0].h===200);R('gif decode',dec['e.gif'][0].w===200);
  R('tiff 2 pages, dpi 200 → 76.2 mm',dec['f.tif'].length===2&&dec['f.tif'][0].w===600&&dec['f.tif'][1].w===300&&Math.abs(dec['f.tif'][0].mmW-76.2)<.2,JSON.stringify(dec['f.tif'].map(p=>[p.w,p.h,p.mmW,p.name])));
  const p3=dec['three.pdf'];
  R('pdf 3 pages with physical mm',p3.length===3&&Math.abs(p3[0].mmW-210)<.2&&Math.abs(p3[0].mmH-297)<.2&&Math.abs(p3[1].mmW-210)<.2&&Math.abs(p3[1].mmH-148)<.2&&Math.abs(p3[2].mmW-100)<.2&&Math.abs(p3[2].mmH-60)<.2,JSON.stringify(p3.map(p=>[p.mmW,p.mmH,p.w,p.h])));
  R('pdf A4 rendered at 300 dpi (2480x3508 ±2)',Math.abs(p3[0].w-2480)<=2&&Math.abs(p3[0].h-3508)<=2);
  R('corrupt file rejected',dec.bad==='rejected');
  // pdfInfo / pdfThumb
  const info=await page.evaluate(async()=>{const i=await Import.pdfInfo(__mk('three.pdf'));const th=await Import.pdfThumb(__mk('three.pdf'),1,160,{keep:false});return{i,thLen:th.length,pre:th.slice(0,22)};});
  R('pdfInfo + pdfThumb',info.i.pages===3&&info.pre.startsWith('data:image/jpeg'),JSON.stringify(info.i)+' thumb '+info.thLen+'B');
  // pages option
  const sel=await page.evaluate(async()=>(await Import.decodeFile(__mk('three.pdf'),{pages:[2]})).map(p=>p.index));R('decodeFile pages option',JSON.stringify(sel)==='[2]');
  // maxPx cap
  const cap=await page.evaluate(async()=>{const p=(await Import.decodeFile(__mk('three.pdf'),{pages:[0],maxPx:1e6}))[0];return[p.w,p.h,p.w*p.h];});R('maxPx cap respected',cap[2]<=1.02e6,JSON.stringify(cap));
  // ---- 100 page pdf memory/time
  const big=await page.evaluate(async()=>{const m0=performance.memory?performance.memory.usedJSHeapSize:0;const t0=performance.now();let n=0,bytes=0;const p=await Import.decodeFile(__mk('hundred.pdf'),{pdfDpi:200,onPage:x=>{n++;bytes+=x.blob.size;}});const m1=performance.memory?performance.memory.usedJSHeapSize:0;
    return{n,len:p.length,ms:Math.round(performance.now()-t0),heapMB:Math.round((m1-m0)/1e6),blobMB:+(bytes/1e6).toFixed(1),w:p[0].w,h:p[0].h};});
  R('100-page PDF decoded sequentially',big.len===100&&big.n===100,JSON.stringify(big));
  // ---- addFiles placement
  await page.evaluate(()=>__reset());
  let r=await page.evaluate(async()=>{await Import.addFiles(['a.jpg','b.png','c.webp','d.bmp','e.gif'].map(__mk));const its=page().items;return{filled:its.filter(i=>i.img).length,imgs:Object.keys(S.imgs).length,order:its.map(i=>[i.side,!!i.img].join(':')),hist:Hist.u.length};});
  R('addFiles fills 4 empty frames, 5th stays in tray',r.filled===4&&r.imgs===5,JSON.stringify(r));
  R('front frame filled before back (pair order)',r.order[1]==='f:true'&&r.order[0]==='b:true'&&r.order[3]==='f:true',r.order.join(','));
  R('placement is a single undo step',r.hist===1);
  await page.evaluate(()=>Hist.undo());R('undo empties frames, images stay in store',await page.evaluate(()=>page().items.every(i=>!i.img)&&Object.keys(S.imgs).length===5));
  // frameId placement
  await page.evaluate(()=>__reset());
  r=await page.evaluate(async()=>{const target=page().items[2];await Import.addFiles([__mk('a.jpg'),__mk('b.png')],{frameId:target.id});const its=page().items;return its.map(i=>!!i.img).join(',')+'|target:'+(!!target.img);});
  R('addFiles with frameId → that frame first, then next empty',r.startsWith('true,false,true,false')||r.includes('target:true'),r);
  r=await page.evaluate(async()=>{__reset();await Import.addFiles([__mk('a.jpg')]);return page().items.map(i=>i.side+':'+!!i.img).join(',');});
  R('single file goes to FRONT of first pair',r==='b:false,f:true,b:false,f:false',r);
  await page.evaluate(()=>__reset());
  // tiff + multipage pdf via addFiles
  await page.evaluate(()=>__reset());
  r=await page.evaluate(async()=>{const keys=await Import.addFiles([__mk('three.pdf'),__mk('f.tif')]);return{keys:keys.length,names:keys.map(k=>S.imgs[k].name),filled:page().items.filter(i=>i.img).length,info:S.imgs[keys[0]].info};});
  R('addFiles multi-page PDF+TIFF → 5 images',r.keys===5&&r.filled===4,JSON.stringify(r));
  // bad file does not break batch
  await page.evaluate(()=>__reset());
  r=await page.evaluate(async()=>{const k=await Import.addFiles([__mk('bad.jpg'),__mk('a.jpg')]);return k.length;});R('corrupt file skipped, rest imported',r===1);
  // ---- drag & drop of tray images (x-idp-img)
  await page.evaluate(()=>__reset());
  r=await page.evaluate(async()=>{await Import.addFiles([__mk('a.jpg'),__mk('b.png')]);Act.clearImg(page().items[0]);Act.clearImg(page().items[1]);Act.clearImg(page().items[2]);Act.clearImg(page().items[3]);
    const keys=Object.keys(S.imgs),dt=new DataTransfer();dt.setData('application/x-idp-img',JSON.stringify(keys));const tgt=page().items[2];
    await Import.handleDrop({dataTransfer:dt,shiftKey:false},tgt.id,{x:0,y:0});return page().items.map(i=>!!i.img).join(',');});
  R('drop 2 image keys on a pair frame fills both pair faces',r==='false,false,true,true',r);
  // real DOM drop event on a frame
  r=await page.evaluate(async()=>{__reset();await Import.addFiles([__mk('a.jpg')]);Act.clearImg(page().items.find(i=>i.img));const key=Object.keys(S.imgs)[0];
    const f=document.querySelector('.frame[data-id="'+page().items[3].id+'"]'),rc=f.getBoundingClientRect(),dt=new DataTransfer();dt.setData('application/x-idp-img',JSON.stringify([key]));
    const ev=new DragEvent('drop',{bubbles:true,cancelable:true,dataTransfer:dt,clientX:rc.left+5,clientY:rc.top+5});document.querySelector('#work').dispatchEvent(ev);await new Promise(r=>setTimeout(r,400));return page().items.map(i=>!!i.img).join(',');});
  R('DOM drop on #work routes to frame under cursor',r==='false,false,false,true',r);
  // OS files drop (DataTransfer.files)
  r=await page.evaluate(async()=>{__reset();const dt=new DataTransfer();dt.items.add(__mk('b.png'));dt.items.add(__mk('c.webp'));dt.items.add(new File(['x'],'notes.txt',{type:'text/plain'}));
    await Import.handleDrop({dataTransfer:dt,shiftKey:false},null,null);return page().items.filter(i=>i.img).length+'/'+Object.keys(S.imgs).length;});
  R('OS file drop imports supported files, ignores .txt',r==='2/2',r);
  // ---- cancel
  await page.evaluate(()=>__reset());
  const canc=await page.evaluate(async()=>{const p=Import.addFiles([__mk('hundred.pdf')]);await new Promise(r=>setTimeout(r,250));document.querySelector('#busyCancel').click();const keys=await p;return{n:keys.length,busy:document.querySelector('#busy').classList.contains('on')};});
  R('cancel stops a 100-page import part-way and closes the overlay',canc.n<100&&!canc.busy,JSON.stringify(canc));
  // ---- tray UI + file browser
  await page.evaluate(()=>__reset());
  await page.evaluate(async()=>{await Import.addFiles(['a.jpg','b.png','c.webp','d.bmp','e.gif'].map(__mk));Panels.showTop();});
  let tray=await page.evaluate(()=>({tiles:document.querySelectorAll('.tile[data-key]').length,used:document.querySelectorAll('.tile[data-key].used').length}));
  R('tray shows 5 tiles with 4 ✓ used marks',tray.tiles===5&&tray.used===4,JSON.stringify(tray));
  tray=await page.evaluate(async()=>{const used=[...document.querySelectorAll('.tile[data-key].used')][0].dataset.key;Files.trayRemove(used);const still=!!S.imgs[used];const un=document.querySelector('.tile[data-key]:not(.used)').dataset.key;Files.trayRemove(un);return{usedKept:still,unusedGone:!S.imgs[un]};});
  R('tray remove refuses used images, removes unused',tray.usedKept&&tray.unusedGone,JSON.stringify(tray));
  await page.evaluate(()=>Act.clearImg(page().items[0]));tray=await page.evaluate(()=>document.querySelectorAll('.tile[data-key].used').length);R('markUsed updates ✓ after clearing a frame',tray===3,String(tray));
  // tray drag payload
  const dp=await page.evaluate(()=>{const tl=document.querySelector('.tile[data-key]'),dt=new DataTransfer();const ev=new DragEvent('dragstart',{bubbles:true,dataTransfer:dt});tl.dispatchEvent(ev);return dt.getData('application/x-idp-img');});
  R('tray dragstart sets application/x-idp-img',/^\[".+"\]$/.test(dp),dp);
  // virtual folder browser
  await page.evaluate(()=>__reset());
  const fb=await page.evaluate(async()=>{const root={kind:'virt',name:'Scans',dirs:new Map(),files:['a.jpg','three.pdf','f.tif','b.png'].map(__mk)};const sub={kind:'virt',name:'Sub',dirs:new Map(),files:[__mk('c.webp')]};root.dirs.set('Sub',sub);
    Files.S.root=root;Files.S.stack=[root];await Files.load();document.querySelector('.tabs button[data-tab=files]').click();await new Promise(r=>setTimeout(r,2500));
    const tiles=[...document.querySelectorAll('.tile[data-fid]')],th=tiles.map(t=>!!t.querySelector('.im img'));
    tiles[0].click();tiles[2].dispatchEvent(new MouseEvent('click',{bubbles:true,shiftKey:true}));const sel=Files.S.sel.size;
    const ids=[...Files.S.sel],dt=new DataTransfer();tiles[0].dispatchEvent(new DragEvent('dragstart',{bubbles:true,dataTransfer:dt}));const payload=dt.getData('application/x-idp-files');
    const files=await Files.resolve(JSON.parse(payload));
    return{dirs:document.querySelectorAll('.tile.dir').length,files:tiles.length,thumbs:th,sel,resolved:files.map(f=>f.name),crumbs:document.querySelector('.crumbs').textContent};});
  R('file browser lists 1 folder + 4 files with thumbnails (jpg/pdf/tif/png)',fb.dirs===1&&fb.files===4&&fb.thumbs.every(Boolean),JSON.stringify(fb.thumbs));
  R('shift-select range + drag payload resolves to File objects',fb.sel===3&&fb.resolved.length===3&&fb.resolved[0]==='a.jpg',JSON.stringify(fb));
  const nav=await page.evaluate(async()=>{document.querySelector('.tile.dir').click();await new Promise(r=>setTimeout(r,500));return[Files.S.stack.length,document.querySelectorAll('.tile[data-fid]').length];});
  R('open sub-folder',nav[0]===2&&nav[1]===1,JSON.stringify(nav));
  const dbl=await page.evaluate(async()=>{document.querySelector('.tile[data-fid]').dispatchEvent(new MouseEvent('dblclick',{bubbles:true}));await new Promise(r=>setTimeout(r,800));return page().items.filter(i=>i.img).length;});
  R('double-click file → first empty frame',dbl===1,String(dbl));
  // clipboard/scanner honesty
  const sc=await page.evaluate(async()=>{await Import.scanner();return document.querySelector('#toast').textContent;});R('scanner without desktop app → honest message',/ويندوز|Windows/.test(sc),sc);
  // privacy: no network requests besides local
  // dialog
  await page.evaluate(()=>{Import.openDialog();});const dlg=await page.evaluate(()=>document.querySelectorAll('.modal .btn').length);R('import dialog opens with options',dlg>=5,String(dlg));
  await page.keyboard.press('Escape');
  // forget()
  await page.evaluate(()=>{Tx.releaseImages();});const fg=await page.evaluate(()=>[Object.keys(S.imgs).length,Files.S.root]);R('Files.forget via Tx.releaseImages',fg[0]===0&&fg[1]===null);
}
(async()=>{
  const b=await chromium.launch();
  // static server for http mode
  const srv=http.createServer((q,s)=>{const f=path.join(OUT,'web',decodeURIComponent(q.url.split('?')[0]));fs.readFile(f,(e,d)=>{if(e){s.writeHead(404);s.end();return;}const ext=path.extname(f);s.writeHead(200,{'Content-Type':{'.html':'text/html','.js':'text/javascript','.gz':'application/gzip'}[ext]||'application/octet-stream'});s.end(d);});}).listen(0);
  const port=srv.address().port;
  for(const mode of ['file','http']){
    const ctx=await b.newContext({viewport:{width:1366,height:768}}),page=await ctx.newPage();const errs=[],reqs=[];
    page.on('pageerror',e=>errs.push(e.message));page.on('console',m=>{if(m.type()==='error')errs.push(m.text());});page.on('request',r=>{const u=r.url();if(!/^(file|data|blob):/.test(u)&&!u.startsWith('http://localhost:'+port)&&!u.startsWith('http://127.0.0.1:'+port))reqs.push(u);});
    await page.goto(mode==='file'?'file://'+path.join(OUT,'id-print.html'):`http://127.0.0.1:${port}/index.html`);
    await page.waitForFunction(()=>window.__ready,null,{timeout:30000});
    try{await suite(page,mode);}catch(e){rec(mode,'suite crashed',false,e.message);}
    rec(mode,'no external network requests',reqs.length===0,reqs.join(','));
    rec(mode,'no page errors',errs.length===0,errs.slice(0,4).join(' | '));await ctx.close();
  }
  srv.close();await b.close();
  const pass=results.filter(r=>r.ok).length;console.log(`\n${pass}/${results.length} passed`);
  fs.writeFileSync(path.join(__dirname,'results.json'),JSON.stringify(results,null,1));process.exit(pass===results.length?0:1);
})();
