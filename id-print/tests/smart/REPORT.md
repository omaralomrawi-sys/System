# Smart import — test report (fork B)

Module: `src/js/08-smart.js`. Build: `IDP_OUT=…/fb python3 build.py app`. Viewport 1366×768, Chromium (Playwright) over file://.

## 1. Logic tests with a MOCK Vision (`run_mock.js`, `run_modes.js`) — 29/29 pass
The mock reads a colour code from each synthetic page (no personal data) and returns Vision-shaped results, so these test the
Smart module (not detection quality).

| Test | Result |
|---|---|
| 10 pages loaded via file chooser | PASS |
| blank page detected and excluded | PASS |
| duplicate (#10 = #1) detected, badge `Duplicate of #1`, auto-ignored | PASS |
| 8 distinct pages NOT flagged as duplicates | PASS |
| drag-to-reorder thumbnails (and back) | PASS |
| pairing: nat_id, res_card, driving_lic paired front/back; passport & vehicle single; no "check pairing" flag with one person | PASS |
| front/back swap | PASS |
| no room → asks before adding a page (nothing shrunk) | PASS |
| 8 docs placed (default nat/res frames reused; passport, licence pair, vehicle created) | PASS |
| every placed frame keeps the original page (`origImg`) for reset | PASS |
| ONE Ctrl+Z undoes the whole distribution (images 0, frames back to 4) | PASS |
| undecided doc → type `unknown`, flagged "Needs your choice", never guessed | PASS |
| unknown doc is parked in tray (crop + source page), not placed; decided doc is placed | PASS |
| occupied frame → asks (Replace / free spot / Skip); Skip leaves frame untouched | PASS |
| modes 6 (existing frames only), 3, 5, 4 | PASS |
| no page errors | PASS |

Screenshots (1366×768): `out/s1_loaded.png`, `s2_review.png`, `s3_groups.png`, `s3b_newpage.png`, `s4_distributed.png`, `s5_needs.png`, `s6_occupied.png`.

## 2. Real Vision (`run_real.js`, on `tests/vision/samples`)
The integration runs end-to-end without errors on the standalone build (assets embedded; ~31 s for 4 pages with OCR).
With the Vision build present at the time of testing the detector returned **0 documents** for `s01` and `s03`
(the page then shows "No document found" and offers "+ Region" / "Full page"). So real detection/classification quality
**was not verified by this fork** — that belongs to the Vision module's own report. Note: in the **web** build over
`file://` Vision fails with "Failed to fetch" (vendor assets cannot be fetched from file://); use the standalone HTML,
Electron, or an http server.

## 3. Weaknesses / not verified
- Detection/classification quality depends on Vision (see above); the Smart module shows only what Vision returns (score shown only if numeric).
- Duplicate detection is conservative (512-bit gradient hash + colour + pixel-diff): a re-scan with a shift is not flagged. Always visible & reversible.
- Pairing uses source adjacency / same page only; with several persons it pairs adjacent ones and shows "Check pairing".
- Cards extracted in portrait orientation are not auto-rotated to the landscape frame (fit = contain); use the rotate button.
- Distribution undo removes frames/placements but the created images stay in the Loaded images tray until a new transaction.
- Editing corners uses Vision.warp when present (otherwise a bounding-box crop); Editor.open is not used from this module.
- Manual 4-corner handles are mouse/pointer only; not tested on touch.
