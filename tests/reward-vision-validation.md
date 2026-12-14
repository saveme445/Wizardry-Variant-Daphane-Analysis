# v0.5.0-alpha — private recording regression

Source: user-provided 1602 × 932 WebM (SHA-256 in regression script). The video and full frames are not committed. Only cropped, quantized game glyph templates are included in reward-vision.js.

Manual ground truth from the detected reward sequence:

| Complete-message time (approx.) | Name | Qty |
|---|---|---:|
| 12.67 | 白堊的爪牙 | 52 |
| 13.33 | 蒼藍礦石塊 | 2 |
| 14.13 | 白堊的尋常雜物 | 3 |
| 57.73 | 遺物殘渣 | 20 |
| 267.47 | 白堊的爪牙 | 66 |
| 268.20 | 蒼藍輝礦石 | 2 |

Expected sequence: six messages, three separated reward groups, 145 items, zero unconfirmed messages. The three groups are not proven chest-origin classes.

Observed local checks:
- 15 fps resampling: 4,063 frames, all six known results; no wrong known records, no duplicate or missed labeled events.
- 30 fps resampling: 8,125 frames, all six results; tracker logic reproduced locally, also four phases of adaptive 125/30 ms sampling, all six exact, 145 total and zero unread.
- Chromium headless decoded actual WebM via local File input and the same 400 × 48 Canvas crop: 12 complete samples from six events all correct; three partial samples did not count; one unrelated frame rejected.
- Source hash checks: each quantized template and recognition code body in the repository matches the local tested version (formatting differs).
- GitHub source evaluation: Tracker passed two distinct observations, same-timestamp rejection, single-observation rejection, six distinct values and two fallback snapshots; syntax and DOM references pass.
- Removing the digit 6 or 5 template, or either of the two blue-ore name templates in isolated tests, caused rejection of direct classification for the corresponding sample instead of forcing a wrong known label.

Reproduction (run locally, no GitHub Actions):
`node tests/reward-vision-regression.mjs /path/to/original.webm 15`
`node tests/reward-vision-regression.mjs /path/to/original.webm 30`

This is an in-sample regression, not a representative independent accuracy study. Five digits (1,4,7,8,9) are absent from the new digit template library; the available digits are 0,2,3,5,6. Unknown names remain unconfirmed unless matched to the trusted name set and dual OCR agrees. Existing legacy template recognition is retained for compatibility, but its accuracy, actual browser OCR fallback, live capture on Edge and other browsers, independent resolutions, font scaling, and other maps are not validated by this fixture. No paid AI, external OCR, video upload or GitHub Actions.
