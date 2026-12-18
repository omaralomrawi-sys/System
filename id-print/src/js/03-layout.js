/* ---------- layout engine: placement, flow, align/distribute, groups, ready layouts ---------- */
I18N({sideF:['الوجه','Front'],sideB:['الظهر','Back'],
 tp_default:['الموحدة + السكن','Unified ID + Residence'],tp_idpass:['الموحدة + السكن + الجواز','Unified + Residence + Passport'],
 tp_idlic:['الموحدة + إجازة السوق','Unified ID + Licence'],tp_idveh:['الموحدة + السنوية','Unified ID + Vehicle reg.'],
 tp_full:['معاملة كاملة','Full transaction set'],tp_dup:['طباعة وجهين (أمام/خلف)','Duplex front/back'],
 tp_repeat:['تكرار بطاقة','Repeat one card'],tp_custom:['تخطيط مخصص…','Custom layout…'],
 tp_idonly:['الهوية الموحدة فقط','Unified ID only'],
 newPageNeeded:['لا توجد مساحة كافية في الصفحة. هل تريد إضافة صفحة جديدة؟ (لن يتم تصغير أي مستمسك)','Not enough room on the page. Add a new page? (No document will be shrunk)']});
const Layout={
  overlaps:(a,b,g=0)=>a.x<b.x+b.w+g&&a.x+a.w+g>b.x&&a.y<b.y+b.h+g&&a.y+a.h+g>b.y,
  inside(it,m=S.margin){return it.x>=m-.01&&it.y>=m-.01&&it.x+it.w<=PW()-m+.01&&it.y+it.h<=PH()-m+.01;},
  /** first free spot (scan top-left, 1 mm step); null if none */
  findSpot(items,w,hh,{gap=S.gap,margin=S.margin,from=0}={}){
    const W=PW(),H=PH();
    for(let y=Math.max(margin,from);y+hh<=H-margin+.01;y+=1)for(let x=margin;x+w<=W-margin+.01;x+=1){
      const c={x,y,w,h:hh};if(!items.some(o=>Layout.overlaps(c,o,gap)))return{x,y};
    }
    return null;
  },
  linked(it,pg=page()){return pg.items.filter(o=>o===it||(it.grp&&o.grp===it.grp)||(it.pair&&o.pair===it.pair));},
  /** flow groups ({items:[...] already sized, relative layout kept}) into rows; returns {placed:[[group,x,y]...], overflow:[groups]} */
  flow(groups,{startY=S.margin,gap=S.gap,rowGap=S.gap*2.5,center=true}={}){
    const W=PW(),H=PH(),m=S.margin,avail=W-2*m,rows=[];let row=null;const overflow=[];
    const bbox=g=>{const xs=g.items.map(i=>i.x),ys=g.items.map(i=>i.y);const x0=Math.min(...xs),y0=Math.min(...ys);return{w:Math.max(...g.items.map(i=>i.x+i.w))-x0,h:Math.max(...g.items.map(i=>i.y+i.h))-y0,x0,y0};};
    for(const g of groups){g.bb=bbox(g);
      if(!row||row.w+(row.gs.length?gap*2:0)+g.bb.w>avail+.01){row={gs:[],w:0,h:0};rows.push(row);}
      row.w+=(row.gs.length?gap*2:0)+g.bb.w;row.h=Math.max(row.h,g.bb.h);row.gs.push(g);}
    let y=startY;const placed=[];
    for(const r of rows){
      if(y+r.h>H-m+.01){r.gs.forEach(g=>overflow.push(g));continue;}
      let x=center?(W-r.w)/2:m;
      for(const g of r.gs){placed.push([g,x,y]);x+=g.bb.w+gap*2;}
      y+=r.h+rowGap;
    }
    return{placed,overflow};
  },
  /** apply a flow result: moves each group's items so group bbox top-left = (x,y) */
  applyFlow(res){for(const[g,x,y]of res.placed){const dx=x-g.bb.x0,dy=y-g.bb.y0;g.items.forEach(i=>{i.x=r1(i.x+dx);i.y=r1(i.y+dy);});}},
  groupsOf(items){const m=new Map(),out=[];items.forEach(i=>{const k=i.grp?'g'+i.grp:i.pair?'p'+i.pair:'i'+i.id;let g=m.get(k);if(!g){g={items:[]};m.set(k,g);out.push(g);}g.items.push(i);});return out;},
  /** auto-arrange the unlocked items of the current page keeping true sizes; extra pages only with consent */
  async autoArrange(){
    const pg=page(),free=pg.items.filter(i=>!i.lock);if(!free.length)return;
    const groups=Layout.groupsOf(free).sort((a,b)=>Math.min(...a.items.map(i=>i.y))-Math.min(...b.items.map(i=>i.y))||Math.min(...a.items.map(i=>i.x))-Math.min(...b.items.map(i=>i.x)));
    const locked=pg.items.filter(i=>i.lock);
    const copyG=groups.map(g=>({items:g.items.map(i=>({...i}))}));
    const res=Layout.flow(copyG);
    if(locked.length){/* simple: ignore locked blocking in flow; warn if overlap */}
    if(res.overflow.length&&!await confirmBox(t('newPageNeeded'),{ok:t('addPage')}))return;
    hist(t('autoArrange'));
    // apply to real items (copy->real mapping by index)
    res.placed.forEach(([g,x,y])=>{const gi=copyG.indexOf(g),real=groups[gi];const dx=x-g.bb.x0,dy=y-g.bb.y0;real.items.forEach((i,k)=>{i.x=r1(g.items[k].x+dx);i.y=r1(g.items[k].y+dy);});});
    if(res.overflow.length){let rest=res.overflow;let guard=0;while(rest.length&&guard++<20){const np={id:uid(),items:[]};S.pages.push(np);
      const r2=Layout.flow(rest);r2.placed.forEach(([g,x,y])=>{const gi=copyG.indexOf(g),real=groups[gi];const dx=x-g.bb.x0,dy=y-g.bb.y0;real.items.forEach((i,k)=>{i.x=r1(g.items[k].x+dx);i.y=r1(g.items[k].y+dy);const L=pg.items;L.splice(L.indexOf(i),1);np.items.push(i);});});rest=r2.overflow;}}
    App.renderAll();
  },
  align(items,mode){
    if(items.length<2&&mode!=='pageH'&&mode!=='pageV'){if(!items.length)return;}
    hist(t('align'));
    const W=PW(),H=PH(),b={l:Math.min(...items.map(i=>i.x)),r:Math.max(...items.map(i=>i.x+i.w)),t:Math.min(...items.map(i=>i.y)),b:Math.max(...items.map(i=>i.y+i.h))};
    const move=(i,dx,dy)=>Layout.linked(i).forEach(o=>{if(!items.includes(o)&&!o.lock){o.x=r1(o.x+dx);o.y=r1(o.y+dy);}});
    items.forEach(i=>{if(i.lock)return;let dx=0,dy=0;
      if(mode==='l')dx=b.l-i.x;else if(mode==='r')dx=b.r-i.w-i.x;else if(mode==='ch')dx=(b.l+b.r)/2-i.w/2-i.x;
      else if(mode==='t')dy=b.t-i.y;else if(mode==='b')dy=b.b-i.h-i.y;else if(mode==='cv')dy=(b.t+b.b)/2-i.h/2-i.y;
      i.x=r1(i.x+dx);i.y=r1(i.y+dy);});
    if(mode==='pageH'||mode==='pageV'){ // centre the selection block on the page
      const dx=mode==='pageH'?(W-(b.r-b.l))/2-b.l:0,dy=mode==='pageV'?(H-(b.b-b.t))/2-b.t:0;
      items.forEach(i=>{if(!i.lock){i.x=r1(i.x+dx);i.y=r1(i.y+dy);}});}
    App.renderAll();
  },
  distribute(items,axis,gapMm){
    const its=items.filter(i=>!i.lock);if(its.length<2)return;hist(t('distribute'));
    const hz=axis==='h',key=hz?'x':'y',sz=hz?'w':'h';its.sort((a,b)=>a[key]-b[key]);
    if(gapMm!=null){let p=its[0][key];its.forEach(i=>{i[key]=r1(p);p+=i[sz]+gapMm;});}
    else{const first=its[0][key],last=its[its.length-1][key]+its[its.length-1][sz],tot=its.reduce((s,i)=>s+i[sz],0),g=(last-first-tot)/(its.length-1);let p=first;its.forEach(i=>{i[key]=r1(p);p+=i[sz]+g;});}
    App.renderAll();
  },
  group(items){if(items.length<2)return;hist(t('group'));const g=uid();items.forEach(i=>i.grp=g);App.renderAll();},
  ungroup(items){hist(t('ungroup'));items.forEach(i=>i.grp=null);App.renderAll();},
  lock(items,v){hist(v?t('lock'):t('unlock'));items.forEach(i=>i.lock=v);App.renderAll();},

  /* ---------- building from specs ---------- */
  /** make frame(s) for a library doc. faces: 'pair'|'f'|'b'|'single'. returns {items:[...]} positioned relative to (0,0) */
  makeFrames(typeId,faces,opts={}){
    const d=Lib.get(typeId);if(!d)return null;const g=S.gap;
    const mk=(side,x)=>newItem(opts.w||d.w,opts.h||d.h,Lib.name(typeId)+(side?' – '+t(side==='f'?'sideF':'sideB'):''),null,{x,y:0,side,typeId});
    if(faces==='pair'&&d.faces>1){const pid=uid(),b=mk('b',0),f=mk('f',d.w+g);b.pair=f.pair=pid;return{items:[b,f]};}   // back left, front right (as V1)
    if(faces==='f'||faces==='b')return{items:[mk(faces,0)]};
    return{items:[mk(null,0)]};
  },
  /** spec: [{typeId,faces,n}] ; returns pages array */
  build(spec,{startY=S.margin}={}){
    const groups=[];
    for(const s of spec)for(let k=0;k<(s.n||1);k++){const f=Layout.makeFrames(s.typeId,s.faces||'pair',s);if(f)groups.push({items:f.items});}
    const pages=[];let rest=groups;let guard=0;
    while(rest.length&&guard++<30){const res=Layout.flow(rest.map(g=>({items:g.items.map(i=>i)})),{startY});
      const pg={id:uid(),items:[]};
      res.placed.forEach(([g,x,y])=>{const dx=x-g.bb.x0,dy=y-g.bb.y0;g.items.forEach(i=>{i.x=r1(i.x+dx);i.y=r1(i.y+dy);pg.items.push(i);});});
      if(!res.placed.length)break;pages.push(pg);rest=res.overflow;
    }
    return pages.length?pages:[{id:uid(),items:[]}];
  },
  duplexPages(spec){ // page1 fronts, page2 backs at identical positions
    const fr=Layout.build(spec.map(s=>({...s,faces:'f'})));
    return fr.flatMap(p=>{const bk={id:uid(),items:p.items.map(i=>({...i,id:uid(),side:'b',label:i.label.replace(t('sideF'),t('sideB'))}))};return[p,bk];});
  },
  TEMPLATES:[
   {id:'default',ic:'card',spec:[{typeId:'nat_id',faces:'pair'},{typeId:'res_card',faces:'pair'}]},
   {id:'idpass',ic:'card',spec:[{typeId:'nat_id',faces:'pair'},{typeId:'res_card',faces:'pair'},{typeId:'passport_e',faces:'single'}]},
   {id:'idlic',ic:'card',spec:[{typeId:'nat_id',faces:'pair'},{typeId:'driving_lic',faces:'pair'}]},
   {id:'idveh',ic:'card',spec:[{typeId:'nat_id',faces:'pair'},{typeId:'vehicle_reg',faces:'pair'}]},
   {id:'full',ic:'layout',spec:[{typeId:'nat_id',faces:'pair'},{typeId:'res_card',faces:'pair'},{typeId:'driving_lic',faces:'pair'},{typeId:'vehicle_reg',faces:'pair'},{typeId:'passport_e',faces:'single'}]},
   {id:'idonly',ic:'card',spec:[{typeId:'nat_id',faces:'pair'}]},
   {id:'dup',ic:'swap',duplex:true,spec:[{typeId:'nat_id',faces:'pair'}]},
   {id:'repeat',ic:'copy',ask:'repeat'},{id:'custom',ic:'sliders',ask:'custom'}
  ],
  defaultPages(){return Layout.build(Layout.TEMPLATES[0].spec);}
};
/** replace current project's pages by a template; confirms if frames contain images */
async function applyTemplate(tp,{extra}={}){
  let spec=tp.spec;
  if(tp.ask==='repeat'){const r=await askRepeat();if(!r)return;spec=[{typeId:r.typeId,faces:r.faces,n:r.n}];}
  else if(tp.ask==='custom'){spec=await askCustom();if(!spec)return;}
  const hasImgs=S.pages.some(p=>p.items.some(i=>i.img));
  if(hasImgs&&!await confirmBox(t('tplReplace'),{ok:t('replace')}))return;
  hist(t('tpl_'+tp.id)||tp.id);
  S.pages=tp.duplex?Layout.duplexPages(spec):Layout.build(spec);S.cur=0;S.sel=new Set();App.renderAll();App.fitView();toast(t('tplApplied'));
}
I18N({tplReplace:['سيتم استبدال الإطارات الحالية (الصور غير المستخدمة تبقى في قائمة الملفات). متابعة؟','Current frames will be replaced. Continue?'],replace:['استبدال','Replace'],tplApplied:['تم تطبيق التخطيط','Layout applied'],
 repeatTitle:['تكرار بطاقة','Repeat a card'],howMany:['العدد','Count'],docType:['نوع المستمسك','Document type'],faces:['الأوجه','Faces'],
 facePair:['وجه + ظهر','Front + back'],faceF:['الوجه فقط','Front only'],faceB:['الظهر فقط','Back only'],faceS:['إطار واحد','Single frame'],customTitle:['تخطيط مخصص','Custom layout'],build:['بناء','Build'],
 addPage:['إضافة صفحة','Add page'],autoArrange:['ترتيب تلقائي','Auto arrange'],align:['محاذاة','Align'],distribute:['توزيع','Distribute'],group:['تجميع','Group'],ungroup:['فك التجميع','Ungroup'],lock:['قفل','Lock'],unlock:['فتح القفل','Unlock']});
Layout.TEMPLATES.forEach(tp=>{});
function docSelect(id,sel){const s=h('select',{class:'in',id});Lib.all().forEach(d=>s.append(h('option',{value:d.id,selected:d.id===sel},(lang==='ar'?d.ar:d.en)+' — '+d.w+'×'+d.h)));return s;}
async function askRepeat(){
  const sel=docSelect('rp','nat_id'),n=h('input',{type:'number',class:'in',min:1,max:60,value:4,style:{width:'80px'}}),fc=h('select',{class:'in'},h('option',{value:'f'},t('faceF')),h('option',{value:'b'},t('faceB')),h('option',{value:'pair'},t('facePair')),h('option',{value:'single'},t('faceS')));
  const r=await modal({title:t('repeatTitle'),body:h('div',{class:'form'},h('label',{},t('docType'),sel),h('label',{},t('faces'),fc),h('label',{},t('howMany'),n)),buttons:[{label:t('cancel'),value:null},{label:t('build'),kind:'primary',value:'ok'}]});
  return r?{typeId:sel.value,faces:fc.value,n:clamp(+n.value||1,1,60)}:null;
}
async function askCustom(){
  const rows=Lib.all().filter(d=>d.kind!=='unknown').map(d=>{const c=h('input',{type:'checkbox'}),n=h('input',{type:'number',class:'in',min:1,max:20,value:1,style:{width:'60px'}}),p=h('input',{type:'checkbox',checked:d.faces>1,disabled:d.faces<2});return{d,c,n,p,el:h('div',{class:'crow'},h('label',{class:'chk'},c,(lang==='ar'?d.ar:d.en)+' ('+d.w+'×'+d.h+')'),n,h('label',{class:'chk'},p,t('facePair')))};});
  const r=await modal({title:t('customTitle'),body:h('div',{class:'form'},...rows.map(x=>x.el)),buttons:[{label:t('cancel'),value:null},{label:t('build'),kind:'primary',value:'ok'}]});
  if(!r)return null;const spec=rows.filter(x=>x.c.checked).map(x=>({typeId:x.d.id,faces:x.d.faces>1&&x.p.checked?'pair':'single',n:clamp(+x.n.value||1,1,20)}));
  return spec.length?spec:null;
}
