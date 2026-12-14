# v0.5.7-alpha: source-video reconciliation

Reopened three original recordings (SHA-256 values retained in tests/reward-vision-regression.mjs). Visually rechecked the reward crops and quantities. At 77.0 s of the third recording, a long message for 豪雪地帶的扭曲一縷輕防具雜物 ×2 has its second full-width exclamation mark wrapped to the next line. It was not missing. Previously the first-line-only ROI left this reward in review.

After checking the next-line punctuation with the original NCC bang template (score 0.94 on the 12 review-candidate frames), require isolated bright punctuation at the observed wrap indent, with no significant trailing text. Blank next line and synthetic extra bright text rejected on all 12 tested samples. This promotes only pre-existing known-name review candidates, not arbitrary incomplete or unseen names.

Complete 15 fps offline rescan with repository-matched recognizer body and all glyph template hashes, and matching Tracker observation logic (FNV hashes  d80495b1 and 5395e642; OCR snapshots replaced with offline placeholders):
- Video 1: 4063 frames; 6/6 exact name+quantity, 145 items, 0 gold, 3 time groups.
- Video 2: 3988 frames; 12/12 exact, 244 items, 468 gold, 6 time groups.
- Video 3: 7294 frames; 22/22 exact, 29 items, 2201 gold, 11 time groups.
- Four sampling modes (all frames; adaptive starting at 0, 66.7, 133.3 ms) agreed on the full sequence. 40/40 reward messages, 418 items, 2669 gold, no extra/unread records in this offline test.

Third recording covers only approximately 486 s, not the entire 1061 s live session. Map itinerary subareas cannot be independently assigned from the available evidence. This is in-sample regression, not open-vocabulary accuracy or complete Edge browser validation. The regression script now checks wrapped punctuation and all three fixture sequences with streaming FFmpeg; the equivalent local runner was executed, not the exact repository script. No raw footage or player JSON committed; no GitHub Actions.
