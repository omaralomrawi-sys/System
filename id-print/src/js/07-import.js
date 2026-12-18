/* ---------- import pipeline: decode images / TIFF / PDF, drop & paste, placement ----------
   Everything is decoded locally in this page (pdf.js, UTIF, createImageBitmap). Nothing is uploaded. */
I18N({
 imp_title:['استيراد','Import'],imp_files:['اختيار ملفات','Choose files'],imp_folder:['اختيار مجلد كامل','Choose a whole folder'],imp_clip:['لصق من الحافظة','Paste from clipboard'],imp_scan:['من الماسح الضوئي (ويندوز)','From scanner (Windows)'],imp_smart:['استيراد ذكي (كشف وقص تلقائي)','Smart import (auto detect & crop)'],
 imp_formats:['الصيغ المدعومة: JPG, PNG, WEBP, BMP, GIF, TIFF (متعدد الصفحات), PDF (متعدد الصفحات)','Supported: JPG, PNG, WEBP, BMP, GIF, TIFF (multi-page), PDF (multi-page)'],
 imp_filesd:['صور أو ملفات PDF أو TIFF من جهازك','Images, PDF or TIFF files from this device'],imp_folderd:['كل الصور وملفات PDF داخل المجلد وما تحته','All images and PDFs inside the folder and its sub-folders'],
 imp_clipd:['صورة منسوخة (لقطة شاشة أو من تطبيق آخر). يمكنك أيضًا الضغط على Ctrl+V في الصفحة.','A copied image (screenshot or from another app). You can also press Ctrl+V on the page.'],
 imp_scand:['يعمل في تطبيق ويندوز المكتبي فقط','Works only in the Windows desktop app'],imp_smartd:['يعرض صفحات PDF ويستخرج المستمسكات ويصنفها','Shows PDF pages, extracts and classifies documents'],
 imp_reading:['قراءة الملفات…','Reading files…'],imp_pdfpage:['PDF: صفحة {0} من {1}','PDF: page {0} of {1}'],imp_done:['تم استيراد {0} صورة · وُضع {1} في الإطارات','Imported {0} image(s) · {1} placed in frames'],
 imp_unsup:['ملف غير مدعوم أو تالف: {0}','Unsupported or damaged file: {0}'],imp_none:['لا توجد ملفات مدعومة','No supported files'],imp_cancelled:['أُلغي الاستيراد','Import cancelled'],
 imp_noclip:['لا يمكن قراءة الحافظة هنا. انسخ الصورة ثم اضغط Ctrl+V داخل الصفحة.','Cannot read the clipboard here. Copy the image, then press Ctrl+V on the page.'],imp_clipEmpty:['لا توجد صورة في الحافظة','No image in the clipboard'],
 imp_noscan:['استيراد الماسح الضوئي متاح في تطبيق ويندوز المكتبي فقط.','Scanner import is available only in the Windows desktop app.'],imp_scanerr:['تعذّر المسح: {0}','Scan failed: {0}'],imp_scanning:['جارٍ المسح…','Scanning…'],
 imp_folderscan:['جارٍ قراءة المجلد…','Reading folder…'],imp_noframes:['لا توجد إطارات فارغة — الصور محفوظة في «الصور المحمّلة».','No empty frames — images were kept in “Loaded images”.']
});
const Import={
  EXT_RE:/\.(jpe?g|png|webp|bmp|gif|tiff?|pdf)$/i,
  ACCEPT:'.jpg,.jpeg,.png,.webp,.bmp,.gif,.tif,.tiff,.pdf,image/*,application/pdf',
  _pdfDocs:new Map(),_pdfReady:false,
  isSupported(f){const n=f&&f.name||'';return Import.EXT_RE.test(n)||/^(image\/|application\/pdf)/.test(f&&f.type||'');},
  /* ---- type sniffing by magic bytes, extension as fallback ---- */
  async sniff(blob,name=''){
    const b=new Uint8Array(await blob.slice(0,12).arrayBuffer());const s=String.fromCharCode(...b);
    if(s.startsWith('%PDF'))return 'pdf';if((b[0]===0x49&&b[1]===0x49&&b[2]===0x2A&&b[3]===0)||(b[0]===0x4D&&b[1]===0x4D&&b[2]===0&&b[3]===0x2A))return 'tiff';
    if(b[0]===0xFF&&b[1]===0xD8)return 'jpeg';if(b[0]===0x89&&s.slice(1,4)==='PNG')return 'png';if(s.startsWith('RIFF')&&s.slice(8,12)==='WEBP')return 'webp';if(s.startsWith('BM'))return 'bmp';if(s.startsWith('GIF8'))return 'gif';
    const m=/\.(\w+)$/.exec(name);const e=m&&m[1].toLowerCase();return e==='jpg'?'jpeg':e==='tif'?'tiff':(['pdf','tiff','jpeg','png','webp','bmp','gif'].includes(e)?e:null);
  },
  /* ---- DPI metadata (only used to derive a physical size when plausible) ---- */
  async _dpiOf(blob,kind){
    try{
      const b=new Uint8Array(await blob.slice(0,65536).arrayBuffer());
      if(kind==='jpeg'){let p=2;while(p+4<b.length&&b[p]===0xFF){const mk=b[p+1],len=(b[p+2]<<8)|b[p+3];
        if(mk===0xE0&&String.fromCharCode(b[p+4],b[p+5],b[p+6],b[p+7])==='JFIF'){const u=b[p+11],xd=(b[p+12]<<8)|b[p+13];return u===1?xd:u===2?xd*2.54:null;}
        if(mk===0xDA)break;p+=2+len;}}
      if(kind==='png'){const dv=new DataView(b.buffer);let p=8;while(p+12<b.length){const len=dv.getUint32(p),ty=String.fromCharCode(b[p+4],b[p+5],b[p+6],b[p+7]);if(ty==='pHYs'){const ppx=dv.getUint32(p+8);return b[p+16]===1?ppx*0.0254:null;}if(ty==='IDAT')break;p+=12+len;}}
    }catch(e){}
    return null;
  },
  _mm(w,h,dpi){return dpi&&dpi>=100&&dpi<=1200?{mmW:r1(w/dpi*25.4),mmH:r1(h/dpi*25.4)}:{mmW:null,mmH:null};},
  _norm(f){const blob=f&&f.blob?f.blob:f;return{blob,name:(f&&f.name)||(blob&&blob.name)||'file'};},
  /* ---- PDF ---- */
  async _pdfOpen(file){
    const{blob}=Import._norm(file);
    if(!Import._pdfReady){const wu=await Assets.blobURL('pdf.worker.min.js','text/javascript');
      // own Worker (workerPort) – pdf.js' cross-origin wrapper fails for blob: URLs on file:// pages and would fall back to the main thread
      try{pdfjsLib.GlobalWorkerOptions.workerPort=new Worker(wu);}catch(e){pdfjsLib.GlobalWorkerOptions.workerSrc=wu;}
      Import._pdfReady=true;}
    let rec=Import._pdfDocs.get(blob);if(rec)return rec;
    const data=new Uint8Array(await blob.arrayBuffer());
    const doc=await pdfjsLib.getDocument({data,isEvalSupported:false}).promise;
    rec={doc};Import._pdfDocs.set(blob,rec);return rec;
  },
  releasePdfs(){for(const[,r]of Import._pdfDocs){try{r.doc.destroy();}catch(e){}}Import._pdfDocs.clear();},
  async pdfInfo(file){
    const{doc}=await Import._pdfOpen(file),mm=[];
    for(let i=1;i<=doc.numPages;i++){const pg=await doc.getPage(i),v=pg.getViewport({scale:1});mm.push({w:r1(v.width*25.4/72),h:r1(v.height*25.4/72)});pg.cleanup();}
    return{pages:doc.numPages,mm};
  },
  /** thumbnail dataURL of one PDF page. opts.keep=false releases the document afterwards (use for one-off thumbnails). */
  async pdfThumb(file,pageIndex=0,maxSide=240,opts={}){
    const{blob}=Import._norm(file),{doc}=await Import._pdfOpen(file);
    try{
      const pg=await doc.getPage(pageIndex+1),v0=pg.getViewport({scale:1}),vp=pg.getViewport({scale:maxSide/Math.max(v0.width,v0.height)});
      const c=newCanvas(vp.width,vp.height),x=c.getContext('2d');x.fillStyle='#fff';x.fillRect(0,0,c.width,c.height);
      await pg.render({canvasContext:x,viewport:vp}).promise;pg.cleanup();const u=c.toDataURL('image/jpeg',.72);c.width=c.height=0;return u;
    }finally{if(opts.keep===false){const r=Import._pdfDocs.get(blob);if(r){try{r.doc.destroy();}catch(e){}Import._pdfDocs.delete(blob);}}}
  },
  /**
   * Decode a file to page images. Returns Page[] (array has .cancelled=true if the user cancelled part-way).
   * Page={name,srcName,index,total,blob,w,h,mmW,mmH,kind,dpi}
   */
  async decodeFile(file,{onProgress,signal,pdfDpi=300,maxPx=36e6,pages,onPage}={}){
    const{blob,name}=Import._norm(file),kind=await Import.sniff(blob,name),out=[];
    const base=name.replace(/\.[^.]+$/,''),prog=(p,m)=>onProgress&&onProgress(p,m);
    const push=p=>{out.push(p);onPage&&onPage(p);};
    if(!kind)throw new Error('unsupported');
    if(kind==='pdf'){
      const rec=await Import._pdfOpen(file),doc=rec.doc,total=doc.numPages,idxs=(pages&&pages.length?pages:[...Array(total).keys()]).filter(i=>i>=0&&i<total);
      for(let k=0;k<idxs.length;k++){
        if(signal&&signal.cancelled){out.cancelled=true;break;}
        const i=idxs[k];prog(k/idxs.length,t('imp_pdfpage',i+1,total));
        const pg=await doc.getPage(i+1),v0=pg.getViewport({scale:1}),wpt=v0.width,hpt=v0.height;
        const sc=Math.min(pdfDpi/72,Math.sqrt(maxPx/(wpt*hpt))),vp=pg.getViewport({scale:sc});
        const c=newCanvas(vp.width,vp.height),x=c.getContext('2d');x.fillStyle='#fff';x.fillRect(0,0,c.width,c.height);
        await pg.render({canvasContext:x,viewport:vp}).promise;pg.cleanup();
        const jb=await canvasToBlob(c,'image/jpeg',.93),w=c.width,hh=c.height;c.width=c.height=0;
        push({name:total>1?`${base} (p${i+1})`:name,srcName:name,index:i,total,blob:jb,w,h:hh,mmW:r1(wpt*25.4/72),mmH:r1(hpt*25.4/72),kind:'pdf',dpi:Math.round(sc*72)});
        await sleep(0);
      }
      prog(1);return out;
    }
    if(kind==='tiff'){
      const buf=new Uint8Array(await blob.arrayBuffer()),ifds=UTIF.decode(buf),total=ifds.length;
      const idxs=(pages&&pages.length?pages:[...Array(total).keys()]).filter(i=>i>=0&&i<total);
      for(let k=0;k<idxs.length;k++){
        if(signal&&signal.cancelled){out.cancelled=true;break;}
        const i=idxs[k],ifd=ifds[i];prog(k/idxs.length,`TIFF ${i+1}/${total}`);
        UTIF.decodeImage(buf,ifd);const rgba=new Uint8ClampedArray(UTIF.toRGBA8(ifd)),w=ifd.width,hh=ifd.height;
        let c=newCanvas(w,hh);c.getContext('2d').putImageData(new ImageData(rgba,w,hh),0,0);
        let ow=w,oh=hh;if(w*hh>maxPx){const s=Math.sqrt(maxPx/(w*hh)),c2=newCanvas(w*s,hh*s);c2.getContext('2d').drawImage(c,0,0,c2.width,c2.height);c=c2;}
        let dpi=null;const xr=ifd.t282&&ifd.t282[0],un=ifd.t296?ifd.t296[0]:2;if(xr)dpi=un===3?xr*2.54:un===2?xr:null;
        const jb=await canvasToBlob(c,'image/jpeg',.93),W=c.width,H=c.height;c.width=c.height=0;
        push({name:total>1?`${base} (p${i+1})`:name,srcName:name,index:i,total,blob:jb,w:W,h:H,...Import._mm(ow,oh,dpi),kind:'tiff',dpi:dpi?Math.round(dpi):null});
        await sleep(0);
      }
      prog(1);return out;
    }
    // jpeg / png / webp / bmp / gif : decode check; keep original bytes for jpeg/png (no recompression)
    let bmp;try{bmp=await createImageBitmap(blob);}catch(e){throw new Error('undecodable');}
    const w=bmp.width,hh=bmp.height,dpi=await Import._dpiOf(blob,kind);let ob=blob;
    if(kind!=='jpeg'&&kind!=='png'){const c=newCanvas(w,hh),x=c.getContext('2d');x.fillStyle='#fff';x.fillRect(0,0,w,hh);x.drawImage(bmp,0,0);ob=await canvasToBlob(c,'image/png');c.width=c.height=0;}
    bmp.close&&bmp.close();
    push({name,srcName:name,index:0,total:1,blob:ob,w,h:hh,...Import._mm(w,hh,dpi),kind:'image',dpi:dpi?Math.round(dpi):null});
    prog(1);return out;
  },

  /* ---- plain import + placement ---- */
  async addFiles(files,{at,frameId,source,smart}={}){
    files=[...files].filter(f=>f&&(Import.isSupported(f)||f.blob));
    if(!files.length){toast(t('imp_none'),'bad');return[];}
    if(smart){Smart.open({files});return[];}
    const bz=Busy.start(t('imp_reading')),keys=[];let bad=0;
    try{
      for(let fi=0;fi<files.length;fi++){
        if(bz.cancelled)break;const f=files[fi],nm=Import._norm(f).name;
        try{
          await Import.decodeFile(f,{signal:bz,onProgress:(p,m)=>bz.set((fi+p)/files.length,`${nm} — ${m||''}`),
            onPage:async p=>{p._pending=Img.add(p.blob,{name:p.name,info:{src:p.srcName,page:p.index,total:p.total,mmW:p.mmW,mmH:p.mmH,dpi:p.dpi}}).then(k=>{keys.push(k);});}
          }).then(async pgs=>{await Promise.all(pgs.map(p=>p._pending));});
        }catch(e){console.warn('import failed',nm,e);bad++;toast(t('imp_unsup',nm),'bad');}
      }
    }finally{bz.done();}
    if(bz.cancelled)toast(t('imp_cancelled'));
    const placed=keys.length?Import.place(keys,{frameId}):0;
    if(keys.length&&!bz.cancelled)toast(t('imp_done',keys.length,placed));
    if(keys.length&&!placed)setTimeout(()=>toast(t('imp_noframes')),1500);
    App.renderAll();return keys;
  },
  /** all empty frames in placement order: current page first, then other pages. Front before back inside a pair. */
  emptyFrames(){
    const order=[S.cur,...S.pages.map((_,i)=>i).filter(i=>i!==S.cur)],res=[];
    for(const pi of order){const L=S.pages[pi].items,first={};L.forEach((it,i)=>{if(it.pair&&first[it.pair]==null)first[it.pair]=i;});
      L.map((it,i)=>({it,pi,k:(it.pair?first[it.pair]:i)*10+(it.side==='b'?1:0)})).filter(o=>!o.it.img).sort((a,b)=>a.k-b.k).forEach(o=>res.push(o));}
    return res;
  },
  /** place image keys: explicit frame first (replaces, pair partner takes the 2nd key), then empty frames. Returns #placed. */
  place(keys,{frameId}={}){
    if(!keys.length)return 0;let targets=[];
    if(frameId){let it=null,pi=-1;S.pages.forEach((p,i)=>p.items.forEach(x=>{if(x.id===frameId){it=x;pi=i;}}));
      if(it){targets.push({it,pi});const pr=keys.length===2&&it.pair?S.pages[pi].items.find(o=>o.pair===it.pair&&o.id!==it.id):null;if(pr)targets.push({it:pr,pi});}}
    Import.emptyFrames().forEach(o=>{if(!targets.some(t0=>t0.it===o.it))targets.push(o);});
    const n=Math.min(keys.length,targets.length);if(!n)return 0;
    hist(t('imp_title'));for(let i=0;i<n;i++)Act.assign(targets[i].it,keys[i]);
    const last=targets[n-1];if(last.pi!==S.cur&&!frameId){S.cur=last.pi;}
    S.sel=new Set([targets[0].it.id]);App.renderAll();return n;
  },
  /* ---- drag & drop ---- */
  async _walk(entry,out){
    if(entry.isFile){try{out.push(await new Promise((res,rej)=>entry.file(res,rej)));}catch(e){}}
    else if(entry.isDirectory){const r=entry.createReader();let batch;do{batch=await new Promise((res,rej)=>r.readEntries(res,rej));for(const e of batch)await Import._walk(e,out);}while(batch.length);}
  },
  async handleDrop(ev,frameId,at){
    const dt=ev.dataTransfer;if(!dt)return;const types=[...dt.types];
    if(types.includes('application/x-idp-img')){
      let keys=[];try{keys=JSON.parse(dt.getData('application/x-idp-img'));}catch(e){}
      keys=keys.filter(k=>S.imgs[k]);const n=Import.place(keys,{frameId});if(!n&&keys.length)toast(t('imp_noframes'));return;}
    if(types.includes('application/x-idp-files')){
      let ids=[];try{ids=JSON.parse(dt.getData('application/x-idp-files'));}catch(e){}
      const files=await Files.resolve(ids);return Import.addFiles(files,{frameId,at,smart:ev.shiftKey,source:'browser'});}
    // OS files / folders: entries must be captured synchronously
    const ents=[...(dt.items||[])].filter(i=>i.kind==='file').map(i=>i.webkitGetAsEntry?i.webkitGetAsEntry():null),plain=[...(dt.files||[])];
    const smart=ev.shiftKey;let files=[];
    if(ents.length&&ents.every(Boolean)&&ents.some(e=>e.isDirectory)){const bz=Busy.start(t('imp_folderscan'),{cancel:false});try{for(const e of ents)await Import._walk(e,files);}finally{bz.done();}}
    else files=plain;
    files=files.filter(f=>Import.isSupported(f)).sort((a,b)=>Files.collator.compare(a.name,b.name));
    return Import.addFiles(files,{frameId,at,smart,source:'drop'});
  },
  /* ---- pickers ---- */
  pickFor(itemId){
    const inp=$('#fileIn');inp.accept=Import.ACCEPT;inp.multiple=true;inp.value='';
    inp.onchange=()=>{const fs=[...inp.files];inp.value='';if(fs.length)Import.addFiles(fs,{frameId:itemId});};inp.click();
  },
  pickFiles(smart){const inp=$('#fileIn');inp.accept=Import.ACCEPT;inp.multiple=true;inp.value='';inp.onchange=()=>{const fs=[...inp.files];inp.value='';if(fs.length)Import.addFiles(fs,{smart});};inp.click();},
  async pickFolder(smart){
    let files=[];
    try{
      if(window.showDirectoryPicker){const dir=await window.showDirectoryPicker({mode:'read'}),bz=Busy.start(t('imp_folderscan'),{cancel:false});
        try{const walk=async d=>{for await(const[n,hd]of d.entries()){if(n.startsWith('.'))continue;if(hd.kind==='directory')await walk(hd);else if(Import.EXT_RE.test(n))files.push(await hd.getFile());}};await walk(dir);}finally{bz.done();}}
      else{files=await new Promise(res=>{const i=h('input',{type:'file',webkitdirectory:true,multiple:true});i.onchange=()=>res([...i.files]);i.addEventListener('cancel',()=>res([]));i.click();});}
    }catch(e){if(e&&e.name!=='AbortError')console.warn(e);return;}
    files=files.filter(f=>Import.isSupported(f)).sort((a,b)=>Files.collator.compare(a.webkitRelativePath||a.name,b.webkitRelativePath||b.name));
    if(files.length)Import.addFiles(files,{smart});else toast(t('imp_none'),'bad');
  },
  async pasteClipboard(){
    try{
      const items=await navigator.clipboard.read(),files=[];let n=0;
      for(const it of items){const ty=it.types.find(x=>/^image\//.test(x));if(ty){const b=await it.getType(ty);files.push(new File([b],`clipboard-${++n}.${ty.split('/')[1].replace('jpeg','jpg')}`,{type:ty}));}}
      if(!files.length)return toast(t('imp_clipEmpty'),'bad');Import.addFiles(files,{source:'clipboard'});
    }catch(e){toast(t('imp_noclip'),'bad');}
  },
  async scanner(){
    if(!(window.fsApi&&window.fsApi.scan))return toast(t('imp_noscan'),'bad');
    const bz=Busy.start(t('imp_scanning'),{cancel:false});let r;
    try{r=await window.fsApi.scan();}catch(e){r={ok:false,error:String(e&&e.message||e)};}finally{bz.done();}
    if(!r||!r.ok)return toast(t('imp_scanerr',(r&&r.error)||'?'),'bad');
    const files=(r.files||[]).map(f=>{const bin=atob(f.base64),a=new Uint8Array(bin.length);for(let i=0;i<bin.length;i++)a[i]=bin.charCodeAt(i);return new File([a],f.name||'scan.png',{type:f.mime||'image/png'});});
    if(files.length)Import.addFiles(files,{source:'scanner'});
  },
  openDialog(){
    let box;const big=(icn,lb,desc,fn,dis)=>h('button',{class:'btn',style:{width:'100%',height:'auto',padding:'12px 14px',justifyContent:'flex-start',textAlign:'start',marginBottom:'8px',whiteSpace:'normal'},disabled:dis,onclick:()=>{box.close(1);fn();}},h('span',{html:ic(icn,22)}),h('span',{style:{display:'flex',flexDirection:'column',gap:'2px'}},h('b',{},lb),h('span',{class:'muted small'},desc)));
    const body=h('div',{},big('import',t('imp_files'),t('imp_filesd'),()=>Import.pickFiles()),big('folder',t('imp_folder'),t('imp_folderd'),()=>Import.pickFolder()),big('paste',t('imp_clip'),t('imp_clipd'),()=>Import.pasteClipboard()),
      big('scan',t('imp_scan'),t('imp_scand'),()=>Import.scanner(),!(window.fsApi&&window.fsApi.scan)),big('magic',t('imp_smart'),t('imp_smartd'),()=>Smart.open()),h('div',{class:'muted small'},t('imp_formats')));
    return modal({title:t('imp_title'),body,buttons:[{label:t('close'),value:null}],ready:b=>{box=b;}});
  }
};
