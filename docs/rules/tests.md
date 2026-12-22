---
paths:
  - "tests/**"
  - "/playwright.config.*"
---

# 測試規則

- 一律使用隔離的測試資料庫。不可用 `.env` 裡的資料庫測試寫入，它可能是正式資料庫。
- 測試名稱帶上規格編號 F-xx，對應 `docs/spec.md`。
- 測試怎麼跑、涵蓋哪些，見 `docs/testing.md`。
