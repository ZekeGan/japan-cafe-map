---
paths:
  - "src/app/**/*.{tsx,css}"
  - "src/components/**"
  - "src/lib/client/**"
  - "src/lib/i18n/**"
---

# 畫面規則

- 頁面不可在伺服器端等待資料庫；會員與店家資料在瀏覽器取得（D-02）。
- `src/lib/client` 不可引用 `src/lib/server`，否則伺服器程式會被送到瀏覽器。
- Google 依次數收費：付費呼叫只寫在 `src/lib/client/places.ts`，呼叫前先用 `countGoogleCall` 登記，不可在 `useEffect` 或地圖事件中自動搜尋（D-10）。
- 新增可見文字時，同時更新中、英、日三份翻譯（`src/lib/i18n/locales/`）。
