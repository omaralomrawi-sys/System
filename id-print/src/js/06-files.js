/* ---------- Files tab: computer file browser (thumbnails) + "Loaded images" tray ----------
   File System Access API in browsers, window.fsApi (Electron preload) on the desktop. Only the folder handle is
   remembered (IndexedDB 'lastDir'); no image data is ever persisted or sent anywhere. */
I18N({
 fb_title:['تصفّح ملفات الحاسبة','Browse this computer'],fb_desc:['افتح مجلد المستمسكات لتظهر الصور وملفات PDF كمصغّرات، ثم اسحبها إلى الصفحة.','Open the documents folder to see images and PDFs as thumbnails, then drag them onto the page.'],
 fb_open:['فتح مجلد','Open folder'],fb_last:['آخر مجلد','Last folder'],fb_files:['اختيار ملفات','Choose files'],fb_up:['مجلد أعلى','Up'],fb_refresh:['تحديث','Refresh'],
 fb_desktop:['سطح المكتب','Desktop'],fb_downloads:['التنزيلات','Downloads'],fb_documents:['المستندات','Documents'],fb_pictures:['الصور','Pictures'],fb_home:['الرئيسي','Home'],
 fb_empty:['لا توجد صور أو ملفات PDF هنا.','No images or PDFs here.'],fb_err:['تعذّر فتح المجلد','Could not open the folder'],fb_nofsa:['متصفحك لا يدعم الوصول المباشر للمجلدات؛ سيُستخدم اختيار المجلد العادي.','Your browser has no direct folder access; the standard folder picker will be used.'],
 fb_addsel:['إضافة المحدد','Add selected'],fb_smartsel:['استيراد ذكي للمحدد','Smart import selected'],fb_filter:['تصفية الملفات…','Filter files…'],fb_dropz:['أو اسحب ملفات / مجلدات هنا','or drop files / folders here'],
 tray_title:['الصور المحمّلة','Loaded images'],tray_empty:['لا توجد صور محمّلة بعد. الصور المستوردة تظهر هنا ويمكن سحبها إلى الإطارات.','No loaded images yet. Imported images appear here; drag them onto frames.'],
 tray_remove:['إزالة من الذاكرة','Remove from memory'],tray_used:['مستخدمة في صفحة','In use on the page'],tray_inuse:['الصورة مستخدمة في إطار — أفرغ الإطار أولًا','Image is used in a frame — empty the frame first'],tray_clean:['إزالة غير المستخدمة','Remove unused'],
 tray_hint:['انقر مرتين لوضعها في أول إطار فارغ','Double-click to place in the first empty frame']
});
const Files={
  collator:new Intl.Collator(undefined,{numeric:true,sensitivity:'base'}),
  S:{root:null,stack:[],items:{dirs:[],files:[]},entries:new Map(),sel:new Set(),last:null,q:'',lastHandle:null,places:null,traySel:new Set(),tray:null,traySig:''},
  FSA:!!window.showDirectoryPicker,
  get DESK(){return !!window.fsApi;},
  mimeOf(n){const e=(n.split('.').pop()||'').toLowerCase();return e==='pdf'?'application/pdf':e==='tif'||e==='tiff'?'image/tiff':'image/'+e.replace('jpg','jpeg');},
  forget(){const s=Files.S;s.root=null;s.stack=[];s.items={dirs:[],files:[]};s.entries.clear();s.sel.clear();s.last=null;s.q='';s.traySel.clear();s.tray=null;s.traySig='';Import.releasePdfs();},
  async resolve(ids){const out=[];for(const id of ids){const e=Files.S.entries.get(id);if(e)try{out.push(await e.getFile());}catch(err){}}return out;},
  /* ---- listing ---- */
  async list(node){
    const dirs=[],files=[],F=Import.EXT_RE;
    if(node.kind==='node'){const r=await window.fsApi.list(node.path);
      r.dirs.forEach(d=>dirs.push({name:d.name,node:{kind:'node',path:d.path,name:d.name}}));
      r.files.forEach(f=>files.push({name:f.name,getFile:async()=>new File([await window.fsApi.read(f.path)],f.name,{type:Files.mimeOf(f.name)})}));}
    else if(node.kind==='fs'){for await(const[name,hd]of node.handle.entries()){if(name.startsWith('.'))continue;
      if(hd.kind==='directory')dirs.push({name,node:{kind:'fs',handle:hd,name}});else if(F.test(name))files.push({name,getFile:()=>hd.getFile()});}}
    else{node.dirs.forEach((n,name)=>dirs.push({name,node:n}));node.files.forEach(f=>{if(F.test(f.name))files.push({name:f.name,getFile:async()=>f});});}
    dirs.sort((a,b)=>Files.collator.compare(a.name,b.name));files.sort((a,b)=>Files.collator.compare(a.name,b.name));return{dirs,files};
  },
  async load(){
    const s=Files.S;try{s.items=await Files.list(s.stack[s.stack.length-1]);}catch(e){console.warn(e);s.items={dirs:[],files:[]};toast(t('fb_err'),'bad');}
    s.entries.clear();s.sel.clear();s.last=null;s.items.files.forEach(f=>{f.id=uid();s.entries.set(f.id,f);});Panels.showTop();
  },
  async openNode(p){const ch=await window.fsApi.chain(p);const s=Files.S;s.stack=ch.map(c=>({kind:'node',path:c.path,name:c.name}));s.root=s.stack[0];s.q='';await Files.load();},
  async openHandle(hd){const s=Files.S;s.root={kind:'fs',handle:hd,name:hd.name};s.stack=[s.root];s.q='';await Files.load();},
  async pick(startIn){
    const s=Files.S;
    if(!Files.FSA){const i=h('input',{type:'file',webkitdirectory:true,multiple:true});i.onchange=()=>{const fs=[...i.files];if(!fs.length)return;
      const root={kind:'virt',name:fs[0].webkitRelativePath.split('/')[0],dirs:new Map(),files:[]};
      fs.forEach(f=>{const parts=f.webkitRelativePath.split('/').slice(1);let n=root;parts.slice(0,-1).forEach(p=>{if(!n.dirs.has(p))n.dirs.set(p,{kind:'virt',name:p,dirs:new Map(),files:[]});n=n.dirs.get(p);});n.files.push(f);});
      s.root=root;s.stack=[root];s.q='';Files.load();};i.click();return;}
    try{const o={mode:'read'};if(startIn)o.startIn=startIn;else o.id='idprint';const hd=await window.showDirectoryPicker(o);s.lastHandle=hd;if(typeof IDB!=='undefined')IDB.set('lastDir',hd);await Files.openHandle(hd);}
    catch(e){if(e&&e.name!=='AbortError'){console.warn(e);toast(t('fb_err'),'bad');}}
  },
  async openLast(){const hd=Files.S.lastHandle;try{if(hd&&(await hd.requestPermission({mode:'read'}))==='granted')return Files.openHandle(hd);}catch(e){}return Files.pick();},
  /* ---- thumbnails (lazy, 3 at a time) ---- */
  _q:[],_busy:0,
  _io:null,
  io(){if(!Files._io)Files._io=new IntersectionObserver(es=>es.forEach(en=>{if(!en.isIntersecting)return;Files._io.unobserve(en.target);const f=Files.S.entries.get(en.target.dataset.fid);if(!f)return;
    if(f.th)Files.setTile(en.target,f.th);else{Files._q.push([f,en.target]);Files.pump();}}),{root:$('#topBody'),rootMargin:'200px'});return Files._io;},
  setTile(el,src){const im=el.querySelector('.im');if(im&&src&&el.isConnected)im.innerHTML=`<img src="${src}" alt="">`;},
  pump(){while(Files._busy<3&&Files._q.length){const[f,el]=Files._q.shift();Files._busy++;
    (async()=>{try{if(!f.th)f.th=await Files.thumb(await f.getFile());Files.setTile(el,f.th);}catch(e){f.th=f.th||null;}finally{Files._busy--;Files.pump();}})();}},
  async thumb(file){
    const kind=await Import.sniff(file,file.name);
    if(kind==='pdf')return Import.pdfThumb(file,0,240,{keep:false});
    let bmp;
    if(kind==='tiff'){const buf=new Uint8Array(await file.arrayBuffer()),ifds=UTIF.decode(buf);UTIF.decodeImage(buf,ifds[0]);const w=ifds[0].width,hh=ifds[0].height;
      const c=newCanvas(w,hh);c.getContext('2d').putImageData(new ImageData(new Uint8ClampedArray(UTIF.toRGBA8(ifds[0])),w,hh),0,0);bmp=c;}
    else bmp=await createImageBitmap(file);
    const w=bmp.width,hh=bmp.height,s=Math.min(1,240/Math.max(w,hh)),c=newCanvas(w*s,hh*s);c.getContext('2d').drawImage(bmp,0,0,c.width,c.height);
    bmp.close&&bmp.close();const u=c.toDataURL('image/jpeg',.72);c.width=c.height=0;return u;
  },
  /* ---- rendering ---- */
  async render(el){
    const s=Files.S;
    if(Files.FSA&&!s.lastHandle&&typeof IDB!=='undefined'&&!s._lh){s._lh=true;IDB.get('lastDir').then(hd=>{if(hd){s.lastHandle=hd;if(Panels.ui.tabTop==='files'&&!s.root)Panels.showTop();}});}
    if(Files.DESK&&!s.places){s.places=[];window.fsApi.places().then(p=>{s.places=p;if(Panels.ui.tabTop==='files'&&!s.root)Panels.showTop();}).catch(()=>{});}
    const chip=(icn,lb,fn)=>h('button',{class:'btn sm',onclick:fn},h('span',{html:ic(icn,14)}),lb);
    const top=h('div',{class:'sec'});
    if(!s.root){
      const dz=h('div',{class:'dz'},h('span',{html:ic('folder',30)}),h('div',{style:{fontWeight:600,margin:'4px 0'}},t('fb_title')),h('div',{class:'small',style:{marginBottom:'10px'}},t('fb_desc')),h('button',{class:'btn primary',style:{margin:'0 auto'},onclick:()=>Files.pick()},h('span',{html:ic('folder')}),t('fb_open')),h('div',{class:'small',style:{marginTop:'8px'}},t('fb_dropz')));
      top.append(dz);
    }
    const chips=h('div',{class:'btnrow',style:{marginTop:'8px'}});
    if(Files.DESK)(s.places||[]).forEach(p=>chips.append(chip(p.drive?'layout':'folder',p.key?t('fb_'+p.key):p.name,()=>Files.openNode(p.path))));
    else if(Files.FSA){['desktop','downloads','documents','pictures'].forEach(k=>chips.append(chip('folder',t('fb_'+k),()=>Files.pick(k))));if(s.lastHandle)chips.append(chip('refresh',t('fb_last')+': '+s.lastHandle.name,()=>Files.openLast()));}
    else top.append(h('div',{class:'muted small'},t('fb_nofsa')));
    chips.append(chip('import',t('fb_files'),()=>Import.pickFiles()));if(s.root)chips.prepend(chip('folder',t('fb_open'),()=>Files.pick()));
    top.append(chips);el.append(top);
    if(s.root){
      const cr=h('div',{class:'crumbs'}),skip=Math.max(0,s.stack.length-3);
      if(s.stack.length>1)cr.append(h('button',{title:t('fb_up'),onclick:()=>{s.stack.pop();s.q='';Files.load();}},h('span',{html:ic('up',13)})));
      if(skip)cr.append(h('button',{onclick:()=>{s.stack=s.stack.slice(0,skip);Files.load();}},'…'),'›');
      s.stack.forEach((n,i)=>{if(i<skip)return;const last=i===s.stack.length-1;cr.append(last?h('b',{},n.name):h('button',{onclick:()=>{s.stack=s.stack.slice(0,i+1);s.q='';Files.load();}},n.name));if(!last)cr.append('›');});
      cr.append(h('button',{class:'ib',style:{marginInlineStart:'auto',width:'24px',height:'24px'},title:t('fb_refresh'),onclick:()=>{s.items.files.forEach(f=>delete f.th);Files.load();}},h('span',{html:ic('refresh',14)})));
      el.append(cr);
      el.append(h('div',{class:'search'},h('span',{html:ic('search')}),h('input',{class:'in',placeholder:t('fb_filter'),value:s.q,oninput:e=>{s.q=e.target.value;grid();}})));
      const g=h('div',{class:'thumbs'});el.append(g);
      const bar=h('div',{class:'btnrow',style:{marginTop:'8px'}},
        h('button',{class:'btn sm',onclick:async()=>{const fs=await Files.resolve([...s.sel]);if(fs.length)Import.addFiles(fs,{frameId:Files.targetFrame()});}},t('fb_addsel')),
        h('button',{class:'btn sm',onclick:async()=>{const fs=await Files.resolve([...s.sel]);if(fs.length)Import.addFiles(fs,{smart:true});}},h('span',{html:ic('magic',14)}),t('fb_smartsel')));
      el.append(bar);
      const grid=()=>{
        g.innerHTML='';const q=s.q.toLowerCase(),dirs=s.items.dirs.filter(d=>d.name.toLowerCase().includes(q)),files=s.items.files.filter(f=>f.name.toLowerCase().includes(q));
        s.shown=files;
        dirs.forEach(d=>g.append(h('div',{class:'tile dir',onclick:()=>{s.stack.push(d.node);s.q='';Files.load();}},h('div',{class:'im',html:ic('folder',34)}),h('div',{class:'nm',title:d.name},d.name))));
        files.forEach(f=>{
          const ty=/\.pdf$/i.test(f.name)?'PDF':/\.tiff?$/i.test(f.name)?'TIFF':'';
          const tl=h('div',{class:'tile'+(s.sel.has(f.id)?' sel':''),draggable:'true','data-fid':f.id,
            onclick:ev=>Files.clickFile(ev,f,tl),ondblclick:async()=>{const fl=await f.getFile();Import.addFiles([fl],{frameId:Files.targetFrame()});},
            ondragstart:ev=>{const ids=s.sel.has(f.id)?[...s.sel]:[f.id];ev.dataTransfer.setData('application/x-idp-files',JSON.stringify(ids));ev.dataTransfer.effectAllowed='copy';}},
            h('div',{class:'im',html:ic('image',28)}),ty?h('span',{class:'ty'},ty):null,h('div',{class:'nm',title:f.name},f.name));
          g.append(tl);Files.io().observe(tl);});
        if(!dirs.length&&!files.length)g.append(h('div',{class:'muted small',style:{gridColumn:'1/-1',textAlign:'center'}},t('fb_empty')));
        paintIcons(g);
      };
      grid();
    }
    el.append(h('hr',{style:{border:0,borderTop:'1px solid var(--line)',margin:'12px 0'}}));
    const tray=h('div',{class:'sec'});el.append(tray);s.tray=tray;s.traySig='';Files.renderTray();
  },
  targetFrame(){const o=selOne();return o&&!o.img?o.id:null;},
  clickFile(ev,f,tl){
    const s=Files.S,list=s.shown||[],idx=list.indexOf(f);
    if(ev.shiftKey&&s.last!=null){const a=Math.min(s.last,idx),b=Math.max(s.last,idx);if(!(ev.ctrlKey||ev.metaKey))s.sel.clear();for(let i=a;i<=b;i++)s.sel.add(list[i].id);}
    else if(ev.ctrlKey||ev.metaKey){s.sel.has(f.id)?s.sel.delete(f.id):s.sel.add(f.id);s.last=idx;}
    else{s.sel.clear();s.sel.add(f.id);s.last=idx;}
    $$('.tile[data-fid]',tl.parentElement).forEach(e=>e.classList.toggle('sel',s.sel.has(e.dataset.fid)));
  },
  /* ---- loaded images tray ---- */
  trayRemove(key){
    if(Img.used().has(key)){toast(t('tray_inuse'),'bad');return;}
    const e=S.imgs[key];if(!e)return;try{URL.revokeObjectURL(e.url);}catch(_){}delete S.imgs[key];Files.S.traySel.delete(key);Files.renderTray();
  },
  renderTray(){
    const s=Files.S,box=s.tray;if(!box||!box.isConnected)return;
    const keys=Object.keys(S.imgs),used=Img.used();s.traySig=keys.join(',');box.innerHTML='';
    const unused=keys.filter(k=>!used.has(k));
    box.append(h('h4',{},t('tray_title')+` (${keys.length})`,unused.length?h('button',{class:'btn sm',style:{marginInlineStart:'auto',textTransform:'none'},onclick:()=>{unused.forEach(k=>Files.trayRemove(k));}},t('tray_clean')):null));
    if(!keys.length){box.append(h('div',{class:'muted small'},t('tray_empty')));return;}
    box.append(h('div',{class:'muted small',style:{marginBottom:'6px'}},t('tray_hint')));
    const g=h('div',{class:'thumbs'});
    keys.forEach(k=>{const e=S.imgs[k];
      const tl=h('div',{class:'tile'+(used.has(k)?' used':'')+(s.traySel.has(k)?' sel':''),draggable:'true','data-key':k,title:e.name+(used.has(k)?' — '+t('tray_used'):''),
        onclick:ev=>{if(ev.target.closest('.rm'))return;if(ev.ctrlKey||ev.metaKey||ev.shiftKey){s.traySel.has(k)?s.traySel.delete(k):s.traySel.add(k);}else{s.traySel.clear();s.traySel.add(k);}$$('.tile[data-key]',g).forEach(x=>x.classList.toggle('sel',s.traySel.has(x.dataset.key)));},
        ondblclick:ev=>{if(ev.target.closest('.rm'))return;Import.place([k],{frameId:Files.targetFrame()});},
        ondragstart:ev=>{const ks=s.traySel.has(k)?[...s.traySel]:[k];ev.dataTransfer.setData('application/x-idp-img',JSON.stringify(ks));ev.dataTransfer.effectAllowed='copy';}},
        h('div',{class:'im'},h('img',{src:e.th,alt:'',draggable:'false'})),h('div',{class:'nm'},e.name),
        h('button',{class:'ib rm',title:t('tray_remove'),style:{position:'absolute',top:'2px',insetInlineStart:'2px',width:'20px',height:'20px',background:'rgba(0,0,0,.55)',color:'#fff'},onclick:()=>Files.trayRemove(k)},h('span',{html:ic('x',12)})));
      g.append(tl);});
    box.append(g);
  },
  /** cheap refresh after state changes: toggles ✓ marks, rebuilds the tray only when the image set changed */
  markUsed(){
    const s=Files.S,box=s.tray;if(!box||!box.isConnected)return;
    if(Object.keys(S.imgs).join(',')!==s.traySig)return Files.renderTray();
    const used=Img.used();$$('.tile[data-key]',box).forEach(x=>x.classList.toggle('used',used.has(x.dataset.key)));
  }
};
