/* ---------- image editor: 4-corner perspective crop, deskew, enhancement, before/after, reset ---------- */
I18N({ed_title:['تحرير الصورة','Edit image'],ed_crop:['القص والمنظور','Crop & perspective'],ed_auto:['كشف تلقائي','Auto-detect'],ed_full:['الصورة كاملة','Full image'],ed_rotL:['تدوير 90° يسار','Rotate 90° left'],ed_rotR:['تدوير 90° يمين','Rotate 90° right'],ed_rot180:['قلب 180°','Flip 180°'],ed_deskew:['تعديل الميل (درجة)','Deskew (degrees)'],
 ed_enh:['التحسين','Enhancement'],ed_bright:['السطوع','Brightness'],ed_contrast:['التباين','Contrast'],ed_thr:['عتبة الأبيض/الأسود','B&W threshold'],ed_sharp:['زيادة الحدّة','Sharpen'],ed_denoise:['إزالة التشويش','Denoise'],
 ed_m_original:['الألوان الأصلية','Original colours'],ed_m_auto:['تحسين تلقائي','Auto enhance'],ed_m_gray:['رمادي','Grayscale'],ed_m_bw:['أبيض وأسود','Black & white'],ed_m_scanner:['وضع الماسح','Scanner mode'],ed_m_deshadow:['إزالة الظلال','Remove shadows'],ed_m_lighting:['تصحيح الإضاءة','Lighting correction'],
 ed_after:['بعد','After'],ed_before:['قبل','Before'],ed_split:['مقارنة','Split'],ed_fitframe:['ملاءمة الإطار لنسبة الصورة (مع إبقاء الضلع الأطول)','Fit frame to image aspect (keeps long side)'],
 ed_reset:['العودة للأصل','Reset to original'],ed_apply:['تطبيق','Apply'],ed_noauto:['لم يتم العثور على حدود واضحة — حرّك الزوايا يدويًا','No clear border found — move the corners manually'],ed_noengine:['الكشف التلقائي غير متاح الآن','Auto-detect is not available'],ed_hint:['اسحب الزوايا (أو منتصف الأضلاع). الأسهم تحرك الزاوية المحددة.','Drag the corners (or edge midpoints). Arrow keys nudge the selected corner.'],ed_bad:['الزوايا غير صالحة (شكل غير محدّب)','Invalid corners (not convex)'],ed_orig:['الأصل','Original'],ed_size:['الناتج:','Output:'],ed_busy:['جارٍ تطبيق التعديلات…','Applying edits…'],ed_done:['تم تطبيق التعديل (يمكن الرجوع للأصل)','Edit applied (can revert to original)'],ed_pdfnote:['التعديل يبدأ دائمًا من الصورة الأصلية','Edits always start from the original image']});

const Editor=(()=>{
  const sleepRaf=()=>new Promise(r=>requestAnimationFrame(()=>r()));
  const DEF={mode:'original',brightness:0,contrast:0,threshold:0,sharpen:0,denoise:0};
  const MODES=['original','auto','gray','bw','scanner','deshadow','lighting'];

  /* ---- geometry ---- */
  const dist=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1]);
  const cross=(o,a,b)=>(a[0]-o[0])*(b[1]-o[1])-(a[1]-o[1])*(b[0]-o[0]);
  function convex(q){let s=0;for(let i=0;i<4;i++){const c=cross(q[i],q[(i+1)%4],q[(i+2)%4]);if(Math.abs(c)<1e-6)return false;const sg=c>0?1:-1;if(!s)s=sg;else if(s!==sg)return false;}return true;}
  function rotQuad(q,deg){if(!deg)return q.map(p=>p.slice());const cx=q.reduce((s,p)=>s+p[0],0)/4,cy=q.reduce((s,p)=>s+p[1],0)/4,a=deg*Math.PI/180,c=Math.cos(a),s=Math.sin(a);return q.map(p=>{const x=p[0]-cx,y=p[1]-cy;return[cx+x*c-y*s,cy+x*s+y*c];});}
  function quadSize(q){return{w:Math.max(1,Math.round((dist(q[0],q[1])+dist(q[3],q[2]))/2)),h:Math.max(1,Math.round((dist(q[0],q[3])+dist(q[1],q[2]))/2))};}
  /** perspective warp of src (canvas/bitmap/img with .width/.height) through quad TL,TR,BR,BL → W×H canvas (bilinear, white outside source) */
  function warp(src,quad,W,H){
    const sw=src.width,sh=src.height,sc=newCanvas(sw,sh),sx=sc.getContext('2d',{willReadFrequently:true});sx.drawImage(src,0,0);
    const sd=sx.getImageData(0,0,sw,sh).data,out=newCanvas(W,H),ox=out.getContext('2d'),od=ox.createImageData(W,H),o=od.data;
    const [[x0,y0],[x1,y1],[x2,y2],[x3,y3]]=quad;
    const dx1=x1-x2,dx2=x3-x2,dy1=y1-y2,dy2=y3-y2,sxx=x0-x1+x2-x3,syy=y0-y1+y2-y3;let a,b,c,d,e,f,g,hh;
    if(Math.abs(sxx)<1e-9&&Math.abs(syy)<1e-9){a=x1-x0;b=x3-x0;c=x0;d=y1-y0;e=y3-y0;f=y0;g=hh=0;}
    else{const den=dx1*dy2-dx2*dy1;g=(sxx*dy2-dx2*syy)/den;hh=(dx1*syy-sxx*dy1)/den;a=x1-x0+g*x1;b=x3-x0+hh*x3;c=x0;d=y1-y0+g*y1;e=y3-y0+hh*y3;f=y0;}
    for(let j=0;j<H;j++){const v=(j+.5)/H;for(let i=0;i<W;i++){const u=(i+.5)/W,w=g*u+hh*v+1,X=(a*u+b*v+c)/w-.5,Y=(d*u+e*v+f)/w-.5,p=(j*W+i)*4;
      if(X<-.5||Y<-.5||X>sw-.5||Y>sh-.5){o[p]=o[p+1]=o[p+2]=255;o[p+3]=255;continue;}
      let xi=Math.floor(X),yi=Math.floor(Y);const fx=X-xi,fy=Y-yi;xi=Math.max(0,Math.min(sw-2,xi));yi=Math.max(0,Math.min(sh-2,yi));
      const i00=(yi*sw+xi)*4,i10=i00+4,i01=i00+sw*4,i11=i01+4,w00=(1-fx)*(1-fy),w10=fx*(1-fy),w01=(1-fx)*fy,w11=fx*fy;
      o[p]=sd[i00]*w00+sd[i10]*w10+sd[i01]*w01+sd[i11]*w11;o[p+1]=sd[i00+1]*w00+sd[i10+1]*w10+sd[i01+1]*w01+sd[i11+1]*w11;o[p+2]=sd[i00+2]*w00+sd[i10+2]*w10+sd[i01+2]*w01+sd[i11+2]*w11;o[p+3]=255;}}
    ox.putImageData(od,0,0);return out;
  }
  function rotate90(c,k){k=((k%4)+4)%4;if(!k)return c;const sw=k%2===1,o=newCanvas(sw?c.height:c.width,sw?c.width:c.height),x=o.getContext('2d');x.translate(o.width/2,o.height/2);x.rotate(k*Math.PI/2);x.drawImage(c,-c.width/2,-c.height/2);return o;}

  /* ---- enhancement (pure canvas/JS; Vision.enhance used for the heavy modes when present) ---- */
  function lum(d,i){return .299*d[i]+.587*d[i+1]+.114*d[i+2];}
  function blur3(id,passes){const W=id.width,H=id.height;let d=id.data,t=new Uint8ClampedArray(d.length);
    for(let n=0;n<passes;n++){for(let y=0;y<H;y++)for(let x=0;x<W;x++){const p=(y*W+x)*4,l=x>0?p-4:p,r=x<W-1?p+4:p;for(let k=0;k<3;k++)t[p+k]=(d[l+k]+2*d[p+k]+d[r+k])>>2;t[p+3]=255;}
      for(let y=0;y<H;y++){const u=y>0?-W*4:0,dn=y<H-1?W*4:0;for(let x=0;x<W;x++){const p=(y*W+x)*4;for(let k=0;k<3;k++)d[p+k]=(t[p+u+k]+2*t[p+k]+t[p+dn+k])>>2;}}}
    return id;}
  function bgMap(c){ // illumination estimate: downscale, local max (so text does not darken the background), blur, upscale
    const sw=Math.max(8,Math.round(c.width/12)),sh=Math.max(8,Math.round(c.height/12)),s=newCanvas(sw,sh),sx=s.getContext('2d',{willReadFrequently:true});sx.imageSmoothingQuality='high';sx.drawImage(c,0,0,sw,sh);
    const id=sx.getImageData(0,0,sw,sh),d=id.data,m=new Uint8ClampedArray(d.length),R=2;
    for(let y=0;y<sh;y++)for(let x=0;x<sw;x++){const p=(y*sw+x)*4;for(let k=0;k<3;k++){let mx=0;for(let dy=-R;dy<=R;dy++){const yy=y+dy;if(yy<0||yy>=sh)continue;for(let dx=-R;dx<=R;dx++){const xx=x+dx;if(xx<0||xx>=sw)continue;const v=d[(yy*sw+xx)*4+k];if(v>mx)mx=v;}}m[p+k]=mx;}m[p+3]=255;}
    d.set(m);blur3(id,3);sx.putImageData(id,0,0);const b=newCanvas(c.width,c.height),bx=b.getContext('2d',{willReadFrequently:true});bx.imageSmoothingQuality='high';bx.drawImage(s,0,0,c.width,c.height);return bx.getImageData(0,0,c.width,c.height).data;}
  function flatten(id,c,strength){const bg=bgMap(c),d=id.data;for(let i=0;i<d.length;i+=4)for(let k=0;k<3;k++){const b=Math.max(40,bg[i+k]);const v=d[i+k]*255/b;d[i+k]=strength>=1?v:d[i+k]*(1-strength)+v*strength;}}
  function levels(id,lo=.01,hi=.99,minSpan=60){const d=id.data,hist=new Uint32Array(256);let n=0;for(let i=0;i<d.length;i+=4){hist[lum(d,i)|0]++;n++;}
    let a=0,s=0,b=255;for(;a<255;a++){s+=hist[a];if(s>=n*lo)break;}s=0;for(b=255;b>0;b--){s+=hist[b];if(s>=n*(1-hi))break;}
    if(b-a<minSpan){const m=(a+b)/2;a=Math.max(0,m-minSpan/2);b=Math.min(255,m+minSpan/2);}
    const sc=255/(b-a);for(let i=0;i<d.length;i+=4)for(let k=0;k<3;k++)d[i+k]=(d[i+k]-a)*sc;}
  function otsu(d){const h=new Uint32Array(256);let n=0;for(let i=0;i<d.length;i+=4){h[lum(d,i)|0]++;n++;}let sum=0;for(let i=0;i<256;i++)sum+=i*h[i];let sb=0,wb=0,best=0,th=128;for(let i=0;i<256;i++){wb+=h[i];if(!wb)continue;const wf=n-wb;if(!wf)break;sb+=i*h[i];const mb=sb/wb,mf=(sum-sb)/wf,v=wb*wf*(mb-mf)*(mb-mf);if(v>best){best=v;th=i;}}return th;}
  function unsharp(id,amount){const o=new ImageData(new Uint8ClampedArray(id.data),id.width,id.height);blur3(o,1);const d=id.data,b=o.data,a=amount/100*1.6;for(let i=0;i<d.length;i+=4)for(let k=0;k<3;k++)d[i+k]=d[i+k]+a*(d[i+k]-b[i+k]);}
  /** apply enhancement options to a canvas; returns new canvas */
  async function enhanceCanvas(src,o){
    o=Object.assign({},DEF,o||{});let c=src;
    // Vision.enhance for the modes it implements (keeps preview == result); silently falls back to the JS version
    if(typeof Vision!=='undefined'&&Vision.enhance&&['auto','scanner','deshadow','gray','bw'].includes(o.mode)&&!Editor._noVision){
      try{const r=await Vision.enhance(src,o.mode);if(r&&r.width){const cc=newCanvas(r.width,r.height);cc.getContext('2d').drawImage(r,0,0);c=cc;o=Object.assign({},o,{mode:'original',_viaVision:true});}}catch(e){console.warn('Vision.enhance failed, using fallback',e);}
    }
    const out=newCanvas(c.width,c.height),x=out.getContext('2d',{willReadFrequently:true});x.drawImage(c,0,0);const id=x.getImageData(0,0,out.width,out.height),d=id.data;
    if(o.denoise>0)blur3(id,Math.round(o.denoise));
    switch(o.mode){
      case'auto':levels(id,.005,.995,70);break;
      case'gray':for(let i=0;i<d.length;i+=4){const l=lum(d,i);d[i]=d[i+1]=d[i+2]=l;}break;
      case'deshadow':flatten(id,out,1);break;
      case'lighting':flatten(id,out,.6);levels(id,.002,.998,90);break;
      case'scanner':flatten(id,out,1);levels(id,.02,.97,70);break;
      case'bw':{flatten(id,out,1);const th=Math.max(10,Math.min(245,otsu(d)+o.threshold));for(let i=0;i<d.length;i+=4){const v=lum(d,i)>th?255:0;d[i]=d[i+1]=d[i+2]=v;}break;}
    }
    if(o.sharpen>0)unsharp(id,o.sharpen);
    if(o.brightness||o.contrast){const cf=1+o.contrast/100,lut=new Uint8ClampedArray(256);for(let v=0;v<256;v++)lut[v]=(v-128)*cf+128+o.brightness*1.5;for(let i=0;i<d.length;i+=4){d[i]=lut[d[i]|0];d[i+1]=lut[d[i+1]|0];d[i+2]=lut[d[i+2]|0];}}
    x.putImageData(id,0,0);return out;
  }
  /** full pipeline on a source canvas: quad(source px) → warp → rotate90 → enhance. maxOut caps the longest output side. */
  async function pipeline(src,quad,{rotate=0,deskew=0,enhance=null,maxOut=0,skipEnhance=false}={}){
    const q=rotQuad(quad,deskew);let {w,h}=quadSize(q);if(maxOut&&Math.max(w,h)>maxOut){const k=maxOut/Math.max(w,h);w=Math.max(1,Math.round(w*k));h=Math.max(1,Math.round(h*k));}
    let c=warp(src,q,w,h);c=rotate90(c,rotate/90);await sleepRaf();
    return skipEnhance||!enhance?c:await enhanceCanvas(c,enhance);
  }
  /** reusable by smart import: blob → blob. opts:{quad (source px TL,TR,BR,BL; default full), rotate (0/90/180/270), deskew (deg), enhance:{mode,brightness,contrast,threshold,sharpen,denoise}, type, quality} */
  async function processBlob(blob,opts={}){
    const bmp=await createImageBitmap(blob),q=opts.quad||[[0,0],[bmp.width,0],[bmp.width,bmp.height],[0,bmp.height]];
    const c=await pipeline(bmp,q,{rotate:opts.rotate||0,deskew:opts.deskew||0,enhance:opts.enhance||null});bmp.close&&bmp.close();
    return canvasToBlob(c,opts.type||'image/jpeg',opts.quality||.95);
  }

  /* ---- editor UI ---- */
  async function open(it){
    if(!it||!it.img){return;}
    const srcKey=it.origImg||it.img,srcE=S.imgs[srcKey];if(!srcE)return;
    const bmp=await Img.bitmap(srcKey),IW=bmp.width,IH=bmp.height;
    const full=newCanvas(IW,IH);full.getContext('2d').drawImage(bmp,0,0);
    // downscaled working copy for live preview (and the stage)
    const K=Math.min(1,1600/Math.max(IW,IH)),small=newCanvas(IW*K,IH*K);{const x=small.getContext('2d');x.imageSmoothingQuality='high';x.drawImage(full,0,0,small.width,small.height);}
    const st={quad:[[0,0],[IW,0],[IW,IH],[0,IH]],rot:0,deskew:0,opt:Object.assign({},DEF),sel:-1,view:'split',split:.5,fitFrame:false};
    const st0=JSON.stringify(st.quad);
    // elements
    const stage=h('canvas',{class:'ed-stage',style:{touchAction:'none',width:'100%',height:'100%',display:'block'}});
    const stageBox=h('div',{class:'ed-stagebox',style:{position:'relative',flex:'1',minHeight:'0',minWidth:'0',background:'var(--work)',borderRadius:'10px',overflow:'hidden'}},stage);
    const loupe=h('canvas',{width:112,height:112,style:{position:'absolute',display:'none',border:'2px solid var(--acc)',borderRadius:'50%',pointerEvents:'none',background:'#fff',boxShadow:'var(--shadow)'}});stageBox.append(loupe);
    const stHint=h('div',{class:'muted small',style:{marginTop:'6px'}},t('ed_hint'));
    const prev=h('canvas',{class:'ed-prev',style:{width:'100%',height:'100%',objectFit:'contain',display:'block',touchAction:'none',cursor:'ew-resize'}});
    const prevBox=h('div',{style:{position:'relative',height:'170px',background:'repeating-conic-gradient(#d8dce4 0 25%,#eef0f4 0 50%) 0 0/16px 16px',borderRadius:'10px',overflow:'hidden',flex:'none'}},prev);
    const sizeInfo=h('div',{class:'muted small ed-size',style:{margin:'4px 0',unicodeBidi:'plaintext'}});
    const warn=h('div',{class:'note warn small',style:{display:'none',marginBottom:'6px'}});
    const side=h('div',{style:{width:'330px',flex:'none',overflowY:'auto',paddingInlineEnd:'4px',display:'flex',flexDirection:'column',gap:'8px'}});
    const body=h('div',{class:'ed',style:{display:'flex',gap:'14px',height:'100%',minHeight:'0'}},h('div',{style:{flex:'1',display:'flex',flexDirection:'column',minWidth:0,minHeight:0}},stageBox,stHint),side);
    // controls
    const viewSeg=h('div',{class:'seg'});[['split','ed_split'],['after','ed_after'],['before','ed_before']].forEach(([v,l])=>viewSeg.append(h('button',{'data-v':v,class:st.view===v?'on':'',onclick:()=>{st.view=v;$$('button',viewSeg).forEach(b=>b.classList.toggle('on',b.dataset.v===v));drawPrev();}},t(l))));
    const B=(icn,l,fn)=>h('button',{class:'btn sm',title:t(l),onclick:fn},h('span',{html:ic(icn,14)}),t(l));
    const mkSlider=(key,l,min,max,step=1)=>{const v=h('span',{class:'muted small',style:{minWidth:'34px',textAlign:'end'}},st.opt[key]);const r=h('input',{type:'range',min,max,step,value:st.opt[key],style:{flex:1},oninput:e=>{st.opt[key]=+e.target.value;v.textContent=st.opt[key];schedule();}});return h('div',{class:'row',style:{flexWrap:'nowrap',marginBottom:'2px'}},h('label',{style:{minWidth:'86px'}},t(l)),r,v,{_r:r,_v:v}&&null);};
    const sliders={};const sl=(key,l,min,max,step)=>{const row=mkSlider(key,l,min,max,step);sliders[key]=row;return row;};
    const dsk=sl('deskew','ed_deskew',-15,15,.1);const rDsk=$('input',dsk);rDsk.value=0;rDsk.oninput=e=>{st.deskew=+e.target.value;$('span.muted',dsk).textContent=st.deskew;schedule(true);};$('span.muted',dsk).textContent='0';
    const modeSeg=h('div',{style:{display:'flex',flexWrap:'wrap',gap:'5px'}});
    const refreshModes=()=>$$('button',modeSeg).forEach(b=>b.classList.toggle('primary',b.dataset.m===st.opt.mode));
    MODES.forEach(m=>modeSeg.append(h('button',{class:'btn sm','data-m':m,onclick:()=>{st.opt.mode=m;refreshModes();thrRow.style.display=m==='bw'?'':'none';schedule();}},t('ed_m_'+m))));
    const thrRow=sl('threshold','ed_thr',-60,60,1);thrRow.style.display='none';
    const fitChk=h('input',{type:'checkbox',onchange:e=>{st.fitFrame=e.target.checked;}});
    side.append(
      h('div',{class:'sec',style:{marginBottom:0}},h('h4',{},t('ed_crop')),h('div',{class:'btnrow'},B('wand','ed_auto',()=>autoDetect()),B('fit','ed_full',()=>{st.quad=[[0,0],[IW,0],[IW,IH],[0,IH]];st.deskew=0;rDsk.value=0;$('span.muted',dsk).textContent='0';drawStage();schedule();})),
        h('div',{class:'btnrow'},h('button',{class:'ib',title:t('ed_rotL'),onclick:()=>{st.rot=(st.rot+270)%360;schedule();}},h('span',{html:ic('rotateL')})),h('button',{class:'ib',title:t('ed_rotR'),onclick:()=>{st.rot=(st.rot+90)%360;schedule();}},h('span',{html:ic('rotate')})),h('button',{class:'btn sm',title:t('ed_rot180'),onclick:()=>{st.rot=(st.rot+180)%360;schedule();}},t('ed_rot180'))),dsk,warn),
      h('div',{class:'sec',style:{marginBottom:0}},h('div',{class:'row'},viewSeg),prevBox,sizeInfo),
      h('div',{class:'sec',style:{marginBottom:0}},h('h4',{},t('ed_enh')),modeSeg,h('div',{style:{height:'6px'}}),sl('brightness','ed_bright',-60,60),sl('contrast','ed_contrast',-60,80),thrRow,sl('sharpen','ed_sharp',0,100),sl('denoise','ed_denoise',0,3,1)),
      h('label',{class:'chk small'},fitChk,t('ed_fitframe')),h('div',{class:'muted small'},t('ed_pdfnote')));
    refreshModes();

    /* stage drawing + interaction */
    let V={sc:1,ox:0,oy:0,cw:0,ch:0};
    const sx=()=>stage.getContext('2d');
    function layoutStage(){const r=stageBox.getBoundingClientRect(),dpr=devicePixelRatio||1;const cw=Math.max(50,r.width),ch=Math.max(50,r.height);if(stage.width!==Math.round(cw*dpr)||stage.height!==Math.round(ch*dpr)){stage.width=Math.round(cw*dpr);stage.height=Math.round(ch*dpr);}
      const pad=26;V.sc=Math.min((cw-2*pad)/IW,(ch-2*pad)/IH);V.ox=(cw-IW*V.sc)/2;V.oy=(ch-IH*V.sc)/2;V.cw=cw;V.ch=ch;V.dpr=dpr;}
    const toV=p=>[V.ox+p[0]*V.sc,V.oy+p[1]*V.sc],toS=(x,y)=>[(x-V.ox)/V.sc,(y-V.oy)/V.sc];
    function drawStage(){
      layoutStage();const x=sx();x.setTransform(V.dpr,0,0,V.dpr,0,0);x.clearRect(0,0,V.cw,V.ch);
      x.imageSmoothingQuality='high';x.drawImage(small,V.ox,V.oy,IW*V.sc,IH*V.sc);
      const q=st.quad.map(toV);const ac=getComputedStyle(document.documentElement).getPropertyValue('--acc').trim()||'#3b6cf6';
      // dim outside
      x.save();x.fillStyle='rgba(0,0,0,.42)';x.beginPath();x.rect(V.ox,V.oy,IW*V.sc,IH*V.sc);x.moveTo(q[0][0],q[0][1]);for(let i=3;i>=0;i--)x.lineTo(q[i][0],q[i][1]);x.closePath();x.fill('evenodd');x.restore();
      x.strokeStyle=ac;x.lineWidth=2;x.beginPath();q.forEach((p,i)=>i?x.lineTo(p[0],p[1]):x.moveTo(p[0],p[1]));x.closePath();x.stroke();
      // deskewed quad preview (dashed) when a deskew angle is active
      if(st.deskew){const dq=rotQuad(st.quad,st.deskew).map(toV);x.setLineDash([5,4]);x.strokeStyle='#ff3d81';x.beginPath();dq.forEach((p,i)=>i?x.lineTo(p[0],p[1]):x.moveTo(p[0],p[1]));x.closePath();x.stroke();x.setLineDash([]);}
      for(let i=0;i<4;i++){const a=q[i],b=q[(i+1)%4],m=[(a[0]+b[0])/2,(a[1]+b[1])/2];x.fillStyle='#fff';x.strokeStyle=ac;x.lineWidth=2;
        x.beginPath();x.arc(m[0],m[1],5,0,7);x.fill();x.stroke();}
      for(let i=0;i<4;i++){x.fillStyle=i===st.sel?ac:'#fff';x.strokeStyle=ac;x.lineWidth=2.5;x.beginPath();x.arc(q[i][0],q[i][1],9,0,7);x.fill();x.stroke();}
    }
    function hit(cx,cy){const q=st.quad.map(toV),R=16;for(let i=0;i<4;i++)if(Math.hypot(q[i][0]-cx,q[i][1]-cy)<=R)return{k:'c',i};
      for(let i=0;i<4;i++){const a=q[i],b=q[(i+1)%4];if(Math.hypot((a[0]+b[0])/2-cx,(a[1]+b[1])/2-cy)<=R)return{k:'e',i};}return null;}
    const clampP=p=>[Math.max(0,Math.min(IW,p[0])),Math.max(0,Math.min(IH,p[1]))];
    function showLoupe(i){const p=st.quad[i],v=toV(p),L=loupe,x=L.getContext('2d'),r=14;x.clearRect(0,0,112,112);x.imageSmoothingEnabled=false;
      x.drawImage(small,p[0]*K-r,p[1]*K-r,2*r,2*r,0,0,112,112);x.strokeStyle='#ff3d81';x.lineWidth=1;x.beginPath();x.moveTo(56,0);x.lineTo(56,112);x.moveTo(0,56);x.lineTo(112,56);x.stroke();
      L.style.display='block';const left=v[0]>V.cw/2?v[0]-140:v[0]+28,top=Math.max(4,Math.min(V.ch-116,v[1]-56));L.style.left=left+'px';L.style.top=top+'px';}
    let drag=null;
    stage.addEventListener('pointerdown',e=>{const r=stage.getBoundingClientRect(),cx=e.clientX-r.left,cy=e.clientY-r.top,hh=hit(cx,cy);if(!hh)return;e.preventDefault();stage.setPointerCapture(e.pointerId);
      drag={h:hh,start:toS(cx,cy),orig:st.quad.map(p=>p.slice())};if(hh.k==='c')st.sel=hh.i;else st.sel=hh.i;drawStage();if(hh.k==='c')showLoupe(hh.i);});
    stage.addEventListener('pointermove',e=>{const r=stage.getBoundingClientRect(),cx=e.clientX-r.left,cy=e.clientY-r.top;
      if(!drag){stage.style.cursor=hit(cx,cy)?'pointer':'default';return;}
      const p=toS(cx,cy),dx=p[0]-drag.start[0],dy=p[1]-drag.start[1],q=drag.orig.map(a=>a.slice()),i=drag.h.i;
      if(drag.h.k==='c')q[i]=clampP([q[i][0]+dx,q[i][1]+dy]);else{const j=(i+1)%4;q[i]=clampP([q[i][0]+dx,q[i][1]+dy]);q[j]=clampP([q[j][0]+dx,q[j][1]+dy]);}
      st.quad=q;drawStage();if(drag.h.k==='c')showLoupe(i);schedule(true);});
    const endDrag=()=>{drag=null;loupe.style.display='none';schedule();};
    stage.addEventListener('pointerup',endDrag);stage.addEventListener('pointercancel',endDrag);

    /* preview */
    let tmr=null,seq=0,cache={};
    function schedule(fast){clearTimeout(tmr);tmr=setTimeout(updatePrev,fast?60:20);}
    async function updatePrev(){
      const my=++seq;const qs=st.quad.map(p=>[p[0]*K,p[1]*K]);
      if(!convex(st.quad)){warn.style.display='';warn.textContent=t('ed_bad');return;}warn.style.display='none';
      const before=await pipeline(small,qs,{rotate:st.rot,deskew:st.deskew,maxOut:900,skipEnhance:true});if(my!==seq)return;
      const after=await enhanceCanvas(before,st.opt);if(my!==seq)return;
      cache={before,after};const {w,h:hh}=quadSize(rotQuad(st.quad,st.deskew));const sw=st.rot%180?hh:w,sh=st.rot%180?w:hh;sizeInfo.innerHTML=esc(t('ed_size'))+' <bdi dir="ltr">'+sw+'×'+sh+' px</bdi>';drawPrev();
    }
    function drawPrev(){
      const {before,after}=cache;if(!before)return;const c=prev;c.width=before.width;c.height=before.height;const x=c.getContext('2d');
      if(st.view==='before')x.drawImage(before,0,0);else if(st.view==='after')x.drawImage(after,0,0);
      else{const sp=Math.round(st.split*c.width);x.drawImage(after,0,0);x.save();x.beginPath();x.rect(0,0,sp,c.height);x.clip();x.drawImage(before,0,0);x.restore();x.fillStyle='#ff3d81';x.fillRect(sp-1,0,2,c.height);}
    }
    prev.addEventListener('pointerdown',e=>{if(st.view!=='split')return;prev.setPointerCapture(e.pointerId);const mv=ev=>{const r=prev.getBoundingClientRect(),cw=r.width,ch=r.height,ar=prev.width/prev.height;const dw=Math.min(cw,ch*ar),ox=(cw-dw)/2;st.split=Math.max(0,Math.min(1,(ev.clientX-r.left-ox)/dw));drawPrev();};mv(e);prev.addEventListener('pointermove',mv);const up=()=>{prev.removeEventListener('pointermove',mv);prev.removeEventListener('pointerup',up);};prev.addEventListener('pointerup',up);});

    async function autoDetect(){
      if(typeof Vision==='undefined'||!Vision.detectQuad){toast(t('ed_noengine'),'bad');return;}
      const b=Busy.start(t('ed_auto'),{cancel:false});
      try{const r=await Vision.detectQuad(small);let q=Array.isArray(r)?r:(r&&(r.quad||(r.docs&&r.docs[0]&&r.docs[0].quad)));
        if(q&&q.length===4&&q[0].x!==undefined)q=q.map(p=>[p.x,p.y]);
        if(!q||q.length!==4||!convex(q.map(p=>[p[0]/K*K,p[1]/K*K]))){toast(t('ed_noauto'),'bad');}
        else{st.quad=q.map(p=>clampP([p[0]/K,p[1]/K]));st.deskew=0;rDsk.value=0;$('span.muted',dsk).textContent='0';drawStage();schedule();}
      }catch(e){console.warn(e);toast(t('ed_noauto'),'bad');}finally{b.done();}
    }

    /* apply */
    async function apply(){
      if(!convex(st.quad)){toast(t('ed_bad'),'bad');return false;}
      const bz=Busy.start(t('ed_busy'),{cancel:false});
      try{
        await sleep(30);
        const noOp=JSON.stringify(st.quad)===st0&&!st.rot&&!st.deskew&&st.opt.mode==='original'&&!st.opt.brightness&&!st.opt.contrast&&!st.opt.sharpen&&!st.opt.denoise;
        if(noOp){if(it.origImg){hist(t('a_resetImg'));it.img=it.origImg;it.origImg=null;App.renderAll();}return true;}
        const c=await pipeline(full,st.quad,{rotate:st.rot,deskew:st.deskew,enhance:st.opt});
        const e=S.imgs[srcKey],key=await Img.add(c,{name:e.name,origKey:e.origKey||srcKey,info:{...e.info,edited:true}});
        hist(t('a_edit'));
        // keep original: origImg must reference the pristine source
        it.origImg=srcKey;it.img=key;
        if(st.fitFrame){const r=c.width/c.height,L=Math.max(it.w,it.h),cx=it.x+it.w/2,cy=it.y+it.h/2;if(r>=1){it.w=r1(L);it.h=r1(L/r);}else{it.h=r1(L);it.w=r1(L*r);}it.x=r1(cx-it.w/2);it.y=r1(cy-it.h/2);}
        App.renderAll();toast(t('ed_done'));return true;
      }finally{bz.done();}
    }
    // keyboard (arrows nudge selected corner, Enter applies)
    const onKey=e=>{
      if(!document.body.contains(stage))return;
      if(e.key==='Enter'&&!/BUTTON|SELECT|TEXTAREA/.test(e.target.tagName)){e.preventDefault();e.stopPropagation();box&&box.querySelector('.btn.primary').click();return;}
      if(e.key.startsWith('Arrow')&&st.sel>=0&&!/INPUT|SELECT/.test(e.target.tagName)){e.preventDefault();e.stopPropagation();const s=(e.shiftKey?10:1)/V.sc;const p=st.quad[st.sel];st.quad[st.sel]=clampP([p[0]+(e.key==='ArrowLeft'?-s:e.key==='ArrowRight'?s:0),p[1]+(e.key==='ArrowUp'?-s:e.key==='ArrowDown'?s:0)]);drawStage();schedule(true);}
    };
    document.addEventListener('keydown',onKey,true);
    let box;
    const ro=new ResizeObserver(()=>drawStage());
    const res=await modal({title:t('ed_title')+' — '+(srcE.name||''),full:true,body,noBackdropClose:true,
      buttons:[{label:t('ed_reset'),value:'reset'},{label:t('cancel'),value:null},{label:t('ed_apply'),kind:'primary',value:'apply',onclick:()=>{}}],
      ready:b=>{box=b;ro.observe(stageBox);setTimeout(()=>{drawStage();updatePrev();},30);}});
    document.removeEventListener('keydown',onKey,true);ro.disconnect();bmp.close&&bmp.close();
    if(res==='reset'){if(it.origImg)Act.resetImg(it);}
    else if(res==='apply')await apply();
    Editor._last={st,K};
  }
  return{open,processBlob,pipeline,warp,enhanceCanvas,quadSize,_noVision:false};
})();
