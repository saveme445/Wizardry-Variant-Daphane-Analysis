# Wizardry-Variant-Daphane-Analysis

Daphne Analytics：Wizardry Variants Daphne 的寶箱紀錄工具（目前 v0.6.3-alpha，辨識結果仍需人工核對）。

網頁入口：<https://saveme445.github.io/Wizardry-Variant-Daphane-Analysis/>

## 檔案導覽
| 位置 | 內容 |
|---|---|
| `index.html`、`chest-*.js` | 主程式 |
| `ocr-lab.html`、`medium-lab.html` | OCR 實驗頁 |
| `tests/` | 回歸測試與驗收紀錄 |
| `tools/` | 本機 OCR 稽核工具 |
| `docs/` | 研究與版本驗證文件 |
| `worker/` | 回報接收端（尚未部署） |
| [`ACCEPTANCE.md`](ACCEPTANCE.md) | 驗收紀錄 |
| [`PUBLIC_REPORTING.md`](PUBLIC_REPORTING.md) | 公開回報設計（提案，未啟用） |
| [`AGENTS.md`](AGENTS.md) | 開發與驗收規則 |

### OCR 模型改良驗收
每次 OCR 模型、影像前處理或解碼修改，須先依 [OCR 回歸與失敗檢查](docs/OCR_REGRESSION_CHECKLIST.md) 執行本機驗證；區分錯記、漏記與待確認，不以拒絕錯誤輸出宣稱完全辨識。
