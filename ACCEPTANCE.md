# v0.3-alpha 驗收紀錄

固定入口（須先啟用 GitHub Pages）：https://saveme445.github.io/Wizardry-Variant-Daphane-Analysis/

## 已執行
- 七項 JS 核心邏輯斷言通過：物品解析與同名合併、無效數量拒絕、動態分類、地圖分母、完整分母及 AFK、視窗名稱/類型檢查、靜止與缺失小地圖合成資料判斷。
- 從 main 取回 index.html，JS 語法編譯通過。
- 原始影片（不公開）48–58 秒，以同樣 HSV-free RGB 門檻及 ROI 抽樣：48–55.5 秒 16 個採樣點有黃色像素，56–58 秒 5 個採樣點無黃色像素；有前一張且有黃色像素的 15 次比較皆為 change 候選。這不是移動真值，也不能區別轉向及黃色寶箱圖示。
- 未進行真實瀏覽器視窗擷取、OCR 準確率、長時間背景擷取、雲端回傳或正式排名測試。

## 一次性發布
Repository Settings > Pages > Build and deployment > Source: Deploy from a branch > main / (root) > Save。
不新增自訂 GitHub Actions workflow。公開入口須實際開啟驗證。

## 玩家端驗收順序
1. Windows Chrome/Edge 開固定入口，確認 v0.3-alpha。
2. 按開始螢幕擷取；先選非遊戲視窗，預期拒絕。再選遊戲視窗，預期通過名稱及類型檢查。若瀏覽器不提供名稱，拒絕為預期的保守行為；記錄錯誤訊息，不繞過。
3. B3F 小地圖：確認畫面 ROI 包含地圖，移動、停止、原地轉向各 10 秒，按記錄目前偵測結果。測試寶箱黃色圖示、戰鬥/轉場。候選不是自動計時。
4. 寶箱文字出現時按辨識目前畫面，保留原始 OCR 結果並人工核對。修正後每個寶箱一次登記所有品項，測試新品項新增欄位、同名合計、不完整 ?、空寶箱。重複辨識同一訊息不應自動新增資料（本版沒有自動登記；人工提交仍可能重複）。
5. 旅館回滿開始循環，輸入遊戲版本；進入地城並手動標記狀態，離開/重進再開新旅途；回旅館後回滿結束。AFK 手動標記。只測同一地圖，避免混合地圖分母。營地在不中斷旅途中回滿的獨立循環尚待實作。
6. 選指定物品，核對地圖效率=3600*地圖寶箱物品數/(移動秒+戰鬥秒)，完整效率=3600*全部記錄物品數/必要秒；未知時間顯示區間而非假定離席。
7. 重新整理確認本機資料；匯出 JSON 供核對。不要提交私人視窗、登入資訊或未經同意的畫面。

## 後續正式版門檻（提案，非已達成）
- 逐事件 ground truth：至少 30 個完整寶箱、10 場戰鬥、3 次旅途、1 個完整補給循環。
- 正確視窗驗證、非遊戲拒絕、擷取中斷不計入正式時間。
- 寶箱事件 precision/recall、名稱與數量 exact match、重複計數、移動與戰鬥時間誤差分開報告。
- 逐角色 SP/MP/HP/EXP、樓層追蹤、AFK、營地跨旅途、雲端同意/去重/權限/統計與排行驗收後才開放社群資料。

## v0.3.1-alpha 修正與驗收（取代舊版匿名標籤拒絕規則）
- 已知故障：displaySurface=window 但 track label 為匿名 ID，v0.3-alpha 誤拒。新版先檢查 window 類型；名稱不可辨識時，以本機 OCR 驗證標題列、登入標誌或白堊狼穴地圖標題，未匹配仍拒絕。這不是 OS 執行程序驗證。
- 原影片 50 秒標題列裁切、放大四倍後以原生 Tesseract eng psm7 讀出 WizardryVariantsDaphne；瀏覽器內 Tesseract.js 仍待實測。名稱/地圖文字匹配六個斷言通過，兩頁 JavaScript 語法通過，回報資料白名單五個斷言通過。
- 新增本機診斷隊列及一鍵預填 GitHub Issue；自動同步需在 report.html 選用限定 repository 的 Issues write fine-grained token 並保持頁面開啟。token 僅記憶體、不進原始碼或日誌。每 30 秒批次送出至公開 Issue #1，網路未確認成功時保留資料；模糊失敗可能重複批次。公開回報不含圖像、原始 OCR、視窗標籤或玩家資料。
- 實際驗收：重新整理固定入口確認 v0.3.1-alpha；先選記事本（拒絕），再選 Daphne 視窗（驗證成功），若匿名且未辨識，保持白堊狼穴大地圖畫面再試。無需手寫說明，使用一鍵回報並提交，或啟用自動同步。GitHub Pages 新版可達性及實機自動上傳未驗證。

## v0.3.2-alpha — Issue #2 performance regression
- Issue #2 reports capture verification success via titlebar in 1.08 s; manual OCR 5.6–8.3 s and confidence bucket 10 in all three attempts. Many minimap candidates unknown. The report does not prove capture froze; v0.3.1 lacked decoded-frame heartbeat. Whole-table DOM reconstruction every second removed.
- New screenshot 1603x924; original recording 1588x922. Normalized coordinates and titlebar/no-titlebar modes; preview disabled by default. Video-frame callback plus timer fallback, probe throttled to ~2 Hz; diagnostic counts for frames, duplicates, >1.6 s gaps, max gap, main-thread probe cost, map/loot/other, queue/drop. Browser background throttling is still possible and must be measured.
- Two compact grayscale UI templates derived from original recording, for exploration control panel and reward prefix. Python equivalent of downsampled template scoring checked 17 sampled frames + new screenshot. On the 17 frames, 6 of 7 exploration examples pass map threshold (108 s missed), all 4 sampled reward screens pass reward threshold, and the remaining 6 sampled other screens pass neither; new screenshot (chest disarm) passes neither. These are in-sample exploratory checks, not held-out accuracy or state classification validation.
- Narrow reward ROI x=35–75%, y=79–86% relative to original full window; adjustment for titlebar. Native Tesseract on frame 63/65 recognizes 45/3 but confuses 白堊 characters. Browser OCR remains unverified. Automatic stable-prefix candidate queue (bounded 6), single OCR worker, output remains local for inspection and does not automatically commit to chest or public statistics. Stop capture preserves queued jobs. Partial messages, missed rewards and duplicate candidates still possible.
- JS syntax and 5 template/mask unit assertions pass; report sanitizer 3 assertions pass. No real browser E2E/performance test. GitHub diagnostic reporting remains opt-in; no raw OCR, screenshots or private player information in shared log.
- Retest: Ctrl+F5 fixed entrance, confirm v0.3.2-alpha; choose game window; play B3F normally including at least two chests and a fight. Preview off; no manual OCR or markers needed. Stop capture and submit one-click log. Inspect frame heartbeat, gap count, probe cost, candidate count, queued/dropped and confidence buckets. For validating text itself, local JSON export is optional after review; not required for initial performance test.

## Live acceptance — Issue #3 (v0.3.2-alpha, 2026-12-14)
Source: https://github.com/saveme445/Wizardry-Variant-Daphane-Analysis/issues/3 . Last 30 entries only, not a full session.
- 12 reported vision batches, 357 processed frames (approximately 2 Hz); 0 duplicates, 0 gaps over the 1.6 s threshold, max reported frame gap 578 ms, batch max probe time 9–27 ms. This supports stable sampled acquisition during the reported interval; no game FPS/CPU or end-to-end accuracy measurement.
- Exploration map hits 0/357, loot hits 17, other 340. Map state gate failed to identify any exploration screen in this submitted fragment; actual state ground truth is absent.
- Queue requests 13, drops 0; 7 completed OCR logs visible (3 confidence bucket 60, 3 bucket 70, 1 bucket 0). Some requests were manual; cannot infer OCR completion ratio or text correctness from truncated report.
- One-click report slices last 30 events. Opening verification and earlier logs can be omitted. Fix with whole-session aggregate summary plus a recent event excerpt, retaining local privacy safeguards.
- Next implementation gate: validate minimap ROI and template matching across dimensions/titlebar layouts using existing recording; include safe numeric capture dimensions, score distributions and queue counts. Do not ask for another identical live test before a tested change. No runtime code changed in this documentation update.

## v0.4.0-alpha — chest-only milestone (2026-12-14)
- Latest live report checked: Issue #3 (v0.3.2); no newer report or Issue #1 comments at preflight. User reprioritized chest and all-item recording; pause minimap, time, combat, resource and community work. Fixed Pages entrance unchanged. Older manual v0.3 local storage is not migrated into new provisional chest data.
- Main: index.html (chest-only), chest-core.js (prefix and trap-gauge detection, reward grouping, conservative full-message templates, generic OCR parser, deduplication, pivot), chest-app.js (capture, automatic candidate persistence, unknown OCR queue, dynamic table, local file replay, diagnostics), report.html (v0.4 whitelist). Manual new-run boundary; map selected by user. No timing metrics, no cloud player upload. Offline replay flagged separately from live.
- Original video 1588x922: equivalent Python scan at 5 Hz of all 1,038 sampled frames using original aligned ROI: 918 other, 72 trap, 36 known complete-template frames, 2 other completion candidates, 10 partial. Trap episodes near 58.8, 140.8, 189.0, 203.4 s. Selected actual reward-mask inputs to shipped JS core (8 frames + transition/repeat fixtures) correctly produce C001: 白堊的爪牙45, 蒼藍礦石3, 白堊的尋常雜物3; C002: 白堊的爪牙49, 蒼藍礦石1; C003: 奈落蟲幼蟲2; C004 interrupted, one unread message. Totals 94/4/3/2, known quantity 103. Fourth chest not assumed empty. The 36 frames are NOT 36 rewards. These are in-sample templates and regression, not held-out accuracy; generic unknown item OCR tested with synthetic OCR strings, not a real unknown item in browser.
- Regression found and fixed sparse-frame gap duplication. tests/chest-regression.cjs passes selected-mask sequence and seven parser/OCR-to-pivot assertions. JS syntax passes, all referenced DOM IDs present, mock-DOM integration confirms one reward ×45 appears in table and local storage once. Public relay whitelist tests pass. Browser actual capture, resolution tolerance, background sampling, unseen name/quantity OCR and group completeness remain unverified. 
- Completion markers, source and gap-based grouping are heuristic; trap-colored UI plus reward is evidence, not proof of all chest types. Exact templates can misclassify similar unseen quantities, OCR names can be wrong. Do not include in public probability calculations. Unknown/partial messages remain unread; absent items display — rather than zero. Same visually identical consecutive messages without any observable transition are inherently ambiguous.
- Live retest only 2–3 chests / roughly 60–90 seconds (not full cycle): Ctrl+F5, confirm v0.4.0-alpha, choose game window, normal play, verify the table creates rows and columns without pressing OCR, stop and submit one-click GitHub report. If unknown/empty after two openings stop. No manual explanation needed. Optional local video replay / JSON export; private content not included in public log. Static Pages publication and browser end-to-end not confirmed by connector.

## v0.4.1-alpha — Issue #4 live chest test
- Latest report #4: 1602x932, capture verified by titlebar, ~384 seconds from start to stop. 1104 analyzed frames (~2.9 Hz), max sample gap 1017 ms, six observed reward groups, 12 queued/completed OCR jobs, ten parsed and two unread, zero queue drops, zero known-template hits. Only three trap detections. Parsed messages are not validated item quantities or independent chest counts.
- Owner requested compact table: removed displayed source and status columns, shortened chest/run IDs to numbers, retained full IDs and provenance internally/JSON and row tooltip. No data migration or deletion; same storage key. Unknown cells marked ?. Mock DOM and row widths validated.
- Inventory screenshot supplied: 蒼藍礦石塊 7, 蒼藍輝礦石 2, 白堊的扭曲雜物 4, 白堊的妖異雜物 3 (16 total in four displayed stacks). This is an inventory snapshot, not verified per-chest rewards or necessarily a session delta. Raw local site item outputs were not uploaded, so cannot yet compute accuracy. Distinct names must not be merged.
- Adaptive capture requests up to 30 FPS; normal analysis interval 125 ms, 30 ms target during trap/reward/current chest and 12 s hold after evidence. Video-frame callback with throttled timer fallback; actual browser frame supply and background scheduling still limit rate. OCR snapshots lazily retained only for newly completed/changed reward text; queue limit 24; no OCR per frame. Report adds burst frame count and >150 ms gap count/max. Core regression, six new adaptive/parser assertions, mock DOM and syntax pass. No browser fast-click test yet. 
- Diagnostic relay is free within GitHub limits; issue-comment API needs repo-scoped Issues write. On 401/403/404 (non-rate-limit) stop automatic retries; preserve queue. 403 root cause unverified. Never record or reuse exposed credentials. One-click report remains free and works independently. 
- Retest only 2–3 chests at normal clicking speed, submit one-click if relay unavailable. No full session necessary. Do not promise 30 fps actual or exact correctness until real test.

## v0.4.2-alpha — two-table layout
- Preflight latest report still Issue #4; no Issue #1 comments. No new capture performance data. Token configuration screenshot showed Public repositories (read-only) and Account permissions; advise Only select repositories, select this repo, Repository permissions Issues read/write, Account permissions none. Do not reuse previously exposed token. GitHub relay remains free within limits and accepts v0.4.2.
- Main chest table now exactly 地圖 / 箱 / 趟 / 物品, each item listed within its chest cell, unread note within cell. Separate 物品 / 數目 / 出現地點 aggregates recorded names and quantities, distinct full map/floor labels. Both tables share existing run filter, select 全部旅途 for all. Offline replay provenance preserved internally and disclosed in scope note if present. Existing local-storage key and event IDs unchanged. Detailed OCR corrections collapsed, available on demand.
- Existing regression and adaptive assertions pass; added six aggregation checks (multi-floor quantity, unique locations, unread exclusion, run filter, empty state). Mock DOM verifies four and three columns, item list nesting, scope filter, and distinct map aggregation. No capture algorithm change. Browser visual layout, Pages deployment and automatic relay still not independently verified.

## v0.4.3-alpha — Issue #5, reset and local test recording
- Preflight: Issue #5 v0.4.2-alpha, 1602x932, 301.6 seconds capture. 2062 analyzed samples (~6.84 Hz), max sample gap 1331 ms, max probe cost 34 ms, 1382 burst samples with 25 gaps >150 ms (max 1012 ms), 5 observed reward groups, 8 OCR jobs/parsed messages, 1 unread message, zero drops and zero template hits. Counts do not prove exact item accuracy. Compared with v0.4.0 ~2.87 Hz; actual input or game FPS not measured.
- Issue #1 has 2 confirmed automatic comments (100 and 89 events from older builds). Do not count duplicate manual and automatic reports as independent gameplay. Token works for owner only; no sharing of credentials, no player GitHub write permission. No token-free relay deployed; planned intake documented separately.
- Reset button clears only local chest/run data with confirmation, resets numbers to 1, keeps diagnostics and downloaded video. Disabled while capturing, recorder finalizes, or OCR jobs outstanding. Same storage key; previous records retained until explicit reset.
- Optional local recording uses MediaRecorder on verified existing video track, no audio; remembers opt-in, default off. Request 1.8 Mbps video, chunk event roughly 1 s; soft limit 128 MiB stops recording only (last chunk may exceed cap). On stop creates WebM (or supported MP4) and attempts auto-download; link retained for manual fallback, JSON includes recording filename/start/end/base timestamp. No auto-upload, no persistence of unfinished video across reload/crash. Warn before closing active recording. Encoder may add load; not yet tested in actual browser.
- Performance: coalesce state changes/DOM and localStorage writes at 200 ms; collapsed OCR details not rebuilt; equivalent ROI pooling skips remaining pixels when threshold already exceeded. Existing 8/30 Hz targets unchanged; log video callback count, analyzed hidden/fallback frames, track FPS setting. Hidden browser scheduling may still limit capture. Existing selected-mask regression plus 7 parser, 6 adaptive, 6 aggregation assertions pass. Synthetic pixel pooling equality across 3 arrays, mock DOM reset/coalescing and fake recorder video-only/limit tests pass; real recording, download and capture performance not verified.
- Retest: Ctrl+F5, confirm v0.4.3-alpha, stop previous session and await OCR, reset if desired, enable local recording once, capture verified game, 2–3 normal chests, stop, check local video download and automatic diagnostic relay. Video/JSON optional to share after review; never send token or private capture to public issue.
