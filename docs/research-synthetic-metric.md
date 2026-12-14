# Research: synthetic glyph metric learning (production unchanged)

## Method and measured results
Trained a CPU-only compact convolutional embedding (128 dimensions), 240 optimization steps, 128 distinct character classes per batch, two randomly augmented views of each character. 4,147 characters from the generic Traditional Chinese lexicon, four Noto Serif CJK font variants (TC bold/regular, JP bold, HK regular). Random font, scale .85–1.15, shift ±2 pixels, rotation ±2 degrees, blur, background and noise. Bidirectional contrastive cross-entropy, temperature .07, AdamW learning rate .002, seed 640. No real game names, image labels, or benchmark answers used in optimization. 61,440 augmented observations, sampled with replacement across steps; not necessarily unique. No claim of fully covering the Han alphabet. CPU only, from scratch, not pretrained OCR fine-tuning.

Fixed development benchmark: 80 image crops/40 events, independent geometry and previous v6 output. Fixed synthetic stress benchmark: 60 generic four-character names, previously used seed 631, held-out AR PL UMing and Noto Sans CJK font families. Not a new independent game validation. Decode top-32 characters with prior OCR character retention and generic lexical prior. Compare embedding cosine and equal-weight average of embedding cosine and pixel NCC (four training-font variants, shift tolerance). This is a diagnostic combination, not a calibrated probability.

| Method | Exact real frames (low-score replacement) | Exact real event pairs | Synthetic stressed names | Synthetic stressed characters |
|---|---:|---:|---:|---:|
| Previous regional glyph/context baseline | 76/80 | 38/40 | 13/60 | 146/240 |
| Trained embedding + context | 72/80 | 35/40 | 8/60 | 141/240 |
| Equal embedding + pixel NCC + context | 74/80 | 36/40 | 19/60 | 183/240 |

The embedding-only low-score variant lost 2 formerly correct frames, recovered 0 (relative to geometry-normalized v6 74/80). The combined low-score variant lost 2, recovered 2. All-frame replacement degraded even further (54/80 and 58/80). No production adoption. The improvement on synthetic stressed text does not establish better real OCR. Prior baseline used six regional font variants and OCR-emitted characters in its candidate set, whereas new experiment uses four and a lexicon-only character set; comparisons are informative but not controlled single-factor ablations. Character coverage outside the alphabet remains limited. Model training and both evaluations actually executed locally; source scripts, results and checkpoint retained in conversation artifacts, not uploaded to GitHub. No private recordings, font files or game-derived benchmark images committed. No Actions.

## Decision
Do not deploy this small model. Prioritize stronger pretrained recognition with low-resolution domain adaptation, character-level scores, and independent real-name tests. Production v0.6.2 remains unchanged. No new PaddleOCR model inference or 100% accuracy claim.
