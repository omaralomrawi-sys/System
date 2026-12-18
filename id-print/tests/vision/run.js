#!/usr/bin/env node
/* Vision test runner.  Builds dist/harness.html (python3 build.py harness), generates synthetic samples if missing, then runs every scene through
 * Vision.analyzePage in headless chromium over file:// (standalone harness, assets embedded) AND http:// (dist/web + python http.server).
 *   NODE_PATH=$(npm root -g) node tests/vision/run.js [--mode=file|http|both] [--scenes=s01,s05] [--ocr=both|on|off] [--keep-crops]
 * Exit code 1 if any assertion fails.  Nothing is fudged: failures are printed and listed in out/results.json.
 */
const { chromium } = require('playwright');
const fs = require('fs'), path = require('path'), cp = require('child_process'), http = require('http');
const ROOT = path.resolve(__dirname, '..', '..'), SAMPLES = path.join(__dirname, 'samples'), OUT = path.join(__dirname, 'out');
const arg = (k, d) => { const a = process.argv.find((x) => x.startsWith('--' + k + '=')); return a ? a.split('=')[1] : d; };
const MODE = arg('mode', 'both'), SCENES = arg('scenes', ''), OCRM = arg('ocr', 'both');
const THR = { iou: 0.9, cornerFrac: 0.12 };

function sh(cmd, args, o) { const r = cp.spawnSync(cmd, args, Object.assign({ cwd: ROOT, stdio: 'inherit' }, o)); if (r.status) throw new Error(cmd + ' failed'); }
/* ---- polygon IoU (convex clip) ---- */
const area = (p) => { let s = 0; for (let i = 0; i < p.length; i++) { const a = p[i], b = p[(i + 1) % p.length]; s += a[0] * b[1] - b[0] * a[1]; } return s / 2; };
function clip(subject, clipP) {
  const cw = area(clipP) > 0; let out = subject;
  for (let i = 0; i < clipP.length && out.length; i++) {
    const a = clipP[i], b = clipP[(i + 1) % clipP.length], inp = out; out = [];
    const side = (p) => { const z = (b[0] - a[0]) * (p[1] - a[1]) - (b[1] - a[1]) * (p[0] - a[0]); return cw ? z >= 0 : z <= 0; };
    const inter = (p, q) => { const d = (p[0] - q[0]) * (a[1] - b[1]) - (p[1] - q[1]) * (a[0] - b[0]); const t = ((p[0] - a[0]) * (a[1] - b[1]) - (p[1] - a[1]) * (a[0] - b[0])) / d; return [p[0] + t * (q[0] - p[0]), p[1] + t * (q[1] - p[1])]; };
    for (let j = 0; j < inp.length; j++) { const p = inp[j], q = inp[(j + 1) % inp.length], ip = side(p), iq = side(q); if (ip && iq) out.push(q); else if (ip) out.push(inter(p, q)); else if (iq) { out.push(inter(p, q)); out.push(q); } }
  }
  return out;
}
const iou = (a, b) => { const c = clip(a, b), i = c.length > 2 ? Math.abs(area(c)) : 0, u = Math.abs(area(a)) + Math.abs(area(b)) - i; return u > 0 ? i / u : 0; };
const dist = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);

function startServer(dir) {
  return new Promise((res) => {
    const types = { '.html': 'text/html', '.js': 'text/javascript', '.xml': 'text/xml', '.gz': 'application/gzip' };
    const s = http.createServer((req, rsp) => { const p = path.join(dir, decodeURIComponent(req.url.split('?')[0])); fs.readFile(p, (e, d) => { if (e) { rsp.writeHead(404); rsp.end(); } else { rsp.writeHead(200, { 'content-type': types[path.extname(p)] || 'application/octet-stream' }); rsp.end(d); } }); });
    s.listen(0, '127.0.0.1', () => res(s));
  });
}

/* ---- in-page helpers (evaluated in the harness page) ---- */
const PAGE_ANALYZE = async ({ b64, opts }) => {
  const bin = Uint8Array.from(atob(b64), (c) => c.charCodeAt(0)), bmp = await createImageBitmap(new Blob([bin]));
  const r = await Vision.analyzePage(bmp, opts);
  const docs = [];
  for (const d of r.docs) {
    const c = new OffscreenCanvas(Math.min(600, d.canvas.width), Math.round(d.canvas.height * Math.min(1, 600 / d.canvas.width))); c.getContext('2d').drawImage(d.canvas, 0, 0, c.width, c.height);
    const png = new Uint8Array(await (await c.convertToBlob({ type: 'image/png' })).arrayBuffer()); let s = ''; for (let i = 0; i < png.length; i += 8192) s += String.fromCharCode.apply(null, png.subarray(i, i + 8192));
    const o = Object.assign({}, d); delete o.canvas; o.thumbB64 = btoa(s); docs.push(o);
  }
  return Object.assign({}, r, { docs });
};

async function runMode(mode, url, gt, names) {
  const browser = await chromium.launch({ args: ['--no-sandbox'] }), page = await browser.newPage();
  const logs = []; page.on('console', (m) => logs.push(m.text())); page.on('pageerror', (e) => logs.push('PAGEERROR ' + e.message));
  const t0 = Date.now(); await page.goto(url); await page.waitForFunction(() => typeof Vision !== 'undefined');
  const results = [], fails = [];
  const initInfo = await page.evaluate(async () => { const t = performance.now(); const i = await Vision.init(); return { ms: Math.round(performance.now() - t), info: i }; });
  console.log(`\n=== ${mode}: Vision.init ${initInfo.ms} ms (opencv eval+runtime ${initInfo.info.ms} ms)`);
  const passes = OCRM === 'both' ? [true, false] : [OCRM === 'on'];
  for (const ocr of passes) {
    for (const name of names) {
      const g = gt[name]; const b64 = fs.readFileSync(path.join(SAMPLES, g.file)).toString('base64');
      let r; const ts = Date.now();
      try { r = await page.evaluate(PAGE_ANALYZE, { b64, opts: { ocr, maxDocs: 8, pagePhysicalMm: g.pageMm || null } }); } catch (e) { fails.push(`${mode}/${name}/ocr=${ocr}: EXCEPTION ${String(e.message).slice(0, 300)}`); console.log(name, 'EXCEPTION', e.message.slice(0, 300)); continue; }
      const wall = Date.now() - ts;
      // match detections to GT (greedy by IoU)
      const used = new Set(), rows = [];
      const dets = r.docs.map((d) => ({ d, best: -1, iou: 0 }));
      const pairs = []; g.docs.forEach((gd, gi) => dets.forEach((dd, di) => pairs.push({ gi, di, v: iou(gd.quad, dd.d.quad) }))); pairs.sort((a, b) => b.v - a.v);
      const gMatch = {}, dMatch = {}; for (const p of pairs) { if (p.v < 0.3 || gMatch[p.gi] !== undefined || dMatch[p.di] !== undefined) continue; gMatch[p.gi] = p; dMatch[p.di] = p; }
      const tag = `${mode}/${name}/ocr=${ocr ? 'on' : 'off'}`;
      if (g.blank) { if (!r.page.blank) fails.push(`${tag}: blank page not detected (blankScore ${r.page.blankScore})`); if (r.docs.length) fails.push(`${tag}: blank page returned ${r.docs.length} doc(s)`); }
      else {
        if (r.docs.length !== g.docs.length) fails.push(`${tag}: expected ${g.docs.length} docs, found ${r.docs.length}`);
        g.docs.forEach((gd, gi) => {
          const m = gMatch[gi]; const row = { gi, type: gd.type, side: gd.side };
          if (!m) { fails.push(`${tag}: GT doc ${gi} (${gd.type}) not found`); rows.push(Object.assign(row, { missing: true })); return; }
          const d = dets[m.di].d, q = d.quad, gq = gd.quad, ss = Math.min(dist(gq[0], gq[1]), dist(gq[1], gq[2]));
          const cd = [0, 1, 2, 3].map((s) => [0, 1, 2, 3].reduce((a, i) => a + dist(q[i], gq[(i + s) % 4]), 0) / 4), c0 = cd[0], cbest = Math.min(...cd);
          const orientOk = c0 <= cbest + 1e-6 && c0 < THR.cornerFrac * ss;
          Object.assign(row, { iou: m.v, orientOk, cornerErrPx: +c0.toFixed(1), rot: d.rotation, oDecided: d.orientation.decided, top: d.classification.top[0], decided: d.classification.decided, reason: d.classification.reason, ms: d.ms, face: d.features.hasFace, mrz: d.features.mrz.present, ocrConf: d.features.ocr && d.features.ocr.meanConf, edge: d.edgeSupport, thumb: d.thumbB64, top3: d.classification.top.map((t) => t.typeId + (t.side ? ':' + t.side : '') + '=' + t.score).join(' | ') });
          row.aspectErr = gd.aspectLS ? Math.abs(Math.max(d.sizePx.w, d.sizePx.h) / Math.min(d.sizePx.w, d.sizePx.h) / gd.aspectLS - 1) : null; rows.push(row);
          if (row.aspectErr !== null && row.aspectErr > 0.05) fails.push(`${tag}: doc ${gi} crop aspect off by ${(row.aspectErr * 100).toFixed(1)}% (got ${(Math.max(d.sizePx.w, d.sizePx.h) / Math.min(d.sizePx.w, d.sizePx.h)).toFixed(3)}, true ${gd.aspectLS.toFixed(3)})`);
          if (g.fullPage && !d.fullPage) fails.push(`${tag}: expected fullPage fallback`);
          if (m.v < (g.fullPage ? 0.7 : THR.iou)) fails.push(`${tag}: doc ${gi} IoU ${m.v.toFixed(3)} < ${g.fullPage ? 0.7 : THR.iou}`);
          if (ocr && !orientOk) fails.push(`${tag}: doc ${gi} orientation wrong (corner err ${c0.toFixed(0)}px vs best-shift ${cbest.toFixed(0)}px)`);
          if (ocr) {
            const t1 = d.classification.top[0];
            if (gd.decidable) { if (!d.classification.decided || t1.typeId !== gd.type) fails.push(`${tag}: doc ${gi} expected decided ${gd.type}, got ${d.classification.decided ? 'decided ' : 'undecided '}${t1.typeId} (${d.classification.reason})`); else if (gd.side && t1.side && t1.side !== gd.side) fails.push(`${tag}: doc ${gi} side ${t1.side} != ${gd.side}`); }
            else if (d.classification.decided && t1.typeId !== gd.type) fails.push(`${tag}: doc ${gi} confidently WRONG type ${t1.typeId} (expected ${gd.type} or undecided)`);
          } else if (d.classification.decided && d.classification.top[0].typeId !== gd.type) fails.push(`${tag}: doc ${gi} (no OCR) confidently WRONG type ${d.classification.top[0].typeId}`);
        });
      }
      results.push({ mode, scene: name, ocr, wallMs: wall, timing: r.timing, page: r.page, warnings: r.warnings, rows, nDocs: r.docs.length, nGt: g.docs.length, extra: r.docs.filter((_, i) => dMatch[i] === undefined).map((d) => ({ quad: d.quad, aspect: d.aspect })) });
      if (process.argv.includes('--keep-crops')) { fs.mkdirSync(OUT, { recursive: true }); r.docs.forEach((d, i) => fs.writeFileSync(path.join(OUT, `${mode}_${name}_ocr${ocr ? 1 : 0}_${i}.png`), Buffer.from(d.thumbB64, 'base64'))); }
      const fmt = rows.map((x) => x.missing ? 'MISSING' : `iou ${x.iou.toFixed(3)} asp${x.aspectErr === null ? '-' : (x.aspectErr * 100).toFixed(1) + '%'} ${x.orientOk ? 'orient-OK' : 'orient-BAD'} rot${x.rot}${x.oDecided ? '' : '?'} ${x.top.typeId}${x.top.side ? ':' + x.top.side : ''} ${x.decided ? 'DECIDED' : 'undecided'} s=${x.top.score}`).join('\n      ');
      console.log(`${name.padEnd(28)} ocr=${ocr ? 'on ' : 'off'} docs ${r.docs.length}/${g.docs.length} ${r.page.blank ? 'BLANK ' : ''}${wall} ms (detect ${r.timing.detectMs}, total ${r.timing.totalMs}${ocr ? ', ocrInit ' + r.timing.ocrInitMs : ''})\n      ${fmt}`);
      if (r.warnings.length) console.log('      warnings:', r.warnings.join(' ; '));
    }
  }
  // ---- API tests: quality, enhance, dhash, refineQuad, warp, detectQuad
  const api = await page.evaluate(async ({ s01, s04, s16, s03, gt }) => {
    const load = async (b64) => createImageBitmap(new Blob([Uint8Array.from(atob(b64), (c) => c.charCodeAt(0))]));
    const out = {};
    const sharp = await load(s01), blurry = await load(s16);
    out.qualitySharp = await Vision.quality(sharp, { w: 210, h: 297 }); out.qualityBlurry = await Vision.quality(blurry, { w: 210, h: 297 });
    // graded blur sweep on one card crop (300 dpi card size)
    const crop0 = (await Vision.analyzePage(sharp, { ocr: false })).docs[0].canvas; out.blurSweep = [];
    for (const sg of [0, 0.7, 1.2, 2, 3, 4.5]) { const c = new OffscreenCanvas(crop0.width, crop0.height), x = c.getContext('2d'); x.filter = sg ? `blur(${sg}px)` : 'none'; x.drawImage(crop0, 0, 0); const q = await Vision.quality(await createImageBitmap(c), { w: 85.6, h: 54 }); out.blurSweep.push({ sigma: sg, ratio: q.blur.reblurRatio, lapVar: q.blur.laplacianVar, blurry: q.blur.blurry }); }
    // crops of the same card for dhash
    const a = await Vision.analyzePage(sharp, { ocr: false }), b = await Vision.analyzePage(await load(s04), { ocr: false }), c = await Vision.analyzePage(await load(s03), { ocr: false });
    out.dhash = { differentCardDist: Vision.hamming(a.docs[0].dhash, b.docs[0].dhash), sameArtworkDist: Vision.hamming(a.docs[0].dhash, c.docs[0].dhash), natVsResDist: c.docs.length > 2 ? Vision.hamming(a.docs[0].dhash, c.docs[2].dhash) : null, selfDist: Vision.hamming(a.docs[0].dhash, Vision.dhash(a.docs[0].canvas)) };
    out.enh = {};
    for (const m of ['auto', 'scanner', 'bw', 'gray', 'deshadow', 'denoise', 'sharpen', 'original']) {
      const t = performance.now(), r = await Vision.enhanceEx(a.docs[0].canvas, m);
      const cv2 = new OffscreenCanvas(r.bitmap.width, r.bitmap.height), x = cv2.getContext('2d'); x.drawImage(r.bitmap, 0, 0); const d = x.getImageData(0, 0, cv2.width, cv2.height).data; let s = 0, n = 0, sat = 0; for (let i = 0; i < d.length; i += 40) { s += d[i]; sat += Math.abs(d[i] - d[i + 2]); n++; }
      out.enh[m] = { ms: Math.round(performance.now() - t), w: r.bitmap.width, h: r.bitmap.height, mean: +(s / n).toFixed(1), chroma: +(sat / n).toFixed(1), applied: r.applied };
    }
    // refineQuad: perturb the GT quad by up to 9 px and refine
    const g1 = gt.s01_card_centered_a4.docs[0].quad, pert = g1.map((p, i) => [p[0] + [8, -7, 6, -9][i], p[1] + [-6, 9, -8, 7][i]]);
    out.refine = await Vision.refineQuad(sharp, pert); out.refine.gt = g1; out.refine.pert = pert;
    out.det = await Vision.detectQuad(await load(s04));
    const w = await Vision.warp(sharp, g1); out.warp = { w: w.width, h: w.height };
    return out;
  }, { s01: fs.readFileSync(path.join(SAMPLES, 's01_card_centered_a4.jpg')).toString('base64'), s04: fs.readFileSync(path.join(SAMPLES, 's04_card_tilted20.jpg')).toString('base64'), s16: fs.readFileSync(path.join(SAMPLES, 's16_blurry_lowres.jpg')).toString('base64'), s03: fs.readFileSync(path.join(SAMPLES, 's03_four_cards.jpg')).toString('base64'), gt });
  const rIoU = (q) => iou(q, api.refine.gt);
  api.refine.iouBefore = rIoU(api.refine.pert); api.refine.iouAfter = rIoU(api.refine.quad);
  api.det.iouVsGt = api.det ? iou(api.det.quad, gt.s04_card_tilted20.docs[0].quad) : 0;
  console.log('\n--- API checks (' + mode + ')'); console.log(JSON.stringify(api, null, 1).slice(0, 3500));
  if (!(api.qualityBlurry.blur.blurry && !api.qualitySharp.blur.blurry)) fails.push(`${mode}: blur detector did not separate sharp (${api.qualitySharp.blur.reblurRatio}) from blurred (${api.qualityBlurry.blur.reblurRatio})`);
  { const sw = api.blurSweep; if (sw[0].blurry || sw[1].blurry || sw[2].blurry || !sw[3].blurry || !sw[5].blurry || !sw.every((v, i) => i === 0 || v.ratio <= sw[i - 1].ratio + 1e-6)) fails.push(`${mode}: blur sweep not monotonic/consistent: ` + JSON.stringify(sw)); }
  if (!api.qualityBlurry.lowRes && api.qualityBlurry.dpi && api.qualityBlurry.dpi.effective >= 200) fails.push(`${mode}: low-res not flagged`);
  if (api.refine.iouAfter < api.refine.iouBefore || api.refine.iouAfter < 0.97) fails.push(`${mode}: refineQuad IoU ${api.refine.iouBefore.toFixed(3)} -> ${api.refine.iouAfter.toFixed(3)}`);
  if (!api.det || api.det.iouVsGt < 0.9) fails.push(`${mode}: detectQuad IoU ${api.det && api.det.iouVsGt}`);
  if (api.dhash.sameArtworkDist > 12 || api.dhash.selfDist > 2) fails.push(`${mode}: dhash same-card distance ${api.dhash.sameArtworkDist}/${api.dhash.selfDist}`);
  if (logs.some((l) => /PAGEERROR/.test(l))) fails.push(`${mode}: page errors: ${logs.filter((l) => /PAGEERROR/.test(l)).join(' / ').slice(0, 300)}`);
  await browser.close();
  return { mode, init: initInfo, results, api, fails, logs: logs.filter((l) => !/^\[/.test(l)).slice(0, 30) };
}

(async () => {
  if (!fs.existsSync(path.join(SAMPLES, 'gt.json'))) sh('python3', [path.join(__dirname, 'make_samples.py')]);
  sh('python3', ['build.py', 'harness']);
  // http tree: dist/web/harness.html + vendor/ (files incl. vision-worker.js)
  const V = path.join(ROOT, 'dist', 'web', 'vendor'); fs.mkdirSync(V, { recursive: true });
  for (const f of ['opencv.js', 'tesseract.min.js', 'tesseract-worker.min.js', 'tesseract-core-lstm.wasm.js', 'haarcascade_frontalface_default.xml']) fs.copyFileSync(path.join(ROOT, 'vendor', f), path.join(V, f));
  fs.mkdirSync(path.join(V, 'tessdata'), { recursive: true }); for (const f of ['ara', 'eng']) fs.copyFileSync(path.join(ROOT, 'vendor', 'tessdata', f + '.traineddata.gz'), path.join(V, 'tessdata', f + '.traineddata.gz'));
  fs.copyFileSync(path.join(ROOT, 'src/js/vision/worker.js'), path.join(V, 'vision-worker.js'));
  const gt = JSON.parse(fs.readFileSync(path.join(SAMPLES, 'gt.json'))); let names = Object.keys(gt); if (SCENES) names = names.filter((n) => SCENES.split(',').some((p) => n.startsWith(p)));
  fs.mkdirSync(OUT, { recursive: true });
  const all = [], fails = [];
  if (MODE === 'file' || MODE === 'both') { const r = await runMode('file', 'file://' + path.join(ROOT, 'dist', 'harness.html'), gt, names); all.push(r); fails.push(...r.fails); }
  if (MODE === 'http' || MODE === 'both') { const srv = await startServer(path.join(ROOT, 'dist', 'web')); const r = await runMode('http', `http://127.0.0.1:${srv.address().port}/harness.html`, gt, names); all.push(r); fails.push(...r.fails); srv.close(); }
  fs.writeFileSync(path.join(OUT, 'results.json'), JSON.stringify(all.map((a) => ({ mode: a.mode, init: a.init, api: a.api, results: a.results.map((x) => Object.assign({}, x, { rows: x.rows.map((y) => { const z = Object.assign({}, y); delete z.thumb; return z; }) })) })), null, 1));
  console.log('\n===== SUMMARY =====');
  console.log(fails.length ? fails.map((f) => 'FAIL ' + f).join('\n') : 'ALL ASSERTIONS PASSED');
  console.log(`${fails.length} failure(s)`);
  process.exit(fails.length ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(2); });
