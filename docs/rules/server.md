---
paths:
  - "src/app/api/**"
  - "src/lib/server/**"
  - "src/proxy.ts"
  - "tests/db/**"
---

# 伺服器與資料庫規則

- 資料庫讀寫只寫在 `src/lib/server/store.ts`。
- 改動 `src/lib/server/` 時執行 `pnpm test:db`，需要本機 MongoDB，做法見 `docs/maintenance.md`「資料庫測試」。
- 改動欄位、索引或轉換資料，須說明相容性、備份與回復方式；先讀 `docs/data-model.md`「改動資料庫之前」。
- 伺服器紀錄不可加入密碼、憑證或 email。
