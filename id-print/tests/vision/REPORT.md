# Vision module test report

Run: `NODE_PATH=$(npm root -g) node tests/vision/run.js` (headless chromium; file:// standalone `dist/harness.html` and http `dist/web/harness.html`).
Samples: 21 synthetic scenes from `make_samples.py` (invented text/faces/MRZ only). Result of the last run: **0 failures in both modes**.
Caveat: keywords in the synthetic cards come from the same rules table, so keyword/type results are partly circular. They show the pipeline works, not real-card accuracy.

## Geometry (68 documents, identical in file:// and http)
- Document count correct in all 21 scenes (blank page: 0 docs, `blank:true`; scanned letter without a border: fullPage fallback).
- Crop IoU vs ground truth: min 0.961, mean 0.988 (assert >= 0.90).
- Crop aspect error <= 4.4% (worst: strong perspective A4 4.1%, perspective bank/licence 4.4%; assert <= 5%).
- Hard cases passing: 8 cards on one page, 12px-gap adjacent cards, touching cards (seam split), near-white card on white page, 20/45 degree tilt, perspective on dark desk with shadow, 90 degree rotated card on green table.
- `refineQuad` on a quad perturbed by about 9px: IoU 0.981 -> 0.994. `detectQuad` on the 20 degree scene: IoU 0.961. `dhash`: same artwork different scene 3 bits, different cards 14-18 bits, self 0.

## Orientation
- With OCR: 34/34 upright (includes 180 degree and 90 degree scenes).
- Without OCR: orientation is only decided from MRZ position or a validated face. Otherwise `orientation.decided=false`, the canonical orientation is kept and a warning is raised. The 180 degree card without OCR is therefore NOT corrected (correctly flagged as undecided).

## Classification (with OCR)
29 of 34 docs decided, all correct. The 5 undecided are legitimate: open passport and passport data page (passport_e vs passport_old have identical evidence by design), A4 on desk without known physical size (A4/A5/A6 share aspect), personal photo (evidence 2.9 < 3.0), blurred 150 dpi card (OCR unreliable). Without OCR nothing whose rule needs printed text is ever decided (only top-3 suggestions).
Haar face detection fired on the synthetic face in only 2 documents (large photo scenes), never on the card photos; one low-res false positive is possible. Face is a weak cue here; real photos untested.

## Timings (this 4-core container, ms)
- Vision.init (OpenCV eval + cascade): file 711, http 565. OCR init (Tesseract, 4.6 MB ara+eng): about 500.
- analyzePage without OCR: 0.5-1.3 s per single-card scene (8 MP A4), 4.7 s for 8 cards.
- With OCR: about 3 s per document per orientation tried (LSTM ara+eng); 1 card 4 s, 4 cards 15 s, 8 cards 29 s, dense A4 text page 36 s.

## Quality
Blur uses a re-blur ratio (sharp 21, sigma 1.2: 9.5, sigma 2: 4.8, sigma 3: 3.4, sigma 4.5: 3.2; threshold 5.0). DPI thresholds: >=300 good, >=200 ok, <200 low, <150 very low. Thresholds are calibrated on synthetic blur only.

## Known weaknesses
- No real documents tested (holograms, glare, security patterns, real OCR noise).
- Touching cards are split only when each half has ID-1 proportions and a straight full-length seam.
- Perspective aspect recovery assumes the principal point at the image centre.
- OCR is slow for dense pages; no OCR means weak orientation and no type decision.
- Detection is edge/colour based: a pale, borderless document on a same-coloured background falls back to the full page.
