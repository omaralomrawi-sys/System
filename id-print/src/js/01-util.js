/* ---------- utilities, icons, i18n, toast, dialogs ---------- */
const MM = 96/25.4;
const $ = (s,r=document)=>r.querySelector(s);
const $$ = (s,r=document)=>[...r.querySelectorAll(s)];
const uid = ()=>Math.random().toString(36).slice(2,9)+Date.now().toString(36).slice(-3);
const r1 = v=>Math.round(v*100)/100;
const clamp = (v,a,b)=>Math.min(b,Math.max(a,v));
const esc = s=>String(s??'').replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const sleep = ms=>new Promise(r=>setTimeout(r,ms));
const LS = {
  get(k,d){try{const v=localStorage.getItem(k);return v==null?d:JSON.parse(v)}catch(e){return d}},
  set(k,v){try{localStorage.setItem(k,JSON.stringify(v));return true}catch(e){return false}},
  del(k){try{localStorage.removeItem(k)}catch(e){}}
};
function h(tag,attrs,...kids){ // tiny DOM builder
  const e=document.createElement(tag);
  for(const[k,v]of Object.entries(attrs||{})){
    if(v==null||v===false)continue;
    if(k==='class')e.className=v; else if(k==='html')e.innerHTML=v;
    else if(k.startsWith('on'))e.addEventListener(k.slice(2),v);
    else if(k==='style'&&typeof v==='object')Object.assign(e.style,v);
    else e.setAttribute(k,v===true?'':v);
  }
  kids.flat().forEach(c=>{if(c!=null&&c!==false)e.append(c.nodeType?c:document.createTextNode(c));});
  return e;
}

/* ---- icons (original line icons, 24 grid) ---- */
const IC={
 folder:'<path d="M3 7a2 2 0 0 1 2-2h4l2 2h8a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/>',
 grid:'<rect x="3" y="3" width="7" height="7" rx="1.5"/><rect x="14" y="3" width="7" height="7" rx="1.5"/><rect x="3" y="14" width="7" height="7" rx="1.5"/><rect x="14" y="14" width="7" height="7" rx="1.5"/>',
 page:'<path d="M14 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8z"/><path d="M14 3v5h5"/>',
 layout:'<rect x="3" y="3" width="18" height="18" rx="2"/><path d="M3 9h18M9 21V9"/>',
 undo:'<path d="M9 14 4 9l5-5"/><path d="M4 9h10a6 6 0 0 1 0 12h-3"/>',
 redo:'<path d="m15 14 5-5-5-5"/><path d="M20 9H10a6 6 0 0 0 0 12h3"/>',
 print:'<path d="M6 9V3h12v6"/><rect x="3" y="9" width="18" height="9" rx="2"/><path d="M7 14h10v7H7z"/>',
 pdf:'<path d="M12 3v12m0 0-4-4m4 4 4-4"/><path d="M4 17v2a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-2"/>',
 sun:'<circle cx="12" cy="12" r="4"/><path d="M12 2v2m0 16v2M4.9 4.9l1.4 1.4m11.4 11.4 1.4 1.4M2 12h2m16 0h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/>',
 moon:'<path d="M21 12.8A9 9 0 1 1 11.2 3a7 7 0 0 0 9.8 9.8z"/>',
 plus:'<path d="M12 5v14M5 12h14"/>', minus:'<path d="M5 12h14"/>',
 trash:'<path d="M4 7h16M10 11v6m4-6v6M6 7l1 13h10l1-13M9 7V4h6v3"/>',
 crop:'<path d="M6 2v14a2 2 0 0 0 2 2h14"/><path d="M18 22V8a2 2 0 0 0-2-2H2"/>',
 rotate:'<path d="M21 12a9 9 0 1 1-3-6.7L21 8"/><path d="M21 3v5h-5"/>',
 rotateL:'<path d="M3 12a9 9 0 1 0 3-6.7L3 8"/><path d="M3 3v5h5"/>',
 copy:'<rect x="9" y="9" width="12" height="12" rx="2"/><path d="M5 15H4a1 1 0 0 1-1-1V4a1 1 0 0 1 1-1h10a1 1 0 0 1 1 1v1"/>',
 paste:'<rect x="6" y="4" width="12" height="17" rx="2"/><path d="M9 4V3h6v1M9 11h6M9 15h4"/>',
 pin:'<path d="M12 17v5M9 3h6l-1 6 3 3v2H7v-2l3-3z"/>',
 star:'<path d="m12 3 2.7 5.6 6.1.9-4.4 4.3 1 6.1L12 17l-5.4 2.9 1-6.1L3.2 9.5l6.1-.9z"/>',
 x:'<path d="M18 6 6 18M6 6l12 12"/>',
 check:'<path d="m5 12 5 5 9-10"/>',
 image:'<rect x="3" y="3" width="18" height="18" rx="2"/><circle cx="9" cy="9" r="2"/><path d="m21 15-5-5L5 21"/>',
 card:'<rect x="2" y="5" width="20" height="14" rx="2"/><circle cx="8" cy="12" r="2"/><path d="M13 10h5M13 14h4"/>',
 swap:'<path d="M7 4 3 8l4 4M3 8h14M17 20l4-4-4-4m4 4H7"/>',
 front:'<rect x="8" y="8" width="13" height="13" rx="2"/><path d="M3 16V5a2 2 0 0 1 2-2h11"/>',
 back:'<rect x="3" y="3" width="13" height="13" rx="2"/><path d="M8 21h11a2 2 0 0 0 2-2V8"/>',
 refresh:'<path d="M3 12a9 9 0 0 1 15.5-6.2L21 8"/><path d="M21 3v5h-5M21 12a9 9 0 0 1-15.5 6.2L3 16"/><path d="M3 21v-5h5"/>',
 settings:'<circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z"/>',
 save:'<path d="M5 3h11l4 4v13a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V4a1 1 0 0 1 1-1z"/><path d="M8 3v5h7V3M8 21v-7h8v7"/>',
 open:'<path d="M3 19V6a2 2 0 0 1 2-2h4l2 2h8a2 2 0 0 1 2 2v2"/><path d="M3 19l3-8h17l-3 8z"/>',
 file:'<path d="M14 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8z"/><path d="M14 3v5h5M12 11v6M9 14h6"/>',
 import:'<path d="M12 15V3m0 0L8 7m4-4 4 4"/><path d="M4 17v2a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-2"/>',
 wand:'<path d="m15 4 5 5L8 21l-5-5z"/><path d="m13 6 5 5M5 3v3M3.5 4.5h3M19 15v3M17.5 16.5h3"/>',
 magic:'<path d="M5 3v4M3 5h4M19 17v4M17 19h4M12 3l1.8 4.6L18.5 9l-4.7 1.4L12 15l-1.8-4.6L5.5 9l4.7-1.4z"/>',
 zoomin:'<circle cx="11" cy="11" r="7"/><path d="m21 21-4.3-4.3M11 8v6M8 11h6"/>',
 zoomout:'<circle cx="11" cy="11" r="7"/><path d="m21 21-4.3-4.3M8 11h6"/>',
 fit:'<path d="M4 9V5a1 1 0 0 1 1-1h4M20 9V5a1 1 0 0 0-1-1h-4M4 15v4a1 1 0 0 0 1 1h4M20 15v4a1 1 0 0 1-1 1h-4"/>',
 fitw:'<path d="M3 5v14M21 5v14M7 12h10M10 9l-3 3 3 3M14 9l3 3-3 3"/>',
 hand:'<path d="M8 13V5a1.5 1.5 0 0 1 3 0v6M11 10V3.5a1.5 1.5 0 0 1 3 0V10M14 10V5a1.5 1.5 0 0 1 3 0v8M17 8a1.5 1.5 0 0 1 3 0v6a7 7 0 0 1-7 7h-1a7 7 0 0 1-5.5-2.7L3 14a1.5 1.5 0 0 1 2.4-1.8L8 15"/>',
 lock:'<rect x="5" y="11" width="14" height="10" rx="2"/><path d="M8 11V7a4 4 0 0 1 8 0v4"/>',
 unlock:'<rect x="5" y="11" width="14" height="10" rx="2"/><path d="M8 11V7a4 4 0 0 1 7.5-2"/>',
 group:'<rect x="3" y="3" width="8" height="8" rx="1.5"/><rect x="13" y="13" width="8" height="8" rx="1.5"/><path d="M7 11v2a2 2 0 0 0 2 2h4"/>',
 ungroup:'<rect x="3" y="3" width="8" height="8" rx="1.5"/><rect x="13" y="13" width="8" height="8" rx="1.5"/>',
 al:'<path d="M4 3v18"/><rect x="7" y="5" width="12" height="5" rx="1"/><rect x="7" y="14" width="8" height="5" rx="1"/>',
 ar:'<path d="M20 3v18"/><rect x="5" y="5" width="12" height="5" rx="1"/><rect x="9" y="14" width="8" height="5" rx="1"/>',
 ach:'<path d="M12 3v18"/><rect x="5" y="5" width="14" height="5" rx="1"/><rect x="8" y="14" width="8" height="5" rx="1"/>',
 at:'<path d="M3 4h18"/><rect x="5" y="7" width="5" height="12" rx="1"/><rect x="14" y="7" width="5" height="8" rx="1"/>',
 ab:'<path d="M3 20h18"/><rect x="5" y="5" width="5" height="12" rx="1"/><rect x="14" y="9" width="5" height="8" rx="1"/>',
 acv:'<path d="M3 12h18"/><rect x="5" y="5" width="5" height="14" rx="1"/><rect x="14" y="8" width="5" height="8" rx="1"/>',
 dh:'<path d="M3 4v16M21 4v16"/><rect x="9" y="7" width="6" height="10" rx="1"/>',
 dv:'<path d="M4 3h16M4 21h16"/><rect x="7" y="9" width="10" height="6" rx="1"/>',
 sidebar:'<rect x="3" y="4" width="18" height="16" rx="2"/><path d="M15 4v16"/>',
 maximize:'<path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5"/>',
 eye:'<path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/>',
 sliders:'<path d="M4 6h10M18 6h2M4 12h4M12 12h8M4 18h12M20 18h0"/><circle cx="16" cy="6" r="2"/><circle cx="10" cy="12" r="2"/><circle cx="18" cy="18" r="2"/>',
 search:'<circle cx="11" cy="11" r="7"/><path d="m21 21-4.3-4.3"/>',
 clip:'<path d="M21 11.5 12.7 19.8a5 5 0 0 1-7-7L14 4.5a3.3 3.3 0 0 1 4.7 4.7l-8.3 8.3a1.7 1.7 0 0 1-2.4-2.4l7.6-7.6"/>',
 scan:'<path d="M4 8V5a1 1 0 0 1 1-1h3M20 8V5a1 1 0 0 0-1-1h-3M4 16v3a1 1 0 0 0 1 1h3M20 16v3a1 1 0 0 1-1 1h-3M3 12h18"/>',
 ruler:'<rect x="2" y="8" width="20" height="8" rx="1.5"/><path d="M6 8v4M10 8v3M14 8v4M18 8v3"/>',
 broom:'<path d="m14 4 6 6M4 20l7-7M9 9l6 6-4 4H5v-6z"/>',
 info:'<circle cx="12" cy="12" r="9"/><path d="M12 11v5M12 8h0"/>',
 warn:'<path d="M12 3 2 20h20z"/><path d="M12 10v5M12 18h0"/>',
 clock:'<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
 menu:'<path d="M4 7h16M4 12h16M4 17h16"/>',
 chevL:'<path d="m15 18-6-6 6-6"/>', chevR:'<path d="m9 18 6-6-6-6"/>', chevD:'<path d="m6 9 6 6 6-6"/>', chevU:'<path d="m6 15 6-6 6 6"/>',
 split:'<path d="M12 3v18M7 8l-4 4 4 4M17 8l4 4-4 4"/>',
 shield:'<path d="M12 3 4 6v6c0 5 3.5 8 8 9 4.5-1 8-4 8-9V6z"/><path d="m9 12 2 2 4-4"/>'
};
const ic=(n,s=16)=>`<svg width="${s}" height="${s}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${IC[n]||''}</svg>`;
function paintIcons(root=document){$$('i[data-ic]',root).forEach(e=>{const s=document.createElement('span');s.className='ico';s.innerHTML=ic(e.dataset.ic,+e.dataset.s||16);e.replaceWith(s);});}

/* ---- i18n: modules register their own dictionaries: I18N({key:[ar,en]}) ---- */
const _TR={ar:{},en:{}};
let lang=LS.get('idp.lang','ar');
function I18N(d){for(const[k,v]of Object.entries(d)){_TR.ar[k]=v[0];_TR.en[k]=v[1]??v[0];}}
const t=(k,...a)=>{let s=_TR[lang][k]??_TR.ar[k]??k;a.forEach((x,i)=>{s=s.replace('{'+i+'}',x)});return s;};
function applyLang(){
  document.documentElement.lang=lang;document.documentElement.dir=lang==='ar'?'rtl':'ltr';
  $$('[data-t]').forEach(e=>{e.textContent=t(e.dataset.t);});
  $$('[data-tt]').forEach(e=>{e.title=t(e.dataset.tt);e.setAttribute('aria-label',t(e.dataset.tt));});
  $$('[data-ph]').forEach(e=>{e.placeholder=t(e.dataset.ph);});
}
function setLang(l){lang=l;LS.set('idp.lang',l);applyLang();const b=$('#bLang');if(b)b.textContent=l==='ar'?'EN':'ع';if(typeof Panels!=='undefined'&&Panels.showTop){App.renderAll();Panels.showTop();Panels.showBot();View.drawRulers();}}
let theme=LS.get('idp.theme','light'); // 'light' | 'dark' | 'auto' (follow the system)
const themeResolved=()=>theme==='auto'?((matchMedia&&matchMedia('(prefers-color-scheme: dark)').matches)?'dark':'light'):theme;
function applyTheme(){document.documentElement.dataset.theme=themeResolved();const b=$('#bTheme');if(b)b.innerHTML=ic(themeResolved()==='dark'?'sun':'moon');}

/* ---- toast / busy / dialogs ---- */
function toast(m,kind){const el=$('#toast');if(!el)return;el.textContent=m;el.dataset.kind=kind||'';el.classList.add('on');clearTimeout(toast.t);toast.t=setTimeout(()=>el.classList.remove('on'),2800);}
let _busyN=0;
const Busy={
  /** show a progress overlay; returns {set(p,msg), done(), cancelled} */
  start(msg,{cancel=true}={}){
    const ov=$('#busy');_busyN++;ov.classList.add('on');
    const st={cancelled:false,onCancel:null};
    $('#busyMsg').textContent=msg||'';$('#busyBar').style.width='0%';$('#busyBar').classList.toggle('ind',true);
    const cb=$('#busyCancel');cb.style.display=cancel?'':'none';
    cb.onclick=()=>{st.cancelled=true;st.onCancel&&st.onCancel();$('#busyMsg').textContent=t('cancelling');};
    st.set=(p,m)=>{if(m!=null)$('#busyMsg').textContent=m;if(p!=null){$('#busyBar').classList.remove('ind');$('#busyBar').style.width=Math.round(clamp(p,0,1)*100)+'%';}};
    st.done=()=>{_busyN=Math.max(0,_busyN-1);if(!_busyN)ov.classList.remove('on');};
    return st;
  }
};
/** modal dialog. opts:{title,body(Node|html),buttons:[{label,kind,value}],wide,onclose}; returns Promise(value) */
function modal(opts){
  return new Promise(res=>{
    const bg=h('div',{class:'modal-bg'});
    const box=h('div',{class:'modal'+(opts.wide?' wide':'')+(opts.full?' full':''),role:'dialog','aria-modal':'true'});
    const hd=h('div',{class:'modal-h'},h('b',{},opts.title||''),h('button',{class:'ib',title:t('close'),onclick:()=>close(null)},h('span',{html:ic('x')})));
    const bd=h('div',{class:'modal-b'});
    if(typeof opts.body==='string')bd.innerHTML=opts.body;else if(opts.body)bd.append(opts.body);
    const ft=h('div',{class:'modal-f'});
    (opts.buttons||[]).forEach(b=>ft.append(h('button',{class:'btn '+(b.kind||''),onclick:()=>{if(b.onclick){const r=b.onclick(box);if(r===false)return;}close(b.value);}},b.label)));
    box.append(hd,bd);if((opts.buttons||[]).length)box.append(ft);bg.append(box);document.body.append(bg);
    function close(v){bg.remove();document.removeEventListener('keydown',kd,true);opts.onclose&&opts.onclose(v);res(v);}
    function kd(e){if(e.key==='Escape'&&!opts.noEsc){e.stopPropagation();close(null);}}
    document.addEventListener('keydown',kd,true);
    bg.addEventListener('mousedown',e=>{if(e.target===bg&&!opts.noBackdropClose)close(null);});
    box.close=close;opts.ready&&opts.ready(box,close);
    setTimeout(()=>{const f=$('input,select,button.primary',box);f&&f.focus&&f.focus();},30);
  });
}
const confirmBox=(msg,{ok,danger,title}={})=>modal({title:title||t('confirm'),body:h('p',{style:{margin:0,lineHeight:1.7}},msg),buttons:[{label:t('cancel'),value:false},{label:ok||t('ok'),kind:danger?'danger':'primary',value:true}]});
const promptBox=async(msg,def='')=>{let inp;const r=await modal({title:msg,body:inp=h('input',{type:'text',value:def,class:'in',style:{width:'100%'}}),buttons:[{label:t('cancel'),value:null},{label:t('ok'),kind:'primary',value:'ok'}],ready:(b)=>{inp.addEventListener('keydown',e=>{if(e.key==='Enter')b.close('ok');});}});return r==='ok'?inp.value:null;};

/* ---- download / blob helpers ---- */
function download(blobOrUrl,name){const u=typeof blobOrUrl==='string'?blobOrUrl:URL.createObjectURL(blobOrUrl);const a=h('a',{href:u,download:name});document.body.append(a);a.click();a.remove();if(typeof blobOrUrl!=='string')setTimeout(()=>URL.revokeObjectURL(u),4000);}
const blobToDataURL=b=>new Promise((res,rej)=>{const r=new FileReader();r.onload=()=>res(r.result);r.onerror=rej;r.readAsDataURL(b);});
const dataURLToBlob=u=>{const [m,b]=u.split(',');const mime=/:(.*?);/.exec(m)[1];const bin=atob(b);const a=new Uint8Array(bin.length);for(let i=0;i<bin.length;i++)a[i]=bin.charCodeAt(i);return new Blob([a],{type:mime});};
const canvasToBlob=(c,type='image/jpeg',q=.92)=>new Promise(r=>{if(c.convertToBlob)c.convertToBlob({type,quality:q}).then(r);else c.toBlob(r,type,q);});
function newCanvas(w,hh){const c=document.createElement('canvas');c.width=Math.max(1,Math.round(w));c.height=Math.max(1,Math.round(hh));return c;}
I18N({close:['إغلاق','Close'],cancel:['إلغاء','Cancel'],ok:['موافق','OK'],confirm:['تأكيد','Confirm'],cancelling:['جارٍ الإلغاء…','Cancelling…']});
