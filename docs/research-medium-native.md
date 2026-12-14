# PP-OCRv6 Medium — actual native inference benchmark

User provided the official model (76,554,979 bytes, SHA256 9c09abf0957f7968c7586464b7397b84ad2387a0497a351af40e9acc71b673ba) and two byte-identical configuration files (SHA256 991b700facf5b50a7de193468207d5f4255b538dde0d312ae3b7c7a9b6873129). YAML declares PP-OCRv6_medium_rec, BGR, 3x48x320 recognition input, CTCLabelDecode and 18,708 dictionary entries. Native ONNX Runtime 1.21.0 discovered in system libraries despite absent Python package. Used C API v21 via ctypes with function indices verified against microsoft/onnxruntime v1.21.0 header. Actual session x -> fetch_name_0, zero-input test 1x40x18710, normalized class probabilities. CTC greedy decoding with blank index 0, supplied dictionary in original order and appended space. Model loaded unmodified. System emitted duplicate schema registration warnings but inference completed.

## Measured results
Fixed private 80 crops/40 events, previously measured independent geometry/numeric fields, no name templates or expected names supplied to recognition. Name crops from existing geometry (including currency unit); grayscale replicated into 3 channels; bilinear height 48, aspect ratio preserved, minimum width 320, normalized [-1,1], zero right padding. ICU Simplified-Traditional and NFKC after greedy decoding; length validation. Quantity inherited from prior independent geometry rather than new Medium numeric inference.

| Mode | Exact frames | Exact event pairs | Wrong event pairs | Unresolved |
|---|---:|---:|---:|---:|
| Raw name crop | 76/80 | 38/40 | 2 | 0 |
| Inverted name crop | 76/80 | 38/40 | 2 | 0 |
| Crop with 2px margins | 76/80 | 38/40 | 2 | 0 |
| Sharpened crop | 76/80 | 38/40 | 2 | 0 |
| Contrast (55..205 mapped to 0..255) | 56/80 | 27/40 | 8 | 5 |
| Local foreground suppression | 57/80 | 27/40 | 5 | 8 |
| Full-line crop plus geometry parser | 76/80 | 38/40 | 2 | 0 |

Raw mean measured per-frame processing ~205 ms, inverted ~196 ms including compressed probability tensor save and other overhead, not browser latency. Medium corrects the previous cure medicine and bird glyph; remaining two events have 雪兜鳥羽冠 transcribed as 雪兕鳥羽冠 or 雪兒鳥羽冠 (full line 雪兇鳥羽冠). For raw line, true 兜 is rank 4 with 0.064 on first event and rank 5 with 0.031 on second event at the emitted character timestep; scores are not calibrated probabilities of correctness. Two independent views of each of 39 low-score character occurrences (<.85) tested with isolated glyph cropping; remaining 兜 becomes 兇, not recovered. Isolated glyph OCR is not reliable as an automatic correction.

Same previous deterministic synthetic stress generator (seed 631, 60 four-character strings from generic lexicon, held-out font families, concatenate four independently degraded glyph crops) passed through Medium raw recognition: 23/60 exact names, 24/60 length mismatch. Previous glyph/context 13/60, learned embedding + visual/context 19/60. This is synthetic, not independent game validation; model and decoding protocols differ. No new real unseen names. No production switch: v0.6.2 unchanged. Model and private benchmark data not committed; no Actions. Native inference and actual benchmark completed locally. Official browser custom model deployment and speed not verified. Full-video end-to-end replay not performed. 100% target not achieved.

## Next technical direction
Use actual CTC class probabilities instead of heuristic OCR retention bonus, retain geometry and exact raw text. Explore open-vocabulary CTC beam decoding and image evidence without hard-coded item corrections, compare on frozen development set and separately constructed held-out challenge. Do not declare accuracy based on rejecting wrong outputs.
