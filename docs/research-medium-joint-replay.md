# Medium recognition + aligned character fusion + full-stream replay (v0.6.8 research)

## Verified development results (2026-12-15)

User-confirmed truth revision 2, 80 original grayscale fixtures, 40 events, 19 non-currency names, no changes to truth or images. Official user-provided PP-OCRv6 Medium ONNX, SHA-256 9c09abf0957f7968c7586464b7397b84ad2387a0497a351af40e9acc71b673ba; fixture SHA-256 ef4948443faf68f9627fc3798c1bbf5385aef44a8123755db99e876d2346e4eb. Native ORT 1.21 C API, CPU inference. No training or item-specific substitution.

| Method | Exact frames | Exact event pairs | Wrong pairs | Unresolved |
|---|---:|---:|---:|---:|
| Previous Medium isolated name | 76/80 | 38/40 | 2 | 0 |
| Fresh whole line, grayscale | 78/80 | 39/40 | 1 | 0 |
| Fresh whole line, inverted | 78/80 | 39/40 | 1 | 0 |
| Max per-character score, raw whole line + archived raw name crop | 80/80 | 40/40 | 0 | 0 |
| Max per-character score, all four views | 78/80 | 39/40 | 1 | 0 |
| Fresh two-pass raw inference (whole line + aligned name crop) | 80/80 | 40/40 | 0 | 0 |

Fresh full-line parses independently read all 80 quantities correctly. Parse acquisition prefix and terminal punctuation, currency and explicit/implicit quantities. Whole-line crop y12:36, x15 to last bright (>145) column +5. Verify wrapped single terminal bang via a bright-mark test in the next-line region. Second pass uses prefix alignment x+57, 19px per Han character, 20px high; length inferred from the whole-line parse (not ground truth); only fuse when both normalized strings and emitted-score arrays align one-to-one. Choose the higher emitted score at each position; ties prefer whole line. Quantity remains the whole-line parse. This is a heuristic over uncalibrated CTC emitted scores, not a probability or full CTC beam decoder. No truth, item name list or name template used in inference. ICU simplified-to-traditional normalization; standard model dictionary. Full-line raw reads 兇 more reliably, isolated-name raw reads 鳥 more reliably. In the fresh two-pass run, the difficult second event has 兇 versus 兒 score gaps only .00480/.00564, 鳥 versus 烏 gaps .12467/.12524. Both previous failures recovered without changing any previously correct name. Inverted fusion makes one event wrong. Do not assume more views always improve accuracy.

## Whole-stream offline replay

Three complete original recordings at 15 fps, all 15,345 sampled frames scanned. Fixed ROI crop 620x72 at (590,740), existing generic acquisition-prefix template only, pooled-pixel NCC >=.94, grouping by foreground similarity >=.94 and gaps <=3 frame indices. No expected timestamps or names used to detect/select frames. Pick best prefix score in each half of a candidate cluster, require two agreeing complete parsed messages. 451 prefix-positive frames, 109 candidate clusters, 53 initially agreed clusters. Deduplicate consecutive identical complete values when gap <=.25 s; initial 39 events. For every non-agreeing cluster with at least two frames and at least one complete candidate, re-infer every sampled frame in the cluster; require at least two complete matching values and no contradictory complete values. One cluster retried (third video 150.4667–150.7333 s); two incomplete frames and three complete matching frames. Final 54 agreed clusters, 14 duplicate clusters merged, 40 events, all in expected order and time-matched within 0.5 s of fixture observation times; no extra events relative to existing truth.

| Recording | Frames | Exact events | Item units | Gold |
|---|---:|---:|---:|---:|
| 2026-12-14T14-27-04-793Z | 4063 | 6/6 | 145 | 0 |
| 2026-12-14T16-11-42-335Z | 3988 | 12/12 | 244 | 468 |
| 2026-12-14T16-48-16-254Z | 7294 | 22/22 | 29 | 2201 |
| Total | 15345 | 40/40 | 418 | 2669 |

The retry was selected by generic parse evidence, not an event name or expected time. Evaluation matches were computed after recognition. Remaining 55 clusters did not produce two complete agreeing outputs; they are not counted as separate events. No missing or duplicate events relative to the established reference. A full independent human recount has not been performed. The thresholds, choice of raw-only fusion, and retry policy were explored on the same development recordings; no independent real-video holdout, no new unknown names, no browser/Edge timing or end-to-end production test. Dedup within .25 s may merge legitimate rapidly repeated identical rewards; test separately. Fixed ROI and Han-only grammar have limited coverage. One-complete-result retry does not guarantee recovery when all selected frames are incomplete or wrong. No claim of future 100% accuracy.

## Evidence retained locally
Actual executed scripts: medium_full.py, fusion.py, scan.py, replay.py, stream_finalize.py. Original weights, truth fixture, images and recording files unchanged; scripts and detailed JSON reports supplied as downloadable artifacts in the conversation, not committed with private data.
- fusion-results.json SHA-256 f51bd4a617ea5b703ab977cd786b197406d1ce43f67c4a1b092b7aa388edc8fe
- fresh-fixed.json SHA-256 c52b9b681336ec36f989df249f8bbad27f0b3033fb8eb8acdf034d125bdef21f
- stream-final.json SHA-256 c8590d4b57f17691b81ffacebb91656ef6c0b40403ef49f2cd13ce9277fec88e

Production v0.6.3-alpha remains unchanged. Next: implement browser-compatible Medium model + character-score extraction, run on the actual live capture pipeline, then independent real footage (unseen names, repeated identical rewards, variable backgrounds and resolutions) with frozen criteria. No Actions, no paid API, no private video/model uploads.
