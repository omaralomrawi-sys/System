/* ---------- boot, project IO, autosave, settings, shortcuts, privacy / transaction clean-up ---------- */
I18N({untitledProj:['مشروع','project'],projSave:['حفظ المشروع','Save project'],includeImgs:['تضمين الصور داخل الملف (بيانات حساسة)','Include images in the file (sensitive data)'],fileName:['اسم الملف','File name'],
 openDiscard:['توجد تغييرات غير محفوظة. متابعة وتجاهلها؟','You have unsaved changes. Continue and discard them?'],badFile:['ملف غير صالح','Invalid file'],
 settings:['الإعدادات','Settings'],set_general:['عام','General'],set_lang:['لغة الواجهة (الافتراضية عند التشغيل)','Interface language (default at start)'],set_theme:['المظهر (الافتراضي عند التشغيل)','Theme (default at start)'],set_auto_theme:['حسب النظام','System'],set_default_note:['اختيارك هنا يُحفظ ويُطبَّق تلقائيًا في كل مرة تفتح فيها البرنامج.','Your choice is saved and applied every time you open the app.'],set_dark:['داكن','Dark'],set_light:['فاتح','Light'],
 set_auto:['حفظ تلقائي للتخطيط (بدون صور)','Autosave layout (no images)'],set_autoimg:['حفظ الصور أيضًا في الحفظ التلقائي (يبقى على جهازك — غير مفضّل)','Also keep images in autosave (stays on this device — not recommended)'],set_restore:['استعادة الجلسة السابقة عند الفتح','Restore previous session on start'],
 set_border:['سماكة الإطار الافتراضية (مم)','Default border (mm)'],set_dpi:['دقة التصدير الافتراضية','Default export DPI'],set_uireset:['إعادة ضبط تخطيط الواجهة','Reset UI layout'],set_shortcuts:['اختصارات لوحة المفاتيح','Keyboard shortcuts'],set_wipe:['مسح كل البيانات المحفوظة على هذا الجهاز…','Erase all data stored on this device…'],set_calib:['معايرة الطابعة…','Printer calibration…'],
 wipeConfirm:['سيتم حذف: الصور المحملة، الحفظ التلقائي، المشاريع الأخيرة، التخطيطات المحفوظة والإعدادات. لا يمكن التراجع.','This deletes loaded images, autosave, recent projects, saved layouts and settings. It cannot be undone.'],
 newTx:['معاملة جديدة','New transaction'],newTxMsg:['سيتم إفراغ كل الصور من الإطارات وتحرير الذاكرة، مع إبقاء التخطيط. هل تريد المتابعة؟','All images will be removed from the frames and memory freed, keeping the layout. Continue?'],newTxDone:['تم تنظيف مساحة العمل','Workspace cleaned'],
 newProj:['مشروع جديد','New project'],newProjMsg:['سيتم إنشاء مشروع جديد بالتخطيط الافتراضي ومسح الصور من الذاكرة.','A new project with the default layout will be created and images cleared from memory.'],
 restored:['تمت استعادة الجلسة السابقة (التخطيط)','Previous session restored (layout)'],
 sc_title:['اختصارات لوحة المفاتيح','Keyboard shortcuts'],
 about:['كل المعالجة محلية: لا رفع للصور ولا OCR سحابي. التطبيق يعمل دون إنترنت.','Everything runs locally: no image upload, no cloud OCR. The app works offline.']});
const SHORTCUTS=[['Ctrl+N','tt_new'],['Ctrl+O','tt_open'],['Ctrl+S','tt_save'],['Ctrl+Z / Ctrl+Y','tt_undo'],['Ctrl+I','tt_import'],['Ctrl+Shift+I','tt_smart'],['Ctrl+P','tt_print'],['Ctrl+Shift+E','tt_pdf'],['Ctrl+A','a_selAll'],['Ctrl+C / X / V','a_copy'],['Ctrl+D','a_dup'],['Del','a_del'],['Ctrl+G / Ctrl+Shift+G','group'],['Ctrl+L','lock'],['R / Shift+R','a_rotR'],['← ↑ → ↓ (Shift ×10)','move'],['Ctrl+0 / Ctrl+1 / Ctrl+2','tt_zfit'],['+ / −','tt_zin'],['Space','tt_hand'],['Tab','tt_full'],['Ctrl+Shift+A','autoArrange'],['F1','sc_title'],['Alt (drag)','sc_alt'],['Ctrl (drag)','overlapBlocked']];
I18N({sc_alt:['تعطيل الالتصاق / تحريك عنصر واحد من مجموعة','Disable snapping / move one item of a group']});

/* IndexedDB key-value (used for folder handles and optional image autosave) */
const IDB={db:null,open(){return this.db?Promise.resolve(this.db):new Promise((res,rej)=>{try{const r=indexedDB.open('idprint',2);r.onupgradeneeded=()=>{const d=r.result;if(!d.objectStoreNames.contains('kv'))d.createObjectStore('kv');};r.onsuccess=()=>{this.db=r.result;res(this.db);};r.onerror=()=>rej(r.error);}catch(e){rej(e);}});},
 async get(k){try{const d=await this.open();return await new Promise(r=>{const q=d.transaction('kv').objectStore('kv').get(k);q.onsuccess=()=>r(q.result);q.onerror=()=>r(undefined);});}catch(e){return undefined;}},
 async set(k,v){try{const d=await this.open();return await new Promise(r=>{const tx=d.transaction('kv','readwrite');tx.objectStore('kv').put(v,k);tx.oncomplete=()=>r(true);tx.onerror=()=>r(false);});}catch(e){return false;}},
 async del(k){try{const d=await this.open();return await new Promise(r=>{const tx=d.transaction('kv','readwrite');tx.objectStore('kv').delete(k);tx.oncomplete=()=>r(true);tx.onerror=()=>r(false);});}catch(e){return false;}}};

/* ---------- autosave ---------- */
const Auto={timer:null,
  schedule(){if(!S.set.autosave)return;clearTimeout(this.timer);this.timer=setTimeout(()=>this.save(),1500);},
  async save(){
    if(!S.set.autosave)return;
    const empty=S.pages.every(p=>p.items.length===0);if(empty)return;
    LS.set('idp.auto',{ts:Date.now(),data:projectObj(false)});
    if(S.set.autoImages){try{await IDB.set('autoProject',await projectWithImages());}catch(e){}}
  },
  async restore(){
    if(!S.set.restore)return false;
    try{
      if(S.set.autoImages){const p=await IDB.get('autoProject');if(p&&p.pages){await loadProject(p);toast(t('restored'));return true;}}
      const a=LS.get('idp.auto',null);if(a&&a.data&&a.data.pages&&a.data.pages.some(p=>p.items.length)){await loadProject(a.data);toast(t('restored'));return true;}
    }catch(e){console.warn('restore failed',e);}
    return false;
  }
};

/* ---------- project IO ---------- */
const Proj={
  async confirmDiscard(){return !S.dirty||await confirmBox(t('openDiscard'),{ok:t('ok'),danger:true});},
  async newProject(){
    if(!await confirmBox(t('newProjMsg'),{ok:t('new')}))return;
    Tx.releaseImages();S.pages=Layout.defaultPages();S.paper={id:'A4',w:210,h:297,land:false};S.margin=5;S.gap=4;S.name='';S.cur=0;S.sel=new Set();Hist.u=[];Hist.r=[];S.dirty=false;
    await Boot.loadDefault();App.renderAll();View.fit('page');Panels.showTop();
  },
  async save(){
    const nm=h('input',{class:'in',value:S.name||t('untitledProj'),style:{width:'100%'}}),inc=h('input',{type:'checkbox'});
    const r=await modal({title:t('projSave'),body:h('div',{class:'form'},h('label',{},t('fileName'),nm),h('label',{class:'chk'},inc,t('includeImgs')),h('div',{class:'note small',html:ic('shield',14)+' '+esc(t('about'))})),buttons:[{label:t('cancel'),value:null},{label:t('save'),kind:'primary',value:'ok'}]});
    if(r!=='ok')return;S.name=nm.value.trim()||t('untitledProj');
    const o=inc.checked?await projectWithImages():projectObj(false);
    download(new Blob([JSON.stringify(o)],{type:'application/json'}),S.name.replace(/[\\/:*?"<>|]+/g,'_')+'.idprint.json');
    S.dirty=false;this.addRecent();toast(t('saved'));
  },
  addRecent(){const R=LS.get('idp.recent',[]).filter(x=>x.name!==S.name);R.unshift({name:S.name,ts:Date.now(),data:projectObj(false)});LS.set('idp.recent',R.slice(0,8));},
  async open(){if(!await this.confirmDiscard())return;const inp=$('#projIn');inp.value='';inp.onchange=async()=>{const f=inp.files[0];if(!f)return;try{const o=JSON.parse(await f.text());await loadProject(o);S.name=o.name||f.name.replace(/\.json$|\.idprint/g,'');toast(t('loaded'));}catch(e){toast(t('badFile'),'bad');}};inp.click();}
};
I18N({loaded:['تم التحميل','Loaded']});

/* ---------- transactions & wipe (privacy) ---------- */
const Tx={
  releaseImages(){Img.clearAll();Hist.u=[];Hist.r=[];S.sel=new Set();Files&&Files.forget&&Files.forget();typeof Import!=='undefined'&&Import.releasePdfs&&Import.releasePdfs();},
  async newTransaction(){
    if(!await confirmBox(t('newTxMsg'),{ok:t('newTx'),danger:true}))return;
    S.pages.forEach(p=>p.items.forEach(i=>{i.img=null;i.origImg=null;}));this.releaseImages();await IDB.del('autoProject');S.dirty=false;
    App.renderAll();Panels.showTop();toast(t('newTxDone'));
  },
  async wipeAll(){
    if(!await confirmBox(t('wipeConfirm'),{ok:t('set_wipe'),danger:true}))return;
    this.releaseImages();['idp.auto','idp.recent','idp.layouts','idp.default','idp.settings','idp.ui','idp.calib','idp.libOverrides','idp.favs','idp.tplfav'].forEach(k=>LS.del(k));
    await IDB.del('autoProject');await IDB.del('lastDir');location.reload();
  }
};

/* ---------- settings dialog ---------- */
async function openSettings(){
  const chk=(k,lb,warn)=>h('label',{class:'chk',style:{marginBottom:'8px'}},h('input',{type:'checkbox',checked:!!S.set[k],onchange:e=>{S.set[k]=e.target.checked;saveSettings();if(k==='autosave'&&!e.target.checked){LS.del('idp.auto');IDB.del('autoProject');}if(k==='autoImages'&&!e.target.checked)IDB.del('autoProject');}}),h('span',{},t(lb)));
  const body=h('div',{class:'form'},
    h('div',{class:'row'},h('label',{},t('set_lang')),h('div',{class:'seg'},h('button',{class:lang==='ar'?'on':'',onclick:()=>{setLang('ar');box.close(1);}},'العربية'),h('button',{class:lang==='en'?'on':'',onclick:()=>{setLang('en');box.close(1);}},'English'))),
    h('div',{class:'row'},h('label',{},t('set_theme')),h('div',{class:'seg'},...[['light','set_light'],['dark','set_dark'],['auto','set_auto_theme']].map(([k,l])=>h('button',{class:theme===k?'on':'',onclick:()=>{theme=k;LS.set('idp.theme',theme);applyTheme();View.drawRulers();box.close(1);}},t(l))))),
    h('div',{class:'muted small'},t('set_default_note')),
    chk('autosave','set_auto'),chk('restore','set_restore'),chk('autoImages','set_autoimg'),
    h('div',{class:'row'},h('label',{},t('set_border')),h('input',{type:'number',class:'in',step:.1,min:0,max:5,value:S.set.border,onchange:e=>{S.set.border=+e.target.value;saveSettings();}})),
    h('div',{class:'row'},h('label',{},t('set_dpi')),h('select',{class:'in',onchange:e=>{S.set.dpi=+e.target.value;saveSettings();}},...[150,300,600].map(d=>h('option',{value:d,selected:S.set.dpi===d},d)))),
    h('div',{class:'btnrow'},h('button',{class:'btn',onclick:()=>{box.close(1);Panels.resetUi();}},t('set_uireset')),h('button',{class:'btn',onclick:()=>{box.close(1);Export.calibrate();}},t('set_calib')),h('button',{class:'btn',onclick:()=>{box.close(1);showShortcuts();}},t('set_shortcuts'))),
    h('div',{class:'note small',html:ic('shield',14)+' '+esc(t('about'))}),
    h('div',{class:'btnrow'},h('button',{class:'btn danger',onclick:()=>{box.close(1);Tx.wipeAll();}},t('set_wipe'))));
  let box;await modal({title:t('settings'),body,buttons:[{label:t('close'),kind:'primary',value:1}],ready:b=>{box=b;}});
}
function showShortcuts(){modal({title:t('sc_title'),wide:true,body:h('div',{class:'shortcuts'},...SHORTCUTS.map(([k,l])=>h('div',{},h('span',{},t(l)),h('kbd',{},k)))),buttons:[{label:t('close'),kind:'primary',value:1}]});}

/* ---------- keyboard ---------- */
function bindKeys(){
  const typing=e=>{const t=e.target;return t&&(t.tagName==='INPUT'||t.tagName==='TEXTAREA'||t.tagName==='SELECT'||t.isContentEditable);};
  document.addEventListener('keydown',e=>{
    if(document.querySelector('.modal-bg')&&!e.ctrlKey)return;
    const k=e.key,c=e.ctrlKey||e.metaKey;
    if((k==='Escape'||k==='Enter')&&View.adjust){View.endAdjust();return;}
    if(k==='Escape'){Menu.hide();if(document.body.classList.contains('fullws'))Panels.fullWorkspace(false);else if(S.sel.size){S.sel=new Set();App.renderAll();}return;}
    if(typing(e))return;
    if(k===' '&&!Drag.spaceDown){e.preventDefault();Drag.spaceDown=true;View.work.classList.add('pan');return;}
    if(c&&!e.shiftKey&&k.toLowerCase()==='z'){e.preventDefault();Hist.undo();}
    else if(c&&(k.toLowerCase()==='y'||(e.shiftKey&&k.toLowerCase()==='z'))){e.preventDefault();Hist.redo();}
    else if(c&&k.toLowerCase()==='s'){e.preventDefault();Proj.save();}
    else if(c&&k.toLowerCase()==='o'){e.preventDefault();Proj.open();}
    else if(c&&k.toLowerCase()==='n'){e.preventDefault();Proj.newProject();}
    else if(c&&e.shiftKey&&k.toLowerCase()==='i'){e.preventDefault();Smart.open();}
    else if(c&&k.toLowerCase()==='i'){e.preventDefault();Import.openDialog();}
    else if(c&&e.shiftKey&&k.toLowerCase()==='e'){e.preventDefault();Export.dialog();}
    else if(c&&e.shiftKey&&k.toLowerCase()==='a'){e.preventDefault();Layout.autoArrange();}
    else if(c&&k.toLowerCase()==='p'){e.preventDefault();Export.print();}
    else if(c&&k.toLowerCase()==='a'){e.preventDefault();Act.selectAll();}
    else if(c&&k.toLowerCase()==='c'){Act.copy();}
    else if(c&&k.toLowerCase()==='x'){e.preventDefault();Act.cut();}
    else if(c&&k.toLowerCase()==='v'){/* handled by paste event */}
    else if(c&&k.toLowerCase()==='d'){e.preventDefault();const o=selOne();if(o)Act.dup(o);else if(S.sel.size){Act.copy();Act.paste();}}
    else if(c&&k.toLowerCase()==='g'){e.preventDefault();e.shiftKey?Layout.ungroup(selItems()):Layout.group(selItems());}
    else if(c&&k.toLowerCase()==='l'){e.preventDefault();const s=selItems();if(s.length)Layout.lock(s,!s.every(i=>i.lock));}
    else if(c&&k==='0'){e.preventDefault();View.fit('page');}
    else if(c&&k==='1'){e.preventDefault();View.setZoom(1);}
    else if(c&&k==='2'){e.preventDefault();View.fit('width');}
    else if(k==='+'||k==='='){View.zoomAt(S.view.zoom*1.2);}
    else if(k==='-'||k==='_'){View.zoomAt(S.view.zoom/1.2);}
    else if(k==='Delete'||k==='Backspace'){const s=selItems();if(s.length){e.preventDefault();Act.del(s);}}
    else if(k.toLowerCase()==='r'&&!c){const o=selOne();if(o)Act.rotate(o,e.shiftKey?-90:90);}
    else if(k==='Tab'){e.preventDefault();Panels.fullWorkspace(!document.body.classList.contains('fullws'));}
    else if(k==='F1'){e.preventDefault();showShortcuts();}
    else if(k.startsWith('Arrow')&&S.sel.size){e.preventDefault();const st=e.shiftKey?5:.5;Act.nudge(k==='ArrowLeft'?-st:k==='ArrowRight'?st:0,k==='ArrowUp'?-st:k==='ArrowDown'?st:0);}
  });
  document.addEventListener('keyup',e=>{if(e.key===' '&&Drag.spaceDown){Drag.spaceDown=false;if(!View.handTool)View.work.classList.remove('pan');}});
  document.addEventListener('paste',e=>{
    if(typing(e))return;const files=[...(e.clipboardData?.files||[])].filter(f=>/^image\//.test(f.type));
    if(files.length){e.preventDefault();Import.addFiles(files,{at:null,source:'clipboard'});return;}
    if(Act.clip.length){e.preventDefault();Act.paste();}
  });
  // files dropped anywhere on the window
  ['dragover','drop'].forEach(n=>window.addEventListener(n,e=>{if(!View.work.contains(e.target)&&e.dataTransfer&&[...e.dataTransfer.types].includes('Files')){e.preventDefault();if(n==='drop')Import.handleDrop(e,null,null);}}));
  window.addEventListener('beforeunload',e=>{if(S.dirty&&S.pages.some(p=>p.items.some(i=>i.img))){e.preventDefault();e.returnValue='';}});
}

/* ---------- custom tooltips ---------- */
function bindTips(){
  const tip=$('#tip');let tm;
  document.addEventListener('pointerover',e=>{const el=e.target.closest&&e.target.closest('[title],[data-tip]');if(!el)return;if(el.title){el.dataset.tip=el.title;el.removeAttribute('title');}
    clearTimeout(tm);tm=setTimeout(()=>{if(!el.dataset.tip)return;tip.textContent=el.dataset.tip;tip.classList.add('on');const r=el.getBoundingClientRect(),w=tip.offsetWidth;tip.style.left=clamp(r.left+r.width/2-w/2,4,innerWidth-w-4)+'px';tip.style.top=(r.bottom+8>innerHeight-30?r.top-tip.offsetHeight-8:r.bottom+8)+'px';},350);});
  document.addEventListener('pointerout',()=>{clearTimeout(tm);tip.classList.remove('on');});
  document.addEventListener('pointerdown',()=>{clearTimeout(tm);tip.classList.remove('on');},true);
}

/* ---------- boot ---------- */
const Boot={
  async loadDefault(){
    const d=LS.get('idp.default',null);
    if(d&&d.pages&&d.paper){try{await loadProject(d);return;}catch(e){}}
    S.paper={id:'A4',w:210,h:297,land:false};S.margin=5;S.gap=4;S.pages=Layout.defaultPages();S.cur=0;
  },
  migrateV1(){ // V1 stored custom size presets; keep them as custom documents
    if(LS.get('idp.migratedV1',false))return;const old=LS.get('idp.presets',null);
    if(Array.isArray(old))old.forEach(p=>{if(p&&p.w&&p.h)Lib.addCustom(p.name||('Custom '+p.w+'x'+p.h),+p.w,+p.h,p.pair?2:1);});
    LS.set('idp.migratedV1',true);
  },
  async run(){
    Lib.init();applyTheme();applyLang();paintIcons();
    View.init();Panels.init();bindKeys();bindTips();this.migrateV1();
    $('#bNew').onclick=()=>Proj.newProject();$('#bOpen').onclick=()=>Proj.open();$('#bSave').onclick=()=>Proj.save();
    $('#bUndo').onclick=()=>Hist.undo();$('#bRedo').onclick=()=>Hist.redo();
    $('#bImport').onclick=()=>Import.openDialog();$('#bSmart').onclick=()=>Smart.open();$('#bArrange').onclick=()=>Layout.autoArrange();
    $('#bPreview').onclick=()=>Export.preview();$('#bPdf').onclick=()=>Export.dialog();$('#bPrint').onclick=()=>Export.print();
    $('#bNewTx').onclick=()=>Tx.newTransaction();$('#bSettings').onclick=()=>openSettings();
    $('#bTheme').onclick=()=>{theme=theme==='dark'?'light':'dark';LS.set('idp.theme',theme);applyTheme();View.drawRulers();};
    $('#bLang').onclick=()=>setLang(lang==='ar'?'en':'ar');$('#bLang').textContent=lang==='ar'?'EN':'ع';
    $('#pgAdd').onclick=()=>Act.addPage();$('#pgDup').onclick=()=>Act.dupPage();$('#pgDel').onclick=()=>Act.delPage();
    const _sl=setLang;
    if(!await Auto.restore())await this.loadDefault();
    S.dirty=false;Hist.u=[];Hist.r=[];
    App.renderAll();View.fit('page');Panels.showTop();Panels.showBot();Panels.autoCompact();
    window.__ready=true;
  }
};
const _origSetLang=setLang;
window.addEventListener('error',e=>console.error('ERR',e.message,e.filename,e.lineno));
Boot.run().catch(e=>{console.error('boot failed',e);document.body.insertAdjacentHTML('afterbegin','<pre style="color:red;position:fixed;z-index:999;background:#fff">'+esc(e.stack||e)+'</pre>');});
