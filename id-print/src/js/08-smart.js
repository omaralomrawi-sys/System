/* ---------- Smart document import: analyse pages, extract/classify documents, review, auto-distribute ---------- */
I18N({
 sm_title:['استيراد المستمسكات الذكي','Smart document import'],sm_pages:['الصفحات','Pages'],sm_none:['لا توجد صفحات. اختر ملفات أو مجلدًا.','No pages yet. Choose files or a folder.'],
 sm_choose:['اختيار ملفات…','Choose files…'],sm_folder:['اختيار مجلد…','Choose folder…'],sm_decoding:['قراءة الملفات…','Reading files…'],sm_analysing:['تحليل الصفحة {0} / {1}…','Analysing page {0} / {1}…'],
 sm_blank:['صفحة فارغة','Blank page'],sm_dup:['مكررة للصفحة #{0}','Duplicate of #{0}'],sm_ignore:['تجاهل','Ignore'],sm_include:['تضمين','Include'],sm_ignoreDup:['تجاهل المكررات تلقائيًا','Auto-ignore duplicates'],sm_ignoreBlank:['استبعاد الصفحات الفارغة تلقائيًا','Auto-exclude blank pages'],
 sm_modes:['وضع الاستيراد','Import mode'],
 sm_m1:['1 · تعرّف وتوزيع تلقائي','1 · Auto recognise & distribute'],sm_m2:['2 · تقسيم يدوي','2 · Manual split'],sm_m3:['3 · كل صفحة = مستمسك واحد','3 · Each page = one document'],sm_m4:['4 · استخراج عدة مستمسكات من الصفحة','4 · Extract several documents per page'],sm_m5:['5 · استيراد الصفحات الأصلية كما هي','5 · Import original pages as-is'],sm_m6:['6 · توزيع على إطارات التخطيط الحالي فقط','6 · Distribute onto current layout frames only'],
 sm_ocr:['تعرّف على النص (OCR محلي، أبطأ)','Text recognition (local OCR, slower)'],sm_original:['الصفحة الأصلية','Original page'],sm_docs:['المستمسكات المستخرجة','Extracted documents'],sm_nodocs:['لم يُعثر على مستمسك. يمكنك إضافة منطقة يدويًا أو استيراد الصفحة كاملة.','No document found. Add a region manually or import the full page.'],
 sm_addRegion:['+ منطقة','+ Region'],sm_fullPage:['الصفحة كاملة (بدون قص)','Full page (no crop)'],sm_reanalyse:['إعادة التحليل','Re-analyse'],sm_analyse:['تحليل الصفحة','Analyse page'],
 sm_type:['النوع','Type'],sm_sideLbl:['الوجه','Side'],sm_sideNone:['— (بدون)','— (none)'],sm_open:['مفتوح','Open'],sm_top3:['أقرب الاحتمالات','Top candidates'],sm_evidence:['الأدلة','Evidence'],sm_score:['درجة الأدلة المحسوبة: {0}','Computed evidence score: {0}'],
 sm_needs:['يحتاج اختيارك','Needs your choice'],sm_reason:['السبب','Reason'],sm_size:['حجم الطباعة','Print size'],sm_measured:['استخدم الحجم المقاس من المسح ({0}×{1} مم)','Use size measured from scan ({0}×{1} mm)'],
 sm_editCorners:['تحرير الزوايا','Edit corners'],sm_beforeAfter:['قبل/بعد','Before / After'],sm_rotate:['تدوير 90°','Rotate 90°'],sm_rot180:['قلب 180°','Flip 180°'],sm_remove:['حذف','Remove'],sm_accept:['اعتماد','Accept'],sm_resetPage:['العودة للصفحة الأصلية','Reset to original page'],
 sm_groups:['المجموعات','Groups'],sm_swap:['تبديل الوجه/الظهر','Swap front/back'],sm_check:['راجع الاقتران','Check pairing'],sm_nogroups:['لا مجموعات بعد.','No groups yet.'],sm_single:['منفرد','Single'],
 sm_approve:['اعتماد وتوزيع الكل','Approve & distribute all'],sm_close:['إغلاق','Close'],sm_summary:['{0} مستمسك مقبول · {1} يحتاج اختيارك · {2} صفحة مستبعدة','{0} accepted · {1} need your choice · {2} pages excluded'],
 sm_confirmUnknown:['{0} مستمسك لم يُحدَّد نوعه. سيُحفظ في قائمة «الصور المحمّلة» دون وضعه في إطار. متابعة؟','{0} document(s) have no chosen type. They will be kept in the Loaded images tray, not placed. Continue?'],
 sm_occupied:['كل الإطارات المناسبة لـ «{0}» مشغولة. ماذا تفعل؟','All matching frames for “{0}” are occupied. What now?'],sm_replace:['استبدال','Replace'],sm_freeSpot:['وضعه في مكان فارغ','Place in free spot'],sm_skip:['تخطّي','Skip'],sm_remember:['تطبيق على الباقي','Apply to the rest'],
 sm_shrink:['الصفحة الأصلية أكبر من منطقة الطباعة. وضعها بحجمها الحقيقي (قد تتجاوز الهامش) أم تصغيرها لتلائم؟','The original page is larger than the printable area. Keep real size (may exceed margins) or shrink to fit?'],sm_keepReal:['بالحجم الحقيقي','Real size'],sm_fitPrintable:['تصغير ليلائم','Shrink to fit'],
 sm_done:['تم توزيع {0} مستمسك ({1} في الصور المحمّلة)','Distributed {0} document(s) ({1} left in the tray)'],sm_label:['{0} – {1}','{0} – {2}'],sm_nothing:['لا توجد مستمسكات مقبولة','Nothing accepted to place'],sm_noVision:['وحدة التعرّف غير متاحة','Recognition module unavailable'],
 sm_dist:['توزيع المستمسكات','Smart distribution'],sm_distNone:['لا توجد صور غير موزعة','No unplaced images'],sm_reclassTitle:['إعادة التصنيف','Re-classify'],sm_applyReal:['تطبيق الحجم الحقيقي','Apply real size'],sm_selectOne:['اختر إطارًا يحتوي صورة','Select a frame that has an image'],sm_noResult:['لم يتمكن التعرّف من اقتراح نوع. اختر يدويًا:','Recognition could not suggest a type. Choose manually:'],
 sm_assumedSize:['حجم من دقة الملف/افتراضي: عدّله','Size from file DPI / assumed: adjust it'],sm_pagenum:['#{0}','#{0}'],sm_working:['جارٍ المعالجة…','Working…'],sm_edited:['مُعدَّل يدويًا','Edited manually'],sm_loadMore:['إضافة ملفات…','Add files…'],
 f_:['—','—'],side_f:['الوجه','Front'],side_b:['الظهر','Back']});

const Smart={
  st:null,
  /* ---------- tiny image helpers ---------- */
  async _bmp(b){return createImageBitmap(b);},
  _gray(bmp,w,hh){const c=newCanvas(w,hh),x=c.getContext('2d',{willReadFrequently:true});x.drawImage(bmp,0,0,w,hh);const d=x.getImageData(0,0,w,hh).data,g=new Float32Array(w*hh);for(let i=0;i<g.length;i++)g[i]=.299*d[i*4]+.587*d[i*4+1]+.114*d[i*4+2];return g;},
  /** local perceptual hash: 16x16 horizontal+vertical gradient bits (512 bits) + 4x4 colour signature + blank score */
  hashOf(bmp){const g=this._gray(bmp,17,17);let bits='';for(let y=0;y<16;y++)for(let x=0;x<16;x++){bits+=g[y*17+x]>g[y*17+x+1]?'1':'0';bits+=g[y*17+x]>g[(y+1)*17+x]?'1':'0';}
    const c=newCanvas(4,4),cx=c.getContext('2d',{willReadFrequently:true});cx.drawImage(bmp,0,0,4,4);const d=cx.getImageData(0,0,4,4).data,col=[];for(let i=0;i<16;i++)col.push(d[i*4],d[i*4+1],d[i*4+2]);
    const s=this._gray(bmp,48,48);let m=0;s.forEach(v=>m+=v);m/=s.length;let v=0;s.forEach(q=>v+=(q-m)*(q-m));return{hash:bits,col,small:Uint8Array.from(s,q=>Math.round(q)),std:Math.sqrt(v/s.length),mean:m};},
  ham(a,b){let n=0;for(let i=0;i<a.length;i++)if(a[i]!==b[i])n++;return n;},
  colDist(a,b){let s=0;for(let i=0;i<a.length;i++)s+=Math.abs(a[i]-b[i]);return s/a.length;},
  isDup(a,b){if(a.blank||b.blank||this.ham(a.hash,b.hash)>10||this.colDist(a.col,b.col)>=4)return false;let n=0;for(let i=0;i<a.small.length;i++)if(Math.abs(a.small[i]-b.small[i])>40)n++;return n/a.small.length<.003;},
  thumbOf(bmp,max=150){const s=Math.min(1,max/Math.max(bmp.width,bmp.height)),c=newCanvas(bmp.width*s,bmp.height*s);c.getContext('2d').drawImage(bmp,0,0,c.width,c.height);return c.toDataURL('image/jpeg',.7);},
  cvsURL(c,max=360){const s=Math.min(1,max/Math.max(c.width,c.height)),o=newCanvas(c.width*s,c.height*s);o.getContext('2d').drawImage(c,0,0,o.width,o.height);return o.toDataURL('image/jpeg',.8);},
  toCanvas(src){if(src instanceof HTMLCanvasElement)return src;const c=newCanvas(src.width,src.height);c.getContext('2d').drawImage(src,0,0);return c;},
  rotCanvas(c,deg){const q=((deg%360)+360)%360,sw=q%180!==0,o=newCanvas(sw?c.height:c.width,sw?c.width:c.height),x=o.getContext('2d');x.translate(o.width/2,o.height/2);x.rotate(q*Math.PI/180);x.drawImage(c,-c.width/2,-c.height/2);return o;},
  hasVision(){return typeof Vision!=='undefined'&&Vision&&typeof Vision.analyzePage==='function';},
  normSide(s){return s==='front'||s==='f'?'f':s==='back'||s==='b'?'b':null;},
  /* ---------- decoding ---------- */
  async decode(file,opts){
    if(typeof Import!=='undefined'&&Import.decodeFile)return Import.decodeFile(file,opts);
    const blob=file.blob||file;if(!/^image\//.test(blob.type))throw new Error('decoder unavailable');
    const b=await createImageBitmap(blob);return[{name:file.name,srcName:file.name,index:0,total:1,blob,w:b.width,h:b.height,mmW:null,mmH:null,kind:'image',dpi:null}];
  },
  async addFiles(files){
    const st=this.st,busy=Busy.start(t('sm_decoding'));let n=0;const sig={cancelled:false};busy.onCancel=()=>sig.cancelled=true;
    try{
      for(const f of files){
        if(sig.cancelled)break;
        let pages;try{pages=await this.decode(f,{onProgress:(p,m)=>busy.set(p,m),signal:sig,pdfDpi:300});}catch(e){console.warn('decode failed',f.name,e);toast(f.name+': '+(e.message||e),'bad');continue;}
        for(const p of pages){
          if(sig.cancelled)break;const bmp=await this._bmp(p.blob),hh=this.hashOf(bmp);
          const it={id:uid(),name:p.name||p.srcName,srcName:p.srcName||f.name,page:p.index,total:p.total,blob:p.blob,w:p.w||bmp.width,h:p.h||bmp.height,mmW:p.mmW,mmH:p.mmH,dpi:p.dpi,kind:p.kind,thumb:this.thumbOf(bmp),hash:hh.hash,col:hh.col,small:hh.small,blank:hh.std<5,ignored:false,dupOf:null,docs:null,docMode:null,srcKey:null,error:null};
          bmp.close&&bmp.close();
          st.items.push(it);n++;busy.set(null,t('sm_decoding')+' '+n);
        }
      }
    }finally{busy.done();}
    this.markDupBlank();if(!st.sel&&st.items.length)st.sel=st.items[0].id;this.refresh();
  },
  markDupBlank(){
    const st=this.st;st.items.forEach((it,i)=>{it.dupOf=null;for(let j=0;j<i;j++){if(this.isDup(it,st.items[j])){it.dupOf=j+1;break;}}
      if(it.autoState===undefined){if(it.blank&&st.autoBlank)it.ignored=true;if(it.dupOf&&st.autoDup)it.ignored=true;it.autoState=1;}});
  },
  /* ---------- analysis ---------- */
  effMode(){const m=this.st.mode;return m;},
  async analyse(it,{force=false}={}){
    const st=this.st,m=st.mode;if(it.docs&&it.docMode===m&&!force)return it.docs;
    it.error=null;const bmp=await this._bmp(it.blob);let docs=[];
    const mm=it.mmW&&it.mmH?{w:it.mmW,h:it.mmH}:null;
    try{
      if(m==='2'||m==='5'){docs=[];if(m==='5')docs=[this.fullDoc(it,bmp)];}
      else if(m==='3'){docs=[this.fullDoc(it,bmp)];if(this.hasVision()){try{const r=await Vision.analyzePage(bmp,{ocr:st.ocr,maxDocs:1,pagePhysicalMm:mm});this.applyPageInfo(it,r);if(r.docs&&r.docs[0]){const c=r.docs[0].classification;docs[0].top=c?c.top:[];docs[0].decided=c&&c.decided;docs[0].reason=c&&c.reason;this.initType(docs[0],true);}}catch(e){console.warn(e);}}}
      else{
        if(!this.hasVision()){docs=[this.fullDoc(it,bmp)];it.error=t('sm_noVision');}
        else{const r=await Vision.analyzePage(bmp,{ocr:st.ocr,maxDocs:8,pagePhysicalMm:mm});this.applyPageInfo(it,r);
          docs=(r.docs||[]).map(d=>this.fromVision(it,d));
          docs.sort((a,b)=>{const ay=Math.min(...a.quad.map(p=>p[1])),by=Math.min(...b.quad.map(p=>p[1])),h0=it.h*.15;return Math.abs(ay-by)>h0?ay-by:Math.min(...a.quad.map(p=>p[0]))-Math.min(...b.quad.map(p=>p[0]));});
          it.warnings=r.warnings||[];}
      }
    }catch(e){console.error('analyse failed',e);it.error=String(e.message||e);if(!docs.length)docs=[this.fullDoc(it,bmp)];}
    bmp.close&&bmp.close();it.docs=docs;it.docMode=m;return docs;
  },
  applyPageInfo(it,r){if(r&&r.page&&r.page.blank&&!it.blank){it.blank=true;if(this.st.autoBlank)it.ignored=true;}},
  fullDoc(it,bmp){
    const c=newCanvas(bmp.width,bmp.height);c.getContext('2d').drawImage(bmp,0,0);
    const d={id:uid(),srcId:it.id,quad:[[0,0],[bmp.width,0],[bmp.width,bmp.height],[0,bmp.height]],canvas:c,full:true,top:[],decided:false,reason:'',accept:true,typeId:'unknown',side:null,evidence:[],useMeasured:false,sizeMm:this.pageMm(it),edited:false};
    d.needsChoice=true;d.url=this.cvsURL(c);return d;
  },
  pageMm(it){if(it.mmW&&it.mmH)return{w:it.mmW,h:it.mmH,src:'pdf'};const dpi=it.dpi||300;return{w:r1(it.w/dpi*25.4),h:r1(it.h/dpi*25.4),src:it.dpi?'dpi':'assumed'};},
  fromVision(it,v){
    const c=this.toCanvas(v.canvas),cl=v.classification||{top:[],decided:false};
    const d={id:uid(),srcId:it.id,quad:v.quad,canvas:c,full:false,top:cl.top||[],decided:!!cl.decided,reason:cl.reason||'',accept:true,typeId:'unknown',side:null,evidence:[],useMeasured:false,sizeMm:v.sizeMm||null,sizeFromScan:!!v.sizeMm,edited:false,features:v.features,dhash:v.dhash};
    this.initType(d,true);d.url=this.cvsURL(c);return d;
  },
  /** type/side from classification: only when Vision says decided; never guess silently */
  initType(d,fromAuto){
    const top=d.top&&d.top[0];
    if(fromAuto&&d.decided&&top&&top.typeId&&top.typeId!=='unknown'){this.setType(d,top.typeId,top.side);d.evidence=top.evidence||[];d.needsChoice=false;}
    else{d.typeId='unknown';d.side=null;d.needsChoice=true;d.evidence=top?top.evidence||[]:[];}
  },
  setType(d,typeId,side){
    let s=this.normSide(side);if(side==='open'&&typeId==='passport_e'&&Lib.get('passport_open'))typeId='passport_open';
    d.typeId=typeId;const lib=Lib.get(typeId);
    d.side=lib&&lib.faces>1?(s||d.side||null):null;d.needsChoice=!typeId||typeId==='unknown';
  },
  /** physical frame size for a doc (never invented: library > measured > pixel/dpi) */
  sizeFor(d,it){
    const lib=d.typeId&&d.typeId!=='unknown'&&Lib.get(d.typeId);let w,h,src;
    if(d.useMeasured&&d.sizeMm){w=d.sizeMm.w;h=d.sizeMm.h;src='measured';}
    else if(lib){w=lib.w;h=lib.h;src=lib.status;}
    else if(d.sizeMm){w=d.sizeMm.w;h=d.sizeMm.h;src='measured';}
    else{const pm=this.pageMm(it),k=d.canvas.width/it.w;w=r1(pm.w*(d.full?1:k));h=r1(pm.h*(d.full?1:d.canvas.height/it.h));src='assumed';}
    const land=d.canvas.width>=d.canvas.height,a=Math.max(w,h),b=Math.min(w,h);
    return land?{w:a,h:b,src}:{w:b,h:a,src};
  },
  /* ---------- pairing / grouping ---------- */
  acceptedDocs(){const st=this.st,out=[];st.items.forEach((it,i)=>{if(it.ignored||!it.docs)return;it.docs.forEach(d=>{if(d.accept)out.push({d,it,order:out.length});});});return out;},
  groups(){
    const L=this.acceptedDocs(),used=new Set(),out=[];const byType={};
    L.forEach(e=>{if(e.d.typeId&&e.d.typeId!=='unknown')(byType[e.d.typeId]=byType[e.d.typeId]||[]).push(e);});
    L.forEach((e,i)=>{
      if(used.has(e)||!e.d.typeId||e.d.typeId==='unknown')return;
      const lib=Lib.get(e.d.typeId);
      if(lib&&lib.faces>1&&e.d.side){
        const opp=e.d.side==='f'?'b':'f',same=byType[e.d.typeId],fronts=same.filter(x=>x.d.side==='f').length,backs=same.filter(x=>x.d.side==='b').length;
        // candidate partner: the next/previous accepted doc in source order or on the same page, same type, opposite side
        const nb=[L[i+1],L[i-1]].filter(Boolean),cand=nb.concat(L.filter(x=>x.it===e.it&&x!==e)).find(x=>!used.has(x)&&x.d.typeId===e.d.typeId&&x.d.side===opp);
        if(cand){used.add(e);used.add(cand);const ambiguous=!(fronts===1&&backs===1);const f=e.d.side==='f'?e:cand,b=e.d.side==='f'?cand:e;out.push({typeId:e.d.typeId,items:[f,b],pair:true,check:ambiguous});return;}
      }
      used.add(e);out.push({typeId:e.d.typeId,items:[e],pair:false,check:false});
    });
    L.forEach(e=>{if(!used.has(e)&&(!e.d.typeId||e.d.typeId==='unknown'))out.push({typeId:'unknown',items:[e],pair:false,check:false});});
    return out;
  },
  /* ---------- placement ---------- */
  frameFits(f,d,it){return true;},
  emptyMatch(typeId,side,pair,pg,sz){
    const items=pg.items,sameSize=f=>{const lib=Lib.get(typeId);return lib&&Math.abs(Math.max(f.w,f.h)-Math.max(lib.w,lib.h))<.6&&Math.abs(Math.min(f.w,f.h)-Math.min(lib.w,lib.h))<.6;};
    const typeOK=f=>f.typeId?f.typeId===typeId:sameSize(f);
    if(pair){for(const f of items){if(f.img||!typeOK(f)||f.side!=='f')continue;const p=f.pair&&items.find(o=>o.pair===f.pair&&o.id!==f.id);if(p&&!p.img&&p.side==='b')return{f,b:p};}return null;}
    for(const f of items){if(f.img||!typeOK(f))continue;if(side&&f.side&&f.side!==side)continue;if(side&&!f.side&&Lib.get(typeId)&&Lib.get(typeId).faces>1&&false)continue;return{f};}
    return null;
  },
  occupiedMatch(typeId,side,pair,pg){return pg.items.some(f=>f.img&&(f.typeId===typeId)&&(!side||!f.side||f.side===side));},
  async ask(msg,remember){
    let chk;const r=await modal({title:t('sm_dist'),body:h('div',{class:'form'},h('p',{style:{margin:0}},msg),chk=h('label',{class:'chk'},h('input',{type:'checkbox'}),t('sm_remember'))),buttons:[{label:t('sm_skip'),value:'skip'},{label:t('sm_freeSpot'),value:'free'},{label:t('sm_replace'),value:'replace',kind:'danger'}],noBackdropClose:true});
    return{a:r||'skip',all:!!$('input',chk).checked};
  },
  async srcKey(it){if(!it.srcKey){it.srcKey=await Img.add(it.blob,{name:it.name,info:{src:it.srcName,page:it.page,original:true}});}return it.srcKey;},
  async docKey(e){
    const {d,it}=e;const sk=await this.srcKey(it);
    if(d.full&&!d.edited&&d.rot===undefined)return{key:sk,orig:null};
    const k=await Img.add(d.canvas,{name:(it.srcName||it.name)+(it.total>1?` p${it.page+1}`:''),origKey:sk,info:{typeId:d.typeId,side:d.side,quad:d.quad,srcName:it.srcName,page:it.page}});
    return{key:k,orig:sk};
  },
  async place(opts={}){
    const st=this.st,mode=st.mode,groups=this.groups();
    const sel=groups.filter(g=>g.items.some(e=>true));
    if(!sel.length){toast(t('sm_nothing'),'bad');return false;}
    const unknown=sel.filter(g=>g.typeId==='unknown'||g.items.some(e=>e.d.needsChoice));
    const typed=sel.filter(g=>!unknown.includes(g));
    let placed=0,tray=0,newPageOK=null;const mem={};
    try{
      if(unknown.length&&mode!=='3'&&mode!=='4'&&mode!=='5'){
        if(!await confirmBox(t('sm_confirmUnknown',unknown.reduce((a,g)=>a+g.items.length,0)),{ok:t('ok')}))return false;
      }
      hist(t('sm_dist'));const newSel=[];
      const order=mode==='3'||mode==='4'||mode==='5'?sel.map(g=>g):typed.concat(unknown);
      for(const g of order){
        const isUnknown=unknown.includes(g)&&!(mode==='3'||mode==='4'||mode==='5'&&false);
        const typeId=g.typeId,pairG=g.pair;
        const keys=[];for(const e of g.items)keys.push(await this.docKey(e));
        if(mode!=='4'&&mode!=='5'&&unknown.includes(g)&&mode!=='3'){ // park in tray (already in S.imgs)
          tray+=g.items.length;continue;}
        // 1) existing empty frames
        let target=null;
        if(typeId&&typeId!=='unknown'&&mode!=='4'&&mode!=='5'){
          const side=g.items[0].d.side;
          for(let pi=0;pi<S.pages.length&&!target;pi++){const pg=S.pages[(S.cur+pi)%S.pages.length],m=this.emptyMatch(typeId,pairG?null:side,pairG,pg);if(m)target={pg,m};}
          if(!target){const occ=S.pages.some(pg=>this.occupiedMatch(typeId,pairG?null:g.items[0].d.side,pairG,pg));
            if(occ){let ans=mem[typeId];if(!ans){ans=await this.ask(t('sm_occupied',Lib.name(typeId)));if(ans.all)mem[typeId]=ans;}
              if(ans.a==='skip'){tray+=g.items.length;continue;}
              if(ans.a==='replace'){for(const pg of S.pages){const f=pg.items.find(f=>f.img&&f.typeId===typeId&&(!g.items[0].d.side||f.side===g.items[0].d.side||!f.side));if(f){target={pg,m:{f}};if(pairG){const p=pg.items.find(o=>o.pair&&o.pair===f.pair&&o.id!==f.id);target.m={f:f.side==='f'?f:p||f,b:f.side==='f'?p:f};}break;}}}}}
        }
        if(mode==='6'&&!target){tray+=g.items.length;continue;}
        // 2) create frames in free spots
        if(!target){
          const made=await this.makeFrames(g,mode,newPageOK);if(made==='cancel'){tray+=g.items.length;continue;}if(made&&made.newPage!==undefined)newPageOK=made.newPage;
          if(!made||!made.pg){tray+=g.items.length;continue;}target={pg:made.pg,m:made.m};
        }
        const fr=pairG?[target.m.f,target.m.b]:[target.m.f];
        g.items.forEach((e,i)=>{const f=fr[i];if(!f)return;const k=keys[i];f.img=k.key;f.origImg=k.orig;f.fit='contain';if(e.d.typeId&&e.d.typeId!=='unknown'){f.typeId=e.d.typeId;f.side=e.d.side||f.side;}
          if(e.d.useMeasured&&e.d.sizeMm){}
          if(!f.label||f.label==='')f.label=Lib.name(e.d.typeId)+(e.d.side?' – '+t(e.d.side==='f'?'sideF':'sideB'):'');
          newSel.push(f.id);placed++;});
      }
      S.sel=new Set(newSel.filter(id=>page().items.some(i=>i.id===id)));
      App.renderAll();
    }finally{}
    toast(t('sm_done',placed,tray));return true;
  },
  /** create new frames for a group at a free spot (or ask for a new page); no shrinking */
  async makeFrames(g,mode,newPageOK){
    const e0=g.items[0],it0=e0.it,d0=e0.d;let frames;
    const sz=this.sizeFor(d0,it0);
    if(g.typeId&&g.typeId!=='unknown'&&Lib.get(g.typeId)&&mode!=='5'){
      const lib=Lib.get(g.typeId);const f=Layout.makeFrames(g.typeId,g.pair?'pair':(lib.faces>1&&d0.side?d0.side:'single'));frames=f.items;
      frames.forEach(fr=>{fr.w=sz.w;fr.h=sz.h;});if(frames.length===2){frames[1].x=sz.w+S.gap;}
      if(!g.pair&&d0.side)frames[0].side=d0.side;
    }else{
      frames=g.items.map((e,i)=>{const s=this.sizeFor(e.d,e.it);return newItem(s.w,s.h,(e.it.srcName||'')+(e.it.total>1?' p'+(e.it.page+1):''),null,{x:i*(s.w+S.gap),side:null,typeId:e.d.typeId!=='unknown'?e.d.typeId:null});});
      if(g.pair){const pid=uid();frames.forEach(f=>f.pair=pid);}
    }
    // original pages bigger than the printable area: ask once, never shrink silently
    const bb=bbox(frames),W=PW()-2*S.margin,H=PH()-2*S.margin;
    if((bb.w>W+.01||bb.h>H+.01)){
      const keep=this.shrinkAns||(this.shrinkAns=await new Promise(r=>modal({title:t('sm_dist'),body:t('sm_shrink'),buttons:[{label:t('sm_keepReal'),value:'keep'},{label:t('sm_fitPrintable'),value:'fit',kind:'primary'}]}).then(v=>r(v||'keep'))));
      if(keep==='fit'){const k=Math.min(W/bb.w,H/bb.h);frames.forEach(f=>{f.x=r1(f.x*k);f.w=r1(f.w*k);f.h=r1(f.h*k);});}
    }
    const b2=bbox(frames);let spot=null,pg=null;
    for(let pi=0;pi<S.pages.length&&!spot;pi++){const p=S.pages[(S.cur+pi)%S.pages.length];const s=Layout.findSpot(p.items,b2.w,b2.h);if(s){spot=s;pg=p;}}
    let np=newPageOK;
    if(!spot){
      if(np===null||np===undefined){np=await confirmBox(t('newPageNeeded'),{ok:t('addPage')});}
      if(!np)return'cancel';
      pg={id:uid(),items:[]};S.pages.push(pg);spot=Layout.findSpot(pg.items,b2.w,b2.h)||{x:Math.max(0,S.margin),y:Math.max(0,S.margin)};
      if(b2.w>W+.01||b2.h>H+.01)spot={x:Math.max(0,(PW()-b2.w)/2),y:Math.max(0,(PH()-b2.h)/2)};
    }
    frames.forEach(f=>{f.x=r1(f.x-b2.x+spot.x);f.y=r1(f.y-b2.y+spot.y);pg.items.push(f);});
    return{pg,m:g.pair?{f:frames[0],b:frames[1]}:{f:frames[0]},newPage:np};
  },
  /* ---------- the dialog ---------- */
  open(opts={}){
    this.shrinkAns=null;
    if(this.st&&this.st.box){return;}
    const st=this.st={items:[],sel:null,mode:'1',ocr:true,autoBlank:true,autoDup:true,box:null,showBefore:{},tmp:{}};
    const body=h('div',{class:'smart'});
    modal({title:t('sm_title'),full:true,body,noEsc:false,onclose:()=>{this.cleanup();},buttons:[]}).then(()=>{});
    st.box=body.closest('.modal');st.body=body;
    // custom footer inside body (modal footer unused)
    this.refresh();
    if(opts.files&&opts.files.length)this.addFiles([...opts.files]);else if(!opts.noPick)this.pickFiles();
  },
  cleanup(){const st=this.st;if(st){st.items.forEach(i=>{i.docs=null;i.blob=null;});}this.st=null;},
  pickFiles(folder){
    const inp=h('input',{type:'file',multiple:true,accept:'image/*,.pdf,.tif,.tiff'});if(folder){inp.webkitdirectory=true;}
    inp.onchange=()=>{const fs=[...inp.files].filter(f=>/\.(jpe?g|png|webp|bmp|gif|tiff?|pdf)$/i.test(f.name)||/^image\//.test(f.type)||f.type==='application/pdf');if(fs.length&&this.st)this.addFiles(fs);};inp.click();
  },
  refresh(){
    const st=this.st;if(!st||!st.body)return;const b=st.body,keep={t:$('.sm-thumbs',b)?.scrollTop,c:$('.sm-centre',b)?.scrollTop,g:$('.sm-right',b)?.scrollTop};b.innerHTML='';
    b.append(this.style());
    const modes=['1','2','3','4','5','6'];
    const bar=h('div',{class:'sm-bar'},h('b',{},t('sm_modes')+':'),...modes.map(m=>h('label',{class:'chk sm-mode'+(st.mode===m?' on':'')},h('input',{type:'radio',name:'smmode',checked:st.mode===m,onchange:()=>{st.mode=m;st.items.forEach(i=>{i.docs=null;});this.refresh();this.analyseSelected();}}),t('sm_m'+m))));
    // left: thumbnails
    const left=h('div',{class:'sm-left'},h('div',{class:'sm-lh'},h('b',{},t('sm_pages')+` (${st.items.length})`),h('span',{class:'sp'}),h('button',{class:'btn sm',onclick:()=>this.pickFiles(false)},t('sm_loadMore')),h('button',{class:'btn sm',onclick:()=>this.pickFiles(true)},h('span',{html:ic('folder',14)}))),
      h('label',{class:'chk small'},h('input',{type:'checkbox',checked:st.autoBlank,onchange:e=>{st.autoBlank=e.target.checked;st.items.forEach(i=>{if(i.blank)i.ignored=st.autoBlank;});this.refresh();}}),t('sm_ignoreBlank')),
      h('label',{class:'chk small'},h('input',{type:'checkbox',checked:st.autoDup,onchange:e=>{st.autoDup=e.target.checked;st.items.forEach(i=>{if(i.dupOf)i.ignored=st.autoDup;});this.refresh();}}),t('sm_ignoreDup')));
    const tl=h('div',{class:'sm-thumbs'});
    if(!st.items.length)tl.append(h('div',{class:'empty-state'},t('sm_none')));
    st.items.forEach((it,i)=>{
      const tile=h('div',{class:'sm-tile'+(st.sel===it.id?' sel':'')+(it.ignored?' ign':''),draggable:'true','data-i':i,'data-id':it.id,onclick:()=>{st.sel=it.id;this.refresh();this.analyseSelected();},
        ondragstart:e=>{st.dragI=i;e.dataTransfer.setData('text/x-smart-reorder',String(i));e.dataTransfer.effectAllowed='move';},ondragover:e=>{if(st.dragI!=null){e.preventDefault();tile.classList.add('over');}},ondragleave:()=>tile.classList.remove('over'),
        ondrop:e=>{if(st.dragI==null)return;e.preventDefault();e.stopPropagation();const from=st.dragI;st.dragI=null;if(from===i)return;const [m]=st.items.splice(from,1);st.items.splice(i,0,m);this.markDupBlank();this.refresh();}},
        h('img',{src:it.thumb,draggable:'false'}),h('div',{class:'sm-n'},'#'+(i+1)+(it.total>1?` · ${it.page+1}/${it.total}`:'')),
        h('div',{class:'sm-badges'},it.blank?h('span',{class:'chip warn'},t('sm_blank')):null,it.dupOf?h('span',{class:'chip custom'},t('sm_dup',it.dupOf)):null),
        h('button',{class:'ib sm-ig',title:it.ignored?t('sm_include'):t('sm_ignore'),onclick:e=>{e.stopPropagation();it.ignored=!it.ignored;this.refresh();}},h('span',{html:ic(it.ignored?'plus':'x',14)})));
      tl.append(tile);
    });
    left.append(tl);
    // centre
    const centre=h('div',{class:'sm-centre'});this.centre(centre);
    const right=h('div',{class:'sm-right'});this.right(right);
    b.append(bar,h('div',{class:'sm-grid'},left,centre,right));
    // footer
    const acc=this.acceptedDocs(),need=acc.filter(e=>e.d.needsChoice).length,exc=st.items.filter(i=>i.ignored).length;
    b.append(h('div',{class:'sm-foot'},h('span',{class:'muted small'},t('sm_summary',acc.length,need,exc)),h('span',{class:'sp'}),h('button',{class:'btn',onclick:()=>st.box&&st.box.close(null)},t('sm_close')),h('button',{class:'btn primary',id:'smApprove',onclick:()=>this.approve()},h('span',{html:ic('check')}),t('sm_approve'))));
    paintIcons(b);
    const rs=(sel,v)=>{const e=$(sel,b);if(e&&v)e.scrollTop=v;};rs('.sm-thumbs',keep.t);rs('.sm-centre',keep.c);rs('.sm-right',keep.g);
  },
  style(){return h('style',{},`.smart{display:flex;flex-direction:column;gap:8px;height:100%;min-height:0}.modal.full .modal-b{padding:10px;display:flex;flex-direction:column}
.sm-bar{display:flex;gap:6px 12px;flex-wrap:wrap;align-items:center;padding:6px 8px;background:var(--panel2);border:1px solid var(--line);border-radius:9px;font-size:12px}.sm-mode.on{color:var(--acc);font-weight:600}
.sm-grid{flex:1;min-height:0;display:grid;grid-template-columns:200px minmax(0,1fr) 290px;gap:10px;direction:ltr}.sm-grid>*{direction:${lang==='ar'?'rtl':'ltr'}}
.sm-left,.sm-right,.sm-centre{border:1px solid var(--line);border-radius:10px;background:var(--panel);min-height:0;overflow:auto;padding:8px}.sm-left{display:flex;flex-direction:column;gap:6px}
.sm-lh{display:flex;gap:4px;align-items:center;flex-wrap:wrap}.sm-lh .sp{flex:1}.sm-thumbs{flex:1;overflow:auto;display:flex;flex-direction:column;gap:6px}
.sm-tile{position:relative;border:1px solid var(--line);border-radius:8px;padding:4px;background:var(--panel2);cursor:pointer}.sm-tile.sel{border-color:var(--acc);box-shadow:0 0 0 2px var(--accbg)}.sm-tile.ign{opacity:.45}.sm-tile.over{border-color:var(--ok);border-style:dashed}
.sm-tile img{width:100%;height:84px;object-fit:contain;display:block}.sm-n{font-size:11px;color:var(--mut)}.sm-badges{display:flex;gap:3px;flex-wrap:wrap}.sm-ig{position:absolute;top:2px;inset-inline-end:2px;width:22px;height:22px;background:var(--panel)}
.sm-orig{position:relative;border:1px solid var(--line);border-radius:8px;overflow:hidden;background:var(--work);max-height:300px;display:flex;justify-content:center}.sm-orig .wrap{position:relative;display:inline-block;line-height:0}.sm-orig img{max-height:300px;max-width:100%;display:block}
.sm-orig svg{position:absolute;inset:0;width:100%;height:100%}.sm-orig svg polygon{fill:rgba(59,108,246,.18);stroke:#3b6cf6;stroke-width:2;vector-effect:non-scaling-stroke}.sm-orig svg polygon.sel{stroke:#16a34a;fill:rgba(22,163,74,.2)}.sm-orig svg circle{fill:#fff;stroke:#16a34a;stroke-width:2;cursor:move;vector-effect:non-scaling-stroke}
.sm-docs{display:grid;grid-template-columns:repeat(auto-fill,minmax(300px,1fr));gap:10px;margin-top:10px}.sm-doc{border:1px solid var(--line);border-radius:10px;padding:8px;background:var(--panel2);display:flex;flex-direction:column;gap:6px}.sm-doc.off{opacity:.5}.sm-doc.need{border-color:var(--warn)}
.sm-prev{height:130px;background:var(--work);border-radius:7px;display:grid;place-items:center;overflow:hidden}.sm-prev img{max-width:100%;max-height:100%;object-fit:contain}
.sm-doc .row{margin:0}.sm-ev{font-size:11px;color:var(--mut);margin:0;padding-inline-start:16px}.sm-grp{display:flex;align-items:center;gap:6px;padding:6px;border:1px solid var(--line);border-radius:8px;margin-bottom:6px;background:var(--panel2);flex-wrap:wrap}
.sm-foot{display:flex;align-items:center;gap:8px;padding-top:4px}.sm-foot .sp{flex:1}.sm-q{display:flex;gap:4px;flex-wrap:wrap}.sm-q .chip{cursor:pointer}.sm-q .chip:hover{background:var(--accbg)}
@media(max-width:1100px){.sm-grid{grid-template-columns:150px minmax(0,1fr) 230px}.sm-docs{grid-template-columns:1fr}}`);},
  async analyseSelected(){
    const st=this.st;if(!st)return;const it=st.items.find(i=>i.id===st.sel);if(!it||it.ignored||(it.docs&&it.docMode===st.mode))return;
    if(it.analysing)return;it.analysing=true;this.refresh();
    try{await this.analyse(it);}finally{it.analysing=false;}if(this.st===st)this.refresh();
  },
  centre(c){
    const st=this.st,it=st.items.find(i=>i.id===st.sel);
    if(!it){c.append(h('div',{class:'empty-state'},t('sm_none')));return;}
    c.append(h('div',{class:'row'},h('b',{},t('sm_original')+' #'+(st.items.indexOf(it)+1)),h('span',{class:'muted small'},`${it.w}×${it.h} px`+(it.mmW?` · ${r1(it.mmW)}×${r1(it.mmH)} mm`:'')),h('span',{class:'sp'}),
      h('label',{class:'chk small'},h('input',{type:'checkbox',checked:st.ocr,onchange:e=>{st.ocr=e.target.checked;}}),t('sm_ocr')),
      h('button',{class:'btn sm',onclick:async()=>{it.docs=null;it.analysing=true;this.refresh();try{await this.analyse(it,{force:true});}finally{it.analysing=false;}this.refresh();}},t(it.docs?'sm_reanalyse':'sm_analyse'))));
    const wrap=h('div',{class:'wrap'}),img=h('img',{src:this.pageURL(it)});wrap.append(img);
    const svg=document.createElementNS('http://www.w3.org/2000/svg','svg');svg.setAttribute('viewBox',`0 0 ${it.w} ${it.h}`);svg.setAttribute('preserveAspectRatio','none');wrap.append(svg);
    c.append(h('div',{class:'sm-orig'},wrap));
    if(it.analysing){c.append(h('div',{class:'note',style:{marginTop:'8px'}},t('sm_working')));return;}
    if(it.error)c.append(h('div',{class:'note warn small',style:{marginTop:'8px'}},it.error));
    if(it.blank)c.append(h('div',{class:'note warn small',style:{marginTop:'8px'}},t('sm_blank')));
    const docs=it.docs||[];
    const drawQuads=()=>{svg.innerHTML='';docs.forEach((d,i)=>{const p=document.createElementNS(svg.namespaceURI,'polygon');p.setAttribute('points',d.quad.map(q=>q.join(',')).join(' '));if(st.editDoc===d.id)p.setAttribute('class','sel');svg.append(p);
      if(st.editDoc===d.id)d.quad.forEach((q,k)=>{const r=Math.max(it.w,it.h)/90,cc=document.createElementNS(svg.namespaceURI,'circle');cc.setAttribute('cx',q[0]);cc.setAttribute('cy',q[1]);cc.setAttribute('r',r);cc.dataset.k=k;svg.append(cc);});});};
    drawQuads();
    svg.addEventListener('pointerdown',e=>{const cc=e.target.closest('circle');if(!cc)return;const d=docs.find(x=>x.id===st.editDoc);if(!d)return;e.preventDefault();cc.setPointerCapture(e.pointerId);const k=+cc.dataset.k;
      const mv=ev=>{const r=svg.getBoundingClientRect();d.quad[k]=[clamp((ev.clientX-r.left)/r.width*it.w,0,it.w),clamp((ev.clientY-r.top)/r.height*it.h,0,it.h)];drawQuads();};
      const up=async()=>{cc.removeEventListener('pointermove',mv);cc.removeEventListener('pointerup',up);await this.rewarp(it,d);this.refresh();};cc.addEventListener('pointermove',mv);cc.addEventListener('pointerup',up);});
    c.append(h('div',{class:'row',style:{marginTop:'10px'}},h('b',{},t('sm_docs')+` (${docs.length})`),h('span',{class:'sp'}),h('button',{class:'btn sm',onclick:()=>this.addRegion(it)},t('sm_addRegion')),h('button',{class:'btn sm',onclick:()=>this.addFull(it)},t('sm_fullPage'))));
    if(!docs.length&&it.docMode!=null)c.append(h('div',{class:'note small'},t('sm_nodocs')));
    const grid=h('div',{class:'sm-docs'});docs.forEach((d,i)=>grid.append(this.docCard(it,d,i)));c.append(grid);
  },
  pageURL(it){return it._url||(it._url=URL.createObjectURL(it.blob));},
  async addRegion(it){const x=it.w*.2,y=it.h*.2,w=it.w*.6,hh=it.h*.6;const d={id:uid(),srcId:it.id,quad:[[x,y],[x+w,y],[x+w,y+hh],[x,y+hh]],full:false,top:[],decided:false,accept:true,typeId:'unknown',side:null,needsChoice:true,evidence:[],sizeMm:null,edited:true};
    (it.docs=it.docs||[]).push(d);it.docMode=this.st.mode;this.st.editDoc=d.id;await this.rewarp(it,d);this.refresh();},
  async addFull(it){const bmp=await this._bmp(it.blob);const d=this.fullDoc(it,bmp);bmp.close&&bmp.close();(it.docs=it.docs||[]).push(d);it.docMode=this.st.mode;this.refresh();},
  async rewarp(it,d){
    const bmp=await this._bmp(it.blob);let out=null;
    try{if(typeof Vision!=='undefined'&&Vision.warp){out=await Vision.warp(bmp,d.quad);}}catch(e){console.warn('warp failed',e);}
    if(!out){const xs=d.quad.map(p=>p[0]),ys=d.quad.map(p=>p[1]),x0=Math.min(...xs),y0=Math.min(...ys),w=Math.max(...xs)-x0,hh=Math.max(...ys)-y0,c=newCanvas(w,hh);c.getContext('2d').drawImage(bmp,x0,y0,w,hh,0,0,c.width,c.height);out=c;}
    d.canvas=this.toCanvas(out.canvas||out);d.url=this.cvsURL(d.canvas);d.edited=true;d.full=false;d.rot=undefined;
    d.sizeMm=this.estMm(it,d);bmp.close&&bmp.close();
  },
  estMm(it,d){if(!(it.mmW&&it.mmH))return d.sizeMm||null;const xs=d.quad.map(p=>p[0]),ys=d.quad.map(p=>p[1]);const sx=it.mmW/it.w,sy=it.mmH/it.h;const w=Math.hypot(d.quad[1][0]-d.quad[0][0],d.quad[1][1]-d.quad[0][1])*sx,hh=Math.hypot(d.quad[3][0]-d.quad[0][0],d.quad[3][1]-d.quad[0][1])*sy;return{w:r1(w),h:r1(hh)};},
  docCard(it,d,i){
    const st=this.st,b4=st.showBefore[d.id];
    const sel=h('select',{class:'in',style:{flex:1},onchange:e=>{this.setType(d,e.target.value,d.side);d.needsChoice=e.target.value==='unknown';this.refresh();}},h('option',{value:'unknown',selected:d.typeId==='unknown'},'— '+t('sm_needs')+' —'),...Lib.all().filter(x=>x.id!=='unknown').map(x=>h('option',{value:x.id,selected:x.id===d.typeId},(lang==='ar'?x.ar:x.en))));
    const lib=d.typeId!=='unknown'&&Lib.get(d.typeId),sz=this.sizeFor(d,it);
    let prev;
    if(b4){const xs=d.quad.map(p=>p[0]),ys=d.quad.map(p=>p[1]);prev=h('img',{src:this.pageURL(it),style:{objectFit:'none',objectPosition:`-${Math.min(...xs)}px -${Math.min(...ys)}px`,width:'100%',height:'100%',display:'none'}});prev=null;}
    const preview=h('div',{class:'sm-prev'},h('img',{src:d.url||(d.url=this.cvsURL(d.canvas))}));
    if(b4){const xs=d.quad.map(p=>p[0]),ys=d.quad.map(p=>p[1]),x0=Math.min(...xs),y0=Math.min(...ys),c=newCanvas(Math.max(...xs)-x0,Math.max(...ys)-y0);preview.innerHTML='';const im=h('img',{});preview.append(im);createImageBitmap(it.blob).then(bm=>{c.getContext('2d').drawImage(bm,x0,y0,c.width,c.height,0,0,c.width,c.height);im.src=this.cvsURL(c);bm.close&&bm.close();});}
    const card=h('div',{class:'sm-doc'+(d.accept?'':' off')+(d.needsChoice?' need':'')},
      h('div',{class:'row'},h('label',{class:'chk'},h('input',{type:'checkbox',checked:d.accept,onchange:e=>{d.accept=e.target.checked;this.refresh();}}),h('b',{},'#'+(i+1))),d.edited?h('span',{class:'chip custom'},t('sm_edited')):null,d.needsChoice?h('span',{class:'chip warn'},t('sm_needs')):null,h('span',{class:'sp',style:{flex:1}}),
        h('button',{class:'ib'+(st.editDoc===d.id?' on':''),title:t('sm_editCorners'),onclick:()=>{st.editDoc=st.editDoc===d.id?null:d.id;this.refresh();}},h('span',{html:ic('crop')})),
        h('button',{class:'ib'+(b4?' on':''),title:t('sm_beforeAfter'),onclick:()=>{st.showBefore[d.id]=!b4;this.refresh();}},h('span',{html:ic('eye')})),
        h('button',{class:'ib',title:t('sm_rotate'),onclick:()=>{d.canvas=this.rotCanvas(d.canvas,90);d.url=this.cvsURL(d.canvas);d.edited=true;d.rot=90;this.refresh();}},h('span',{html:ic('rotate')})),
        h('button',{class:'ib',title:t('sm_rot180'),onclick:()=>{d.canvas=this.rotCanvas(d.canvas,180);d.url=this.cvsURL(d.canvas);d.edited=true;d.rot=180;this.refresh();}},h('span',{html:ic('refresh')})),
        h('button',{class:'ib',title:t('sm_remove'),onclick:()=>{it.docs.splice(it.docs.indexOf(d),1);this.refresh();}},h('span',{html:ic('trash')}))),
      preview,
      h('div',{class:'row'},h('label',{},t('sm_type')),sel),
      lib&&lib.faces>1?h('div',{class:'row'},h('label',{},t('sm_sideLbl')),h('div',{class:'seg'},h('button',{class:d.side==='f'?'on':'',onclick:()=>{d.side='f';this.refresh();}},t('sideF')),h('button',{class:d.side==='b'?'on':'',onclick:()=>{d.side='b';this.refresh();}},t('sideB')),h('button',{class:!d.side?'on':'',onclick:()=>{d.side=null;this.refresh();}},t('sm_sideNone')))):null,
      d.top&&d.top.length?h('div',{class:'sm-q'},h('span',{class:'muted small'},t('sm_top3')+':'),...d.top.slice(0,3).map(c=>h('span',{class:'chip',onclick:()=>{this.setType(d,c.typeId,c.side);d.evidence=c.evidence||[];this.refresh();}},Lib.name(c.typeId)+(c.side?' · '+(c.side==='open'?t('sm_open'):t(this.normSide(c.side)==='f'?'sideF':'sideB')):'')+(typeof c.score==='number'?` (${c.score.toFixed(2)})`:'')))):null,
      d.evidence&&d.evidence.length?h('details',{},h('summary',{class:'small muted'},t('sm_evidence')+(d.top[0]&&typeof d.top[0].score==='number'?' · '+t('sm_score',d.top[0].score.toFixed(2)):'')),h('ul',{class:'sm-ev'},...d.evidence.map(x=>h('li',{},x)))):null,
      d.reason&&d.needsChoice?h('div',{class:'small muted'},t('sm_reason')+': '+d.reason):null,
      h('div',{class:'row small'},h('span',{class:'muted'},t('sm_size')+':'),h('b',{},`${sz.w}×${sz.h} mm`),h('span',{class:'chip '+(sz.src==='verified'||sz.src==='estimate'||sz.src==='custom'?sz.src:'warn')},sz.src==='measured'||sz.src==='assumed'?(sz.src==='measured'?t('sm_measuredTag'):t('sm_assumedSize')):Lib.statusLabel(sz.src))),
      d.sizeMm&&d.sizeMm.w?h('label',{class:'chk small'},h('input',{type:'checkbox',checked:!!d.useMeasured,onchange:e=>{d.useMeasured=e.target.checked;this.refresh();}}),t('sm_measured',d.sizeMm.w,d.sizeMm.h)):null,
      it.docs.length>=1&&it.docMode!=='5'&&!d.full?h('button',{class:'btn sm',onclick:()=>{this.useFull(it,d);}},t('sm_resetPage')):null);
    return card;
  },
  async useFull(it,d){const bmp=await this._bmp(it.blob),f=this.fullDoc(it,bmp);bmp.close&&bmp.close();Object.assign(d,{canvas:f.canvas,url:f.url,quad:f.quad,full:true,edited:false,rot:undefined,sizeMm:f.sizeMm});this.refresh();},
  right(r){
    const st=this.st,gs=this.groups();
    r.append(h('b',{},t('sm_groups')));
    if(!gs.length)r.append(h('div',{class:'muted small',style:{marginTop:'6px'}},t('sm_nogroups')));
    gs.forEach(g=>{
      const nm=g.typeId==='unknown'?t('sm_needs'):Lib.name(g.typeId);
      r.append(h('div',{class:'sm-grp'},h('b',{},nm),...g.items.map(e=>h('span',{class:'chip'},e.d.side?t(e.d.side==='f'?'sideF':'sideB'):t('sm_single'))),
        g.pair?h('button',{class:'ib',title:t('sm_swap'),onclick:()=>{const [a,b]=g.items;[a.d.side,b.d.side]=[b.d.side,a.d.side];this.refresh();}},h('span',{html:ic('swap')})):null,
        g.check?h('span',{class:'chip warn'},t('sm_check')):null));
    });
  },
  async approve(){
    const st=this.st;if(!st)return;
    // analyse everything not yet analysed (sequential, cancellable)
    const todo=st.items.filter(i=>!i.ignored&&!(i.docs&&i.docMode===st.mode));
    if(todo.length){const busy=Busy.start('',{cancel:true});let n=0;busy.onCancel=()=>{busy.cancelled=true;};
      try{for(const it of todo){if(busy.cancelled)break;busy.set(n/todo.length,t('sm_analysing',++n,todo.length));await this.analyse(it);}}finally{busy.done();}
      if(busy.cancelled){this.refresh();return;}this.refresh();}
    const ok=await this.place();
    if(ok&&st.box){st.box.close(1);}
  },
  /* ---------- non-dialog tools ---------- */
  async distributeLoose(){
    const used=Img.used(),keys=Object.keys(S.imgs).filter(k=>!used.has(k)&&!S.imgs[k].info.original);
    if(!keys.length){toast(t('sm_distNone'));return;}
    hist(t('sm_dist'));let n=0;
    const pagesAll=()=>S.pages;
    for(const k of keys){
      const e=S.imgs[k],tid=e.info&&e.info.typeId,side=e.info&&e.info.side;let f=null;
      if(tid){for(let pi=0;pi<S.pages.length&&!f;pi++){const m=this.emptyMatch(tid,side,false,S.pages[(S.cur+pi)%S.pages.length]);if(m)f=m.f;}}
      if(!f)for(let pi=0;pi<S.pages.length&&!f;pi++){f=S.pages[(S.cur+pi)%S.pages.length].items.find(i=>!i.img)||null;}
      if(!f)break;f.img=k;f.origImg=e.origKey||null;if(tid&&!f.typeId)f.typeId=tid;n++;
    }
    App.renderAll();toast(t('sm_done',n,keys.length-n));
  },
  async reclassSelected(){
    const it=selOne();if(!it||!it.img){toast(t('sm_selectOne'),'bad');return;}
    if(!this.hasVision()){toast(t('sm_noVision'),'bad');return;}
    const busy=Busy.start(t('sm_working'),{cancel:false});let r,top=[];
    try{const bmp=await Img.bitmap(it.img);r=await Vision.analyzePage(bmp,{ocr:true,maxDocs:1});bmp.close&&bmp.close();
      const d=(r.docs||[]).sort((a,b)=>(b.sizePx?b.sizePx.w*b.sizePx.h:0)-(a.sizePx?a.sizePx.w*a.sizePx.h:0))[0];top=d&&d.classification?d.classification.top:[];}
    catch(e){toast(String(e.message||e),'bad');return;}finally{busy.done();}
    const apply=h('input',{type:'checkbox'});let chosen=null;const sel=h('select',{class:'in'},h('option',{value:''},'—'),...Lib.all().filter(x=>x.id!=='unknown').map(x=>h('option',{value:x.id},lang==='ar'?x.ar:x.en)));
    const side=h('select',{class:'in'},h('option',{value:''},t('sm_sideNone')),h('option',{value:'f'},t('sideF')),h('option',{value:'b'},t('sideB')));
    const pick=c=>{sel.value=c.typeId==='passport_e'&&c.side==='open'?'passport_open':c.typeId;side.value=this.normSide(c.side)||'';};
    const body=h('div',{class:'form'},top.length?h('div',{},...top.slice(0,3).map(c=>h('div',{class:'note',style:{marginBottom:'6px',cursor:'pointer'},onclick:()=>pick(c)},h('b',{},Lib.name(c.typeId)+(c.side?' · '+c.side:'')+(typeof c.score==='number'?` (${c.score.toFixed(2)})`:'')),h('ul',{class:'sm-ev'},...(c.evidence||[]).map(x=>h('li',{},x)))))):h('div',{class:'note warn'},t('sm_noResult')),
      h('label',{},t('sm_type'),sel),h('label',{},t('sm_sideLbl'),side),h('label',{class:'chk'},apply,t('sm_applyReal')));
    if(top[0]&&r&&r.docs&&r.docs[0]&&r.docs[0].classification.decided)pick(top[0]);
    const ans=await modal({title:t('sm_reclassTitle'),body,buttons:[{label:t('cancel'),value:null},{label:t('ok'),kind:'primary',value:'ok'}]});
    if(ans!=='ok'||!sel.value)return;
    hist(t('sm_reclassTitle'));it.typeId=sel.value;it.side=side.value||null;it.label=Lib.name(it.typeId)+(it.side?' – '+t(it.side==='f'?'sideF':'sideB'):'');
    if(apply.checked)Act.realSize(it);else App.renderAll();
  }
};
function _busyRestart(){}
I18N({sm_measuredTag:['مقاس من المسح','Measured from scan']});
