# v0.5.5-alpha: open-vocabulary recognition and farming statistics

## Purpose
The player wants to read complete text, record any item immediately when OCR is sufficiently corroborated, and aggregate by item name and map. No per-item registration, paid API, periodic GPT job, or automatic fuzzy merging is required. Confirmed identical normalized names aggregate; conflicting spellings remain separate and unresolved OCR attempts remain in local JSON. Known-image templates remain a speed path, not an OCR allowlist.

## Recognition change
Up to four distinct stable frames; at least two valid, exact name+quantity readings at OCR confidence >=80 with no observed conflicting valid reading. Name length and quantity structure checked for segmented crops. Store raw name, raw quantity, reconstructed text, reported confidence, frame index and preprocessing variant. This is not a guarantee of actual correctness: identical systematic OCR errors can still pass. Failed/incomplete grammar can remain unread. No raw text or image is added to automated report schema.

## Real-image open-vocabulary feasibility (offline)
11 distinct previously annotated snow-route names, two frames each. Whole-name templates not used. Native Tesseract chi_tra and HanT, three preprocessing variants: 132 recognitions, none exact. This is a small game-specific benchmark, not Tesseract.js end-to-end. Character-level template experiment with the complete target-name template removed: 10/22 exact before rejection thresholds, 2/22 exact with minimum glyph NCC .94 and margin .12. It cannot recognize never-seen glyphs reliably. Neither experiment establishes open-vocabulary accuracy. No new item template added in this release. PaddleOCR.js is a candidate independent pre-trained local browser engine, not integrated or benchmarked here.

## Statistics
Separate item/map/mode aggregation, confirmed quantities and gold per capture hour, unresolved count. Capture interval metadata includes zero-loot spans; if historical event time cannot be matched to a recorded interval the rate is not estimated. Includes travel and waiting, not combat-only time. Unknown maps remain unknown, manual labels are not auto-detected. Live and offline rates are separate. Original events and intervals retained in JSON; derived statistics can be recomputed.

## Tests
Actual GitHub source evaluated in isolated JS: unseen-name consensus, duplicate-frame rejection, conflicting names/quantities, invalid structure, low confidence, raw evidence, per-map distribution and time denominator, zero-loot interval, missing timing, schema compatibility, JS syntax and DOM references pass. Recognition-image module unchanged. The reusable test is tests/open-vocabulary.mjs; complete browser live tests and final full-film regression of this build are not performed. No independent 95% recall claim. No GitHub Actions or raw gameplay upload.
