---
paths:
  - "src/**"
  - "tests/**"
  - "scripts/**"
  - ".github/**"
  - "/package.json"
  - "/*.config.*"
  - "/*.json"
---

# 程式共通規則

- 優先處理可重現的錯誤、資料正確性與維護成本。區分已確認的事實與推測，不只為寫法偏好重構。
- 技術：Next.js App Router、React、TypeScript strict、Tailwind CSS、MongoDB 官方驅動程式。執行時依賴刻意維持很少，清單見 `docs/architecture.md`「使用的工具」；提議更換工具前先讀 `docs/decisions.md` 對應的 D-xx。
- 套件管理使用 pnpm，不順手更換管理工具或升級依賴。
- 每次改程式都執行 `pnpm check`（不需要資料庫或金鑰），其他檢查依影響範圍決定。
- 改動前端或依賴時，再執行 `pnpm build` 與 `pnpm size`。超過上限先找原因，不直接調高。
- 修正錯誤時，補一個會因該錯誤而失敗的測試，名稱帶上 F-xx。
- 不手動編輯 `.next/`、`node_modules/`。格式化只對有改動的檔案執行 `pnpm format <檔案>`。
- CI 定義在 `.github/workflows/ci.yml`。
- 完成後依 `docs/README.md`「文件怎麼保持正確」更新對應文件；發布版本時更新 `CHANGELOG.md`。
