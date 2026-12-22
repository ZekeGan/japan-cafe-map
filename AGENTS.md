# AI 入口

Japan Cafe Map：尋找適合工作的日本咖啡店地圖（Next.js、MongoDB）。功能已完成，以維護為主。

## 硬規則

- 推送 `main` 等於**上線**。推送、部署、寄信、改動或刪除正式資料前，先取得主人同意。
- 不呼叫真的 Google 地圖，會產生費用：開發用 `pnpm dev`（假地圖）；執行 `pnpm dev:google` 前先問主人（D-10）。
- 不讀取或輸出 `.env*` 的密鑰值。
- 測試不碰正式資料庫；`.env` 可能就指向它。
- Git commit 與 PR 不加 AI 署名。
- 不把 Google 的店名、地址存入資料庫（D-05）。
- 設施資料的空值代表「不知道」，不是「否」。
- API 權限由伺服器驗證，不靠隱藏按鈕或傳入的 `userId`。
- 回報改動、驗證結果與未驗證項目；「未執行」不可寫成通過。

## 做法

- 主人不寫程式：用簡體中文白話，先講結果與影響，術語首次出現時解釋。
- 先執行 `git status --short`，保留既有變更。改之前說明問題與範圍，一次處理一個；已授權的例行工作直接做。
- 局部修改，不做無關重構。不自動派子 agent、全面掃描、多輪審查或安排定期巡檢。
- 新增、升級或更換依賴前先說明理由。
- 各範圍的規則在 `docs/rules/`（code、ui、server、tests、docs）；改動相關檔案前，先讀對應的那份。

## 任務 → 只讀這一節

先用 Grep 找標題，只讀該節。文件是導覽，實際行為以程式為準。以下都在 `docs/`：

| 任務 | 讀 |
| --- | --- |
| 功能該怎樣 | spec.md「F-xx」 |
| 程式在哪 | architecture.md「依任務找檔案」 |
| API、流程 | architecture.md「API」「主要流程」 |
| 資料庫 | data-model.md |
| 為何這樣做、換工具 | decisions.md「D-xx」 |
| 指令、環境 | maintenance.md「指令」「環境設定」 |
| 上線、復原 | maintenance.md「上線」「復原到上一版」 |
| 故障 | maintenance.md「故障排除」 |
| 已知問題、數據 | project-status.md |
| 測試 | testing.md |
| CI、自動部署 | ci-cd.md |
| 工具取捨、使用 AI 前後比較 | tooling-review.md、ai-comparison.md |
| 其他 | README.md「我想知道」 |
