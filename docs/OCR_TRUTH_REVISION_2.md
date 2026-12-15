# OCR ground truth revision 2 — 2026-12-15
User confirmed exact name 雪兇鳥羽冠 (not 雪兜鳥羽冠). Correct four reference labels: v03e03 frames 0/1 and v03e10 frames 0/1, quantity 1 unchanged. Original fixture SHA256 6d24e7ad4702814111a69f1892bcc48b16e04688584cbda4b49af64851ce17dd; corrected fixture SHA256 ef4948443faf68f9627fc3798c1bbf5385aef44a8123755db99e876d2346e4eb. Preserve original images, timings, predictions, source hashes and historical reports. Corrected private fixture retained locally, not committed.

Re-evaluated archived outputs against revision 2: v5 22/80 frames,10/40 event pairs; v6 70/80,33/40; v6 geometry 74/80,37/40; regional glyph/context top-1 76/80,38/40; Medium raw and invert each 76/80,38/40; eight temporal methods each 38/40 event-level candidates. No new inference. The two remaining Medium errors are now properly described as 兇→兕/兒. Audit flags remain 4/40, including both incorrect events. Prior experiments' top-1 accuracy unchanged for the stored runs inspected; historical claims about rank of the true glyph and causes of failure are superseded. Full-line Medium was historically reported as 雪兇鳥羽冠; the complete full-line outputs are not currently available for rescoring, so do not claim 40/40 from that report alone.

The earlier regional atlas ranks 兇 first in all four relevant crops (NCC .8790, .8896 for first frame of each event); 兜 fourth. Correct complete name ranks second in all four joint beams, behind 雪兇烏羽冠, gaps .0202–.0218. This makes joint decoding a useful next experiment, but top-2 inclusion is not top-1 success. Do not use known answer to select a candidate or insert a general replacement rule. No change to other labels.

Production v0.6.3-alpha corrects existing snow template label and expected regression labels only (same pixels, same recognition algorithm). This repairs the mislabeled known-name path, not open-vocabulary OCR. Existing user archives not automatically modified. No new model deployment, no full-video or browser run. No private images or weights uploaded; no Actions.

## User-confirmed name baseline — 2026-12-15
The user explicitly confirmed all 19 non-currency names below, with no further corrections. The revision-2 fixture bytes and SHA-256 remain unchanged. This confirmation covers names, not an independent recount or full-stream recall validation. Keep labels frozen and use them only for evaluation, not inference, candidate selection, dictionaries or model training. Currency records are separate.

1. 白堊的爪牙
2. 蒼藍礦石塊
3. 蒼藍輝礦石
4. 白堊的尋常雜物
5. 白堊的雜物
6. 遺物殘渣
7. 奈落蟲幼蟲
8. 雪光石片
9. 雪光礦石
10. 雪兇鳥羽冠
11. 雪兔肉塊
12. 治癒秘藥
13. 豪雪地帶的扭曲一縷輕防具雜物
14. 豪雪地帶的扭曲一縷中防具雜物
15. 豪雪地帶的扭曲一縷輕武器雜物
16. 豪雪地帶的扭曲一縷飾品雜物
17. 豪雪地帶的一縷重防具雜物
18. 豪雪地帶的一縷重武器雜物
19. 豪雪地帶的一縷雜物
