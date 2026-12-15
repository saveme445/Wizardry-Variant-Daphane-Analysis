# Medium browser integration — experimental (2026-12-15)

The official Medium ONNX and YAML are loaded from local files, verified by SHA-256, with a pinned ORT Web 1.21.0 WASM runtime, js-yaml 4.1.0 and OpenCC 1.0.5. No paid API, model upload, gameplay upload or automatic reporting. The standalone medium-lab.html provides fixture testing, experimental screen capture and video playback, and JSON export. The existing production v0.6.3-alpha recorder and templates remain unchanged.

## Actual tests (not WASM acceptance)

The execution environment could not resolve jsDelivr, and Chromium navigation to the local HTTP server was blocked by administrator policy. Loaded the exact medium-engine.js in Chromium using Playwright local script loading. The test-only binding sent each browser-preprocessed float32 tensor directly to native ORT 1.21 via Python ctypes, returned full CTC probabilities, and executed CTC decoding, parsing and fusion in JavaScript. No server endpoint or bridge is deployed. The test used a generic ICU-derived per-character Simplified-Traditional mapping, not the untested browser OpenCC dependency. Therefore this tests actual JS preprocessing/postprocessing plus actual model inference, not pure-browser WASM or live performance.

| Dataset | Exact frames | Exact two-frame events | Wrong frames | Unparsed frames |
|---|---:|---:|---:|---:|
| Frozen truth revision 2 | 79/80 | 39/40 | 1 | 0 |
| Newly generated synthetic holdout | 45/60 | 15/30 | 1 | 14 |

All 80 fixed quantities correct. Regression v03e10 frame 0: whole-line 兇 score .407382339 vs segmented 兒 .408548862; earlier Python scores .412362188 vs .407565743. Small preprocessing/runtime numerical differences reverse the decision. No item-specific correction or score retuning was performed. Investigate numerical equivalence of interpolation and robust uncertainty handling before promotion.

Synthetic holdout generated before scoring using seed 126091, 30 distinct generic names not among the 19 existing item names, two images per name, varied quantities (1–1209), three installed font families, blur .40/.85 and noise; fixed acquisition prefix copied from original crop to isolate recognition. This is a synthetic composite, not new real gameplay or a new prefix detection test. Clearer views 30/30; degraded views 15/30 (14 unparsed, one wrong). In all 14 unparsed images, the last column above 145 is earlier than the last column above 95 (19–165 pixels); crop truncation is a strong diagnostic, not proof of a complete remedy. Do not tune on this holdout and then call it independent. Use a new frozen holdout for the next revision. Holdout SHA256 427263d7018269f434dd8a459e3d4ef6e01df511d6fbaf6f286a3ce8382a19c1; actual detailed outputs SHA256 52e1f8cc6d18ff222b47800ee63d2d6e633044c4cd9c317265ee98478435dabe.

## Stream logic and UI

Node assertions passed for independent boundary preservation, same-value fragment merging without boundary, contradictory values, incomplete punctuation, quantity limits, two-view agreement and retry of incomplete views. Additional collector test used two synthetic crop pixel arrays, repeated identical message, two blank samples, repeated identical message and distinct message: three groups, boundaries true/true/false, all three retained with injected OCR candidates. These are logic tests, not model stream inference. Explicit disappearance is defined by two negative prefix samples. Unobserved or too-short gaps remain ambiguous; prefix failure during a single message can falsely split it. Only selected views are checked unless retry is triggered, so unselected conflicts can escape detection. Retain all group audit metadata, cap retained frames at 32 and pending groups at 16; overflow marks run incomplete. Real browser callback timing, background capture, different layouts and full-stream replay remain untested. Real Chromium DOM initialization and missing model/config error tested; controls stay disabled without initialized model. CDN scripts, WASM model load and full UI inference not verified.

## Promotion decision

Keep isolated experimental page; do not replace production recognition or automatically import experiment results. Next requirements: actual browser WASM test on frozen 80-frame fixture, resolve 79/80 regression and crop coverage, fresh independent holdout, then new real game video / Edge live capture with complete count and duplicate audit. No Actions. No private model, image, or recordings committed. Local exact code and detailed results supplied as evidence in conversation.
