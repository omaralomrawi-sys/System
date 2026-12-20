/* ---------- workspace view: stage, rulers, frames, selection, drag/resize/marquee, guides, actions ---------- */
I18N({a_free:['تعبئة يدوية (اسحب الصورة داخل الإطار)','Manual fill (drag image inside frame)'],adjHint:['اسحب الصورة لتحريكها • اسحب المقابض الخضراء أو العجلة لتغيير الحجم (Shift = تمديد حر) • Esc للإنهاء','Drag to move the image inside the frame • wheel to zoom • Esc or click outside to finish'],fit_free:['يدوي','Manual'],pr_izoom:['تكبير الصورة','Image zoom'],tt_zout:['تصغير (-)','Zoom out (-)'],tt_zin:['تكبير (+)','Zoom in (+)'],tt_z100:['100% – الحجم الحقيقي (Ctrl+1)','100% – true size (Ctrl+1)'],tt_zfit:['ملاءمة الصفحة (Ctrl+0)','Fit page (Ctrl+0)'],tt_zfitw:['ملاءمة العرض (Ctrl+2)','Fit width (Ctrl+2)'],tt_hand:['أداة التحريك (مسافة)','Pan tool (Space)'],
 emptyFrame:['إطار فارغ','Empty frame'],dropHere:['اسحب صورة إلى هنا أو انقر مرتين','Drop an image here or double-click'],lowDpi:['{0} DPI','{0} DPI'],outside:['خارج منطقة الطباعة','Outside printable area'],
 hintWork:['اسحب الملفات إلى الصفحة • Space للتحريك • Ctrl+عجلة للتكبير','Drop files onto the page • Space to pan • Ctrl+wheel to zoom'],
 a_rotR:['تدوير 90° يمين','Rotate 90° right'],a_rotL:['تدوير 90° يسار','Rotate 90° left'],a_rot180:['تدوير 180°','Rotate 180°'],a_edit:['تحرير / قص…','Edit / crop…'],a_replace:['استبدال الصورة…','Replace image…'],a_clear:['إفراغ الإطار','Empty frame'],
 a_dup:['تكرار','Duplicate'],a_del:['حذف','Delete'],a_delpair:['حذف الوجهين','Delete both faces'],a_swap:['تبديل الوجه والظهر','Swap front/back'],a_front:['إحضار للأمام','Bring to front'],a_swapwh:['تبديل الطول/العرض','Swap W/H'],a_realsize:['استعادة الحجم الحقيقي','Restore real size'],
 a_copy:['نسخ','Copy'],a_cut:['قص','Cut'],a_paste:['لصق','Paste'],a_selAll:['تحديد الكل','Select all'],a_addPair:['إضافة وجه + ظهر هنا','Add front + back here'],a_addFrame:['إضافة إطار هنا','Add frame here'],a_resetImg:['العودة للأصل','Reset to original'],
 imgNoDocs:['لا توجد مساحة فارغة لإضافة المزيد','No free space'],
 sizeMismatch:['الحجم ≠ الحجم القياسي','Size differs from library'],moveLocked:['الإطار مقفول','Frame is locked'],pageOf:['صفحة {0} من {1}','Page {0} of {1}']});
const App={
  renderAll(){View.render();Panels&&Panels.refresh&&Panels.refresh();},
  changed(){View.updateChrome();Auto&&Auto.schedule&&Auto.schedule();},
  syncPageControls(){Panels&&Panels.syncPage&&Panels.syncPage();},
  fitView(){View.fit(S.view.fit==='width'?'width':'page');}
};
const View={
  pad:56,
  scale(){return S.view.zoom*MM;},          // CSS px per mm
  els(){this.work=$('#work');this.stage=$('#stage');this.pageEl=$('#page');this.frames=$('#frames');this.ov=$('#overlay');},
  init(){
    this.els();
    const ro=new ResizeObserver(()=>{if(S.view.fit==='page'||S.view.fit==='width')View.fit(S.view.fit,true);else View.layout();View.drawRulers();Panels&&Panels.autoCompact&&Panels.autoCompact();});
    ro.observe(this.work);
    this.work.addEventListener('scroll',()=>{View.drawRulers();View.positionFloat();},{passive:true});
    this.work.addEventListener('wheel',e=>{
      if(View.adjust){const it=getItem(View.adjust);if(it&&it.img){e.preventDefault();const r=View.freeRect(it,S.imgs[it.img]),f=e.deltaY<0?1.05:1/1.05,cx=r.x+r.w/2,cy=r.y+r.h/2;View.setRect(it,{x:cx-r.w*f/2,y:cy-r.h*f/2,w:r.w*f,h:r.h*f});View.render();Panels.refreshProps&&Panels.refreshProps();S.dirty=true;return;}}
      if(e.ctrlKey||e.metaKey){e.preventDefault();View.zoomAt(S.view.zoom*(e.deltaY<0?1.1:1/1.1),e.clientX,e.clientY);}},{passive:false});
    this.work.addEventListener('pointerdown',e=>Drag.down(e));
    this.work.addEventListener('dblclick',e=>View.dbl(e));
    this.work.addEventListener('contextmenu',e=>View.ctx(e));
    ['dragenter','dragover'].forEach(n=>this.work.addEventListener(n,e=>{e.preventDefault();e.dataTransfer.dropEffect='copy';View.dragOver(e);}));
    this.work.addEventListener('dragleave',e=>{if(!this.work.contains(e.relatedTarget))View.dragOver(null);});
    this.work.addEventListener('drop',e=>{e.preventDefault();View.dragOver(null);Import.handleDrop(e,View.frameAt(e),View.pagePt(e));});
    $('#zIn').onclick=()=>View.zoomAt(S.view.zoom*1.2);$('#zOut').onclick=()=>View.zoomAt(S.view.zoom/1.2);
    $('#zPct').onclick=()=>View.setZoom(1);$('#zFit').onclick=()=>View.fit('page');$('#zFitW').onclick=()=>View.fit('width');
    $('#zHand').onclick=()=>{View.handTool=!View.handTool;$('#zHand').classList.toggle('on',View.handTool);View.work.classList.toggle('pan',View.handTool);};
    $('#hint').textContent=t('hintWork');
  },
  setZoom(z,keepFit){S.view.zoom=clamp(z,.1,6);if(!keepFit)S.view.fit='manual';this.layout();this.render();this.drawRulers();$('#zPct').textContent=Math.round(S.view.zoom*100)+'%';},
  zoomAt(z,cx,cy){
    const w=this.work,r=w.getBoundingClientRect();cx=cx??r.left+r.width/2;cy=cy??r.top+r.height/2;
    const pr=this.pageEl.getBoundingClientRect(),mx=(cx-pr.left)/this.scale(),my=(cy-pr.top)/this.scale();
    this.setZoom(z);const pr2=this.pageEl.getBoundingClientRect();w.scrollLeft+=pr2.left+mx*this.scale()-cx;w.scrollTop+=pr2.top+my*this.scale()-cy;this.drawRulers();this.positionFloat();
  },
  fit(mode,quiet){
    const w=this.work,aw=w.clientWidth-2*this.pad,ah=w.clientHeight-2*this.pad;if(aw<=0||ah<=0)return;
    const zw=aw/(PW()*MM),zh=ah/(PH()*MM);S.view.fit=mode;
    S.view.zoom=clamp(mode==='width'?zw:Math.min(zw,zh),.1,6);
    this.layout();this.render();this.drawRulers();$('#zPct').textContent=Math.round(S.view.zoom*100)+'%';
    if(!quiet)w.scrollTop=0;
  },
  layout(){
    const sc=this.scale(),pw=PW()*sc,ph=PH()*sc,W=this.work.clientWidth,pad=this.pad;
    const sw=Math.max(W-0,pw+2*pad),sh=ph+2*pad;
    this.stage.style.width=sw+'px';this.stage.style.height=sh+'px';
    this.pageEl.style.width=pw+'px';this.pageEl.style.height=ph+'px';this.pageEl.style.left=Math.max(pad,(sw-pw)/2)+'px';this.pageEl.style.top=pad+'px';
    const m=S.margin*sc,mb=$('#marginBox');mb.style.cssText=`left:${m}px;top:${m}px;right:${m}px;bottom:${m}px`;
    const g=$('#pageGrid');if(S.set.grid){const gs=S.set.gridMm*sc;g.style.backgroundImage=`linear-gradient(to right,rgba(80,100,140,.18) 1px,transparent 1px),linear-gradient(to bottom,rgba(80,100,140,.18) 1px,transparent 1px)`;g.style.backgroundSize=gs+'px '+gs+'px';}else g.style.backgroundImage='none';
    $('#workWrap').classList.toggle('norulers',!S.set.rulers);
  },
  pageRect(){return this.pageEl.getBoundingClientRect();},
  pagePt(ev){const r=this.pageRect(),s=this.scale();return{x:(ev.clientX-r.left)/s,y:(ev.clientY-r.top)/s};},
  /* ---- rulers ---- */
  drawRulers(){
    if(!S.set.rulers)return;
    const dpr=devicePixelRatio||1,css=getComputedStyle(document.documentElement);const fg=css.getPropertyValue('--txt').trim()||'#223',bg=css.getPropertyValue('--panel').trim()||'#fff',ac=css.getPropertyValue('--acc').trim()||'#36f';
    const sc=this.scale(),w=this.work,pl=this.pageEl.offsetLeft-w.scrollLeft,pt=this.pageEl.offsetTop-w.scrollTop;
    const steps=[1,2,5,10,20,50,100];let step=steps.find(s=>s*sc>=7)||100;const lab=steps.find(s=>s*sc>=38)||100;
    const drawOne=(cv,horiz)=>{
      const len=horiz?w.clientWidth:w.clientHeight;const W=horiz?len:22,H=horiz?22:len;
      if(cv.width!==Math.round(W*dpr)||cv.height!==Math.round(H*dpr)){cv.width=Math.round(W*dpr);cv.height=Math.round(H*dpr);}
      const x=cv.getContext('2d');x.setTransform(dpr,0,0,dpr,0,0);x.fillStyle=bg;x.fillRect(0,0,W,H);x.fillStyle=fg;x.strokeStyle=fg;x.lineWidth=1;x.font='10px '+getComputedStyle(document.body).fontFamily;x.textBaseline='top';
      const off=horiz?pl:pt,total=horiz?PW():PH();
      x.fillStyle='rgba(120,130,150,.10)';if(horiz)x.fillRect(off,0,total*sc,H);else x.fillRect(0,off,W,total*sc);
      x.fillStyle=fg;x.globalAlpha=.8;
      for(let mm=0;mm<=total+.001;mm+=step){const p=off+mm*sc;if(p<-20||p>len+20)continue;const major=mm%lab===0,mid=mm%(lab/ (lab>=10?2:1))===0;const l=major?12:(mm%(step*5)===0?8:5);
        x.beginPath();if(horiz){x.moveTo(p+.5,22);x.lineTo(p+.5,22-l);}else{x.moveTo(22,p+.5);x.lineTo(22-l,p+.5);}x.stroke();
        if(major){if(horiz){x.fillText(String(mm),p+3,2);}else{x.save();x.translate(2,p+3);x.rotate(-Math.PI/2);x.textAlign='right';x.fillText(String(mm),0,0);x.restore();}}}
      x.globalAlpha=1;
      // selection extent + pointer marker
      const sel=selItems();if(sel.length){const a=horiz?Math.min(...sel.map(i=>i.x)):Math.min(...sel.map(i=>i.y)),b=horiz?Math.max(...sel.map(i=>i.x+i.w)):Math.max(...sel.map(i=>i.y+i.h));x.fillStyle=ac;x.globalAlpha=.25;if(horiz)x.fillRect(off+a*sc,0,(b-a)*sc,H);else x.fillRect(0,off+a*sc,W,(b-a)*sc);x.globalAlpha=1;}
      if(View.ptr){const p=off+(horiz?View.ptr.x:View.ptr.y)*sc;x.strokeStyle=ac;x.beginPath();if(horiz){x.moveTo(p+.5,0);x.lineTo(p+.5,22);}else{x.moveTo(0,p+.5);x.lineTo(22,p+.5);}x.stroke();}
    };
    drawOne($('#rulerH'),true);drawOne($('#rulerV'),false);
  },
  /* ---- frames ---- */
  effDpi(it){const e=it.img&&S.imgs[it.img];if(!e)return null;const ar=e.w/e.h,fa=it.w/it.h;let iw=it.w,ih=it.h; // printed image size in mm (contain)
    if(it.fit==='contain'){if(ar>fa)ih=it.w/ar;else iw=it.h*ar;}else if(it.fit==='cover'){if(ar>fa)iw=it.h*ar;else ih=it.w/ar;}else if(it.fit==='free'){const r=View.freeRect(it,e);iw=r.w;ih=r.h;}
    return Math.round(Math.min(e.w/(iw/25.4),e.h/(ih/25.4)));},
  frameEl(it){
    const sc=this.scale(),e=it.img&&S.imgs[it.img];
    const f=h('div',{class:'frame'+(e?' has':'')+(S.sel.has(it.id)?' sel':'')+(it.lock?' lk':'')+(it.grp?' grpd':''),'data-id':it.id});
    f.style.cssText=`left:${it.x*sc}px;top:${it.y*sc}px;width:${it.w*sc}px;height:${it.h*sc}px;`;
    if(it.border>0&&it.bstyle!=='none')f.style.border=`${Math.max(.6,it.border*sc)}px ${it.bstyle==='dashed'?'dashed':'solid'} ${it.bcolor||'#000'}`;else f.style.border='1px dashed #c3c9d6';
    f.style.boxSizing='border-box';
    if(e){
      let st={objectFit:it.fit==='stretch'?'fill':it.fit};
      if(it.fit==='free'){const g=View.freeGeom(it,e);st={objectFit:'fill',inset:'auto',left:g.left+'px',top:g.top+'px',width:g.w+'px',height:g.h+'px'};}
      f.append(h('div',{class:'clip'},h('img',{src:e.url,draggable:'false',style:st})));
      if(View.adjust===it.id)f.classList.add('adj');
    }
    else f.append(h('div',{class:'empty',html:ic('image',Math.min(22,Math.max(12,it.h*sc/4)))+(it.w*sc>90?`<span>${esc(it.label||t('emptyFrame'))}</span>`:'')}));
    if(it.label&&e&&it.h*sc>40&&S.set.showLabels)f.append(h('div',{class:'lbl'},it.label));
    // badges
    const dpi=this.effDpi(it);
    if(dpi&&dpi<200&&it.w*sc>70){f.append(h('div',{class:'badge '+(dpi<120?'bad':'warn'),title:t('lowDpi',dpi)},t('lowDpi',dpi)));}
    if(!Layout.inside(it,0))f.style.outline='2px solid var(--bad)';
    if(S.sel.has(it.id)&&S.sel.size===1&&!it.lock)['nw','n','ne','e','se','s','sw','w'].forEach(d=>f.append(h('div',{class:'h','data-d':d})));
    return f;
  },
  render(){
    this.layout();this.frames.innerHTML='';
    page().items.forEach(it=>this.frames.append(this.frameEl(it)));
    this.updateChrome();this.positionFloat();this.drawRulers();this.drawAdjust();
  },
  updateChrome(){
    const n=page().items.length,filled=S.pages.reduce((a,p)=>a+p.items.filter(i=>i.img).length,0);
    const set=(id,v)=>{const e=$(id);if(e)e.textContent=v;};
    set('#docCount',t('docCount',filled,S.pages.reduce((a,p)=>a+p.items.length,0)));
    set('#paperInfo',(S.paper.id==='custom'?`${S.paper.w}×${S.paper.h}`:S.paper.id)+' · '+PW()+'×'+PH()+' mm');
    $('#bUndo').disabled=!Hist.u.length;$('#bRedo').disabled=!Hist.r.length;
    const pl=$('#pgList');if(pl){pl.innerHTML='';S.pages.forEach((p,i)=>pl.append(h('button',{class:'pgb'+(i===S.cur?' on':''),onclick:()=>{S.cur=i;S.sel=new Set();App.renderAll();}},i+1)));}
    $('#pgDel').disabled=S.pages.length<2;
    $('#zPct').textContent=Math.round(S.view.zoom*100)+'%';
    $('#hint').style.display=S.pages.every(p=>p.items.every(i=>!i.img))?'':'none';
  },
  /** manual fill: the image occupies an arbitrary rectangle (gx,gy,gw,gh in mm, relative to the frame); the frame clips it. */
  rectFor(it,e,mode){const fw=it.w,fh=it.h;
    if(mode==='stretch')return{x:0,y:0,w:fw,h:fh};
    const s=mode==='cover'?Math.max(fw/e.w,fh/e.h):Math.min(fw/e.w,fh/e.h),w=e.w*s,hh=e.h*s;return{x:(fw-w)/2,y:(fh-hh)/2,w,h:hh};},
  freeRect(it,e){if(it.gw>0&&it.gh>0)return{x:it.gx||0,y:it.gy||0,w:it.gw,h:it.gh};return this.rectFor(it,e,'cover');},
  setRect(it,r){it.gx=r1(r.x);it.gy=r1(r.y);it.gw=r1(Math.max(2,r.w));it.gh=r1(Math.max(2,r.h));},
  freeGeom(it,e){const sc=this.scale(),r=this.freeRect(it,e);return{w:r.w*sc,h:r.h*sc,left:r.x*sc,top:r.y*sc};},
  startAdjust(it){if(!it||!it.img)return;const e=S.imgs[it.img];hist(t('a_free'));
    if(it.fit!=='free'){this.setRect(it,this.rectFor(it,e,it.fit==='contain'||it.fit==='cover'||it.fit==='stretch'?it.fit:'cover'));it.fit='free';}
    this.adjust=it.id;S.sel=new Set([it.id]);App.renderAll();$('#hint').style.display='';$('#hint').textContent=t('adjHint');},
  /** drawn in the overlay while adjusting: outline of the full image rectangle + 8 resize handles */
  drawAdjust(){
    const ov=this.ov;$$('.adjx',ov).forEach(n=>n.remove());if(!this.adjust)return;const it=getItem(this.adjust);if(!it||!it.img)return;
    const e=S.imgs[it.img],r=this.freeRect(it,e),sc=this.scale(),X=(it.x+r.x)*sc,Y=(it.y+r.y)*sc,W=r.w*sc,H=r.h*sc;
    ov.append(h('div',{class:'adjx adjbox',style:{left:X+'px',top:Y+'px',width:W+'px',height:H+'px'}}));
    [['nw',0,0],['n',.5,0],['ne',1,0],['e',1,.5],['se',1,1],['s',.5,1],['sw',0,1],['w',0,.5]].forEach(([d,fx,fy])=>ov.append(h('div',{class:'adjx ah','data-d':d,style:{left:(X+W*fx)+'px',top:(Y+H*fy)+'px'}})));
    ov.append(h('div',{class:'dim adjx',style:{left:(X+W/2)+'px',top:(Y+H+4)+'px',transform:'translate(-50%,0)'}},`${r1(r.w)} × ${r1(r.h)} mm`));
  },
  endAdjust(){if(!this.adjust)return;this.adjust=null;$('#hint').textContent=t('hintWork');App.renderAll();},
  frameAt(ev){const e=document.elementFromPoint(ev.clientX,ev.clientY);const f=e&&e.closest&&e.closest('#page .frame');return f?f.dataset.id:null;},
  dragOver(ev){$$('.frame.drop').forEach(f=>f.classList.remove('drop'));View.work.classList.toggle('over',!!ev);if(!ev)return;const id=View.frameAt(ev);if(id){const f=$(`.frame[data-id="${id}"]`);f&&f.classList.add('drop');}},
  select(ids,{add=false,toggle=false}={}){
    ids=[...ids];
    if(toggle){ids.forEach(i=>S.sel.has(i)?S.sel.delete(i):S.sel.add(i));}
    else if(add)ids.forEach(i=>S.sel.add(i));else S.sel=new Set(ids);
    $$('.frame',this.frames).forEach(f=>f.classList.toggle('sel',S.sel.has(f.dataset.id)));
    // handle visibility requires re-render of selected frame
    this.render();Panels.refreshProps&&Panels.refreshProps();
  },
  scrollTo(it){const sc=this.scale(),w=this.work;const x=this.pageEl.offsetLeft+it.x*sc,y=this.pageEl.offsetTop+it.y*sc;if(x<w.scrollLeft||x+it.w*sc>w.scrollLeft+w.clientWidth)w.scrollLeft=x-40;if(y<w.scrollTop||y+it.h*sc>w.scrollTop+w.clientHeight)w.scrollTop=y-40;},
  /* ---- floating toolbar ---- */
  positionFloat(){
    const ft=$('#floatTb'),sel=selItems();
    if(!sel.length||Drag.active){ft.classList.remove('on');return;}
    ft.innerHTML='';const one=sel.length===1?sel[0]:null;
    const B=(icn,tt,fn,on)=>ft.append(h('button',{class:'ib'+(on?' on':''),title:t(tt),onclick:e=>{e.stopPropagation();fn();}},h('span',{html:ic(icn)})));
    if(one){B('rotateL','a_rotL',()=>Act.rotate(one,-90));B('rotate','a_rotR',()=>Act.rotate(one,90));if(one.img){B('crop','a_edit',()=>Editor.open(one));B('maximize','a_free',()=>View.startAdjust(one),View.adjust===one.id);}
      if(partnerOf(one))B('swap','a_swap',()=>Act.swapPair(one));B('copy','a_dup',()=>Act.dup(one));B(one.lock?'unlock':'lock',one.lock?'unlock':'lock',()=>Layout.lock([one],!one.lock),one.lock);B('trash','a_del',()=>Act.del([one]));}
    else{B('al','al_l',()=>Layout.align(sel,'l'));B('ach','al_ch',()=>Layout.align(sel,'ch'));B('ar','al_r',()=>Layout.align(sel,'r'));B('at','al_t',()=>Layout.align(sel,'t'));B('acv','al_cv',()=>Layout.align(sel,'cv'));B('ab','al_b',()=>Layout.align(sel,'b'));
      B('dh','dist_h',()=>Layout.distribute(sel,'h'));B('dv','dist_v',()=>Layout.distribute(sel,'v'));B('group','group',()=>Layout.group(sel));B('trash','a_del',()=>Act.del(sel));}
    const sc=this.scale(),wr=$('#workWrap').getBoundingClientRect(),pr=this.pageRect();
    const x0=Math.min(...sel.map(i=>i.x)),x1=Math.max(...sel.map(i=>i.x+i.w)),y0=Math.min(...sel.map(i=>i.y));
    ft.classList.add('on');const fw=ft.offsetWidth,fh=ft.offsetHeight;
    let left=pr.left+((x0+x1)/2)*sc-wr.left-fw/2,top=pr.top+y0*sc-wr.top-fh-10;
    if(top<26)top=pr.top+Math.max(...sel.map(i=>i.y+i.h))*sc-wr.top+10;
    ft.style.left=clamp(left,26,wr.width-fw-6)+'px';ft.style.top=clamp(top,26,wr.height-fh-6)+'px';
  },
  dbl(e){const id=this.frameAt(e);if(!id)return;const it=getItem(id);if(!it)return;if(it.img)Editor.open(it);else Import.pickFor(it.id);},
  /* ---- context menu ---- */
  ctx(e){
    e.preventDefault();const id=this.frameAt(e),pt=this.pagePt(e),it=id&&getItem(id);
    if(it&&!S.sel.has(it.id))this.select([it.id]);
    const rows=[];const sel=selItems();
    if(it){
      if(sel.length>1){rows.push(['group',t('group'),()=>Layout.group(sel),'Ctrl+G'],['ungroup',t('ungroup'),()=>Layout.ungroup(sel),'Ctrl+Shift+G'],['dh',t('dist_h'),()=>Layout.distribute(sel,'h')],['dv',t('dist_v'),()=>Layout.distribute(sel,'v')],'-',['copy',t('a_copy'),()=>Act.copy(),'Ctrl+C'],['trash',t('a_del'),()=>Act.del(sel),'Del']);}
      else{
        rows.push(['crop',t('a_edit'),()=>it.img?Editor.open(it):Import.pickFor(it.id)],['image',t('a_replace'),()=>Import.pickFor(it.id)]);
        if(it.img)rows.push(['crop',t('a_free'),()=>View.startAdjust(it)],['x',t('a_clear'),()=>Act.clearImg(it)]);
        if(it.origImg)rows.push(['refresh',t('a_resetImg'),()=>Act.resetImg(it)]);
        rows.push('-',['rotate',t('a_rotR'),()=>Act.rotate(it,90),'R'],['rotateL',t('a_rotL'),()=>Act.rotate(it,-90)],['refresh',t('a_rot180'),()=>Act.rotate(it,180)],['swap',t('a_swapwh'),()=>Act.swapWH(it)]);
        if(partnerOf(it))rows.push(['swap',t('a_swap'),()=>Act.swapPair(it)]);
        if(it.typeId)rows.push(['ruler',t('a_realsize'),()=>Act.realSize(it)]);
        rows.push('-',['copy',t('a_dup'),()=>Act.dup(it),'Ctrl+D'],['copy',t('a_copy'),()=>Act.copy(),'Ctrl+C'],['front',t('a_front'),()=>Act.front(it)],[it.lock?'unlock':'lock',it.lock?t('unlock'):t('lock'),()=>Layout.lock([it],!it.lock),'Ctrl+L'],'-');
        if(partnerOf(it))rows.push(['trash',t('a_delpair'),()=>Act.del(Layout.linked(it).filter(o=>o.pair===it.pair)),'',true]);
        rows.push(['trash',t('a_del'),()=>Act.del([it]),'Del',true]);
      }
    }else{
      rows.push(['card',t('a_addPair'),()=>Act.addPairAt(pt)],['plus',t('a_addFrame'),()=>Act.addFrameAt(pt)],'-',['paste',t('a_paste'),()=>Act.paste(pt),'Ctrl+V'],['grid',t('a_selAll'),()=>Act.selectAll(),'Ctrl+A'],['wand',t('autoArrange'),()=>Layout.autoArrange()]);
    }
    Menu.show(e.clientX,e.clientY,rows);
  }
};
/* generic popup menu */
const Menu={
  el:null,
  show(x,y,rows){
    this.hide();const m=h('div',{class:'dd on'});
    rows.forEach(r=>{if(r==='-')return m.append(h('hr'));const[icn,lb,fn,k,danger]=r;m.append(h('button',{class:danger?'danger':'',onclick:()=>{Menu.hide();fn();}},h('span',{html:ic(icn)}),lb,k?h('kbd',{},k):null));});
    document.body.append(m);this.el=m;const w=m.offsetWidth,hh=m.offsetHeight;m.style.left=clamp(x,4,innerWidth-w-4)+'px';m.style.top=clamp(y,4,innerHeight-hh-4)+'px';
    setTimeout(()=>{document.addEventListener('pointerdown',Menu._off,true);},0);
  },
  _off(e){if(Menu.el&&!Menu.el.contains(e.target))Menu.hide();},
  hide(){if(this.el){this.el.remove();this.el=null;}document.removeEventListener('pointerdown',Menu._off,true);}
};
I18N({al_l:['محاذاة لليسار','Align left'],al_ch:['توسيط أفقي','Centre horizontally'],al_r:['محاذاة لليمين','Align right'],al_t:['محاذاة للأعلى','Align top'],al_cv:['توسيط عمودي','Centre vertically'],al_b:['محاذاة للأسفل','Align bottom'],dist_h:['توزيع أفقي متساوٍ','Distribute horizontally'],dist_v:['توزيع عمودي متساوٍ','Distribute vertically'],docCount:['{0} مستمسك في {1} إطار','{0} documents in {1} frames']});

/* ---------- drag / resize / marquee / pan with smart guides ---------- */
const Drag={
  active:null,spaceDown:false,
  down(e){
    if(e.button===2)return;
    const w=View.work;
    if(e.button===1||this.spaceDown||View.handTool){e.preventDefault();return this.startPan(e);}
    const hd=e.target.closest&&e.target.closest('.h'),fe=e.target.closest&&e.target.closest('#page .frame');
    if(View.adjust){const ah=e.target.closest&&e.target.closest('.ah'),ait=getItem(View.adjust);if(ah&&ait)return this.startImgResize(e,ait,ah.dataset.d);}
    if(View.adjust){const it=getItem(View.adjust);if(it&&fe&&fe.dataset.id===it.id){e.preventDefault();return this.startImgPan(e,it);}if(!(e.target.closest&&e.target.closest('#floatTb'))){View.endAdjust();}}
    if(hd&&fe){return this.startResize(e,getItem(fe.dataset.id),hd.dataset.d);}
    if(fe){
      const it=getItem(fe.dataset.id);if(!it)return;
      if(e.shiftKey||e.ctrlKey||e.metaKey){View.select(it.grp&&!e.altKey?page().items.filter(o=>o.grp===it.grp).map(o=>o.id):[it.id],{toggle:true});return;}
      if(!S.sel.has(it.id)){View.select(it.grp&&!e.altKey?page().items.filter(o=>o.grp===it.grp).map(o=>o.id):[it.id]);}
      this.lastDown={id:it.id,t:Date.now()};
      if(it.lock){toast(t('moveLocked'));return;}
      return this.startMove(e,it);
    }
    // empty area: marquee (or deselect)
    if(e.target.closest&&e.target.closest('#floatTb,#zoomHud'))return;
    this.startMarquee(e);
  },
  startPan(e){
    const w=View.work,sx=e.clientX,sy=e.clientY,sl=w.scrollLeft,st=w.scrollTop;w.classList.add('panning');w.setPointerCapture&&w.setPointerCapture(e.pointerId);
    const mv=ev=>{w.scrollLeft=sl-(ev.clientX-sx);w.scrollTop=st-(ev.clientY-sy);},up=()=>{w.classList.remove('panning');w.removeEventListener('pointermove',mv);w.removeEventListener('pointerup',up);};
    w.addEventListener('pointermove',mv);w.addEventListener('pointerup',up);
  },
  startImgPan(e,it){
    const ent=S.imgs[it.img],sx=e.clientX,sy=e.clientY,r0=View.freeRect(it,ent);let moved=false;
    View.work.setPointerCapture&&View.work.setPointerCapture(e.pointerId);
    const mv=ev=>{if(!moved){moved=true;hist(t('a_free'));}const sc=View.scale();
      const x=clamp(r0.x+(ev.clientX-sx)/sc,-r0.w+5,it.w-5),y=clamp(r0.y+(ev.clientY-sy)/sc,-r0.h+5,it.h-5);View.setRect(it,{x,y,w:r0.w,h:r0.h});
      const im=$(`.frame[data-id="${it.id}"] img`);if(im){const g=View.freeGeom(it,ent);im.style.left=g.left+'px';im.style.top=g.top+'px';}View.drawAdjust();};
    const up=()=>{View.work.removeEventListener('pointermove',mv);View.work.removeEventListener('pointerup',up);S.dirty=true;App.changed();Panels.refreshProps&&Panels.refreshProps();};
    View.work.addEventListener('pointermove',mv);View.work.addEventListener('pointerup',up);
  },
  startImgResize(e,it,d){
    e.preventDefault();e.stopPropagation();const ent=S.imgs[it.img],r0=View.freeRect(it,ent),start=View.pagePt(e),ratio=r0.w/r0.h;hist(t('a_free'));
    View.work.setPointerCapture&&View.work.setPointerCapture(e.pointerId);
    const mv=ev=>{const pt=View.pagePt(ev),dx=pt.x-start.x,dy=pt.y-start.y;let x=r0.x,y=r0.y,w=r0.w,hh=r0.h;
      if(d.includes('e'))w=r0.w+dx;if(d.includes('s'))hh=r0.h+dy;if(d.includes('w')){w=r0.w-dx;x=r0.x+dx;}if(d.includes('n')){hh=r0.h-dy;y=r0.y+dy;}
      const keep=(View.imgLock!==false)!==ev.shiftKey;
      if(keep&&d.length===2){const nh=w/ratio,nw=hh*ratio;if(Math.abs(w-r0.w)>=Math.abs(hh-r0.h)){if(d.includes('n'))y=r0.y+r0.h-nh;hh=nh;}else{if(d.includes('w'))x=r0.x+r0.w-nw;w=nw;}}
      w=Math.max(2,w);hh=Math.max(2,hh);View.setRect(it,{x,y,w,h:hh});View.render();};
    const up=()=>{View.work.removeEventListener('pointermove',mv);View.work.removeEventListener('pointerup',up);S.dirty=true;App.changed();Panels.refreshProps&&Panels.refreshProps();};
    View.work.addEventListener('pointermove',mv);View.work.addEventListener('pointerup',up);
  },
  startMove(e,it){
    const start=View.pagePt(e),ids=new Set();
    selItems().forEach(i=>{if(!i.lock){(e.altKey?[i]:Layout.linked(i)).forEach(o=>{if(!o.lock)ids.add(o.id)});}});
    const mv=page().items.filter(i=>ids.has(i.id)),orig=new Map(mv.map(i=>[i.id,{x:i.x,y:i.y}]));
    const st=this.active={mode:'move',mv,orig,start,moved:false,lastOK:{dx:0,dy:0},px:e.clientX,py:e.clientY};
    View.work.setPointerCapture&&View.work.setPointerCapture(e.pointerId);
    const onmv=ev=>this.moveMove(ev),onup=ev=>{View.work.removeEventListener('pointermove',onmv);View.work.removeEventListener('pointerup',onup);this.end();};
    View.work.addEventListener('pointermove',onmv);View.work.addEventListener('pointerup',onup);
  },
  clearOverlay(){View.ov.innerHTML='';},
  moveMove(ev){
    const st=this.active;if(!st||st.mode!=='move')return;
    if(!st.moved&&Math.hypot(ev.clientX-st.px,ev.clientY-st.py)<3)return;
    if(!st.moved){st.moved=true;hist(t('move'));$('#floatTb').classList.remove('on');}
    const pt=View.pagePt(ev);let dx=pt.x-st.start.x,dy=pt.y-st.start.y;
    if(ev.shiftKey){if(Math.abs(dx)>Math.abs(dy))dy=0;else dx=0;}
    const bb=bbox(st.mv.map(i=>({x:st.orig.get(i.id).x+dx,y:st.orig.get(i.id).y+dy,w:i.w,h:i.h})));
    const others=page().items.filter(o=>!st.orig.has(o.id));
    const sn=ev.altKey?{dx:0,dy:0,gx:[],gy:[]}:Snap.compute(bb,others);
    dx+=sn.dx;dy+=sn.dy;
    // prevent accidental overlap (hold Ctrl to override)
    let ok=true;
    if(S.set.noOverlap&&!ev.ctrlKey){for(const i of st.mv){const c={x:st.orig.get(i.id).x+dx,y:st.orig.get(i.id).y+dy,w:i.w,h:i.h};if(others.some(o=>Layout.overlaps(c,o,0))){ok=false;break;}}}
    if(!ok){dx=st.lastOK.dx;dy=st.lastOK.dy;}else st.lastOK={dx,dy};
    st.mv.forEach(i=>{const o=st.orig.get(i.id);i.x=r1(o.x+dx);i.y=r1(o.y+dy);const f=$(`.frame[data-id="${i.id}"]`);if(f){f.style.left=i.x*View.scale()+'px';f.style.top=i.y*View.scale()+'px';}});
    const nb=bbox(st.mv);Snap.draw(nb,others,sn,ok);View.ptr=pt;View.drawRulers();
  },
  startResize(e,it,d){
    if(!it||it.lock)return;e.preventDefault();e.stopPropagation();
    const start=View.pagePt(e),o={x:it.x,y:it.y,w:it.w,h:it.h},ratio=o.w/o.h;
    this.active={mode:'resize',it,moved:false};hist(t('resize'));
    View.work.setPointerCapture&&View.work.setPointerCapture(e.pointerId);
    const onmv=ev=>{
      const pt=View.pagePt(ev);let dx=pt.x-start.x,dy=pt.y-start.y,x=o.x,y=o.y,w=o.w,hh=o.h;
      if(d.includes('e'))w=o.w+dx;if(d.includes('s'))hh=o.h+dy;if(d.includes('w')){w=o.w-dx;x=o.x+dx;}if(d.includes('n')){hh=o.h-dy;y=o.y+dy;}
      const keep=d.length===2&&!ev.shiftKey;if(keep){const nh=w/ratio,nw=hh*ratio;if(Math.abs(w-o.w)>=Math.abs(hh-o.h)){if(d.includes('n'))y=o.y+o.h-nh;hh=nh;}else{if(d.includes('w'))x=o.x+o.w-nw;w=nw;}}
      if(S.set.snap&&!ev.altKey){const g=S.set.grid?S.set.gridMm:0.5;w=Math.round(w/g)*g;hh=Math.round(hh/g)*g;if(d.includes('w'))x=o.x+o.w-w;if(d.includes('n'))y=o.y+o.h-hh;}
      w=Math.max(5,w);hh=Math.max(5,hh);Object.assign(it,{x:r1(x),y:r1(y),w:r1(w),h:r1(hh)});this.active.moved=true;
      const f=$(`.frame[data-id="${it.id}"]`),sc=View.scale();if(f){f.style.left=it.x*sc+'px';f.style.top=it.y*sc+'px';f.style.width=it.w*sc+'px';f.style.height=it.h*sc+'px';}
      View.ov.innerHTML='';Snap.label(it.x+it.w/2,it.y+it.h+3,`${it.w} × ${it.h} mm`);
    };
    const onup=()=>{View.work.removeEventListener('pointermove',onmv);View.work.removeEventListener('pointerup',onup);this.end();};
    View.work.addEventListener('pointermove',onmv);View.work.addEventListener('pointerup',onup);
  },
  startMarquee(e){
    const w=View.work,add=e.shiftKey||e.ctrlKey,start=View.pagePt(e),m=$('#marq'),base=new Set(add?S.sel:[]);let moved=false;
    if(!add&&S.sel.size){S.sel=new Set();View.render();Panels.refreshProps&&Panels.refreshProps();}
    w.setPointerCapture&&w.setPointerCapture(e.pointerId);
    this.active={mode:'marq'};const sc=View.scale();
    const onmv=ev=>{const p=View.pagePt(ev);if(!moved&&Math.hypot(p.x-start.x,p.y-start.y)*sc<4)return;moved=true;
      const x0=Math.min(start.x,p.x),y0=Math.min(start.y,p.y),x1=Math.max(start.x,p.x),y1=Math.max(start.y,p.y);
      m.style.display='block';m.style.left=x0*sc+'px';m.style.top=y0*sc+'px';m.style.width=(x1-x0)*sc+'px';m.style.height=(y1-y0)*sc+'px';
      const ids=new Set(base);page().items.forEach(i=>{if(i.x<x1&&i.x+i.w>x0&&i.y<y1&&i.y+i.h>y0)ids.add(i.id);});
      $$('.frame',View.frames).forEach(f=>f.classList.toggle('sel',ids.has(f.dataset.id)));m._ids=ids;};
    const onup=()=>{w.removeEventListener('pointermove',onmv);w.removeEventListener('pointerup',onup);m.style.display='none';this.active=null;if(moved&&m._ids){S.sel=new Set(m._ids);View.render();Panels.refreshProps&&Panels.refreshProps();}};
    w.addEventListener('pointermove',onmv);w.addEventListener('pointerup',onup);
  },
  end(){const a=this.active;this.active=null;this.clearOverlay();View.ptr=null;
    if(a&&(a.mode==='move'||a.mode==='resize')){if(a.moved){S.dirty=true;App.changed();View.render();Panels.refreshProps&&Panels.refreshProps();}else if(a.mode==='move'&&Hist.u.length&&false){}}
    View.positionFloat();}
};
function bbox(list){const x0=Math.min(...list.map(i=>i.x)),y0=Math.min(...list.map(i=>i.y)),x1=Math.max(...list.map(i=>i.x+i.w)),y1=Math.max(...list.map(i=>i.y+i.h));return{x:x0,y:y0,w:x1-x0,h:y1-y0};}

/* ---------- snapping + smart guides + distance labels ---------- */
const Snap={
  compute(bb,others){
    const thr=7/View.scale(),W=PW(),H=PH(),m=S.margin;
    const xs=[0,m,W/2,W-m,W],ys=[0,m,H/2,H-m,H];
    if(S.set.snapObj)others.forEach(o=>{xs.push(o.x,o.x+o.w/2,o.x+o.w,o.x-S.gap,o.x+o.w+S.gap);ys.push(o.y,o.y+o.h/2,o.y+o.h,o.y-S.gap,o.y+o.h+S.gap);});
    const best=(vals,cands)=>{let b=null;for(const v of vals)for(const c of cands){const d=c-v;if(Math.abs(d)<=thr&&(!b||Math.abs(d)<Math.abs(b.d)))b={d,line:c};}return b;};
    let dx=0,dy=0,gx=[],gy=[];
    if(S.set.snap){
      const bx=best([bb.x,bb.x+bb.w/2,bb.x+bb.w],xs),by=best([bb.y,bb.y+bb.h/2,bb.y+bb.h],ys);
      if(bx){dx=bx.d;gx.push(bx.line);}else if(S.set.grid){const g=S.set.gridMm;const c=Math.round(bb.x/g)*g;if(Math.abs(c-bb.x)<=thr){dx=c-bb.x;}}
      if(by){dy=by.d;gy.push(by.line);}else if(S.set.grid){const g=S.set.gridMm;const c=Math.round(bb.y/g)*g;if(Math.abs(c-bb.y)<=thr){dy=c-bb.y;}}
    }
    return{dx,dy,gx,gy};
  },
  draw(bb,others,sn,ok){
    const sc=View.scale(),ov=View.ov;ov.innerHTML='';
    if(S.set.guides){sn.gx.forEach(x=>ov.append(h('div',{class:'gl v',style:{left:x*sc+'px'}})));sn.gy.forEach(y=>ov.append(h('div',{class:'gl hz',style:{top:y*sc+'px'}})));}
    if(S.set.dims){
      this.label(bb.x+bb.w/2,bb.y-5,`${r1(bb.x)} , ${r1(bb.y)} mm`,true);
      // distances to nearest neighbours (left/right/top/bottom) where ranges overlap, plus page edges
      const L=[],R=[],T=[],B=[];others.forEach(o=>{
        if(o.y<bb.y+bb.h&&o.y+o.h>bb.y){if(o.x+o.w<=bb.x)L.push(o);else if(o.x>=bb.x+bb.w)R.push(o);}
        if(o.x<bb.x+bb.w&&o.x+o.w>bb.x){if(o.y+o.h<=bb.y)T.push(o);else if(o.y>=bb.y+bb.h)B.push(o);}});
      const cy=bb.y+bb.h/2,cx=bb.x+bb.w/2;
      const l=L.sort((a,b)=>b.x+b.w-(a.x+a.w))[0],r=R.sort((a,b)=>a.x-b.x)[0],tt=T.sort((a,b)=>b.y+b.h-(a.y+a.h))[0],bt=B.sort((a,b)=>a.y-b.y)[0];
      const hl=(x0,x1)=>{if(x1-x0<.2)return;ov.append(h('div',{class:'dimline',style:{left:x0*sc+'px',width:(x1-x0)*sc+'px',top:cy*sc+'px',height:'1px'}}));this.label((x0+x1)/2,cy,r1(x1-x0)+'',false);};
      const vl=(y0,y1)=>{if(y1-y0<.2)return;ov.append(h('div',{class:'dimline',style:{top:y0*sc+'px',height:(y1-y0)*sc+'px',left:cx*sc+'px',width:'1px'}}));this.label(cx,(y0+y1)/2,r1(y1-y0)+'',false);};
      hl(l?l.x+l.w:0,bb.x);hl(bb.x+bb.w,r?r.x:PW());vl(tt?tt.y+tt.h:0,bb.y);vl(bb.y+bb.h,bt?bt.y:PH());
      if(!ok)this.label(bb.x+bb.w/2,bb.y+bb.h+4,'⚠ '+t('overlapBlocked'),true);
    }
  },
  label(x,y,txt,above){const sc=View.scale();const d=h('div',{class:'dim',style:{left:x*sc+'px',top:y*sc+'px',transform:'translate(-50%,'+(above?'-100%':'-50%')+')'}},txt);View.ov.append(d);}
};
I18N({move:['نقل','Move'],resize:['تغيير الحجم','Resize'],overlapBlocked:['تداخل – اضغط Ctrl للسماح','Overlap – hold Ctrl to allow']});

/* ---------- actions on items ---------- */
const Act={
  clip:[],
  add(it){page().items.push(it);return it;},
  del(items){if(!items.length)return;hist(t('a_del'));const L=page().items;items.forEach(i=>{const k=L.indexOf(i);if(k>=0)L.splice(k,1);S.sel.delete(i.id);});App.renderAll();},
  dup(it){hist(t('a_dup'));const c={...it,id:uid(),pair:null,side:null,grp:null,x:r1(it.x+5),y:r1(it.y+5)};const spot=Layout.findSpot(page().items,c.w,c.h);if(spot){c.x=spot.x;c.y=spot.y;}page().items.push(c);S.sel=new Set([c.id]);App.renderAll();},
  front(it){hist(t('a_front'));const L=page().items;L.splice(L.indexOf(it),1);L.push(it);App.renderAll();},
  clearImg(it){hist(t('a_clear'));it.img=null;it.origImg=null;App.renderAll();},
  resetImg(it){if(!it.origImg)return;hist(t('a_resetImg'));it.img=it.origImg;it.origImg=null;App.renderAll();},
  /** set image for a frame (new source) */
  assign(it,key,{edited=false}={}){if(edited){it.origImg=it.origImg||it.img;}else it.origImg=null;it.img=key;},
  swapWH(it){hist(t('a_swapwh'));const cx=it.x+it.w/2,cy=it.y+it.h/2;[it.w,it.h]=[it.h,it.w];it.x=r1(cx-it.w/2);it.y=r1(cy-it.h/2);App.renderAll();},
  swapPair(it){const p=partnerOf(it);if(!p)return;hist(t('a_swap'));[it.x,p.x]=[p.x,it.x];[it.y,p.y]=[p.y,it.y];App.renderAll();},
  realSize(it){const d=Lib.get(it.typeId);if(!d)return;hist(t('a_realsize'));const land=it.w>=it.h;const nw=land?Math.max(d.w,d.h):Math.min(d.w,d.h),nh=land?Math.min(d.w,d.h):Math.max(d.w,d.h);const cx=it.x+it.w/2,cy=it.y+it.h/2;it.w=nw;it.h=nh;it.x=r1(cx-nw/2);it.y=r1(cy-nh/2);App.renderAll();},
  /** physically rotate the frame's image (creates a new image version; original kept for reset) */
  async rotate(it,deg){
    hist(t('a_rotR'));
    if(it.img){
      const bmp=await Img.bitmap(it.img),q=((deg%360)+360)%360,sw=q%180!==0,c=newCanvas(sw?bmp.height:bmp.width,sw?bmp.width:bmp.height),x=c.getContext('2d');
      x.translate(c.width/2,c.height/2);x.rotate(q*Math.PI/180);x.drawImage(bmp,-bmp.width/2,-bmp.height/2);
      const e=S.imgs[it.img],key=await Img.add(c,{name:e.name,origKey:e.origKey||it.img,info:{...e.info}});this.assign(it,key,{edited:true});
    }
    if(Math.abs(deg)%180===90){const cx=it.x+it.w/2,cy=it.y+it.h/2;[it.w,it.h]=[it.h,it.w];it.x=r1(cx-it.w/2);it.y=r1(cy-it.h/2);}
    App.renderAll();
  },
  nudge(dx,dy){const s=selItems().filter(i=>!i.lock);if(!s.length)return;if(!this._n||Date.now()-this._n>800)hist(t('move'));this._n=Date.now();const done=new Set();s.forEach(i=>Layout.linked(i).forEach(o=>{if(!done.has(o.id)&&!o.lock){done.add(o.id);o.x=r1(o.x+dx);o.y=r1(o.y+dy);}}));App.renderAll();},
  copy(){this.clip=selItems().map(i=>({...i}));if(this.clip.length)toast(t('copied',this.clip.length));},
  cut(){this.copy();this.del(selItems());},
  paste(at){
    if(!this.clip.length)return;hist(t('a_paste'));const map=new Map(),ids=[];
    const b=bbox(this.clip);let ox,oy;
    const spot=at?{x:at.x-b.w/2,y:at.y-b.h/2}:Layout.findSpot(page().items,b.w,b.h);
    if(spot){ox=spot.x-b.x;oy=spot.y-b.y;}else{ox=5;oy=5;}
    const pm={},gm={};
    this.clip.forEach(i=>{const c={...i,id:uid(),x:r1(i.x+ox),y:r1(i.y+oy)};if(i.pair)c.pair=pm[i.pair]||(pm[i.pair]=uid());if(i.grp)c.grp=gm[i.grp]||(gm[i.grp]=uid());page().items.push(c);ids.push(c.id);});
    S.sel=new Set(ids);App.renderAll();
  },
  selectAll(){S.sel=new Set(page().items.map(i=>i.id));App.renderAll();},
  addFrameAt(pt,typeId='nat_id'){const d=Lib.get(typeId);hist(t('a_addFrame'));const it=newItem(d.w,d.h,Lib.name(typeId),null,{typeId,x:r1(pt.x-d.w/2),y:r1(pt.y-d.h/2)});this.add(it);S.sel=new Set([it.id]);App.renderAll();return it;},
  addPairAt(pt,typeId='nat_id'){const f=Layout.makeFrames(typeId,'pair');hist(t('a_addPair'));const b=bbox(f.items),dx=pt.x-b.w/2-b.x,dy=pt.y-b.h/2-b.y;f.items.forEach(i=>{i.x=r1(clamp(i.x+dx,S.margin,PW()-S.margin-i.w));i.y=r1(clamp(i.y+dy,S.margin,PH()-S.margin-i.h));page().items.push(i);});S.sel=new Set(f.items.map(i=>i.id));App.renderAll();},
  addPage(){hist(t('addPage'));S.pages.splice(S.cur+1,0,{id:uid(),items:[]});S.cur++;S.sel=new Set();App.renderAll();},
  dupPage(){hist(t('pgDup'));const src=page(),pm={},np={id:uid(),items:src.items.map(i=>({...i,id:uid(),pair:i.pair?(pm[i.pair]||(pm[i.pair]=uid())):null}))};S.pages.splice(S.cur+1,0,np);S.cur++;S.sel=new Set();App.renderAll();},
  delPage(){if(S.pages.length<2)return;hist(t('delPage'));S.pages.splice(S.cur,1);S.cur=Math.min(S.cur,S.pages.length-1);S.sel=new Set();App.renderAll();}
};
I18N({copied:['تم نسخ {0}','Copied {0}'],pgDup:['تكرار الصفحة','Duplicate page'],delPage:['حذف الصفحة','Delete page']});
