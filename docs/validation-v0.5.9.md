# v0.5.9-alpha — comparative OCR benchmark

## Fixed evidence
40 annotated reward events, 80 source crops, 19 item names plus currency. No labels or name templates supplied to the OCR engines. The three-video v0.5.8 regression is the previous baseline (40/40, 418 items, 2669 gold); production capture and vision source hashes unchanged in v0.5.9. No new full-video replay run claimed.

## New offline experiment
For each event, align the second frame to the first via normalized correlation of the fixed acquisition prefix (integer offsets ±3 pixels), average the two grayscale images, suppress dark background by clipping luminance from 65 to 180, invert, crop around bright pixels, upscale fourfold with bicubic interpolation, add a white border. Native Tesseract chi_tra+eng PSM6, 40 fused crops: 1 exact name+quantity, 7 wrong parsed, 32 unparsed. None of the seven wrong parsed outputs had mean TSV word confidence >=80. No production change based on these results. This single-fused-image test is not the same metric as two-frame consensus. Model weights could not be downloaded: local host DNS failure and attempted retrieval unsuccessful. No PaddleOCR inference results claimed.

## Browser lab
Default sequential comparison of PP-OCRv5 and PP-OCRv6 small using pinned SDK 0.4.2 and same preprocessing; alternatively choose one engine or Tesseract. Report raw output by item, exact frame/event results, name accuracy, quantity accuracy, parsed-name CER (conditional on successful parse), independent model initialization failures. Export all runs as a single JSON. No game images or expected answers are sent to inference services by application code. Third-party SDK/model assets require network. Real browser/model initialization remains unverified. Windows native OCR was investigated as another candidate but not integrated or tested. 

## Validation
Actual source logic checked for syntax, DOM references, edit distance, accuracy denominators, unknown names, failed initialization isolation with mocked engine, output counts, and new/prior worker payload versions. Production recognizer and app unchanged by SHA. No GitHub Actions or upload of private recordings or benchmark images. Pages deployment not verified.
