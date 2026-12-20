/* ---------- export / print / preview / calibration (output model shared by PDF, PNG/JPEG and the print DOM) ---------- */
I18N({ex_title:['تصدير','Export'],ex_fmt:['الصيغة','Format'],ex_dpi:['الدقة (DPI)','Resolution (DPI)'],ex_pages:['الصفحات','Pages'],ex_cur:['الحالية','Current'],ex_allp:['الكل','All'],ex_range:['نطاق','Range'],ex_rangeHint:['مثال: 1-3,5','e.g. 1-3,5'],
 ex_duplex:['طباعة وجهين: عكس مواضع الصفحات الزوجية (الظهر)','Duplex: mirror even pages (backs)'],ex_flip:['حافة القلب','Flip edge'],ex_marks:['علامات القص','Crop marks'],ex_q:['جودة JPEG','JPEG quality'],ex_calib:['تطبيق المعايرة','Apply calibration'],ex_name:['اسم الملف','File name'],
 ex_margin:['الهامش الحالي {0} مم — الإطارات خارج منطقة الطباعة تُنبَّه في الفحص.','Current margin {0} mm — frames outside the printable area are flagged by the check.'],
 ex_go:['تصدير','Export'],ex_busy:['جارٍ التصدير… صفحة {0} من {1}','Exporting… page {0} of {1}'],ex_done:['تم التصدير','Exported'],ex_none:['لا توجد صور للتصدير','No images to export'],ex_nat:['الدقة الأصلية للصورة لا تُرفع صناعيًا — يُستخدم الأقل بين المطلوب والأصلي.','Native image resolution is never upscaled — the lower of requested and native is used.'],
 ex_factor:['المعامل: {0} × {1}','Factor: {0} × {1}'],ex_prevTitle:['معاينة الطباعة (بالحجم الحقيقي)','Print preview (true size)'],ex_warnings:['تنبيهات','Warnings'],ex_print:['طباعة','Print'],ex_sheet:['صفحة {0} — {1}×{2} مم','Page {0} — {1}×{2} mm'],
 ex_confirmPrint:['توجد تنبيهات قبل الطباعة:','There are warnings before printing:'],ex_printAnyway:['طباعة رغم ذلك','Print anyway'],ex_printHint:['اختر في نافذة الطابعة: الحجم الفعلي / 100% وبدون تحجيم لملاءمة الصفحة.','In the printer dialog choose “Actual size / 100%”, not “Fit to page”.'],
 cal_title:['معايرة الطابعة','Printer calibration'],cal_intro:['1) اطبع صفحة الاختبار بخيار «الحجم الفعلي/100%». 2) قِس الخطين بمسطرة دقيقة. 3) أدخل القيمتين. قد تغيّر بعض الطابعات أو المتصفحات الحجم قليلًا؛ المعايرة تعوّض ذلك لهذه الطابعة فقط.','1) Print the test page at “Actual size / 100%”. 2) Measure both lines with a precise ruler. 3) Enter the values. Some printers/browsers rescale slightly; calibration compensates for this printer only.'],
 cal_h:['طول الخط الأفقي المقاس (مم) — المفروض 100','Measured horizontal line (mm) — should be 100'],cal_v:['طول الخط العمودي المقاس (مم) — المفروض 100','Measured vertical line (mm) — should be 100'],cal_printTest:['طباعة صفحة الاختبار','Print test page'],cal_pdfTest:['تنزيل صفحة الاختبار PDF','Download test page PDF'],cal_apply:['تطبيق المعايرة عند التصدير والطباعة','Apply calibration to export & print'],cal_save:['حفظ المعايرة','Save calibration'],cal_reset:['إعادة الضبط (1.000)','Reset (1.000)'],cal_saved:['تم حفظ المعايرة','Calibration saved'],cal_cur:['المعامل الحالي: أفقي {0} — عمودي {1}','Current factor: horizontal {0} — vertical {1}'],cal_rect:['مستطيل 85.6×54 مم (حجم بطاقة ID-1)','85.6×54 mm rectangle (ID-1 card size)'],cal_bad:['قيم غير صحيحة','Invalid values']});

const Export={
  last:{fmt:'pdf',pages:'all',range:'',duplex:false,cropMarks:null,q:null,name:'id-print'},
  defaults(){return {fmt:'pdf',dpi:S.set.dpi||300,pages:'all',range:'',duplex:false,flip:S.flip==='short'?'short':(S.flip==='none'?'none':'long'),cropMarks:!!S.set.cropMarks,q:S.set.jpegQ||.93,calib:!!(S.calib&&S.calib.apply),name:'id-print'};},
  parseRange(s,n){const out=new Set();String(s||'').split(/[,،\s]+/).forEach(p=>{const m=/^(\d+)(?:-(\d+))?$/.exec(p.trim());if(!m)return;let a=+m[1],b=m[2]?+m[2]:a;if(a>b)[a,b]=[b,a];for(let i=Math.max(1,a);i<=Math.min(n,b);i++)out.add(i-1);});return [...out].sort((a,b)=>a-b);},
  /** pure output model: pages -> frames in mm (mirroring + calibration applied). Zoom is not involved. */
  model(o){
    o=Object.assign(this.defaults(),o||{});
    let idx=o.pages==='cur'?[S.cur]:o.pages==='range'?this.parseRange(o.range,S.pages.length):S.pages.map((_,i)=>i);
    const cx=o.calib&&S.calib?S.calib.x||1:1,cy=o.calib&&S.calib?S.calib.y||1:1,W=PW(),H=PH(),pages=[];
    for(const i of idx){
      const src=S.pages[i],items=src.items.filter(it=>it.img&&S.imgs[it.img]);
      if(!items.length&&!o.duplex)continue;
      const back=o.duplex&&i%2===1;
      const frames=items.map(it=>{let x=it.x,y=it.y;
        if(back&&o.flip==='long')x=W-it.x-it.w;else if(back&&o.flip==='short')y=H-it.y-it.h;
        return{item:it,key:it.img,x:x*cx,y:y*cy,w:it.w*cx,h:it.h*cy,ow:it.w,oh:it.h,cx,cy,fit:it.fit,border:it.bstyle==='none'?0:(it.border||0),bstyle:it.bstyle,bcolor:it.bcolor||'#000000',ox:x,oy:y};});
      pages.push({idx:i,w:W,h:H,frames,back});
    }
    return{opts:o,pages,cx,cy};
  },
  fitGeom(fit,fw,fh,iw,ih,it){
    const fa=fw/fh,ia=iw/ih;
    if(fit==='free'&&it){const e=S.imgs[it.img],r=View.freeRect(it,e);const vx0=Math.max(0,r.x),vy0=Math.max(0,r.y),vx1=Math.min(fw,r.x+r.w),vy1=Math.min(fh,r.y+r.h);
      if(vx1<=vx0||vy1<=vy0)return{dx:0,dy:0,dw:0,dh:0,sx:0,sy:0,sw:1,sh:1,crop:true,empty:true};
      return{dx:vx0,dy:vy0,dw:vx1-vx0,dh:vy1-vy0,sx:(vx0-r.x)/r.w*iw,sy:(vy0-r.y)/r.h*ih,sw:(vx1-vx0)/r.w*iw,sh:(vy1-vy0)/r.h*ih,crop:true};}
    if(fit==='stretch')return{dx:0,dy:0,dw:fw,dh:fh,sx:0,sy:0,sw:iw,sh:ih,crop:false};
    if(fit==='cover'){let sw,sh;if(ia>fa){sh=ih;sw=ih*fa;}else{sw=iw;sh=iw/fa;}return{dx:0,dy:0,dw:fw,dh:fh,sx:(iw-sw)/2,sy:(ih-sh)/2,sw,sh,crop:true};}
    const s=Math.min(fw/iw,fh/ih),dw=iw*s,dh=ih*s;return{dx:(fw-dw)/2,dy:(fh-dh)/2,dw,dh,sx:0,sy:0,sw:iw,sh:ih,crop:false};
  },
  /** geometry of the image inside the frame (mm, relative to frame). Fit is computed in uncalibrated space and then scaled per axis so physical size stays exact. */
  geom(f,iw,ih){const g=this.fitGeom(f.fit,f.ow,f.oh,iw,ih,f.item);return{...g,dx:g.dx*f.cx,dw:g.dw*f.cx,dy:g.dy*f.cy,dh:g.dh*f.cy};},
  async _sniff(blob){const b=new Uint8Array(await blob.slice(0,4).arrayBuffer());if(b[0]===0xFF&&b[1]===0xD8)return'JPEG';if(b[0]===0x89&&b[1]===0x50)return'PNG';return null;},
  async _frameImage(f,o){
    const e=S.imgs[f.key],g=this.geom(f,e.w,e.h);
    if(g.empty)return{g,empty:true};
    const reqW=g.dw/25.4*o.dpi,reqH=g.dh/25.4*o.dpi;
    const native=g.crop?g.sw:e.w;
    const type=await this._sniff(e.blob);
    if(!g.crop&&type&&native<=reqW*1.02){return{data:await blobToDataURL(e.blob),type,alias:f.key,g,px:[e.w,e.h]};}
    // resample (down only, never upscale): output pixels = min(requested, native crop)
    const pw=Math.max(1,Math.round(Math.min(reqW,g.sw))),ph=Math.max(1,Math.round(Math.min(reqH,g.sh)));
    const bmp=await Img.bitmap(f.key),c=newCanvas(pw,ph),x=c.getContext('2d');x.fillStyle='#fff';x.fillRect(0,0,pw,ph);x.imageSmoothingQuality='high';
    x.drawImage(bmp,g.sx,g.sy,g.sw,g.sh,0,0,pw,ph);bmp.close&&bmp.close();
    return{data:c.toDataURL('image/jpeg',o.q),type:'JPEG',alias:null,g,px:[pw,ph]};
  },
  _hex(h){const m=/^#?([0-9a-f]{6})$/i.exec(h||'');const n=m?parseInt(m[1],16):0;return[(n>>16)&255,(n>>8)&255,n&255];},
  _marks(f){const l=3,off=1.5+(f.border||0),{x,y,w,hh=f.h}=f,r=x+w,b=y+f.h,L=[];
    [[x,y,-1,-1],[r,y,1,-1],[x,b,-1,1],[r,b,1,1]].forEach(([cx,cy,sx,sy])=>{L.push([cx+sx*off,cy,cx+sx*(off+l),cy],[cx,cy+sy*off,cx,cy+sy*(off+l)]);});return L;},
  /** build the PDF (jsPDF). onProgress(i,n) ; st = Busy state for cancel */
  async buildPdf(o,st){
    const m=this.model(o);o=m.opts;if(!m.pages.length)throw new Error('empty');
    const {jsPDF}=window.jspdf,W=PW(),H=PH(),orient=W>H?'l':'p';
    const pdf=new jsPDF({unit:'mm',format:[W,H],orientation:orient,compress:true});
    for(let pi=0;pi<m.pages.length;pi++){
      if(st&&st.cancelled)throw new Error('cancelled');
      st&&st.set((pi)/m.pages.length,t('ex_busy',pi+1,m.pages.length));
      if(pi)pdf.addPage([W,H],orient);
      for(const f of m.pages[pi].frames){
        const im=await this._frameImage(f,o),g=im.g;
        if(!im.empty)pdf.addImage(im.data,im.type,f.x+g.dx,f.y+g.dy,g.dw,g.dh,im.alias||undefined,'FAST');
        if(f.border>0){const[r,gg,b]=this._hex(f.bcolor);pdf.setDrawColor(r,gg,b);pdf.setLineWidth(f.border);pdf.setLineDashPattern(f.bstyle==='dashed'?[2,1.2]:[],0);pdf.rect(f.x-f.border/2,f.y-f.border/2,f.w+f.border,f.h+f.border);pdf.setLineDashPattern([],0);}
        if(o.cropMarks){pdf.setDrawColor(0,0,0);pdf.setLineWidth(.1);this._marks(f).forEach(([a,b,c,d])=>pdf.line(a,b,c,d));}
        await sleep(0);
      }
    }
    return pdf.output('blob');
  },
  /** async generator of page canvases at o.dpi (for PNG/JPEG); each canvas is page-size mm * dpi/25.4 */
  async *render(o,st){
    const m=this.model(o);o=m.opts;const k=o.dpi/25.4;
    for(let pi=0;pi<m.pages.length;pi++){
      if(st&&st.cancelled)throw new Error('cancelled');
      st&&st.set(pi/m.pages.length,t('ex_busy',pi+1,m.pages.length));
      const pg=m.pages[pi],c=newCanvas(Math.round(pg.w*k),Math.round(pg.h*k)),x=c.getContext('2d');x.fillStyle='#fff';x.fillRect(0,0,c.width,c.height);x.imageSmoothingQuality='high';
      for(const f of pg.frames){
        const e=S.imgs[f.key],g=this.geom(f,e.w,e.h),bmp=await Img.bitmap(f.key);
        if(!g.empty)x.drawImage(bmp,g.sx,g.sy,g.sw,g.sh,(f.x+g.dx)*k,(f.y+g.dy)*k,g.dw*k,g.dh*k);bmp.close&&bmp.close();
        if(f.border>0){x.strokeStyle=f.bcolor;x.lineWidth=f.border*k;x.setLineDash(f.bstyle==='dashed'?[2*k,1.2*k]:[]);x.strokeRect((f.x-f.border/2)*k,(f.y-f.border/2)*k,(f.w+f.border)*k,(f.h+f.border)*k);x.setLineDash([]);}
        if(o.cropMarks){x.strokeStyle='#000';x.lineWidth=Math.max(1,.1*k);this._marks(f).forEach(([a,b,cc,d])=>{x.beginPath();x.moveTo(a*k,b*k);x.lineTo(cc*k,d*k);x.stroke();});}
        await sleep(0);
      }
      yield{canvas:c,page:pg.idx,w:pg.w,h:pg.h};
    }
  },
  /* ---- user flows ---- */
  async dialog(){
    const D=Object.assign(this.defaults(),this.last,{cropMarks:this.last.cropMarks??!!S.set.cropMarks,q:this.last.q??(S.set.jpegQ||.93)});
    const f={};const seg=(k,opts)=>{const w=h('div',{class:'seg'});opts.forEach(([v,lb])=>w.append(h('button',{type:'button',class:D[k]===v?'on':'',onclick:()=>{D[k]=v;[...w.children].forEach(b=>b.classList.toggle('on',b===w.querySelector(`[data-v="${v}"]`)));upd();},'data-v':v},lb)));return w;};
    const rng=h('input',{class:'in',placeholder:t('ex_rangeHint'),value:D.range,style:{width:'110px'},oninput:e=>D.range=e.target.value});
    const dpi=h('select',{class:'in',onchange:e=>D.dpi=+e.target.value},...[150,300,600].map(v=>h('option',{value:v,selected:D.dpi===v},v)));
    const q=h('input',{type:'number',class:'in',min:50,max:100,value:Math.round(D.q*100),onchange:e=>D.q=clamp(+e.target.value,50,100)/100});
    const nm=h('input',{class:'in',value:D.name,style:{width:'100%'},oninput:e=>D.name=e.target.value});
    const flip=h('select',{class:'in',onchange:e=>D.flip=e.target.value},...['long','short'].map(v=>h('option',{value:v,selected:D.flip===v},t('flip_'+v))));
    const chk=(k,lb,def)=>h('label',{class:'chk'},h('input',{type:'checkbox',checked:!!D[k],onchange:e=>D[k]=e.target.checked}),lb);
    const fac=h('div',{class:'muted small'});const upd=()=>{rng.style.display=D.pages==='range'?'':'none';dpi.disabled=D.fmt==='pdf'&&false;q.parentElement.style.display=D.fmt==='png'?'none':'';fac.textContent=D.calib?t('ex_factor',(S.calib.x||1).toFixed(3),(S.calib.y||1).toFixed(3)):'';};
    const body=h('div',{class:'form'},
      h('div',{class:'row'},h('label',{},t('ex_fmt')),seg('fmt',[['pdf','PDF'],['png','PNG'],['jpeg','JPEG']])),
      h('div',{class:'row'},h('label',{},t('ex_dpi')),dpi),
      h('div',{class:'row'},h('label',{},t('ex_pages')),seg('pages',[['cur',t('ex_cur')],['all',t('ex_allp')],['range',t('ex_range')]]),rng),
      h('div',{class:'row'},h('label',{},t('ex_q')),q),
      chk('duplex',t('ex_duplex')),h('div',{class:'row'},h('label',{},t('ex_flip')),flip),chk('cropMarks',t('ex_marks')),chk('calib',t('ex_calib')),fac,
      h('label',{},t('ex_name'),nm),h('div',{class:'note small'},t('ex_margin',S.margin)+' '+t('ex_nat')));
    upd();
    const r=await modal({title:t('ex_title'),body,wide:false,buttons:[{label:t('ex_prevTitle'),value:'prev'},{label:t('cancel'),value:null},{label:t('ex_go'),kind:'primary',value:'go'}]});
    this.last={...D};
    if(r==='prev')return this.preview(D);
    if(r==='go')return this.run(D);
  },
  async run(o){
    o=Object.assign(this.defaults(),o||{});const m=this.model(o);if(!m.pages.length){toast(t('ex_none'),'bad');return;}
    const st=Busy.start(t('ex_busy',1,m.pages.length));const base=(o.name||'id-print').replace(/[\\/:*?"<>|]+/g,'_');
    try{
      if(o.fmt==='pdf'){download(await this.buildPdf(o,st),base+'.pdf');}
      else{
        const type=o.fmt==='png'?'image/png':'image/jpeg',ext=o.fmt==='png'?'png':'jpg',files=[];
        for await(const p of this.render(o,st)){files.push({name:`${base}-${p.page+1}.${ext}`,blob:await canvasToBlob(p.canvas,type,o.q)});await sleep(0);}
        if(files.length===1)download(files[0].blob,files[0].name);
        else{const z=new JSZip();files.forEach(f=>z.file(f.name,f.blob));download(await z.generateAsync({type:'blob'}),base+'.zip');}
      }
      toast(t('ex_done'));
    }catch(e){if(e.message!=='cancelled'){console.error(e);toast(String(e.message||e),'bad');}}
    finally{st.done();}
  },
  /* ---- DOM model of pages (print + preview) ---- */
  pageDom(pg,opts,{raw=false}={}){
    const d=h('div',{class:'ppage',style:{position:'relative',width:pg.w+'mm',height:pg.h+'mm',background:'#fff',overflow:'hidden',breakAfter:'page',pageBreakAfter:'always',boxSizing:'border-box'}});
    pg.frames.forEach(f=>{
      const e=S.imgs[f.key],g=this.geom(f,e.w,e.h);
      if(f.border>0){d.append(h('div',{style:{position:'absolute',left:(f.x-f.border)+'mm',top:(f.y-f.border)+'mm',width:(f.w+2*f.border)+'mm',height:(f.h+2*f.border)+'mm',boxSizing:'border-box',border:`${f.border}mm ${f.bstyle==='dashed'?'dashed':'solid'} ${f.bcolor}`}}));}
      if(!g.empty)d.append(h('div',{class:'pf',style:{position:'absolute',left:f.x+'mm',top:f.y+'mm',width:f.w+'mm',height:f.h+'mm',overflow:'hidden'}},h('img',{src:e.url,style:{position:'absolute',display:'block',maxWidth:'none',width:(e.w*g.dw/g.sw)+'mm',height:(e.h*g.dh/g.sh)+'mm',left:(g.dx-g.sx*g.dw/g.sw)+'mm',top:(g.dy-g.sy*g.dh/g.sh)+'mm'}})));
      if(opts.cropMarks)this._marks(f).forEach(([a,b,c,dd])=>{const hz=b===dd;d.append(h('div',{style:{position:'absolute',background:'#000',left:Math.min(a,c)+'mm',top:Math.min(b,dd)+'mm',width:(hz?Math.abs(c-a):.1)+'mm',height:(hz?.1:Math.abs(dd-b))+'mm'}}));});
    });
    return d;
  },
  _pageStyle(w,hh){let st=$('#printStyle');if(!st){st=document.createElement('style');st.id='printStyle';document.head.appendChild(st);}st.textContent=`@page{size:${w}mm ${hh}mm;margin:0}`;},
  /** fill #printRoot with true-size pages; returns number of pages */
  buildPrintDom(o){
    const m=this.model(o),root=$('#printRoot');root.innerHTML='';this._pageStyle(PW(),PH());
    m.pages.forEach((pg,i)=>{const d=this.pageDom(pg,m.opts);if(i===m.pages.length-1){d.style.breakAfter='auto';d.style.pageBreakAfter='auto';}root.append(d);});
    return m.pages.length;
  },
  _estimateWarn(){const out=[];S.pages.forEach(p=>p.items.forEach(i=>{if(!i.img)return;const d=i.typeId&&Lib.get(i.typeId);if(d&&d.status==='estimate')out.push(t('ck_est',i.label||Lib.name(i.typeId)));}));return out;},
  async print(o){
    o=Object.assign(this.defaults(),this.last,o||{},{pages:(o&&o.pages)||'all'});
    const r=Check.run();if(r.some(x=>x.msg===t('ck_empty'))){toast(t('ck_empty'),'bad');return;}
    const warns=r.filter(x=>x.lv!=='info').map(x=>x.msg).concat(this._estimateWarn());
    if(warns.length){const ok=await modal({title:t('ex_confirmPrint'),body:h('div',{class:'form'},...warns.slice(0,12).map(w=>h('div',{class:'note warn small'},w)),warns.length>12?h('div',{class:'muted small'},'…+'+(warns.length-12)):null,h('div',{class:'note small'},t('ex_printHint'))),buttons:[{label:t('cancel'),value:false},{label:t('ex_printAnyway'),kind:'primary',value:true}]});if(!ok)return;}
    else toast(t('ex_printHint'));
    const n=this.buildPrintDom(o);if(!n){toast(t('ex_none'),'bad');return;}
    await Promise.all([...$('#printRoot').querySelectorAll('img')].map(i=>i.decode?i.decode().catch(()=>{}):0));
    const clean=()=>{$('#printRoot').innerHTML='';window.removeEventListener('afterprint',clean);};window.addEventListener('afterprint',clean);
    setTimeout(()=>window.print(),60);
  },
  async preview(o){
    o=Object.assign(this.defaults(),this.last,o||{});const m=this.model(o);
    const wrap=h('div',{style:{display:'flex',flexDirection:'column',gap:'18px',alignItems:'center',background:'var(--work)',padding:'18px',borderRadius:'10px',overflow:'auto',maxHeight:'62vh'}});
    const avail=Math.min(560,innerWidth-120),scale=avail/(PW()*MM);
    if(!m.pages.length)wrap.append(h('div',{class:'muted'},t('ex_none')));
    m.pages.forEach((pg,i)=>{const dom=this.pageDom(pg,m.opts);dom.style.breakAfter='auto';dom.style.transform=`scale(${scale})`;dom.style.transformOrigin='0 0';dom.style.position='absolute';dom.style.left='0';dom.style.top='0';dom.style.boxShadow='var(--shadow)';
      wrap.append(h('div',{},h('div',{class:'muted small',style:{marginBottom:'4px'}},t('ex_sheet',pg.idx+1,pg.w,pg.h)+(pg.back?' ('+t('sideB')+')':'')),h('div',{style:{width:pg.w*MM*scale+'px',height:pg.h*MM*scale+'px',position:'relative',direction:'ltr'}},dom)));});
    const warns=Check.run().filter(x=>x.lv!=='info').map(x=>x.msg).concat(this._estimateWarn());
    const body=h('div',{class:'form'},wrap,warns.length?h('div',{},h('b',{},t('ex_warnings')),...warns.slice(0,8).map(w=>h('div',{class:'note warn small',style:{marginTop:'4px'}},w))):h('div',{class:'note small'},t('ck_ok')));
    const r=await modal({title:t('ex_prevTitle'),wide:true,body,buttons:[{label:t('close'),value:null},{label:t('ex_title')+'…',value:'exp'},{label:t('ex_print'),kind:'primary',value:'print'}]});
    if(r==='exp')this.dialog();else if(r==='print')this.print(o);
  },
  /* ---- calibration ---- */
  _calPage(){ // raw mm geometry, no calibration
    const W=PW(),H=PH(),d=h('div',{class:'ppage',style:{position:'relative',width:W+'mm',height:H+'mm',background:'#fff',overflow:'hidden',fontFamily:'sans-serif',fontSize:'3mm'}});
    const ln=(x,y,w,hh)=>d.append(h('div',{style:{position:'absolute',background:'#000',left:x+'mm',top:y+'mm',width:w+'mm',height:hh+'mm'}}));
    const X=20,Y=30;ln(X,Y,100,.3);ln(X,Y,.3,100);
    for(let i=0;i<=100;i+=10){ln(X+i-.15,Y-(i%50?2:4),.3,i%50?2:4);ln(X-(i%50?2:4),Y+i-.15,i%50?2:4,.3);if(i%50===0){d.append(h('div',{style:{position:'absolute',left:(X+i+1)+'mm',top:(Y-8)+'mm'}},i+''));d.append(h('div',{style:{position:'absolute',left:(X+2)+'mm',top:(Y+i)+'mm'}},i+''));}}
    ln(X+110,Y,.3,54);ln(X+110+85.6-.3,Y,.3,54);ln(X+110,Y,85.6,.3);ln(X+110,Y+54-.3,85.6,.3);
    d.append(h('div',{style:{position:'absolute',left:(X+110)+'mm',top:(Y+56)+'mm',width:'86mm'}},'85.6 × 54 mm'));
    d.append(h('div',{style:{position:'absolute',left:X+'mm',top:(Y+110)+'mm',width:(W-2*X)+'mm',lineHeight:1.5}},'ID Print — calibration: horizontal line = 100 mm, vertical line = 100 mm, rectangle = 85.6 × 54 mm. Print at Actual size / 100%.'));
    return d;
  },
  printCalibPage(){const root=$('#printRoot');root.innerHTML='';this._pageStyle(PW(),PH());root.append(this._calPage());const clean=()=>{root.innerHTML='';window.removeEventListener('afterprint',clean);};window.addEventListener('afterprint',clean);setTimeout(()=>window.print(),60);},
  calibPdf(){const {jsPDF}=window.jspdf,W=PW(),H=PH(),p=new jsPDF({unit:'mm',format:[W,H],orientation:W>H?'l':'p'}),X=20,Y=30;p.setLineWidth(.3);p.line(X,Y,X+100,Y);p.line(X,Y,X,Y+100);
    for(let i=0;i<=100;i+=10){const l=i%50?2:4;p.line(X+i,Y-l,X+i,Y);p.line(X-l,Y+i,X,Y+i);}p.rect(X+110,Y,85.6,54);p.setFontSize(9);p.text('100 mm',X+2,Y-6);p.text('85.6 x 54 mm',X+110,Y+60);p.text('ID Print calibration - print at Actual size / 100%',X,Y+115);return p.output('blob');},
  async calibrate(){
    const c=S.calib||{x:1,y:1,apply:true};
    const mh=h('input',{type:'number',class:'in',step:.1,min:50,max:150,value:100,style:{width:'90px'}}),mv=h('input',{type:'number',class:'in',step:.1,min:50,max:150,value:100,style:{width:'90px'}});
    const ap=h('input',{type:'checkbox',checked:!!c.apply}),cur=h('div',{class:'note small'},t('cal_cur',c.x.toFixed(3),c.y.toFixed(3)));
    const body=h('div',{class:'form'},h('div',{class:'note small'},t('cal_intro')),h('div',{class:'btnrow'},h('button',{class:'btn',onclick:()=>{box.close(null);setTimeout(()=>Export.printCalibPage(),50);}},t('cal_printTest')),h('button',{class:'btn',onclick:()=>download(Export.calibPdf(),'calibration.pdf')},t('cal_pdfTest'))),
      h('div',{class:'row'},h('label',{style:{flex:1}},t('cal_h')),mh),h('div',{class:'row'},h('label',{style:{flex:1}},t('cal_v')),mv),h('label',{class:'chk'},ap,t('cal_apply')),cur);
    let box;
    const r=await modal({title:t('cal_title'),body,buttons:[{label:t('cal_reset'),value:'reset'},{label:t('cancel'),value:null},{label:t('cal_save'),kind:'primary',value:'save'}],ready:b=>{box=b;}});
    if(r==='reset'){S.calib={x:1,y:1,apply:!!ap.checked};LS.set('idp.calib',S.calib);toast(t('cal_saved'));}
    else if(r==='save'){const a=+mh.value,b=+mv.value;if(!(a>50&&b>50)){toast(t('cal_bad'),'bad');return;}S.calib={x:r1(100/a*1e4)/1e4>0?Math.round(100/a*1e4)/1e4:1,y:Math.round(100/b*1e4)/1e4,apply:!!ap.checked};LS.set('idp.calib',S.calib);toast(t('cal_saved'));}
  }
};
