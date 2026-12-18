/* ID Print vision client (main thread).  Global `Vision`.  Requires `Assets` (00-assets.js) and `VisionRules` (classifier-rules.js).
 * The heavy work (OpenCV.js, Haar face detector, Tesseract ara+eng) runs in a dedicated Web Worker started from a Blob URL of the embedded
 * 'vision-worker.js' asset.  100% offline: the worker never touches the network; asset bytes are handed over through postMessage.
 *
 *   await Vision.init({onProgress, rules?})
 *   const r = await Vision.analyzePage(source, {ocr:false, maxDocs:8, pagePhysicalMm:{w:210,h:297}, fullPage:false, trimMargins:false}  (trimMargins only affects the fullPage fallback))
 *   r = {page:{w,h,blank,blankScore,inkFrac,edgeFrac}, docs:[doc], warnings:[...], timing:{totalMs,detectMs,initMs,ocrInitMs}}
 *   doc = {id, quad:[[x,y]x4 TL,TR,BR,BL of the UPRIGHT doc in source px], rotation:0|90|180|270 (cw, applied to the perspective crop),
 *          canvas:ImageBitmap (upright perspective-corrected crop), sizePx:{w,h}, aspect(w/h), rectangularity, edgeSupport, ocrText, sizeMm|null,
 *          features:{mrz:{present,strength,bands,imgStrength,ocrLines,source}, hasFace, faceBox, faceFrac, facePos, qr:{found,box}, textDensity, textAxis, color, ocr},
 *          classification:{top:[{typeId,side,score,evidence[]}x<=3], decided, reason},
 *          orientation:{decided, rotation, evidence[]}, fullPage, warnings[], dhash:'16 hex chars', ms}
 */
const Vision = (() => {
  let worker = null, initP = null, ocrP = null, seq = 0, chain = Promise.resolve(), progressCb = null, rules = null, workerURL = null;
  const pending = new Map();
  const isObj = (x) => x && typeof x === 'object' && !Array.isArray(x);
  function merge(a, b) { const o = Array.isArray(a) ? a.slice() : Object.assign({}, a); for (const k of Object.keys(b || {})) o[k] = isObj(a && a[k]) && isObj(b[k]) ? merge(a[k], b[k]) : b[k]; return o; }
  function emit(stage, p) { try { progressCb && progressCb({ stage, progress: p }); } catch (e) { } }

  function call(cmd, args, transfer, onProg) {
    const run = () => new Promise((res, rej) => { const id = ++seq; pending.set(id, { res, rej, onProg }); try { worker.postMessage({ id, cmd, args }, transfer || []); } catch (e) { pending.delete(id); rej(e); } });
    const p = chain.then(run, run); chain = p.catch(() => { }); return p;
  }
  function startWorker() {
    return Assets.text('vision-worker.js').then((txt) => {
      workerURL = URL.createObjectURL(new Blob([txt], { type: 'text/javascript' }));
      worker = new Worker(workerURL);
      worker.onmessage = (e) => {
        const m = e.data;
        if (m.progress) { const p = pending.get(m.progress.id); emit(m.progress.stage, m.progress.p); if (p && p.onProg) p.onProg(m.progress); return; }
        const p = pending.get(m.id); if (!p) return; pending.delete(m.id); if (m.err) p.rej(new Error(m.err)); else p.res(m.result);
      };
      worker.onerror = (e) => { const err = new Error('vision worker error: ' + (e.message || e.filename || 'unknown')); for (const p of pending.values()) p.rej(err); pending.clear(); };
    });
  }
  async function init(o) {
    o = o || {}; if (o.onProgress) progressCb = o.onProgress;
    rules = merge(typeof VisionRules !== 'undefined' ? VisionRules : {}, o.rules || {});
    if (!initP) initP = (async () => {
      const t0 = performance.now(); emit('load', 0.02);
      await startWorker();
      const [cvb, cas] = await Promise.all([Assets.bytes('opencv.js'), Assets.bytes('haarcascade_frontalface_default.xml')]);
      emit('load', 0.2);
      const info = await call('init', { opencv: cvb, cascadeXml: cas, rules });
      Assets.release('opencv.js');
      info.totalMs = Math.round(performance.now() - t0); return info;
    })().catch((e) => { initP = null; throw e; });
    return initP;
  }
  async function initOcr() {
    await init();
    if (!ocrP) ocrP = (async () => {
      emit('ocr-load', 0.02);
      const [tess, tw, core, ara, eng] = await Promise.all(['tesseract.min.js', 'tesseract-worker.min.js', 'tesseract-core-lstm.wasm.js', 'tessdata/ara.traineddata.gz', 'tessdata/eng.traineddata.gz'].map((n) => Assets.bytes(n)));
      const r = await call('initOcr', { tess, tessWorker: tw, core, ara, eng });
      ['tessdata/ara.traineddata.gz', 'tessdata/eng.traineddata.gz', 'tesseract-core-lstm.wasm.js'].forEach((n) => Assets.release(n)); return r;
    })().catch((e) => { ocrP = null; throw e; });
    return ocrP;
  }
  const toBitmap = (src) => createImageBitmap(src);          // always a COPY (the worker receives a transferred bitmap; the caller's stays valid)

  async function analyzePage(source, opts) {
    opts = Object.assign({ ocr: false, maxDocs: 8, pagePhysicalMm: null, fullPage: false, trimMargins: false }, opts || {});
    const t0 = performance.now(); const info = await init(); let ocrMs = 0;
    if (opts.ocr) { const t = performance.now(); await initOcr(); ocrMs = performance.now() - t; }
    const bmp = await toBitmap(source);
    const r = await call('analyze', { bitmap: bmp, opts }, [bmp]);
    for (const d of r.docs) d.dhash = dhash(d.canvas);
    r.timing = Object.assign(r.timing || {}, { initMs: info.totalMs || 0, ocrInitMs: Math.round(ocrMs), wallMs: Math.round(performance.now() - t0) });
    return r;
  }
  async function warp(bitmap, quad, outSize) { await init(); const b = await toBitmap(bitmap); return (await call('warp', { bitmap: b, quad, outSize: outSize || null }, [b])).bitmap; }
  async function refineQuad(bitmap, quad) { await init(); const b = await toBitmap(bitmap); return call('refineQuad', { bitmap: b, quad }, [b]); }
  async function detectQuad(bitmap) { await init(); const b = await toBitmap(bitmap); return call('detectQuad', { bitmap: b }, [b]); }
  async function enhanceEx(bitmap, mode) { await init(); const b = await toBitmap(bitmap); return call('enhance', { bitmap: b, mode: mode || 'auto' }, [b]); }
  async function enhance(bitmap, mode) { return (await enhanceEx(bitmap, mode)).bitmap; }
  async function quality(bitmap, sizeMm) { await init(); const b = await toBitmap(bitmap); return call('quality', { bitmap: b, sizeMm: sizeMm || null }, [b]); }

  /* rotate by deg clockwise (any angle; multiples of 90 are exact and keep size swap; others expand the canvas and fill white) */
  async function rotateBitmap(bitmap, deg) {
    deg = ((deg % 360) + 360) % 360; const w = bitmap.width, h = bitmap.height, rad = deg * Math.PI / 180;
    const sw = deg % 180 === 0 ? w : deg % 90 === 0 ? h : Math.abs(w * Math.cos(rad)) + Math.abs(h * Math.sin(rad)), sh = deg % 180 === 0 ? h : deg % 90 === 0 ? w : Math.abs(w * Math.sin(rad)) + Math.abs(h * Math.cos(rad));
    const c = new OffscreenCanvas(Math.round(sw), Math.round(sh)), x = c.getContext('2d'); if (deg % 90) { x.fillStyle = '#fff'; x.fillRect(0, 0, c.width, c.height); }
    x.translate(c.width / 2, c.height / 2); x.rotate(rad); x.drawImage(bitmap, -w / 2, -h / 2); return c.transferToImageBitmap();
  }
  function toCanvas(bitmap) { const c = document.createElement('canvas'); c.width = bitmap.width; c.height = bitmap.height; c.getContext('2d').drawImage(bitmap, 0, 0); return c; }

  /* 64-bit difference hash (9x8 gray grid, area-averaged) as 16 hex chars; hamming() gives the bit distance (<= ~10 means the same picture). */
  function dhash(src) {
    const W = 72, H = 64, c = new OffscreenCanvas(W, H), x = c.getContext('2d', { willReadFrequently: true });
    x.fillStyle = '#fff'; x.fillRect(0, 0, W, H); x.imageSmoothingEnabled = true; x.imageSmoothingQuality = 'high'; x.drawImage(src, 0, 0, W, H);
    const d = x.getImageData(0, 0, W, H).data, g = new Float32Array(72); // 9x8 cells of 8x8 px
    for (let cy = 0; cy < 8; cy++) for (let cx = 0; cx < 9; cx++) { let s = 0; for (let yy = 0; yy < 8; yy++) for (let xx = 0; xx < 8; xx++) { const i = ((cy * 8 + yy) * W + cx * 8 + xx) * 4; s += 0.299 * d[i] + 0.587 * d[i + 1] + 0.114 * d[i + 2]; } g[cy * 9 + cx] = s / 64; }
    let hex = '', nib = 0, nb = 0;
    for (let cy = 0; cy < 8; cy++) for (let cx = 0; cx < 8; cx++) { nib = (nib << 1) | (g[cy * 9 + cx] > g[cy * 9 + cx + 1] ? 1 : 0); if (++nb === 4) { hex += nib.toString(16); nib = 0; nb = 0; } }
    return hex;
  }
  function hamming(a, b) { let n = 0; for (let i = 0; i < Math.min(a.length, b.length); i++) { let v = parseInt(a[i], 16) ^ parseInt(b[i], 16); while (v) { n += v & 1; v >>= 1; } } return n; }

  function terminate() { if (worker) { worker.terminate(); worker = null; } if (workerURL) { URL.revokeObjectURL(workerURL); workerURL = null; } initP = null; ocrP = null; pending.clear(); chain = Promise.resolve(); }
  return { init, initOcr, analyzePage, warp, refineQuad, detectQuad, enhance, enhanceEx, quality, rotateBitmap, toCanvas, dhash, hamming, terminate, isReady: () => !!initP, get rules() { return rules; } };
})();
