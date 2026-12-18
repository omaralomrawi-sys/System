/* ---------- state, document library, history, image store, projects ---------- */
const PAPERS={A3:[297,420],A4:[210,297],A5:[148,210],A6:[105,148],Letter:[215.9,279.4],Legal:[215.9,355.6],P10x15:[102,152],custom:[210,297]};
const S={
  paper:{id:'A4',w:210,h:297,land:false},margin:5,gap:4,flip:'long',
  pages:[{id:uid(),items:[]}],cur:0,
  sel:new Set(),imgs:{},
  name:'',dirty:false,
  set:Object.assign({snap:true,snapObj:true,grid:false,gridMm:5,guides:true,dims:true,rulers:true,autosave:true,autoImages:false,restore:true,
    border:0.2,borderColor:'#000000',cropMarks:false,dpi:300,jpegQ:.93,noOverlap:true,showLabels:true},LS.get('idp.settings',{})),
  calib:LS.get('idp.calib',{x:1,y:1,apply:true}),
  view:{zoom:1,fit:'page',px:0,py:0}
};
const PW=()=>S.paper.land?S.paper.h:S.paper.w;
const PH=()=>S.paper.land?S.paper.w:S.paper.h;
const page=()=>S.pages[S.cur];
const getItem=(id,pg=page())=>pg.items.find(i=>i.id===id);
const selItems=()=>page().items.filter(i=>S.sel.has(i.id));
const selOne=()=>{const a=selItems();return a.length===1?a[0]:null;};
const partnerOf=it=>it&&it.pair?page().items.find(o=>o.pair===it.pair&&o.id!==it.id):null;
function saveSettings(){LS.set('idp.settings',S.set);}

/* ---- Iraqi document library (Lib) ---- */
const Lib={
  base:[],custom:LS.get('idp.libOverrides',{}),fav:LS.get('idp.favs',[]),
  init(){this.base=DATA('doc-library.json').docs;},
  all(){return this.base.map(d=>this.get(d.id)).concat(Object.values(this.custom).filter(c=>c.isNew));},
  get(id){const b=this.base.find(d=>d.id===id)||this.custom[id];if(!b)return null;const o=this.custom[id];
    const d=o&&!o.isNew?{...b,w:o.w,h:o.h,status:'custom',baseStatus:b.status,source:(o.note||b.source)}:{...b};
    d.ratio=r1(Math.max(d.w,d.h)/Math.min(d.w,d.h)*1000)/1000;return d;},
  name(id){const d=this.get(id);return d?(lang==='ar'?d.ar:d.en):id;},
  setSize(id,w,h,note){const b=this.base.find(d=>d.id===id);if(b&&b.w===w&&b.h===h){delete this.custom[id];}else this.custom[id]={...(this.custom[id]||{}),w,h,note};LS.set('idp.libOverrides',this.custom);},
  resetSize(id){delete this.custom[id];LS.set('idp.libOverrides',this.custom);},
  addCustom(ar,w,h,faces=1){const id='c_'+uid();this.custom[id]={id,ar,en:ar,kind:'custom',edition:'',w,h,faces,status:'custom',source:'user',isNew:true};LS.set('idp.libOverrides',this.custom);return id;},
  delCustom(id){delete this.custom[id];LS.set('idp.libOverrides',this.custom);},
  toggleFav(id){const i=this.fav.indexOf(id);if(i<0)this.fav.push(id);else this.fav.splice(i,1);LS.set('idp.favs',this.fav);},
  statusLabel(s){return t('st_'+s);}
};
I18N({st_verified:['مُتحقَّق منه','Verified'],st_estimate:['تقديري','Estimate'],st_custom:['مخصص','Custom']});

/* ---- image store ---- */
const Img={
  /** register a Blob/Canvas as an image. opts:{name,origKey,info} */
  async add(src,opts={}){
    let blob=src,w,hh,bmp;
    if(src instanceof HTMLCanvasElement||(typeof OffscreenCanvas!=='undefined'&&src instanceof OffscreenCanvas)){blob=await canvasToBlob(src,opts.png?'image/png':'image/jpeg',.95);}
    bmp=await createImageBitmap(blob);w=bmp.width;hh=bmp.height;
    const key=opts.key||uid(),url=URL.createObjectURL(blob);
    const th=Img.thumbOf(bmp);bmp.close&&bmp.close();
    S.imgs[key]={key,name:opts.name||'image',blob,url,w,h:hh,th,origKey:opts.origKey||null,info:opts.info||{},added:Date.now()};
    return key;
  },
  thumbOf(bmp,max=240){const s=Math.min(1,max/Math.max(bmp.width,bmp.height));const c=newCanvas(bmp.width*s,bmp.height*s);c.getContext('2d').drawImage(bmp,0,0,c.width,c.height);return c.toDataURL('image/jpeg',.72);},
  get:k=>S.imgs[k],
  async bitmap(k){const e=S.imgs[k];return createImageBitmap(e.blob);},
  async element(k){return new Promise((res,rej)=>{const i=new Image();i.onload=()=>res(i);i.onerror=rej;i.src=S.imgs[k].url;});},
  /** remove images no longer referenced anywhere (frames or undo history) -- called on wipe */
  clearAll(){for(const e of Object.values(S.imgs))try{URL.revokeObjectURL(e.url)}catch(_){}S.imgs={};},
  used(){const u=new Set();S.pages.forEach(p=>p.items.forEach(i=>{i.img&&u.add(i.img);i.origImg&&u.add(i.origImg);}));return u;}
};

/* ---- history (undo/redo) ---- */
const Hist={u:[],r:[],lim:150,
  snap(){return JSON.stringify({paper:S.paper,margin:S.margin,gap:S.gap,flip:S.flip,pages:S.pages,cur:S.cur});},
  push(label){this.u.push({s:this.snap(),label});if(this.u.length>this.lim)this.u.shift();this.r.length=0;S.dirty=true;App.changed();},
  restore(js){const o=JSON.parse(js);Object.assign(S,{paper:o.paper,margin:o.margin,gap:o.gap,flip:o.flip,pages:o.pages,cur:Math.min(o.cur,o.pages.length-1)});
    const ids=new Set(page().items.map(i=>i.id));S.sel=new Set([...S.sel].filter(i=>ids.has(i)));App.renderAll();App.syncPageControls&&App.syncPageControls();App.changed();},
  undo(){if(!this.u.length)return;const e=this.u.pop();this.r.push({s:this.snap(),label:e.label});this.restore(e.s);toast(t('undone')+(e.label?': '+e.label:''));},
  redo(){if(!this.r.length)return;const e=this.r.pop();this.u.push({s:this.snap(),label:e.label});this.restore(e.s);toast(t('redone'));}
};
I18N({undone:['تراجع','Undo'],redone:['إعادة','Redo']});
const hist=label=>Hist.push(label);

/* ---- items ---- */
function newItem(w,h,label,img,extra){return Object.assign({id:uid(),x:0,y:0,w:r1(w),h:r1(h),img:img||null,origImg:null,fit:'contain',border:S.set.border,bstyle:'solid',bcolor:S.set.borderColor,label:label||'',lock:false,pair:null,side:null,grp:null,typeId:null},extra||{});}
const ITEM_DEFAULTS={fit:'contain',border:.2,bstyle:'solid',bcolor:'#000000',label:'',lock:false,pair:null,side:null,grp:null,typeId:null,origImg:null};

/* ---- project (de)serialisation; compatible with V1 layouts (v:2) ---- */
function projectObj(withImgs){
  const o={app:'idprint',v:3,name:S.name,paper:S.paper,margin:S.margin,gap:S.gap,flip:S.flip,pages:S.pages.map(p=>({items:p.items.map(i=>({...i,img:withImgs?i.img:null,origImg:withImgs?i.origImg:null}))}))};
  return o;
}
async function projectWithImages(){
  const o=projectObj(true);o.imgs={};
  for(const p of o.pages)for(const i of p.items)for(const k of [i.img,i.origImg]){if(k&&S.imgs[k]&&!o.imgs[k]){const e=S.imgs[k];o.imgs[k]={name:e.name,src:await blobToDataURL(e.blob),info:e.info,origKey:e.origKey};}}
  return o;
}
async function loadProject(o,{keepImgs=false}={}){
  if(!o||!o.pages||!o.paper)throw new Error('bad project');
  if(o.imgs){for(const[k,e]of Object.entries(o.imgs)){if(S.imgs[k])continue;const b=dataURLToBlob(e.src);await Img.add(b,{key:k,name:e.name,info:e.info,origKey:e.origKey});}}
  const known=k=>k&&S.imgs[k]?k:null;
  S.paper=o.paper;S.margin=o.margin??5;S.gap=o.gap??4;S.flip=o.flip||'long';S.name=o.name||'';
  S.pages=o.pages.map(p=>({id:uid(),items:p.items.map(i=>Object.assign({},ITEM_DEFAULTS,i,{img:known(i.img),origImg:known(i.origImg)}))}));
  if(!S.pages.length)S.pages=[{id:uid(),items:[]}];
  S.cur=0;S.sel=new Set();Hist.u=[];Hist.r=[];S.dirty=false;
  App.syncPageControls&&App.syncPageControls();App.renderAll();App.fitView&&App.fitView();
}
