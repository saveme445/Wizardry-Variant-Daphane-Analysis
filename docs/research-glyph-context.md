# Research: generic glyph and lexical reranking (v0.6.2 production unchanged)

## Scope
Improve open-vocabulary transcription, not UI, item dictionaries or manual correction.
Inputs: the private 80-frame fixture, existing geometry and v0.6.0 reanalysis of actual Edge PP-OCRv6. No new model inference; local DNS/model download still blocked. Ground truth is used only to evaluate predictions. Font calibration and decisions are developed on these recordings, so this is not independent gameplay validation.

## Method
Extract a general Traditional Chinese lexicon from the locally installed Tesseract chi_tra LSTM word DAWG using combine_tessdata and dawg2wordlist (46,198 entries; 38,006 retained Han-only words of length 2–8). Candidate alphabet consists of the lexicon characters plus characters already emitted by OCR (4,149 in this experiment). It is not an item-name lexicon, but a character absent from both sources cannot be recovered by this candidate generator. Full Unicode candidate expansion remains future work. No specific item or character replacement rules.
Render Noto Serif CJK Bold and Regular, TC/JP/HK variants, using previous global calibration; compare normalized correlation on 19x20 glyph crops with ±2 pixel translation and a shift penalty. Retain 32 visual candidates and the original OCR character. Beam search width 64, with score = sum visual NCC + 0.055 per retained OCR character + optional 0.018 log(1+character type count) + 0.035 log(1+adjacent pair type count) from the generic word lexicon. Type counts are not corpus probabilities. Never force a complete name to appear in the dictionary. All quantities inherited from independent geometry reanalysis.

## Real development-set results
- v6 original 70/80 exact frames, 33/40 exact events.
- v6 + ICU conversion + geometry 74/80, 37/40.
- TC-only glyph + lexical scoring on low-score (<.94) frames: 76/80, 38/40; all-frame scoring worse (69/80).
- TC/JP/HK glyph scoring alone (with original OCR retention bonus), and with generic lexical score: 76/80, 38/40 for both all-frame and low-score variants. All previously correct 74 frames remain correct, 2 incorrect frames recovered (治癒秘藥). Visual-only preserves the two incorrect bird-name events, joint scoring changes them to other incorrect names. Two consistently wrong events remain. Do not promote this to automatic correction in production.
- The source glyph for 兜 is heavily blurred; with TC-only shift-tolerant ranking it reaches rank 6 among generic lexicon candidates, rather than rank 71–100 in previous exhaustive fixed-alignment experiment. This does not establish a correct final name.

## Synthetic unseen-name checks
Seed 631, 60 unique four-character strings created by combining two general two-character words, excluding existing OCR names. No OCR character hint. Test renderers AR PL UMing and Noto Sans CJK Regular, not the serif candidate font. Clean test: matched nominal scale and blur, mild noise, 59/60 exact names, 239/240 characters (both visual and joint). Stress test: randomly vary font size 48–60 at 3x, blur sigma .5–1.3, shift ±2 pixels, uneven background, noise and contrast. Visual: 2/60 exact names, 116/240 chars. Joint: 13/60 exact names, 146/240 chars. Synthetic strings are not actual game items; clean result is not evidence of robust unknown-game-item accuracy. This exposes severe domain-shift sensitivity.

## Reproduction
Locally extract lexicon (no need to commit a dictionary or any font):
```sh
combine_tessdata -u /usr/share/tesseract-ocr/5/tessdata/chi_tra.traineddata /tmp/cht.
dawg2wordlist /tmp/cht.lstm-unicharset /tmp/cht.lstm-word-dawg /tmp/chtwords.txt
OPENBLAS_NUM_THREADS=4 python tools/glyph-context.py fixture.json geometry.json reanalysis.json /tmp/chtwords.txt --output result.json
```
Add --synthetic clean or --synthetic stress for the two tests; --tc-only for the first font experiment. Needs Pillow, numpy, OpenCV and local fonts. Equivalent local experimental scripts executed; the consolidated repository script has not yet been independently run. No private footage, crops, lexicon or font files committed. No GitHub Actions. No production change, no new release claim.

## Remaining priority
More robust recognition model, independent real unseen-name evaluation, and character-level confidence calibration. Do not force correction to common words, tune on the two remaining names, or equate rejected records with correct recognition.
