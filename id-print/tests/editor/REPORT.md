# Editor tests (src/js/09-editor.js)
Run: `python3 tests/editor/make_sample.py tests/editor/out && IDP_OUT=<dir> python3 build.py app && NODE_PATH=$(npm root -g) xvfb-run -a node tests/editor/run.js` (Chromium headless, file://, offline, synthetic card only).
Result of the last run: 14/14 checks passed (Vision module was not present yet, so the pure-JS enhancement path was tested).
- processBlob(quad) on an 18°-tilted 856×540 synthetic card in a 1600×1200 photo → 856×540 px (exact), ~50–80 ms; no background pixels at output corners.
- All 7 enhance modes (original, auto, gray, bw, scanner, deshadow, lighting + sharpen/denoise) run on the full-res crop in 56–126 ms each.
- UI: dragging the 4 corner handles by mouse onto the true corners → output 870×554 (expected 856×540, +1.6 % from pointer rounding); applied image 870×554.
- Apply keeps `origImg`=pristine key; undo (Hist) restores the previous image; "Reset to original" returns original key; two successive edits both start from the pristine source (no compounding); Esc cancels without change; Before/After/Split previews differ.
- Fits 1366×768 (RTL/light, EN/dark) and 1280×720 with no clipping; no page errors.
Not tested: Vision.detectQuad/Vision.enhance integration (module absent), touch hardware (pointer events only), TIFF/huge-image memory.
