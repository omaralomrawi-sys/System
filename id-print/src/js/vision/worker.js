/* ID Print vision worker (classic Web Worker, offline).
 *
 * Loaded from a Blob URL (also under file://).  IMPORTANT: under file:// a blob: URL created by the page cannot be importScripts()'d by a Blob worker
 * (opaque-origin blob store), so the main thread sends the *bytes* of opencv.js / tesseract / traineddata through postMessage and this worker
 * evaluates them with indirect eval; the nested Tesseract worker script is assembled here (core + worker script concatenated into one blob that
 * the worker itself creates), language data are injected as {code,data} objects, and nothing is ever fetched from the network.
 *
 * Message protocol:  main -> worker {id, cmd, args};  worker -> main {id, ok:true, result} | {id, err} | {progress:{id,stage,p}}
 * Commands: init, initOcr, analyze, detectQuad, refineQuad, warp, enhance, quality
 * Everything classical (OpenCV + Tesseract + Haar): no generative processing, no content alteration; documents are only cropped/rotated/filtered.
 */
'use strict';
const S = self;
const td = new TextDecoder();
let cvReady = false, cascade = null, rules = null, ocrWorker = null, ocrBusy = Promise.resolve();
let curId = 0, ocrPsm = 11;
const it0 = (x) => x;
const post = (m, tr) => S.postMessage(m, tr || []);
const progress = (stage, p) => post({ progress: { id: curId, stage, p } });
const now = () => performance.now();

/* ---------------------------------------------------------------- memory arena for cv.Mat */
class Arena {
  constructor() { this.l = []; }
  add(m) { this.l.push(m); return m; }
  mat(...a) { return this.add(new cv.Mat(...a)); }
  free() { for (const m of this.l) { try { m.delete(); } catch (e) { } } this.l = []; }
}

/* ---------------------------------------------------------------- init */
async function hInit({ opencv, cascadeXml, rules: r }) {
  if (r) rules = r;
  if (!cvReady) {
    const t0 = now(); progress('opencv', 0.05);
    (0, eval)(td.decode(opencv));                                     // defines self.cv (a thenable: never `await cv`)
    await new Promise((res) => { if (S.cv && S.cv.Mat) res(); else S.cv.onRuntimeInitialized = res; });
    if (cascadeXml) {
      cv.FS_createDataFile('/', 'face.xml', new Uint8Array(cascadeXml), true, false, false);
      cascade = new cv.CascadeClassifier(); if (!cascade.load('face.xml')) { cascade = null; }
    }
    cvReady = true; progress('opencv', 1);
    return { value: { ms: Math.round(now() - t0), cascade: !!cascade, cv: (cv.getBuildInformation ? 'ok' : 'ok') } };
  }
  return { value: { ms: 0, cached: true } };
}

async function hInitOcr({ tess, tessWorker, core, ara, eng }) {
  if (ocrWorker) return { value: { ms: 0, cached: true } };
  const t0 = now(); progress('ocr', 0.05);
  (0, eval)(td.decode(tess));                                         // self.Tesseract (UMD)
  let wt = td.decode(tessWorker);
  // tesseract.js 5.1.1 bug: initialize() maps language objects to l.data (bytes) instead of l.code; patch the (vendored, pinned) worker script.
  const pat = '"string"==typeof t?t:t.data})).join("+")';
  if (!wt.includes(pat)) throw new Error('tesseract worker patch point not found (unexpected tesseract version)');
  wt = wt.replace(pat, '"string"==typeof t?t:t.code})).join("+")');
  // core defines self.TesseractCore, so worker-script's importScripts(corePath) is skipped; nested worker is a single blob made *here*.
  const blob = new Blob([td.decode(core), '\n', wt], { type: 'text/javascript' });
  const workerPath = URL.createObjectURL(blob);
  const langs = [{ code: 'ara', data: new Uint8Array(ara) }, { code: 'eng', data: new Uint8Array(eng) }];
  ocrWorker = await Tesseract.createWorker(langs, 1, {
    workerPath, workerBlobURL: false, cacheMethod: 'none', gzip: true,
    logger: (m) => { if (m && m.status === 'recognizing text') { /* per-page progress ignored */ } }
  });
  await ocrWorker.setParameters({ tessedit_pageseg_mode: '11', preserve_interword_spaces: '1' });
  progress('ocr', 1);
  return { value: { ms: Math.round(now() - t0) } };
}

/* ---------------------------------------------------------------- image helpers */
function bmpToMat(bmp, maxSide) {
  let w = bmp.width, h = bmp.height;
  if (maxSide && Math.max(w, h) > maxSide) { const s = maxSide / Math.max(w, h); w = Math.max(1, Math.round(w * s)); h = Math.max(1, Math.round(h * s)); }
  const c = new OffscreenCanvas(w, h), x = c.getContext('2d', { willReadFrequently: true });
  x.fillStyle = '#fff'; x.fillRect(0, 0, w, h); x.imageSmoothingEnabled = true; x.imageSmoothingQuality = 'high'; x.drawImage(bmp, 0, 0, w, h);
  const id = x.getImageData(0, 0, w, h), m = new cv.Mat(h, w, cv.CV_8UC4); m.data.set(id.data); return m;
}
function toRGBA(A, m) {
  if (m.channels() === 4) return m;
  const o = A.mat(); cv.cvtColor(m, o, m.channels() === 1 ? cv.COLOR_GRAY2RGBA : cv.COLOR_RGB2RGBA); return o;
}
function matToBitmap(A, m) {
  const r = toRGBA(A, m), c = new OffscreenCanvas(r.cols, r.rows), x = c.getContext('2d');
  x.putImageData(new ImageData(new Uint8ClampedArray(r.data), r.cols, r.rows), 0, 0);
  return c.transferToImageBitmap();
}
async function matToPng(A, m) {
  const r = toRGBA(A, m), c = new OffscreenCanvas(r.cols, r.rows), x = c.getContext('2d');
  x.putImageData(new ImageData(new Uint8ClampedArray(r.data), r.cols, r.rows), 0, 0);
  return new Uint8Array(await (await c.convertToBlob({ type: 'image/png' })).arrayBuffer());
}
function rotMat(A, m, r) {
  const o = A.mat();
  if (r === 0) m.copyTo(o); else cv.rotate(m, o, r === 90 ? cv.ROTATE_90_CLOCKWISE : r === 180 ? cv.ROTATE_180 : cv.ROTATE_90_COUNTERCLOCKWISE);
  return o;
}
function resizeTo(A, m, maxSide, minSide) {
  const M = Math.max(m.cols, m.rows); let s = 1;
  if (maxSide && M > maxSide) s = maxSide / M; else if (minSide && M < minSide) s = minSide / M;
  if (s === 1) return { mat: m, s: 1 };
  const o = A.mat(); cv.resize(m, o, new cv.Size(Math.max(1, Math.round(m.cols * s)), Math.max(1, Math.round(m.rows * s))), 0, 0, s < 1 ? cv.INTER_AREA : cv.INTER_CUBIC);
  return { mat: o, s };
}
function grayOf(A, m) { const g = A.mat(); if (m.channels() === 1) m.copyTo(g); else cv.cvtColor(m, g, m.channels() === 4 ? cv.COLOR_RGBA2GRAY : cv.COLOR_RGB2GRAY); return g; }
function odd(n) { n = Math.round(n); return n % 2 ? n : n + 1; }
function percentiles(gray, ps) {                      // ps in 0..1 ; returns gray levels
  const d = gray.data, n = d.length, step = Math.max(1, Math.floor(n / 200000)), h = new Uint32Array(256); let c = 0;
  for (let i = 0; i < n; i += step) { h[d[i]]++; c++; }
  const out = []; let acc = 0, k = 0;
  for (const p of ps) { const t = p * c; while (k < 255 && acc + h[k] < t) { acc += h[k]; k++; } out.push(k); }
  return out;
}
/* illumination estimate: background brightness of a gray image (text/ink removed by grayscale dilation, then heavily smoothed), computed on a downscale */
function bgEstimate(A, gray) {
  const M = Math.max(gray.cols, gray.rows), s = Math.min(1, 640 / M);
  const small = A.mat(); cv.resize(gray, small, new cv.Size(Math.max(2, Math.round(gray.cols * s)), Math.max(2, Math.round(gray.rows * s))), 0, 0, cv.INTER_AREA);
  const k = cv.getStructuringElement(cv.MORPH_RECT, new cv.Size(odd(Math.max(5, 0.025 * Math.max(small.cols, small.rows))), odd(Math.max(5, 0.025 * Math.max(small.cols, small.rows)))));
  const dil = A.mat(); cv.dilate(small, dil, k); k.delete();
  const bl = A.mat(); const ks = odd(Math.max(9, 0.09 * Math.max(small.cols, small.rows))); cv.GaussianBlur(dil, bl, new cv.Size(ks, ks), 0);
  const big = A.mat(); cv.resize(bl, big, new cv.Size(gray.cols, gray.rows), 0, 0, cv.INTER_LINEAR);
  return big;
}
function flatField(A, gray) {                       // returns gray normalised by its illumination estimate (paper -> ~255), plus nonuniformity measure
  const bg = bgEstimate(A, gray), out = A.mat(); cv.divide(gray, bg, out, 255, cv.CV_8U);
  const mn = A.mat(), sd = A.mat(); cv.meanStdDev(bg, mn, sd);
  return { out, bg, nonuni: sd.data64F[0] / Math.max(1, mn.data64F[0]) };
}

/* ---------------------------------------------------------------- geometry */
const dist = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);
function polyArea(p) { let s = 0; for (let i = 0; i < p.length; i++) { const a = p[i], b = p[(i + 1) % p.length]; s += a[0] * b[1] - b[0] * a[1]; } return s / 2; }
function centroid(p) { let x = 0, y = 0; for (const q of p) { x += q[0]; y += q[1]; } return [x / p.length, y / p.length]; }
function isConvex(p) { let sg = 0; for (let i = 0; i < p.length; i++) { const a = p[i], b = p[(i + 1) % p.length], c = p[(i + 2) % p.length]; const z = (b[0] - a[0]) * (c[1] - b[1]) - (b[1] - a[1]) * (c[0] - b[0]); if (Math.abs(z) < 1e-6) continue; if (!sg) sg = Math.sign(z); else if (Math.sign(z) !== sg) return false; } return true; }
function clockwise(p) { const c = centroid(p); const s = p.map((q) => ({ q, a: Math.atan2(q[1] - c[1], q[0] - c[0]) })).sort((u, v) => u.a - v.a).map((o) => o.q); return s; }
/* TL,TR,BR,BL: clockwise with the first point the top-left-most */
function orderQuad(p) {
  const s = clockwise(p); let k = 0, best = 1e18; s.forEach((q, i) => { const v = q[0] + q[1]; if (v < best) { best = v; k = i; } });
  return [s[k], s[(k + 1) % 4], s[(k + 2) % 4], s[(k + 3) % 4]];
}
/* canonical for warping: long edge on top (landscape), first point = left end of that edge */
function canonQuad(q) {
  let r = clockwise(q);
  if (dist(r[0], r[1]) + dist(r[2], r[3]) < dist(r[1], r[2]) + dist(r[3], r[0])) r = [r[1], r[2], r[3], r[0]];
  if (r[1][0] - r[0][0] < 0 || (Math.abs(r[1][0] - r[0][0]) < 1e-6 && r[1][1] > r[0][1])) r = [r[2], r[3], r[0], r[1]];
  return r;
}
function rotateCorners(q, rot) {                    // quad of crop after rotating the crop by `rot` degrees clockwise
  const k = rot / 90; return [0, 1, 2, 3].map((i) => q[(i - k + 4) % 4]);
}
function clipConvex(subject, clip) {
  const cw = polyArea(clip) > 0; let out = subject;
  for (let i = 0; i < clip.length && out.length; i++) {
    const a = clip[i], b = clip[(i + 1) % clip.length], inp = out; out = [];
    const side = (p) => { const z = (b[0] - a[0]) * (p[1] - a[1]) - (b[1] - a[1]) * (p[0] - a[0]); return cw ? z >= 0 : z <= 0; };
    const inter = (p, q) => { const x1 = p[0], y1 = p[1], x2 = q[0], y2 = q[1], x3 = a[0], y3 = a[1], x4 = b[0], y4 = b[1]; const den = (x1 - x2) * (y3 - y4) - (y1 - y2) * (x3 - x4); const t = ((x1 - x3) * (y3 - y4) - (y1 - y3) * (x3 - x4)) / den; return [x1 + t * (x2 - x1), y1 + t * (y2 - y1)]; };
    for (let j = 0; j < inp.length; j++) {
      const p = inp[j], q = inp[(j + 1) % inp.length], ip = side(p), iq = side(q);
      if (ip && iq) out.push(q); else if (ip && !iq) out.push(inter(p, q)); else if (!ip && iq) { out.push(inter(p, q)); out.push(q); }
    }
  }
  return out;
}
function interArea(a, b) { const c = clipConvex(a, b); return c.length >= 3 ? Math.abs(polyArea(c)) : 0; }
function iou(a, b) { const i = interArea(a, b), u = Math.abs(polyArea(a)) + Math.abs(polyArea(b)) - i; return u > 0 ? i / u : 0; }
function lineIntersect(p1, p2, p3, p4) {
  const x1 = p1[0], y1 = p1[1], x2 = p2[0], y2 = p2[1], x3 = p3[0], y3 = p3[1], x4 = p4[0], y4 = p4[1];
  const den = (x1 - x2) * (y3 - y4) - (y1 - y2) * (x3 - x4); if (Math.abs(den) < 1e-9) return null;
  const t = ((x1 - x3) * (y3 - y4) - (y1 - y3) * (x3 - x4)) / den; return [x1 + t * (x2 - x1), y1 + t * (y2 - y1)];
}
function rectCorners(rr) {
  const c = Math.cos(rr.angle * Math.PI / 180), s = Math.sin(rr.angle * Math.PI / 180), w = rr.size.width / 2, h = rr.size.height / 2;
  return [[-w, -h], [w, -h], [w, h], [-w, h]].map(([x, y]) => [rr.center.x + x * c - y * s, rr.center.y + x * s + y * c]);
}
const edgesLS = (q) => { const a = (dist(q[0], q[1]) + dist(q[3], q[2])) / 2, b = (dist(q[1], q[2]) + dist(q[0], q[3])) / 2; return [Math.max(a, b), Math.min(a, b)]; };

/* ---------------------------------------------------------------- quad detection */
function bilinear(f, W, H, x, y) {
  if (x < 0 || y < 0 || x >= W - 1 || y >= H - 1) return 0;
  const x0 = x | 0, y0 = y | 0, fx = x - x0, fy = y - y0, i = y0 * W + x0;
  return (f[i] * (1 - fx) + f[i + 1] * fx) * (1 - fy) + (f[i + W] * (1 - fx) + f[i + W + 1] * fx) * fy;
}
const GSC = 0.125;
/* normal-directed edge strength = max(luma gradient, background-distance gradient): the latter sees pale/tinted cards on white that luma barely shows */
function gnorm(G, x, y, nx, ny) {
  const a = Math.abs(bilinear(G.gx, G.W, G.H, x, y) * nx + bilinear(G.gy, G.W, G.H, x, y) * ny);
  if (!G.gx2) return a * GSC;
  const b = Math.abs(bilinear(G.gx2, G.W, G.H, x, y) * nx + bilinear(G.gy2, G.W, G.H, x, y) * ny); return Math.max(a, b) * GSC;
}       // Sobel 3x3 normalisation: gradient in gray-levels per pixel
const GTHR = 2.0;        // candidate floor for the normal-directed gradient (gray levels per px at work scale after blur; sensor noise is ~0.4, a pale card on white measures ~3)
const ETHR = 2.5;        // threshold used when measuring edge support
/* Gradient-snapping refinement of a quad on a work image: for every side, search the outermost strong gradient along the normal, fit a robust line, intersect. */
function refineWork(q, G, iters) {
  let cur = q.map((p) => p.slice());
  const { W, H } = G;
  for (let it = 0; it < iters; it++) {
    const sd = Math.min(...[0, 1, 2, 3].map((i) => dist(cur[i], cur[(i + 1) % 4])));
    const D = Math.max(4, (it === 0 ? 0.07 : 0.025) * sd), cen = centroid(cur), lines = [];
    for (let i = 0; i < 4; i++) {
      const a = cur[i], b = cur[(i + 1) % 4], len = dist(a, b); let tx = (b[0] - a[0]) / len, ty = (b[1] - a[1]) / len, nx = ty, ny = -tx;
      const mx = (a[0] + b[0]) / 2 - cen[0], my = (a[1] + b[1]) / 2 - cen[1]; if (mx * nx + my * ny < 0) { nx = -nx; ny = -ny; }
      const n = Math.max(12, Math.min(140, Math.round(len / 3))), cand = [];   // cand: [sampleIndex, t, d, magnitude]
      for (let k = 0; k < n; k++) {
        const t = 0.08 + 0.84 * k / (n - 1), bx = a[0] + (b[0] - a[0]) * t, by = a[1] + (b[1] - a[1]) * t;
        const vals = []; for (let d = -D; d <= D + 1e-6; d += 0.5) vals.push(gnorm(G, bx + nx * d, by + ny * d, nx, ny));
        if (G.dbg && i === 3 && it === 0 && (k === 20 || k === 60 || k === 110)) (G.dbgProf = G.dbgProf || []).push([k, vals.map((v) => +v.toFixed(1))]);
        let mxv = 0; for (const v of vals) if (v > mxv) mxv = v; if (mxv < GTHR) continue;
        const lo = Math.max(GTHR, 0.06 * mxv);
        for (let j = 1; j < vals.length - 1; j++) {                 // every local maximum above the floor is a candidate position for this side
          if (vals[j] >= lo && vals[j] >= vals[j - 1] && vals[j] > vals[j + 1]) {
            const y0 = vals[j - 1], y1 = vals[j], y2 = vals[j + 1], den = y0 - 2 * y1 + y2, sh = den !== 0 ? 0.5 * (y0 - y2) / den : 0;
            cand.push([k, t, -D + (j + Math.max(-0.5, Math.min(0.5, sh))) * 0.5, vals[j]]);
          }
        }
      }
      let a0 = 0, a1 = 0, ok = false;
      if (cand.length >= 8) {
        // RANSAC over (offset, slope): the physical border is the line supported by the most samples (inner print edges only support part of the side)
        let seed = 12345 + i * 77; const rnd = () => { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 4294967296; };
        let bestIn = -1, bestSc = -1, bl = null; const lines = [];
        for (let it = 0; it < 300; it++) {
          const p = cand[(rnd() * cand.length) | 0], q = cand[(rnd() * cand.length) | 0]; if (Math.abs(p[1] - q[1]) < 0.25) continue;
          const sl = (q[2] - p[2]) / (q[1] - p[1]), off = p[2] - sl * p[1]; if (Math.abs(sl) > 1.6 * D) continue;
          const seen = new Set(); let sc = 0; for (const c of cand) { if (Math.abs(c[2] - (off + sl * c[1])) <= 1.3 && !seen.has(c[0])) { seen.add(c[0]); sc += 1; } }
          lines.push([off, sl, sc, seen.size]); if (sc > bestSc) bestSc = sc;
        }
        // the physical border is the OUTERMOST line that is nearly as well supported as the best one (inner print edges support only part of a side)
        if (G.dbg && it === 0) G.dbgTop = (G.dbgTop || []).concat(lines.filter((L) => L[2] >= 0.5 * bestSc).sort((a, b) => b[2] - a[2]).slice(0, 12).map((L) => [i, +L[0].toFixed(1), +L[1].toFixed(1), L[2]]));
        if (G.dbg && it === 0) { const h = {}; for (const c of cand) { const k = Math.round(c[2] / 2) * 2; h[k] = (h[k] || 0) + 1; } G.dbgHist = G.dbgHist || []; G.dbgHist.push([i, h]); }
        let bo = -1e9; for (const L of lines) { if (L[2] >= 0.8 * bestSc && L[0] + L[1] / 2 > bo) { bo = L[0] + L[1] / 2; bl = [L[0], L[1]]; bestIn = L[3]; } }
        if (bl && bestIn >= Math.max(8, 0.35 * n)) {
          [a0, a1] = [bl[0], bl[1]];
          for (let r = 0; r < 3; r++) {                               // least-squares polish on the inliers (one per sample: the closest to the line)
            const use = []; const bySample = new Map();
            for (const c of cand) { const e = Math.abs(c[2] - (a0 + a1 * c[1])); if (e <= 1.6 && (!bySample.has(c[0]) || e < bySample.get(c[0])[0])) bySample.set(c[0], [e, c]); }
            for (const [, v] of bySample) use.push(v[1]); if (use.length < 6) break;
            let st = 0, sd1 = 0, stt = 0, std = 0; const m = use.length; for (const c of use) { st += c[1]; sd1 += c[2]; stt += c[1] * c[1]; std += c[1] * c[2]; }
            const den = m * stt - st * st; if (Math.abs(den) < 1e-9) break; a1 = (m * std - st * sd1) / den; a0 = (sd1 - a1 * st) / m;
          }
          ok = true;
        }
      }
      if (!ok) { a0 = 0; a1 = 0; }
      if (G.dbg) G.dbg.push({ it, side: i, n, cand: cand.length, ok, a0: +a0.toFixed(2), a1: +a1.toFixed(2), D: +D.toFixed(1) });
      lines.push([[a[0] + nx * a0, a[1] + ny * a0], [b[0] + nx * (a0 + a1), b[1] + ny * (a0 + a1)]]);
    }
    const nq = [];
    for (let i = 0; i < 4; i++) { const p = lineIntersect(lines[(i + 3) % 4][0], lines[(i + 3) % 4][1], lines[i][0], lines[i][1]); if (!p) return cur; nq.push(p); }
    // sanity: corners must not run away
    let bad = false; for (let i = 0; i < 4; i++) if (dist(nq[i], cur[i]) > Math.max(D * 2.2, 6)) bad = true;
    if (bad || !isConvex(nq) || Math.abs(polyArea(nq)) < 0.5 * Math.abs(polyArea(cur))) break;
    cur = nq;
  }
  return cur;
}
/* Border contrast evidence: per side, the fraction of samples where either (a) the mean luminance of the band just inside differs from the band just outside by >= 6 levels
 * (a coloured/shadowed/darker-or-lighter card against its surround) or (b) a thin dark/light line sits on the border (hairline card edge). Text blocks inside a page fail this
 * (inside differs from outside only where ink happens to touch the edge). Returns {mean, min}. */
function contrastSupport(q, gray8, W, H) {
  const cen = centroid(q); let tot = 0, cnt = 0, mn = 1;
  const at = (x, y) => { x = Math.max(0, Math.min(W - 1.001, x)); y = Math.max(0, Math.min(H - 1.001, y)); const x0 = x | 0, y0 = y | 0, fx = x - x0, fy = y - y0, i = y0 * W + x0; return (gray8[i] * (1 - fx) + gray8[i + 1] * fx) * (1 - fy) + (gray8[i + W] * (1 - fx) + gray8[i + W + 1] * fx) * fy; };
  for (let i = 0; i < 4; i++) {
    const a = q[i], b = q[(i + 1) % 4], len = dist(a, b); let nx = (b[1] - a[1]) / len, ny = -(b[0] - a[0]) / len;
    if (((a[0] + b[0]) / 2 - cen[0]) * nx + ((a[1] + b[1]) / 2 - cen[1]) * ny < 0) { nx = -nx; ny = -ny; }
    const n = Math.max(10, Math.round(len / 3)); let hit = 0;
    for (let k = 0; k < n; k++) {
      const u = 0.1 + 0.8 * k / (n - 1), bx = a[0] + (b[0] - a[0]) * u, by = a[1] + (b[1] - a[1]) * u; let inn = 0, out = 0, mid = 1e9;
      for (let d = 2; d <= 6; d++) { inn += at(bx - nx * d, by - ny * d); out += at(bx + nx * d, by + ny * d); } inn /= 5; out /= 5;
      for (let d = -1.5; d <= 1.5; d += 0.5) mid = Math.min(mid, at(bx + nx * d, by + ny * d));
      const step = Math.abs(inn - out), lineDark = Math.min(inn, out) - mid;
      let lineLight = 0; { let mx = -1; for (let d = -1.5; d <= 1.5; d += 0.5) mx = Math.max(mx, at(bx + nx * d, by + ny * d)); lineLight = mx - Math.max(inn, out); }
      if (step >= 6 || lineDark >= 6 || lineLight >= 6) hit++;
    }
    const f = hit / n; tot += f; cnt++; mn = Math.min(mn, f);
  }
  return { mean: tot / cnt, min: mn };
}
/* fraction of side samples that sit on a real gradient edge (measured evidence that the quad follows a physical border) */
function edgeSupport(q, G) {
  const { W, H } = G; let hit = 0, tot = 0; const cen = centroid(q);
  for (let i = 0; i < 4; i++) {
    const a = q[i], b = q[(i + 1) % 4], len = dist(a, b); let nx = (b[1] - a[1]) / len, ny = -(b[0] - a[0]) / len;
    if (((a[0] + b[0]) / 2 - cen[0]) * nx + ((a[1] + b[1]) / 2 - cen[1]) * ny < 0) { nx = -nx; ny = -ny; }
    const n = Math.max(10, Math.round(len / 3)); let h = 0, t = 0;
    for (let k = 0; k < n; k++) {
      const u = 0.1 + 0.8 * k / (n - 1), bx = a[0] + (b[0] - a[0]) * u, by = a[1] + (b[1] - a[1]) * u; let mx = 0;
      for (let d = -2.5; d <= 2.5; d += 0.5) { const v = gnorm(G, bx + nx * d, by + ny * d, nx, ny); if (v > mx) mx = v; }
      t++; if (mx >= ETHR) h++;
    }
    hit += h; tot += t;
  }
  return tot ? hit / tot : 0;
}
function fitPoly2(xs, ys, vs) {                     // robust 2nd-order polynomial surface v = f(x,y); returns coefficient array
  const B = (x, y) => [1, x, y, x * x, x * y, y * y]; let w = new Float32Array(vs.length).fill(1), c = [0, 0, 0, 0, 0, 0];
  for (let it = 0; it < 4; it++) {
    const A = Array.from({ length: 6 }, () => new Float64Array(7));
    for (let i = 0; i < vs.length; i++) { if (!w[i]) continue; const b = B(xs[i], ys[i]); for (let r = 0; r < 6; r++) { for (let k = 0; k < 6; k++) A[r][k] += w[i] * b[r] * b[k]; A[r][6] += w[i] * b[r] * vs[i]; } }
    for (let i = 0; i < 6; i++) A[i][i] += 1e-6;
    for (let i = 0; i < 6; i++) { let p = i; for (let r = i + 1; r < 6; r++) if (Math.abs(A[r][i]) > Math.abs(A[p][i])) p = r; [A[i], A[p]] = [A[p], A[i]]; for (let r = i + 1; r < 6; r++) { const f = A[r][i] / A[i][i]; for (let k = i; k < 7; k++) A[r][k] -= f * A[i][k]; } }
    for (let i = 5; i >= 0; i--) { let s = A[i][6]; for (let k = i + 1; k < 6; k++) s -= A[i][k] * c[k]; c[i] = s / A[i][i]; }
    const res = new Float32Array(vs.length); for (let i = 0; i < vs.length; i++) { const b = B(xs[i], ys[i]); let p = 0; for (let k = 0; k < 6; k++) p += c[k] * b[k]; res[i] = Math.abs(vs[i] - p); }
    const sr = Array.from(res).sort((a, b) => a - b), mad = sr[Math.floor(sr.length * 0.5)] + 1e-3;
    for (let i = 0; i < vs.length; i++) w[i] = res[i] < 3 * mad + 2 ? 1 : 0;
  }
  return c;
}
/* Lab distance of every pixel from a smooth background model fitted (robust 2nd-order polynomial) on the border ring. Returns the blurred 8-bit distance map and a noise-adaptive threshold. */
function bgDistance(A, rgb, W, H) {
  const minDim = Math.min(W, H), lab = A.mat(); cv.cvtColor(rgb, lab, cv.COLOR_RGB2Lab);
  const ld = lab.data, ring = Math.max(6, Math.round(0.025 * minDim)), xs = [], ys = [], vc = [[], [], []];
  const push = (x, y) => { xs.push(x / W - 0.5); ys.push(y / H - 0.5); const i = (y * W + x) * 3; for (let c = 0; c < 3; c++) vc[c].push(ld[i + c]); };
  for (let y = 0; y < H; y += 2) for (let x = 0; x < W; x += (y < ring || y >= H - ring ? 3 : 2)) { if (y < ring || y >= H - ring || x < ring || x >= W - ring) push(x, y); }
  const coef = vc.map((v) => fitPoly2(xs, ys, v));
  const d8 = A.mat(H, W, cv.CV_8UC1), dd = d8.data;
  for (let y = 0; y < H; y++) {
    const yy = y / H - 0.5;
    for (let x = 0; x < W; x++) {
      const xx = x / W - 0.5, b3 = xx * xx, b4 = xx * yy, b5 = yy * yy, i = (y * W + x) * 3; let sum = 0;
      for (let c = 0; c < 3; c++) { const k = coef[c], p = k[0] + k[1] * xx + k[2] * yy + k[3] * b3 + k[4] * b4 + k[5] * b5; const d = ld[i + c] - p; sum += d * d; }
      const v = Math.sqrt(sum); dd[y * W + x] = v > 255 ? 255 : v;
    }
  }
  const d8b = A.mat(); cv.GaussianBlur(d8, d8b, new cv.Size(5, 5), 0);
  const rd = []; for (let y = 0; y < H; y += 2) for (let x = 0; x < W; x += (y < ring || y >= H - ring ? 3 : 2)) { if (y < ring || y >= H - ring || x < ring || x >= W - ring) rd.push(d8b.data[y * W + x]); }
  rd.sort((a, b) => a - b); const b80 = rd[Math.floor(rd.length * 0.8)] || 0;     // robust noise floor (tolerates a card touching the border)
  return { d8b, lab, thr1: Math.max(5, Math.min(40, 3 * b80 + 2.5)) };
}
/* Detect document quads on a work-scale RGBA image.  Returns [{quad(TL,TR,BR,BL, work px), edge, rect, areaFrac, aspect, score, src}] */
function detectQuads(A, rgba, opts) {
  opts = opts || {};
  const W = rgba.cols, H = rgba.rows, M = Math.max(W, H), minDim = Math.min(W, H), img = W * H;
  const rgb = A.mat(); cv.cvtColor(rgba, rgb, cv.COLOR_RGBA2RGB);
  const gray = A.mat(); cv.cvtColor(rgb, gray, cv.COLOR_RGB2GRAY);
  const gb = A.mat(); cv.GaussianBlur(gray, gb, new cv.Size(5, 5), 1.2);
  const gxm = A.mat(), gym = A.mat(); cv.Sobel(gb, gxm, cv.CV_32F, 1, 0, 3); cv.Sobel(gb, gym, cv.CV_32F, 0, 1, 3);
  const G = { gx: gxm.data32F, gy: gym.data32F, W, H };
  // ---- M1: difference from a fitted background (poly surface fitted on the border ring in Lab)
  const { d8b, thr1, lab } = bgDistance(A, rgb, W, H);
  const gdx = A.mat(), gdy = A.mat(); cv.Sobel(d8b, gdx, cv.CV_32F, 1, 0, 3); cv.Sobel(d8b, gdy, cv.CV_32F, 0, 1, 3); G.gx2 = gdx.data32F; G.gy2 = gdy.data32F;
  const raw = A.mat(); cv.threshold(d8b, raw, thr1, 255, cv.THRESH_BINARY);
  const k3 = cv.getStructuringElement(cv.MORPH_RECT, new cv.Size(3, 3)); const opened = A.mat(); cv.morphologyEx(raw, opened, cv.MORPH_OPEN, k3); k3.delete();
  const fillHoles = (m) => {
    const out = A.mat(); out.create(H, W, cv.CV_8UC1); out.setTo(new cv.Scalar(0)); const cs = new cv.MatVector(), hi = new cv.Mat();
    cv.findContours(m, cs, hi, cv.RETR_EXTERNAL, cv.CHAIN_APPROX_SIMPLE); for (let i = 0; i < cs.size(); i++) cv.drawContours(out, cs, i, new cv.Scalar(255), cv.FILLED);
    for (let i = 0; i < cs.size(); i++) cs.get(i).delete(); cs.delete(); hi.delete(); return out;
  };
  const m1f = fillHoles(opened);
  const kc = cv.getStructuringElement(cv.MORPH_RECT, new cv.Size(odd(Math.max(5, 0.008 * M)), odd(Math.max(5, 0.008 * M))));
  const closed = A.mat(); cv.morphologyEx(opened, closed, cv.MORPH_CLOSE, kc); kc.delete(); const m1c = fillHoles(closed);
  const ke = cv.getStructuringElement(cv.MORPH_RECT, new cv.Size(odd(Math.max(5, 0.005 * M)), odd(Math.max(5, 0.005 * M))));
  const m1e = A.mat(); cv.erode(m1f, m1e, ke); ke.delete();
  // ---- M2: edge-energy blobs (documents whose colour equals the background but carry print / borders)
  const mag = A.mat(); cv.magnitude(gxm, gym, mag); const mag8 = A.mat(); mag.convertTo(mag8, cv.CV_8U, GSC);
  const t2 = A.mat(); const ot2 = cv.threshold(mag8, t2, 0, 255, cv.THRESH_BINARY + cv.THRESH_OTSU);
  const thr2 = Math.max(6, Math.min(30, ot2 * 0.5)); const e8 = A.mat(); cv.threshold(mag8, e8, thr2, 255, cv.THRESH_BINARY);
  const k2 = cv.getStructuringElement(cv.MORPH_RECT, new cv.Size(odd(Math.max(7, 0.012 * M)), odd(Math.max(7, 0.012 * M))));
  const e8c = A.mat(); cv.morphologyEx(e8, e8c, cv.MORPH_CLOSE, k2); k2.delete(); const m2 = fillHoles(e8c);
  const k2o = cv.getStructuringElement(cv.MORPH_RECT, new cv.Size(odd(Math.max(5, 0.006 * M)), odd(Math.max(5, 0.006 * M)))); const m2o = A.mat(); cv.morphologyEx(m2, m2o, cv.MORPH_OPEN, k2o); k2o.delete();

  const minArea = 0.008 * img, raws = [];
  const harvest = (mask, tag) => {
    const cs = new cv.MatVector(), hi = new cv.Mat(); cv.findContours(mask, cs, hi, cv.RETR_EXTERNAL, cv.CHAIN_APPROX_SIMPLE);
    for (let i = 0; i < cs.size(); i++) {
      const c = cs.get(i), area = cv.contourArea(c);
      if (area >= minArea) {
        const hull = new cv.Mat(); cv.convexHull(c, hull, false, true);
        const rr = cv.minAreaRect(hull), rc = rectCorners(rr), ra = Math.abs(polyArea(rc));
        raws.push({ quad: rc, rect: Math.min(1, area / ra), src: tag + ':rect', area });
        const per = cv.arcLength(hull, true), ap = new cv.Mat();
        for (const e of [0.012, 0.02, 0.03, 0.045, 0.065]) {
          cv.approxPolyDP(hull, ap, e * per, true);
          if (ap.rows === 4) { const p = [0, 1, 2, 3].map((j) => [ap.data32S[j * 2], ap.data32S[j * 2 + 1]]); if (isConvex(p) && Math.abs(polyArea(p)) > 0.5 * ra) raws.push({ quad: p, rect: Math.min(1, area / Math.abs(polyArea(p))), src: tag + ':poly', area }); break; }
          if (ap.rows < 4) break;
        }
        ap.delete(); hull.delete();
      }
      c.delete();
    }
    cs.delete(); hi.delete();
  };
  harvest(m1f, 'm1'); harvest(m1c, 'm1c'); harvest(m1e, 'm1e'); harvest(m2o, 'm2');
  raws.sort((a, b) => b.area - a.area);
  // de-duplicate raws before the (more expensive) refinement
  const uniq = []; for (const r of raws) { if (uniq.length >= 40) break; if (!uniq.some((u) => iou(u.quad, r.quad) > 0.85)) uniq.push(r); }
  const cands = [];
  for (const r of uniq) {
    let q = refineWork(r.quad, G, 2); q = orderQuad(q);
    const ar = Math.abs(polyArea(q)), [L, Sh] = edgesLS(q);
    if (!isConvex(q) || ar < 0.01 * img || Sh < 0.06 * minDim || L / Sh > 6) continue;
    const es = edgeSupport(q, G), rect = r.rect, cs = contrastSupport(q, gb.data, W, H);
    cands.push({ raw: r.quad, quad: q, edge: es, contrast: cs, rect, areaFrac: ar / img, aspect: L / Sh, src: r.src, score: 0.55 * es + 0.25 * rect + 0.2 * Math.min(1, ar / img / 0.05) });
  }
  const good = cands.filter((c) => c.edge >= 0.55 && c.rect >= 0.72 && c.contrast.mean >= 0.65 && c.contrast.min >= 0.45).sort((a, b) => b.score - a.score);
  // merge duplicates
  const kept = []; for (const c of good) { if (!kept.some((k) => iou(k.quad, c.quad) > 0.55)) kept.push(c); }
  return { cands: kept, all: cands, G, W, H };
}

/* choose the document set: whole-page quads dropped, containers vs children resolved by shape (see classifier-rules.js containerLayouts) */
function selectDocs(cands, W, H, maxDocs) {
  const img = W * H;
  let list = cands.filter((c) => c.areaFrac <= 0.93);
  const inside = (a, b) => interArea(a.quad, b.quad) / (Math.abs(polyArea(a.quad)) || 1);   // fraction of a inside b
  const paperLike = (c) => c.aspect >= 1.34 && c.aspect <= 1.48, cardLike = (c) => c.aspect >= 1.45 && c.aspect <= 1.78, openLike = (c) => c.aspect >= 2.55 && c.aspect <= 3.05;
  const drop = new Set();
  for (const P of list) {
    const kids = list.filter((k) => k !== P && k.areaFrac < P.areaFrac * 0.9 && inside(k, P) >= 0.85);
    if (!kids.length) continue;
    const kidsArea = kids.reduce((s, k) => s + k.areaFrac, 0);
    if (kids.length >= 2 && kidsArea >= 0.72 * P.areaFrac && !openLike(P)) { drop.add(P); continue; }                      // parent is the union of adjacent siblings
    if (paperLike(P) && kids.some((k) => cardLike(k) && k.areaFrac <= 0.4 * P.areaFrac)) { drop.add(P); kids.forEach((k) => { if (!cardLike(k)) drop.add(k); }); continue; }   // card(s) lying on a sheet
    kids.forEach((k) => drop.add(k));                                                                                       // inner boxes (photo, fields) of a document
  }
  list = list.filter((c) => !drop.has(c));
  list.sort((a, b) => b.score - a.score); list = list.slice(0, maxDocs || 8);
  // reading order: rows then columns
  const cy = (c) => centroid(c.quad)[1], cx = (c) => centroid(c.quad)[0], hh = (c) => edgesLS(c.quad)[1];
  list.sort((a, b) => cy(a) - cy(b)); const rows = [];
  for (const c of list) { const r = rows.find((r) => Math.abs(cy(r[0]) - cy(c)) < 0.5 * Math.min(hh(r[0]), hh(c))); if (r) r.push(c); else rows.push([c]); }
  return rows.flatMap((r) => r.sort((a, b) => cx(a) - cx(b)));
}

/* Touching cards form one blob without a gap.  A straight, full-length internal edge (seam) whose two halves both have ID-1 proportions splits it in two.
 * Only ID-1 halves are accepted so that an open passport spread (two TD3 pages) is never cut. */
function splitSeams(A, gray, cand, depth) {
  const q = cand.quad, [L, Sh] = edgesLS(q), asp = L / Sh, id1 = rules.presets.id1;
  const along = asp >= 2.3 ? 'long' : (asp >= 1.15 && asp <= 1.42 ? 'short' : null);
  if (!along || (depth || 0) > 2) return [cand];
  const qc = canonQuad(q), long = 640, w = along === 'long' ? long : Math.round(long * Sh / L * (along === 'long' ? 1 : 1)), h = Math.round(long * Sh / L);
  const W = Math.round(long), H = Math.max(16, h), wm = warpQuad(A, gray, qc, { w: W, h: H }), g = A.mat(); cv.GaussianBlur(wm, g, new cv.Size(3, 3), 0);
  const gx = A.mat(); cv.Sobel(g, gx, cv.CV_32F, along === 'long' ? 1 : 0, along === 'long' ? 0 : 1, 3); const d = gx.data32F;
  const n = along === 'long' ? W : H, m = along === 'long' ? H : W, lo = Math.round(n * 0.28), hi = Math.round(n * 0.72), frac = new Float32Array(n);
  for (let a = lo; a <= hi; a++) {
    let hit = 0, tot = 0;
    for (let b = Math.round(m * 0.1); b < Math.round(m * 0.9); b++) { let mx = 0; for (let k = -2; k <= 2; k++) { const aa = a + k, v = Math.abs(along === 'long' ? d[b * W + aa] : d[aa * W + b]) * GSC; if (v > mx) mx = v; } tot++; if (mx >= 3) hit++; }
    frac[a] = hit / tot;
  }
  let best = lo; for (let a = lo; a <= hi; a++) if (frac[a] > frac[best]) best = a;
  if (frac[best] < 0.85) return [cand];
  const dimA = best, dimB = n - best, other = along === 'long' ? Sh : L;
  const asp1 = Math.max(dimA * (along === 'long' ? 1 : 1), 1) , ok = (x) => { const r = Math.max(x, other * (n === W ? H / H : 1)); return true; };
  // aspect of each half in physical-ish terms: the cut dimension scales like the long side
  const scale = (along === 'long' ? L : Sh) / n, a1 = Math.max(dimA * scale, other) / Math.min(dimA * scale, other), a2 = Math.max(dimB * scale, other) / Math.min(dimB * scale, other);
  const inId1 = (x) => x >= id1.min - 0.04 && x <= id1.max + 0.04;
  if (!inId1(a1) || !inId1(a2)) return [cand];
  const t = best / n, lerp = (p, r, u) => [p[0] + (r[0] - p[0]) * u, p[1] + (r[1] - p[1]) * u];
  let parts;
  if (along === 'long') { const pt = lerp(qc[0], qc[1], t), pb = lerp(qc[3], qc[2], t); parts = [[qc[0], pt, pb, qc[3]], [pt, qc[1], qc[2], pb]]; }
  else { const pl = lerp(qc[0], qc[3], t), pr = lerp(qc[1], qc[2], t); parts = [[qc[0], qc[1], pr, pl], [pl, pr, qc[2], qc[3]]]; }
  const out = []; for (const p of parts) out.push(...splitSeams(A, gray, Object.assign({}, cand, { quad: orderQuad(p), aspect: 0, split: true }), (depth || 0) + 1));
  return out;
}

/* ---------------------------------------------------------------- warp */
/* True width/height of the rectangle that produced quad q (TL,TR,BR,BL) under a pinhole camera with the principal point at the image centre and square pixels
 * (Zhang & He 2007).  Falls back to edge lengths when the quad is (nearly) affine or the estimate is degenerate.  Returns {w,h,ratio,method}. */
function quadSize(q, W, H) {
  const el = (a, b) => dist(q[a], q[b]);
  const w0 = Math.max(el(0, 1), el(3, 2)), h0 = Math.max(el(0, 3), el(1, 2)), naive = { w: w0, h: h0, ratio: w0 / h0, method: 'edges' };
  const par = Math.max(Math.abs(el(0, 1) / el(3, 2) - 1), Math.abs(el(0, 3) / el(1, 2) - 1));
  if (par < 0.025) return naive;
  const u0 = W / 2, v0 = H / 2, m1 = [q[0][0] - u0, q[0][1] - v0, 1], m2 = [q[1][0] - u0, q[1][1] - v0, 1], m3 = [q[3][0] - u0, q[3][1] - v0, 1], m4 = [q[2][0] - u0, q[2][1] - v0, 1];
  const cr = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], dt = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
  const k2 = dt(cr(m1, m4), m3) / dt(cr(m2, m4), m3), k3 = dt(cr(m1, m4), m2) / dt(cr(m3, m4), m2);
  if (!isFinite(k2) || !isFinite(k3)) return naive;
  const n2 = [k2 * m2[0] - m1[0], k2 * m2[1] - m1[1], k2 * m2[2] - m1[2]], n3 = [k3 * m3[0] - m1[0], k3 * m3[1] - m1[1], k3 * m3[2] - m1[2]];
  if (Math.abs(n2[2]) < 1e-9 || Math.abs(n3[2]) < 1e-9) return naive;
  const f2 = -(n2[0] * n3[0] + n2[1] * n3[1]) / (n2[2] * n3[2]);          // principal point at the origin after centring
  if (!(f2 > 0) || !isFinite(f2)) return naive;
  const f = Math.sqrt(f2), nn = (n) => Math.sqrt((n[0] / f) ** 2 + (n[1] / f) ** 2 + n[2] ** 2), ratio = nn(n2) / nn(n3);
  if (!isFinite(ratio) || ratio < naive.ratio / 1.6 || ratio > naive.ratio * 1.6) return naive;
  const area = w0 * h0, w = Math.sqrt(area * ratio), h = Math.sqrt(area / ratio); return { w, h, ratio, method: 'homography' };
}
function warpQuad(A, src, q, outSize, maxPix) {
  q = q.map((p) => [p[0], p[1]]);
  let w, h;
  const qs = quadSize(q, src.cols, src.rows); w = Math.round(qs.w); h = Math.round(qs.h);
  if (outSize && outSize.w && outSize.h) { w = Math.round(outSize.w); h = Math.round(outSize.h); }
  w = Math.max(8, w); h = Math.max(8, h);
  const lim = maxPix || 16e6; if (w * h > lim) { const f = Math.sqrt(lim / (w * h)); w = Math.round(w * f); h = Math.round(h * f); }
  const s = A.add(cv.matFromArray(4, 1, cv.CV_32FC2, q.flat())), d = A.add(cv.matFromArray(4, 1, cv.CV_32FC2, [0, 0, w, 0, w, h, 0, h]));
  const M = A.add(cv.getPerspectiveTransform(s, d)), out = A.mat();
  cv.warpPerspective(src, out, M, new cv.Size(w, h), cv.INTER_LINEAR, cv.BORDER_REPLICATE);
  return out;
}

/* ---------------------------------------------------------------- features */
/* Haar frontal-face detector + a skin/colour sanity check (rejects hits on printed patterns; grey-scale photos are accepted without the colour test) */
function detectFaces(A, gray, rgba) {
  if (!cascade) return [];
  const { mat: g, s } = resizeTo(A, gray, 640);
  const eq = A.mat(); cv.equalizeHist(g, eq);
  const faces = new cv.RectVector(), mn = Math.max(20, Math.round(0.07 * Math.min(g.cols, g.rows)));
  cascade.detectMultiScale(eq, faces, 1.1, 5, 0, new cv.Size(mn, mn), new cv.Size(0, 0));
  const col = rgba ? resizeTo(A, rgba, 640).mat : null, out = [];
  for (let i = 0; i < faces.size(); i++) {
    const r = faces.get(i); let skin = null, sat = null;
    if (col && col.cols === g.cols) {
      const roi = col.roi(new cv.Rect(r.x + Math.round(r.width * 0.2), r.y + Math.round(r.height * 0.2), Math.round(r.width * 0.6), Math.round(r.height * 0.6))), rgb = A.mat(); cv.cvtColor(roi, rgb, cv.COLOR_RGBA2RGB);
      const yc = A.mat(), hsv = A.mat(); cv.cvtColor(rgb, yc, cv.COLOR_RGB2YCrCb); cv.cvtColor(rgb, hsv, cv.COLOR_RGB2HSV); const d = yc.data, h = hsv.data, n = d.length / 3; let k = 0, sv = 0;
      for (let j = 0; j < n; j++) { const cr = d[j * 3 + 1], cb = d[j * 3 + 2]; if (cr >= 133 && cr <= 180 && cb >= 77 && cb <= 130) k++; sv += h[j * 3 + 1]; }
      skin = k / n; sat = sv / n / 255; roi.delete();
    }
    if (skin === null || sat < 0.04 || skin >= 0.2) out.push({ x: r.x / s, y: r.y / s, w: r.width / s, h: r.height / s, skin: skin === null ? null : +skin.toFixed(2) });
  }
  faces.delete(); return out.sort((a, b) => b.w * b.h - a.w * a.h);
}
/* ink mask for printed text: local-contrast threshold AND absolutely dark relative to the page (p5 + 0.4*(median-p5)); pale security patterns and guilloche lines are not ink */
function inkMask(A, g, C) {
  const bin = A.mat(); cv.adaptiveThreshold(g, bin, 255, cv.ADAPTIVE_THRESH_GAUSSIAN_C, cv.THRESH_BINARY_INV, odd(Math.max(15, 0.03 * Math.min(g.cols, g.rows))), C);
  const [p5, p50] = percentiles(g, [0.05, 0.5]), T = Math.max(50, Math.min(150, p5 + 0.4 * (p50 - p5))), dk = A.mat(); cv.threshold(g, dk, T, 255, cv.THRESH_BINARY_INV);
  const o = A.mat(); cv.bitwise_and(bin, dk, o); return o;
}
/* Image-based MRZ band detector on an upright gray image: stacked, full-width, dense, equal-height text lines in the lower half. */
function detectMrz(A, gray) {
  const { mat: g } = resizeTo(A, gray, 900), W = g.cols, H = g.rows;
  const bin = inkMask(A, g, 14);
  const d = bin.data, y0 = Math.floor(H * 0.45), rowInk = new Float32Array(H);
  for (let y = y0; y < H; y++) { let c = 0; for (let x = 0; x < W; x++) if (d[y * W + x]) c++; rowInk[y] = c / W; }
  const runs = []; let st = -1;
  for (let y = y0; y <= H; y++) { const on = y < H && rowInk[y] > 0.04; if (on && st < 0) st = y; else if (!on && st >= 0) { if (y - st >= 5) runs.push([st, y]); st = -1; } }
  const lines = [];
  for (const [a, b] of runs) {
    let first = W, last = -1; const colHas = new Uint8Array(W);
    for (let y = a; y < b; y++) for (let x = 0; x < W; x++) if (d[y * W + x]) { colHas[x] = 1; if (x < first) first = x; if (x > last) last = x; }
    if (last < 0) continue; const span = (last - first + 1) / W; let cover = 0; for (let x = first; x <= last; x++) cover += colHas[x];
    lines.push({ y0: a, y1: b, h: b - a, span, cover: cover / (last - first + 1), y: (a + b) / 2 / H });
  }
  // best group of >=2 consecutive similar lines
  let best = { n: 0, s: 0, y: 0, span: 0, cover: 0 };
  for (let i = 0; i < lines.length; i++) {
    let n = 1, sc = 0, j = i; const L0 = lines[i];
    if (L0.span < 0.6 || L0.cover < 0.6) continue;
    while (j + 1 < lines.length) { const L1 = lines[j + 1]; if (L1.span >= 0.6 && L1.cover >= 0.6 && Math.abs(L1.h - L0.h) <= 0.35 * L0.h && L1.y0 - lines[j].y1 <= 1.8 * L0.h) { n++; j++; } else break; }
    if (n >= 2) {
      const grp = lines.slice(i, i + n), span = grp.reduce((s, l) => s + l.span, 0) / n, cover = grp.reduce((s, l) => s + l.cover, 0) / n;
      sc = Math.min(1, Math.max(0, (cover - 0.6) / 0.25)) * Math.min(1, Math.max(0, (span - 0.6) / 0.25)) * Math.min(1, n / 2);
      if (sc > best.s) best = { n, s: Math.max(0, sc), y: grp.reduce((s, l) => s + l.y, 0) / n, span, cover };
    }
  }
  return { dbgLines: lines.map((l) => [l.y0, l.y1, +l.span.toFixed(2), +l.cover.toFixed(2)]), bands: best.n, strength: +best.s.toFixed(3), y: +best.y.toFixed(3), spanFrac: +best.span.toFixed(3), colCover: +best.cover.toFixed(3) };
}
function qrFind(A, gray) {
  try {
    const { mat: g } = resizeTo(A, gray, 900); const q = new cv.QRCodeDetector(), pts = new cv.Mat();
    const ok = q.detect(g, pts); const found = !!ok && pts.rows * pts.cols >= 8; let box = null;
    if (found) { const p = Array.from(pts.data32F); const xs = [p[0], p[2], p[4], p[6]], ys = [p[1], p[3], p[5], p[7]]; const s = gray.cols / g.cols; box = { x: Math.min(...xs) * s, y: Math.min(...ys) * s, w: (Math.max(...xs) - Math.min(...xs)) * s, h: (Math.max(...ys) - Math.min(...ys)) * s }; }
    q.delete(); pts.delete(); return { found, box };
  } catch (e) { return { found: false, box: null, err: String(e.message || e) }; }
}
function textAxis(A, gray) {                          // text-line direction: compares projection-profile sharpness of rows vs columns
  const { mat: g } = resizeTo(A, gray, 800), W = g.cols, H = g.rows, bin = A.mat();
  cv.adaptiveThreshold(g, bin, 255, cv.ADAPTIVE_THRESH_GAUSSIAN_C, cv.THRESH_BINARY_INV, odd(Math.max(15, 0.03 * Math.min(W, H))), 16);
  const d = bin.data, mx = Math.round(W * 0.04), my = Math.round(H * 0.04), row = new Float32Array(H), col = new Float32Array(W);
  for (let y = my; y < H - my; y++) for (let x = mx; x < W - mx; x++) if (d[y * W + x]) { row[y]++; col[x]++; }
  const cvOf = (v, a, b) => { const sm = []; for (let i = a; i < b; i++) { let s = 0, n = 0; for (let k = -1; k <= 1; k++) { const j = i + k; if (j >= a && j < b) { s += v[j]; n++; } } sm.push(s / n); } const m = sm.reduce((s, x) => s + x, 0) / sm.length; if (m < 1e-6) return 0; return Math.sqrt(sm.reduce((s, x) => s + (x - m) * (x - m), 0) / sm.length) / m; };
  let ink = 0; for (let y = my; y < H - my; y++) ink += row[y];
  const cvRow = cvOf(row, my, H - my), cvCol = cvOf(col, mx, W - mx);
  const ratio = cvCol > 1e-6 ? cvRow / cvCol : (cvRow > 0 ? 9 : 1);
  return { cvRow: +cvRow.toFixed(3), cvCol: +cvCol.toFixed(3), ratio: +ratio.toFixed(3), inkFrac: ink / ((W - 2 * mx) * (H - 2 * my)), axis: ratio >= 1.35 ? 'h' : ratio <= 0.74 ? 'v' : null };
}
function colorStats(A, rgba) {
  const { mat: s } = resizeTo(A, rgba, 400), rgb = A.mat(); cv.cvtColor(s, rgb, cv.COLOR_RGBA2RGB); const hsv = A.mat(); cv.cvtColor(rgb, hsv, cv.COLOR_RGB2HSV);
  const d = hsv.data, n = d.length / 3; let sat = 0, white = 0;
  for (let i = 0; i < n; i++) { const S = d[i * 3 + 1], V = d[i * 3 + 2]; sat += S; if (V > 190 && S < 45) white++; }
  const g = A.mat(); cv.cvtColor(rgb, g, cv.COLOR_RGB2GRAY); const bin = A.mat(); cv.adaptiveThreshold(g, bin, 255, cv.ADAPTIVE_THRESH_GAUSSIAN_C, cv.THRESH_BINARY_INV, odd(Math.max(15, 0.03 * Math.min(g.cols, g.rows))), 14);
  let ink = 0; const b = bin.data; for (let i = 0; i < b.length; i++) if (b[i]) ink++;
  return { meanSat: +(sat / n / 255).toFixed(3), whiteFrac: +(white / n).toFixed(3), inkFrac: +(ink / b.length).toFixed(4) };
}

/* ---------------------------------------------------------------- OCR */
function parseTsv(tsv) {
  const words = [];
  for (const ln of (tsv || '').split('\n')) { const c = ln.split('\t'); if (c.length < 12 || c[0] !== '5') continue; const conf = parseFloat(c[10]), t = c.slice(11).join('\t').trim(); if (t && conf >= 0) words.push({ t, conf, x: +c[6], y: +c[7], w: +c[8], h: +c[9] }); }
  return words;
}
async function ocrCrop(A, cropRGBA, rot, opts) {
  if (!ocrWorker) throw new Error('OCR not initialised');
  const r = rotMat(A, cropRGBA, rot), g = A.mat(); cv.cvtColor(r, g, cv.COLOR_RGBA2GRAY);
  const oo = (opts && opts.ocrOpts) || {}, M = Math.max(g.cols, g.rows), target = Math.min(oo.max || 2200, Math.max(oo.min || 1300, M)); const sc = target / M;
  if (oo.psm && oo.psm !== ocrPsm) { await ocrWorker.setParameters({ tessedit_pageseg_mode: String(oo.psm) }); ocrPsm = oo.psm; }
  let gg = g; if (Math.abs(sc - 1) > 0.02) { gg = A.mat(); cv.resize(g, gg, new cv.Size(Math.round(g.cols * sc), Math.round(g.rows * sc)), 0, 0, sc < 1 ? cv.INTER_AREA : cv.INTER_CUBIC); }
  const ff = flatField(A, gg).out;
  const png = await matToPng(A, ff);
  const t0 = now();
  const run = () => ocrWorker.recognize(png, {}, { text: true, tsv: true });
  const res = await (ocrBusy = ocrBusy.then(run, run));
  const words = parseTsv(res.data.tsv), text = (res.data.text || '').replace(/[\u200e\u200f]/g, '');
  let mass = 0, chars = 0, cs = 0, cw = 0;
  for (const w of words) { const L = w.t.length; if (L >= 2) { cs += w.conf * L; cw += L; if (w.conf >= 60) chars += L; mass += Math.max(0, w.conf - 50) / 50 * L; } }
  return { text, words: words.length, meanConf: cw ? +(cs / cw).toFixed(1) : 0, confChars: chars, mass: +mass.toFixed(2), ms: Math.round(now() - t0), rot };
}

/* ---------------------------------------------------------------- text normalisation + fuzzy match */
function normText(s) {
  s = (s || '').normalize('NFKC').replace(/[\u064B-\u065F\u0670\u0640\u200c-\u200f]/g, '');
  s = s.replace(/[أإآٱ]/g, 'ا').replace(/ى/g, 'ي').replace(/ة/g, 'ه').replace(/ؤ/g, 'و').replace(/ئ/g, 'ي');
  s = s.replace(/[٠-٩]/g, (c) => String(c.charCodeAt(0) - 0x660)).replace(/[۰-۹]/g, (c) => String(c.charCodeAt(0) - 0x6f0));
  return s.toUpperCase().replace(/[^A-Z0-9<\u0621-\u064A]/g, '');
}
function approxDist(text, pat, maxErr) {            // Sellers approximate substring edit distance (min over substrings)
  const n = text.length, m = pat.length; if (!n || !m) return m; let prev = new Uint16Array(m + 1), cur = new Uint16Array(m + 1), best = m;
  for (let i = 0; i <= m; i++) prev[i] = i;
  for (let j = 1; j <= n; j++) {
    cur[0] = 0; const tj = text.charCodeAt(j - 1);
    for (let i = 1; i <= m; i++) { const c = pat.charCodeAt(i - 1) === tj ? 0 : 1; const v = Math.min(prev[i - 1] + c, prev[i] + 1, cur[i - 1] + 1); cur[i] = v; }
    if (cur[m] < best) { best = cur[m]; if (best === 0) return 0; }
    [prev, cur] = [cur, prev];
  }
  return best;
}
const rev = (s) => Array.from(s).reverse().join('');
function kwQuality(kw, T) {
  const F = rules.fuzzy, pat = normText(kw.t); let q = 0;
  if (kw.rx) { try { if (new RegExp(kw.rx).test(T.rawUp)) q = 1; else if (kw.rxOnly) return 0; } catch (e) { } if (kw.rxOnly) return q; }
  if (!pat.length) return q;
  const arabic = /[\u0621-\u064A]/.test(pat), L = pat.length;
  const maxErr = L <= 4 ? 0 : arabic ? (L <= 8 ? 1 : L <= 12 ? 2 : 3) : (L <= 8 ? 0 : L <= 12 ? 1 : 2);   // OCR garbles Arabic more than Latin
  const tryMatch = (p) => { let best = 0; for (const t of [T.n, T.r]) { const d = approxDist(t, p, maxErr); if (d <= maxErr) best = Math.max(best, 1 - d / p.length); } return best; };
  q = Math.max(q, tryMatch(pat));
  const toks = kw.t.split(/\s+/).map(normText).filter((x) => x.length >= 3);
  if (toks.length >= 2) { const qs = toks.map(tryMatch); if (qs.every((x) => x >= F.minQuality)) q = Math.max(q, 0.95 * qs.reduce((s, x) => s + x, 0) / qs.length); }
  return q >= F.minQuality ? q : 0;
}

/* ---------------------------------------------------------------- classification (formula documented in classifier-rules.js) */
function aspectEv(a, face) {
  const p = face.aspect; if (!p) return null; const half = (p.max - p.min) / 2, mid = (p.max + p.min) / 2;
  if (a >= p.min && a <= p.max) return { v: 1 - 0.5 * Math.min(1, Math.abs(a - (p.ideal || mid)) / half), msg: `aspect ${a.toFixed(3)} inside ${p.min}-${p.max}` };
  const d = a < p.min ? (p.min - a) / p.min : (a - p.max) / p.max; return { v: -Math.min(1, d / 0.12), msg: `aspect ${a.toFixed(3)} outside ${p.min}-${p.max}` };
}
function classify(doc, ctx) {
  const R = rules, Wt = R.weights, hyps = [], F = doc.features, a = doc.aspect;           // a = long/short
  const text = ctx.ocrRan ? doc.ocrText || '' : '';
  const T = { n: normText(text), r: '', rawUp: text.normalize('NFKC').toUpperCase().replace(/[٠-٩]/g, (c) => String(c.charCodeAt(0) - 0x660)).replace(/\s+/g, ' ') };
  T.r = rev(T.n); T.rawUp = T.rawUp + ' ' + T.rawUp.replace(/\s+/g, '');
  const sizeLS = doc.sizeMm ? [Math.max(doc.sizeMm.w, doc.sizeMm.h), Math.min(doc.sizeMm.w, doc.sizeMm.h)] : null;
  const content = new Set(R.contentChannels);
  for (const [typeId, def] of Object.entries(R.types)) {
    if (typeId === 'unknown') continue;
    for (const f0 of def.faces) {
      const pr = R.presets[f0.preset || def.preset] || null, face = Object.assign({ aspect: pr ? { min: pr.min, max: pr.max, ideal: pr.ideal } : null, sizeMm: def.sizeMm || (pr && pr.sizeMm) || null }, f0);
      let S = 0, Smax = 0, pos = 0, cpos = 0, hasContent = false; const ev = []; const needsText = !!(face.kw && face.kw.length);
      const add = (ch, v, msg, weak) => { const c = Wt[ch] * v; S += c; if (v > 0.05 && !weak) { pos++; if (content.has(ch)) cpos++; } ev.push(`${ch} ${c >= 0 ? '+' : ''}${c.toFixed(2)}: ${msg}`); };
      const avail = (ch) => { Smax += Wt[ch]; if (content.has(ch)) hasContent = true; };
      // keywords (own face + neutral), foreign-face keywords as mild negative
      if (face.kw && face.kw.length && !ctx.ocrRan) { avail('kw'); ev.push('kw 0: OCR was not run (keyword evidence unavailable, counted as not covered)'); }
      if (ctx.ocrRan && face.kw && face.kw.length) {
        avail('kw'); let sum = 0; const hits = [];
        for (const k of face.kw) { const q = kwQuality(k, T); if (q > 0) { sum += (k.w || 1) * q * q * q; hits.push(`'${k.t}' q=${q.toFixed(2)}x${k.w || 1}`); } }
        if (sum > 0) { let v = Math.min(1, sum / 3); const spec = face.kw.some((k) => (k.w || 1) >= R.fuzzy.specificWeight && kwQuality(k, T) >= 0.8); if (!spec) v = Math.min(v, 0.35); add('kw', v, 'keywords ' + hits.slice(0, 4).join(', ') + (spec ? '' : ' (only generic keywords: capped at 0.35)')); } else ev.push('kw 0: no keyword of this type found in OCR text');
        let foreign = 0; for (const f2 of def.faces) if (f2 !== f0) for (const k of f2.kw || []) { if (face.kw.some((x) => x.t === k.t)) continue; const q = kwQuality(k, T); if (q > 0) foreign += (k.w || 1) * q * q * q; }
        if (foreign > 0) add('kw', -0.4 * Math.min(1, foreign / 3), 'keywords of another face of the same type');
      }
      const exp = (ch, mode, present, strength, name) => {
        if (mode === 'opt' || mode == null) return; if (mode === 'req') avail(ch);        // 'no' only ever counts against a hypothesis (absence of a feature proves nothing)
        const miss = ch === 'face' ? -0.25 : -0.6, unexp = ch === 'face' ? -0.5 : -0.8;      // Haar misses and false-fires often: face evidence against a hypothesis is deliberately weak
        if (mode === 'req') { if (present) add(ch, strength, `${name} present (strength ${strength.toFixed(2)})`); else add(ch, miss, `${name} expected but not found`); }
        else if (mode === 'no') { if (present) add(ch, unexp * strength, `${name} found but not expected`); }
      };
      exp('mrz', face.mrz, F.mrz.present, F.mrz.strength, 'MRZ');
      if (face.face === 'req' && face.bigFace) { avail('face'); const ff = F.faceFrac || 0; if (F.hasFace && ff >= 0.1) add('face', Math.min(1, ff / 0.2), `face covers ${(ff * 100).toFixed(0)}% of the crop`); else add('face', F.hasFace ? -0.2 : -0.5, F.hasFace ? 'face too small for a portrait photo' : 'no face found'); }
      else exp('face', face.face, F.hasFace, F.hasFace ? 1 : 0, 'face');
      exp('qr', face.qr, F.qr && F.qr.found, 1, 'QR');
      const ae = aspectEv(a, face); if (ae) { avail('aspect'); add('aspect', ae.v, ae.msg); }
      if (sizeLS && face.sizeMm) {
        avail('size'); const e = Math.max(Math.abs(sizeLS[0] - face.sizeMm[0]) / face.sizeMm[0], Math.abs(sizeLS[1] - face.sizeMm[1]) / face.sizeMm[1]), tol = 0.08;
        add('size', e <= tol ? 1 - 0.5 * e / tol : -Math.min(1, (e - tol) / 0.2), `size ${sizeLS[0].toFixed(0)}x${sizeLS[1].toFixed(0)}mm vs ${face.sizeMm[0]}x${face.sizeMm[1]} (err ${(e * 100).toFixed(1)}%)`);
      }
      if (face.paper) { avail('paper'); const C = F.color, v = Math.max(0, Math.min(1, (C.whiteFrac - 0.3) / 0.3)) * (C.inkFrac > 0.01 ? 1 : 0.3) * (F.hasFace && F.faceFrac > 0.1 ? 0.2 : 1); add('paper', v, `paper-like: white ${C.whiteFrac}, ink ${C.inkFrac}`); }
      if (!hasContent) Smax += Wt.kw;                      // no content channel available: coverage can never look complete
      const score = Smax > 0 ? Math.max(0, Math.min(1, S / Smax)) : 0;
      hyps.push({ typeId, side: face.side == null ? null : face.side, score, pos, cpos, evidence: ev, S, Smax, needsText });
    }
  }
  // best face per type
  const byType = new Map();
  for (const h of hyps) { const arr = byType.get(h.typeId) || []; arr.push(h); byType.set(h.typeId, arr); }
  const types = [];
  for (const [id, arr] of byType) {
    arr.sort((x, y) => y.score - x.score); const b = arr[0]; let side = b.side;
    const sameKindSides = arr.filter((h) => h.side !== b.side && h.side !== null);
    if (side !== null && sameKindSides.length && b.score - sameKindSides[0].score < R.decide.sideMargin) { side = null; b.evidence.push(`side ambiguous: ${sameKindSides[0].side} scores ${sameKindSides[0].score.toFixed(2)}`); }
    types.push({ typeId: id, side, score: b.score, needsText: b.needsText, S: b.S, pos: b.pos, cpos: b.cpos, evidence: b.evidence });
  }
  types.sort((x, y) => y.S - x.S || y.score - x.score);
  const mk = (t) => ({ typeId: t.typeId, side: t.side, score: +t.score.toFixed(3), support: +t.S.toFixed(2), evidence: t.evidence });
  const withEvidence = types.filter((t) => t.S > 0.3);
  let top = withEvidence.slice(0, 3).map(mk);
  if (!top.length) top = [{ typeId: 'unknown', side: null, score: 0, support: 0, evidence: ['no document type reached minimal evidence'] }];
  const t1 = types[0], t2 = types[1]; let decided = false, reason = '';
  if (!t1 || t1.S <= 0.3) { reason = 'no evidence for any known type'; }
  else {
    const D = R.decide, margin = t1.S - (t2 ? t2.S : 0);        // absolute evidence units (1 unit = one weight point of one channel), not the coverage score
    if (t1.S < D.minEvidence) reason = `evidence ${t1.S.toFixed(2)} below the ${D.minEvidence} needed to decide`;
    else if (t1.pos < D.minPositiveChannels) reason = `only ${t1.pos} independent evidence channel(s) support ${t1.typeId}`;
    else if (t1.cpos < 1) reason = `${t1.typeId} is supported by geometry only (no content evidence)`;
    else if (t1.needsText && !ctx.ocrRan) reason = `${t1.typeId} is defined by printed text and OCR was not run`;
    else if (margin < D.minMargin) reason = `ambiguous: ${t1.typeId} (${t1.S.toFixed(2)}) vs ${t2.typeId} (${t2.S.toFixed(2)})`;
    else { decided = true; reason = `${t1.typeId}: evidence ${t1.S.toFixed(2)} (coverage ${t1.score.toFixed(2)}), margin ${margin.toFixed(2)}, ${t1.pos} channels`; }
  }
  return { top, decided, reason };
}

/* ---------------------------------------------------------------- per-document processing */
const ROTS = { 0: 0, 90: 1, 180: 2, 270: 3 };
async function processDoc(A, srcMat, qFull, ctx, idx) {
  const t0 = now(), warnings = [];
  const qc = canonQuad(qFull);                                   // canonical landscape-first quad
  const crop = warpQuad(A, srcMat, qc);                          // RGBA canonical crop
  const feat0 = resizeTo(A, crop, 900).mat, gray0 = A.mat(); cv.cvtColor(feat0, gray0, cv.COLOR_RGBA2GRAY);
  // ---- orientation search
  const ax = textAxis(A, gray0); const evid = [];
  const cands = ax.axis === 'h' ? [0, 180] : ax.axis === 'v' ? [90, 270] : [0, 90, 180, 270];
  evid.push(`text-line axis: rowCV ${ax.cvRow} colCV ${ax.cvCol} ratio ${ax.ratio} -> ${ax.axis === 'h' ? 'horizontal' : ax.axis === 'v' ? 'vertical' : 'undetermined'}`);
  const votes = {}; cands.forEach((r) => { votes[r] = 0; });
  const faceAt = {}, mrzAt = {}; let faceBest = null;
  for (const r of cands) {
    const rr = rotMat(A, gray0, r), rc = rotMat(A, feat0, r);
    const fs = detectFaces(A, rr, rc); faceAt[r] = fs.length ? fs[0].w * fs[0].h / (rr.cols * rr.rows) : 0;
    mrzAt[r] = detectMrz(A, rr);
  }
  const rank = (m) => cands.slice().sort((x, y) => m[y] - m[x]);
  { const rk = rank(faceAt); if (faceAt[rk[0]] > 0 && (faceAt[rk[0]] >= 1.8 * faceAt[rk[1]] || cands.length === 4 && faceAt[rk[0]] >= 1.8 * faceAt[rk[1]])) { votes[rk[0]] += 2.0; evid.push(`face detected upright only at rotation ${rk[0]} (+2.0)`); } else if (faceAt[rk[0]] > 0) evid.push('face detected at several rotations: no vote'); }
  cands.forEach((r) => { const m = mrzAt[r]; if (ctx.dbg && m.dbgLines) evid.push(`dbg lines@${r}: ${JSON.stringify(m.dbgLines)}`); if (m.bands) evid.push(`MRZ-like band at rotation ${r}: ${m.bands} lines, strength ${m.strength}, cover ${m.colCover}, span ${m.spanFrac}, y ${m.y}`); });
  { const sm = {}; cands.forEach((r) => { sm[r] = mrzAt[r].strength >= 0.5 && mrzAt[r].y > 0.55 ? mrzAt[r].strength : 0; }); const rk = rank(sm), a = sm[rk[0]], b = sm[rk[1]];
    // a lone band must be strong (a two-line printed header can mimic a weak MRZ); two bands must differ clearly
    if (a >= 0.6 && (b === 0 || a >= b + 0.3)) { votes[rk[0]] += 2.5; evid.push(`MRZ band at the bottom at rotation ${rk[0]} (strength ${a}${b ? ' vs ' + b : ''}) (+2.5)`); } }
  let ocrBest = null, ocrAll = {};
  if (ctx.ocr && ocrWorker) {
    try {
      const order = cands.length === 2 ? cands : [0, 180];
      const o1 = await ocrCrop(A, crop, order[0], ctx); ocrAll[order[0]] = o1;
      const confident = o1.meanConf >= 78 && o1.confChars >= 25;
      let o2 = null;
      if (!confident || cands.length === 4) { o2 = await ocrCrop(A, crop, order[1], ctx); ocrAll[order[1]] = o2; }
      const list = [o1, o2].filter(Boolean); list.sort((x, y) => y.mass - x.mass);
      if (list.length === 2 && list[0].mass >= 1.8 * list[1].mass && list[0].mass - list[1].mass >= 6) { votes[list[0].rot] += 3.5; evid.push(`OCR: rotation ${list[0].rot} reads ${list[0].confChars} confident chars (mean conf ${list[0].meanConf}) vs ${list[1].confChars} (${list[1].meanConf}) at ${list[1].rot} (+3.5)`); }
      else if (list.length === 1 && o1.confChars >= 25 && o1.meanConf >= 78) { votes[o1.rot] += 3.5; evid.push(`OCR: rotation ${o1.rot} reads cleanly (${o1.confChars} confident chars, mean conf ${o1.meanConf}) (+3.5)`); }
      else evid.push(`OCR: no decisive orientation difference (${list.map((l) => `${l.rot}:${l.confChars}/${l.meanConf}`).join(' vs ')})`);
      if (cands.length === 4 && list.length === 2) { /* 0/180 compared only; 90/270 handled by axis cue */ }
      ocrBest = list[0];
    } catch (e) { warnings.push('ocr-failed: ' + (e.message || e)); }
  }
  const rk = cands.slice().sort((x, y) => votes[y] - votes[x]);
  let rotation, oDecided = false;
  if (votes[rk[0]] - votes[rk[1]] >= 2) { rotation = rk[0]; oDecided = true; }
  else { rotation = cands.includes(0) ? 0 : cands[0]; evid.push('orientation undecided: kept canonical orientation'); warnings.push('orientation-undecided'); }
  // ---- upright crop + features
  const up = rotMat(A, crop, rotation);
  const upF = resizeTo(A, up, 900).mat, upG = A.mat(); cv.cvtColor(upF, upG, cv.COLOR_RGBA2GRAY);
  const faces = detectFaces(A, upG, upF), fb = faces[0] || null, sc = up.cols / upG.cols;
  const mrzImg = detectMrz(A, upG), qr = qrFind(A, upG), color = colorStats(A, up);
  // OCR text for the final orientation
  let ocrText = '', ocrMeta = null;
  if (ctx.ocr && ocrWorker) { const o = ocrAll[rotation] || (await ocrCrop(A, crop, rotation, ctx).catch(() => null)); if (o) { ocrText = o.text; ocrMeta = { words: o.words, meanConf: o.meanConf, confChars: o.confChars, ms: o.ms }; } }
  const mrzLines = ocrText.split('\n').map((l) => l.replace(/\s+/g, '').toUpperCase()).filter((l) => l.length >= 18 && (l.match(/</g) || []).length >= 3 && /^[A-Z0-9<«K]+$/.test(l)).length;
  const mrzStr = Math.max(mrzImg.strength, Math.min(1, mrzLines / 2) * 0.9);
  const mrz = { present: mrzStr >= 0.5, strength: +mrzStr.toFixed(3), bands: mrzImg.bands, imgStrength: mrzImg.strength, ocrLines: mrzLines, yFrac: mrzImg.y, source: mrzLines >= 2 && mrzImg.strength >= 0.5 ? 'image+ocr' : mrzLines >= 2 ? 'ocr' : mrzImg.strength >= 0.5 ? 'image' : 'none' };
  const sizePx = { w: up.cols, h: up.rows };
  const features = {
    mrz, hasFace: !!fb, faceBox: fb ? { x: Math.round(fb.x * sc), y: Math.round(fb.y * sc), w: Math.round(fb.w * sc), h: Math.round(fb.h * sc) } : null,
    faceFrac: fb ? +(fb.w * fb.h / (upG.cols * upG.rows)).toFixed(4) : 0, facePos: fb ? (fb.x + fb.w / 2) / upG.cols < 0.4 ? 'left' : (fb.x + fb.w / 2) / upG.cols > 0.6 ? 'right' : 'center' : null,
    qr, textDensity: color.inkFrac, textAxis: ax, color, ocr: ocrMeta
  };
  const [L, Sh] = edgesLS(qc);
  const doc = { id: 'd' + idx, rotation, sizePx, aspect: +(sizePx.w / sizePx.h).toFixed(4), features, ocrText, ocrRan: !!(ctx.ocr && ocrWorker) };
  doc.aspectLS = Math.max(sizePx.w, sizePx.h) / Math.min(sizePx.w, sizePx.h);
  // physical size from page scale
  if (ctx.mmPerPx) { doc.sizeMm = { w: +(sizePx.w * ctx.mmPerPx).toFixed(1), h: +(sizePx.h * ctx.mmPerPx).toFixed(1) }; }
  const cls = classify({ aspect: doc.aspectLS, features, ocrText, sizeMm: doc.sizeMm }, { ocrRan: doc.ocrRan });
  const out = {
    id: doc.id, quad: rotateCorners(qFull.length === 4 ? qc : qFull, rotation).map((p) => [+p[0].toFixed(2), +p[1].toFixed(2)]), rotation, sizePx, aspect: doc.aspect,
    rectangularity: ctx.rect != null ? +ctx.rect.toFixed(3) : null, edgeSupport: ctx.edge != null ? +ctx.edge.toFixed(3) : null,
    ocrText, features, sizeMm: doc.sizeMm || null, classification: cls, orientation: { decided: oDecided, rotation, evidence: evid }, fullPage: !!ctx.fullPage,
    canvas: matToBitmap(A, up), warnings, ms: Math.round(now() - t0)
  };
  return out;
}

/* ---------------------------------------------------------------- page-level */
function blankStats(A, gray) {
  const { mat: g } = resizeTo(A, gray, 800), W = g.cols, H = g.rows, bl = A.mat(); cv.GaussianBlur(g, bl, new cv.Size(3, 3), 0);
  const md = percentiles(bl, [0.5])[0], d = bl.data, mx = Math.round(W * 0.03), my = Math.round(H * 0.03); let ink = 0, n = 0, edge = 0;
  for (let y = my; y < H - my; y++) for (let x = mx; x < W - mx; x++) { const v = d[y * W + x]; n++; if (Math.abs(v - md) > 32) ink++; if (x + 1 < W && y + 1 < H && Math.abs(d[y * W + x + 1] - v) + Math.abs(d[(y + 1) * W + x] - v) > 40) edge++; }
  const mn = A.mat(), sd = A.mat(); cv.meanStdDev(bl, mn, sd);
  return { inkFrac: ink / n, edgeFrac: edge / n, stddev: sd.data64F[0], median: md };
}
const BLANK = { ink: 0.002, edge: 0.002 };
function trimBox(A, rgba) {                              // content bounding box of a full-page doc (removes uniform margins); null when nothing to trim
  const { mat: w, s } = resizeTo(A, rgba, 700), g = A.mat(); cv.cvtColor(w, g, cv.COLOR_RGBA2GRAY);
  const md = percentiles(g, [0.5])[0], W = g.cols, H = g.rows, d = g.data, col = new Uint32Array(W), row = new Uint32Array(H);
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if (Math.abs(d[y * W + x] - md) > 30) { col[x]++; row[y]++; }
  const f = (arr, n, thr) => { let a = 0, b = n - 1; while (a < n && arr[a] < thr) a++; while (b > a && arr[b] < thr) b--; return [a, b]; };
  const [x0, x1] = f(col, W, Math.max(2, H * 0.004)), [y0, y1] = f(row, H, Math.max(2, W * 0.004)); if (x1 - x0 < 0.2 * W || y1 - y0 < 0.2 * H) return null;
  const pad = 0.01 * Math.max(W, H); return [Math.max(0, x0 - pad) / s, Math.max(0, y0 - pad) / s, Math.min(W, x1 + pad) / s, Math.min(H, y1 + pad) / s];
}
async function hAnalyze({ bitmap, opts }) {
  const T0 = now(), A = new Arena(), warnings = [], res = {}; opts = opts || {};
  try {
    const src = A.add(bmpToMat(bitmap, 0)); bitmap.close && bitmap.close();
    const W0 = src.cols, H0 = src.rows, WK = 1400, s = Math.min(1, WK / Math.max(W0, H0)), work = A.mat();
    if (s < 1) cv.resize(src, work, new cv.Size(Math.round(W0 * s), Math.round(H0 * s)), 0, 0, cv.INTER_AREA); else src.copyTo(work);
    const wg = A.mat(); cv.cvtColor(work, wg, cv.COLOR_RGBA2GRAY);
    const bs = blankStats(A, wg), blank = bs.inkFrac < BLANK.ink && bs.edgeFrac < BLANK.edge;
    const page = { w: W0, h: H0, blank, blankScore: +Math.max(0, 1 - Math.max(bs.inkFrac / BLANK.ink, bs.edgeFrac / BLANK.edge)).toFixed(3), inkFrac: +bs.inkFrac.toFixed(5), edgeFrac: +bs.edgeFrac.toFixed(5) };
    let quads = [], tDet = 0;
    if (!opts.fullPage && !blank) {
      progress('detect', 0.1); const t = now(); const D = detectQuads(A, work, opts); tDet = now() - t;
      let sel = selectDocs(D.cands, work.cols, work.rows, opts.maxDocs || 8);
      sel = sel.flatMap((c) => { const parts = splitSeams(A, wg, c, 0); return parts.length > 1 ? parts.map((p) => { const [L2, S2] = edgesLS(p.quad); return Object.assign({}, p, { aspect: L2 / S2 }); }) : [c]; });
      quads = sel.map((c) => ({ q: c.quad.map((p) => [p[0] / s, p[1] / s]), c }));
      if (sel.some((c) => c.split)) warnings.push('split-touching-documents: a blob of touching cards was separated along a straight seam');
      res.debugCands = opts.debug ? D.all.map((c) => ({ raw: c.raw.map((p) => [p[0] / s, p[1] / s]), quad: c.quad.map((p) => [p[0] / s, p[1] / s]), edge: c.edge, contrast: c.contrast, rect: c.rect, src: c.src })) : undefined;
    }
    let mmPerPx = 0;
    if (opts.pagePhysicalMm) { let pw = opts.pagePhysicalMm.w, ph = opts.pagePhysicalMm.h; if ((pw > ph) !== (W0 > H0)) [pw, ph] = [ph, pw]; mmPerPx = (pw / W0 + ph / H0) / 2; }
    const ctxBase = { ocr: !!opts.ocr, mmPerPx, ocrOpts: opts.ocrOpts, dbg: !!opts.debug };
    if (!quads.length) {
      if (blank) warnings.push('blank-page');
      else if (!opts.fullPage) warnings.push('no-document-found: the whole page is returned as one document (fullPage fallback)');
      if (!blank || opts.fullPage) {
        let q = [[0, 0], [W0, 0], [W0, H0], [0, H0]]; const tb = opts.trimMargins ? trimBox(A, src) : null;
        if (tb) q = [[tb[0], tb[1]], [tb[2], tb[1]], [tb[2], tb[3]], [tb[0], tb[3]]];
        quads = [{ q, c: { rect: 1, edge: null }, full: true }];
      }
    }
    const docs = [], tr = [];
    for (let i = 0; i < quads.length; i++) {
      progress('doc', (i + 0.2) / Math.max(1, quads.length));
      try { const d = await processDoc(A, src, quads[i].q, Object.assign({}, ctxBase, { rect: quads[i].c.rect, edge: quads[i].c.edge, fullPage: !!quads[i].full }), i); docs.push(d); tr.push(d.canvas); }
      catch (e) { warnings.push(`doc ${i} failed: ${e.message || e}`); }
    }
    if (docs.some((d) => d.warnings.includes('orientation-undecided'))) warnings.push('orientation-undecided for one or more documents');
    return { value: { page, docs, warnings, timing: { totalMs: Math.round(now() - T0), detectMs: Math.round(tDet) }, debugCands: res.debugCands }, transfer: tr };
  } finally { A.free(); }
}

/* ---------------------------------------------------------------- tools for the editor: detectQuad / refineQuad / warp / enhance / quality */
async function hDetectQuad({ bitmap }) {
  const A = new Arena();
  try {
    const src = A.add(bmpToMat(bitmap, 0)); bitmap.close && bitmap.close(); const s = Math.min(1, 1400 / Math.max(src.cols, src.rows)), work = A.mat();
    if (s < 1) cv.resize(src, work, new cv.Size(Math.round(src.cols * s), Math.round(src.rows * s)), 0, 0, cv.INTER_AREA); else src.copyTo(work);
    const D = detectQuads(A, work, {}), list = selectDocs(D.cands, work.cols, work.rows, 1);
    if (!list.length) return { value: null };
    const c = list[0]; return { value: { quad: c.quad.map((p) => [p[0] / s, p[1] / s]), edgeSupport: +c.edge.toFixed(3), rectangularity: +c.rect.toFixed(3), aspect: +c.aspect.toFixed(3) } };
  } finally { A.free(); }
}
async function hRefineQuad({ bitmap, quad }) {
  const A = new Arena();
  try {
    const src = A.add(bmpToMat(bitmap, 0)); bitmap.close && bitmap.close(); const s = Math.min(1, 2000 / Math.max(src.cols, src.rows)), work = A.mat();
    if (s < 1) cv.resize(src, work, new cv.Size(Math.round(src.cols * s), Math.round(src.rows * s)), 0, 0, cv.INTER_AREA); else src.copyTo(work);
    const g = A.mat(); cv.cvtColor(work, g, cv.COLOR_RGBA2GRAY); const gb = A.mat(); cv.GaussianBlur(g, gb, new cv.Size(5, 5), 1.2);
    const gx = A.mat(), gy = A.mat(); cv.Sobel(gb, gx, cv.CV_32F, 1, 0, 3); cv.Sobel(gb, gy, cv.CV_32F, 0, 1, 3);
    const rgb = A.mat(); cv.cvtColor(work, rgb, cv.COLOR_RGBA2RGB); const bd = bgDistance(A, rgb, work.cols, work.rows), gdx = A.mat(), gdy = A.mat(); cv.Sobel(bd.d8b, gdx, cv.CV_32F, 1, 0, 3); cv.Sobel(bd.d8b, gdy, cv.CV_32F, 0, 1, 3);
    const G = { gx: gx.data32F, gy: gy.data32F, gx2: gdx.data32F, gy2: gdy.data32F, W: work.cols, H: work.rows, dbg: [] };
    const q0 = quad.map((p) => [p[0] * s, p[1] * s]), q1 = refineWork(q0, G, 2);
    return { value: { quad: q1.map((p) => [+(p[0] / s).toFixed(2), +(p[1] / s).toFixed(2)]), edgeSupport: +edgeSupport(q1, G).toFixed(3), edgeSupportBefore: +edgeSupport(q0, G).toFixed(3), dbg: G.dbg, hist: G.dbgHist, prof: G.dbgProf, top: (G.dbgTop||[]).filter(x=>x[0]===3), scale: s } };
  } finally { A.free(); }
}
async function hWarp({ bitmap, quad, outSize }) {
  const A = new Arena();
  try {
    const src = A.add(bmpToMat(bitmap, 0)); bitmap.close && bitmap.close(); const out = warpQuad(A, src, quad, outSize);
    const bm = matToBitmap(A, out); return { value: { bitmap: bm, w: out.cols, h: out.rows }, transfer: [bm] };
  } finally { A.free(); }
}
function levels(A, g, lo, hi) {                          // linear stretch lo..hi -> 0..255 (gray 8U)
  const o = A.mat(); const sc = 255 / Math.max(1, hi - lo); g.convertTo(o, cv.CV_8U, sc, -lo * sc); return o;
}
function enhanceMat(A, srcRGBA, mode) {
  const applied = []; let out;
  const rgb = () => { const o = A.mat(); cv.cvtColor(srcRGBA, o, cv.COLOR_RGBA2RGB); return o; };
  const gray = () => { const o = A.mat(); cv.cvtColor(srcRGBA, o, cv.COLOR_RGBA2GRAY); return o; };
  const modeIn = mode;
  const doDeshadow = (m) => {                           // illumination flattening on L (Lab) keeps chroma
    const c = rgb(), lab = A.mat(); cv.cvtColor(c, lab, cv.COLOR_RGB2Lab); const ch = new cv.MatVector(); cv.split(lab, ch); const L = ch.get(0);
    const ff = flatField(A, L).out; ch.set(0, ff); cv.merge(ch, lab); const o = A.mat(); cv.cvtColor(lab, o, cv.COLOR_Lab2RGB); for (let i = 0; i < 3; i++) ch.get(i).delete(); ch.delete(); L.delete();
    const r = A.mat(); cv.cvtColor(o, r, cv.COLOR_RGB2RGBA); return r;
  };
  const doSharpen = (m) => { const c = rgb(), bl = A.mat(); cv.GaussianBlur(c, bl, new cv.Size(0, 0), 1.3); const o = A.mat(); cv.addWeighted(c, 1.7, bl, -0.7, 0, o); const r = A.mat(); cv.cvtColor(o, r, cv.COLOR_RGB2RGBA); return r; };
  if (mode === 'auto') {
    const g = gray(), ff = flatField(A, g); const [p2, p98] = percentiles(g, [0.02, 0.98]);
    const lap = A.mat(); cv.Laplacian(resizeTo(A, g, 1000).mat, lap, cv.CV_64F); const mn = A.mat(), sd = A.mat(); cv.meanStdDev(lap, mn, sd); const lv = sd.data64F[0] ** 2;
    let cur = srcRGBA;
    if (ff.nonuni > 0.06) { cur = doDeshadow(cur); applied.push(`deshadow (illumination nonuniformity ${(ff.nonuni * 100).toFixed(1)}%)`); }
    if (p98 - p2 < 150) { const c = A.mat(); cv.cvtColor(cur, c, cv.COLOR_RGBA2RGB); const o = A.mat(); const sc = 235 / Math.max(40, p98 - p2); c.convertTo(o, -1, sc, -p2 * sc + 10); const r = A.mat(); cv.cvtColor(o, r, cv.COLOR_RGB2RGBA); cur = r; applied.push(`contrast stretch (p2..p98 = ${p2}..${p98})`); }
    if (lv < 120) { const save = srcRGBA; cur = (function (x) { const c = A.mat(); cv.cvtColor(x, c, cv.COLOR_RGBA2RGB); const bl = A.mat(); cv.GaussianBlur(c, bl, new cv.Size(0, 0), 1.3); const o = A.mat(); cv.addWeighted(c, 1.5, bl, -0.5, 0, o); const r = A.mat(); cv.cvtColor(o, r, cv.COLOR_RGB2RGBA); return r; })(cur); applied.push(`mild sharpen (laplacian variance ${lv.toFixed(0)})`); }
    if (!applied.length) applied.push('no correction needed (kept original)');
    return { mat: cur, applied };
  }
  switch (mode) {
    case 'original': out = A.mat(); srcRGBA.copyTo(out); break;
    case 'gray': out = gray(); applied.push('grayscale'); break;
    case 'deshadow': out = doDeshadow(); applied.push('illumination flattening (large-kernel background division on L)'); break;
    case 'sharpen': out = doSharpen(); applied.push('unsharp mask sigma 1.3 amount 0.7'); break;
    case 'denoise': { const c = rgb(), o = A.mat(); cv.bilateralFilter(c, o, 7, 32, 32); out = A.mat(); cv.cvtColor(o, out, cv.COLOR_RGB2RGBA); applied.push('bilateral filter d7 s32'); break; }
    case 'scanner': { const g = gray(), ff = flatField(A, g).out; const [lo, hi] = percentiles(ff, [0.01, 0.6]); const sc = levels(A, ff, Math.min(lo + 20, 120), Math.max(hi, 200)); applied.push('flat-field gray', 'levels: black point p1+20, paper -> white'); out = sc; break; }
    case 'bw': { const g = gray(), ff = flatField(A, g).out, b = A.mat(); const bs = odd(Math.max(15, Math.min(101, Math.min(g.cols, g.rows) / 25))); cv.adaptiveThreshold(ff, b, 255, cv.ADAPTIVE_THRESH_GAUSSIAN_C, cv.THRESH_BINARY, bs, 12); out = b; applied.push(`flat-field + adaptive threshold (block ${bs}, C 12)`); break; }
    default: throw new Error('unknown enhance mode ' + mode);
  }
  return { mat: out, applied };
}
async function hEnhance({ bitmap, mode }) {
  const A = new Arena();
  try {
    const src = A.add(bmpToMat(bitmap, 0)); bitmap.close && bitmap.close(); const r = enhanceMat(A, src, mode || 'auto'); const bm = matToBitmap(A, r.mat);
    return { value: { bitmap: bm, applied: r.applied, mode }, transfer: [bm] };
  } finally { A.free(); }
}
const QTH = { dpiGood: 300, dpiOk: 200, dpiLow: 150, refDpi: 200, refLongPx: 1200, reblurRatio: 5.0, minLapVar: 15, reblurSigma: 1.5 };
/* Blur = re-blur ratio (Crete et al. 2007 idea): variance of the Laplacian of the image divided by that of a re-blurred copy.  A sharp image loses most of its high
 * frequencies when blurred again (ratio >> 1), an already blurred one barely changes (ratio ~ 1) - largely independent of content. Measured at a print-relevant scale
 * (200 dpi when the physical size is known, else 1200 px long side), never upscaled. */
async function hQuality({ bitmap, sizeMm }) {
  const A = new Arena();
  try {
    const src = A.add(bmpToMat(bitmap, 0)); bitmap.close && bitmap.close(); const g = grayOf(A, src);
    const lapVar = (m) => { const l = A.mat(); cv.Laplacian(m, l, cv.CV_64F, 3); const mn = A.mat(), sd = A.mat(); cv.meanStdDev(l, mn, sd); return sd.data64F[0] ** 2; };
    let dpiEff = null, ref;
    if (sizeMm && sizeMm.w > 0 && sizeMm.h > 0) { dpiEff = Math.min(src.cols / (sizeMm.w / 25.4), src.rows / (sizeMm.h / 25.4)); const f = Math.min(1, QTH.refDpi / dpiEff); ref = f < 1 ? resizeTo(A, g, Math.round(Math.max(g.cols, g.rows) * f)).mat : g; }
    else ref = resizeTo(A, g, QTH.refLongPx).mat;
    const v0 = lapVar(ref), rb = A.mat(); cv.GaussianBlur(ref, rb, new cv.Size(0, 0), QTH.reblurSigma); const v1 = lapVar(rb), ratio = v0 / Math.max(v1, 1e-6);
    const r = { px: { w: src.cols, h: src.rows }, blur: { laplacianVar: +v0.toFixed(1), reblurRatio: +ratio.toFixed(2), refPx: { w: ref.cols, h: ref.rows }, blurry: ratio < QTH.reblurRatio || v0 < QTH.minLapVar }, warnings: [] };
    if (dpiEff !== null) {
      const dx = src.cols / (sizeMm.w / 25.4), dy = src.rows / (sizeMm.h / 25.4);
      r.sizeMm = sizeMm; r.dpi = { x: +dx.toFixed(0), y: +dy.toFixed(0), effective: +dpiEff.toFixed(0) };
      r.level = dpiEff >= QTH.dpiGood ? 'good' : dpiEff >= QTH.dpiOk ? 'ok' : dpiEff >= QTH.dpiLow ? 'low' : 'very-low'; r.lowRes = dpiEff < QTH.dpiOk;
      if (dpiEff < QTH.dpiLow) r.warnings.push(`very low resolution: ${dpiEff.toFixed(0)} dpi effective at ${sizeMm.w}x${sizeMm.h} mm`); else if (dpiEff < QTH.dpiOk) r.warnings.push(`low resolution: ${dpiEff.toFixed(0)} dpi effective (>= ${QTH.dpiOk} recommended, ${QTH.dpiGood} ideal)`);
    }
    if (r.blur.blurry) r.warnings.push(`blurry: re-blur ratio ${ratio.toFixed(2)} < ${QTH.reblurRatio} (sharp images are well above)`);
    r.thresholds = QTH; return { value: r };
  } finally { A.free(); }
}

/* ---------------------------------------------------------------- dispatcher */
const handlers = { init: hInit, initOcr: hInitOcr, analyze: hAnalyze, detectQuad: hDetectQuad, refineQuad: hRefineQuad, warp: hWarp, enhance: hEnhance, quality: hQuality };
S.onmessage = async (e) => {
  const { id, cmd, args } = e.data; curId = id;
  try {
    if (cmd !== 'init' && !cvReady) throw new Error('vision worker not initialised');
    const r = await handlers[cmd](args || {});
    post({ id, ok: true, result: r.value }, r.transfer || []);
  } catch (err) { post({ id, err: String((err && (err.stack || err.message)) || err) }); }
};
