# 架構

最後更新：2026-12-23，版本 0.2.0

**何時讀**：要找某個功能的程式在哪、API 怎麼用、資料怎麼流動時。依標題讀需要的那一節。

白話版說明請看[文件總覽](README.md)，選擇這些做法的原因請看[決策紀錄](decisions.md)。

## 全貌

```mermaid
flowchart LR
  P[瀏覽器：頁面與地圖]
  S[Vercel：靜態頁面]
  A[Vercel：API]
  G[Google 地圖與 Places]
  D[(MongoDB Atlas 東京)]
  R[Resend 寄信]
  P -->|1 取得頁面| S
  P -->|2 地圖、店名、地址、位置| G
  P -->|3 設施資料、會員、收藏、回報| A
  A --> D
  A -->|只有重設密碼時| R
```

兩個核心原則：

1. **頁面不等資料庫。** 頁面事先做好，會員與店家資料在畫面出現後才取得。
2. **Google 的歸 Google，社群的歸我們。** 店名與地址由瀏覽器向 Google 取得；我們只存 Google 店家編號與社群回報。

## 檔案分工

| 位置 | 職責 |
| --- | --- |
| `src/app/**/page.tsx` | 各個頁面 |
| `src/app/api/**/route.ts` | API：檢查輸入 → 確認身分 → 呼叫資料層 → 回覆 |
| `src/proxy.ts` | 未登入開啟 `/favorite`、`/profile` 時導向登入頁 |
| `src/components/map/` | `cafeMap`（地圖頁）、`markers`、`markerLayer`（把標記放到地圖上） |
| `src/components/shop/` | 抽屜、詳情、回報表單、收藏清單、舊網址轉址 |
| `src/components/auth/authForm.tsx` | 登入、註冊、忘記與重設密碼共用的表單 |
| `src/components/ui.tsx` | 按鈕、標籤、輸入欄等基本零件 |
| `src/lib/cafe.ts` | 店家設施的定義，全站共用 |
| `src/lib/{cafeStats,filters,rules}.ts` | 商業規則：彙整、篩選、輸入檢查。純計算，最容易測試 |
| `src/lib/client/` | 只在瀏覽器執行：Google、會員狀態、語言、通知、呼叫 API |
| `src/lib/server/` | 只在伺服器執行：`store`（所有資料庫讀寫）、`db`、`token`、`mail`、`respond` |
| `src/lib/i18n/` | 三種語言的文字，伺服器寄信也使用 |

各範圍的寫法限制放在 `docs/rules/`，例如[畫面規則](rules/ui.md)與[伺服器規則](rules/server.md)。

## 依任務找檔案

| 要改什麼 | 看哪些檔案 |
| --- | --- |
| 地圖、搜尋、定位 | `src/components/map/`、`src/lib/client/{places,shops}.ts` |
| 篩選、彙整、輸入規則 | `src/lib/{filters,cafeStats,rules}.ts` |
| 店家詳情、回報、收藏 | `src/components/shop/` |
| 登入與權限 | `src/lib/server/{token,respond}.ts`、`src/proxy.ts`、`src/lib/client/session.ts`、`src/components/auth/authForm.tsx` |
| 資料庫 | `src/lib/server/{store,db}.ts`，欄位見[資料模型](data-model.md) |
| Google 查詢與每日上限、開發用假地圖 | `src/lib/client/{places,googleLimit}.ts`、`src/dev/fakeGoogle.js` |
| 多語系 | `src/lib/i18n/locales/`、`src/lib/client/i18n.ts` |
| 找不到頁面、頁面出錯 | `src/app/{not-found,error,global-error}.tsx` |
| 測試 | `tests/`，說明見[測試](testing.md) |

## 主要流程

**搜尋（F-02）**：`cafeMap` 取得地圖中心 → `searchShops` 向 Google 搜尋並立即顯示標記 → 以店家編號呼叫 `GET /api/cafe` 補上設施資料。最後一步失敗時標記仍在，只顯示通知。

**詳情（F-04）**：地圖上已有的店直接用現有資料開啟，不需再連線。直接開啟 `/map/<編號>` 時，才向 Google 取店名、向 API 取設施資料。

**回報（F-09）**：`POST /api/report` → 店家不存在時建檔 → 在同一個資料庫交易中，先更新店家的 `lastReportId` 取得順序，再新增回報、讀取該店所有回報、更新彙整。交易內任何一步失敗就全部取消。多人同時回報時，衝突的一方會自動重做。

**登入（F-05）**：簽發 24 小時的憑證（JWT，HS256），放在 `auth-token` cookie：網頁程式讀不到（HttpOnly）、限制跨站送出（SameSite=Lax），正式環境只走 HTTPS。每次開啟網站呼叫一次 `GET /api/auth/me`，取得會員、收藏與已回報的店。

## API

失敗一律回傳 `{ "error": "代碼" }`，畫面文字由前端依語言翻譯。

| 方法與路徑 | 用途 | 需登入 | 主要錯誤 |
| --- | --- | --- | --- |
| `POST /api/auth/register` | 註冊 | | 409 `EMAIL_EXISTS` |
| `POST /api/auth/login` | 登入 | | 401 `INVALID_CREDENTIALS` |
| `POST /api/auth/logout` | 登出 | | |
| `GET /api/auth/me` | 目前會員；未登入回 `{ "user": null }` | | |
| `POST /api/auth/forgot-password` | 寄重設信 | | 404 `EMAIL_NOT_FOUND` |
| `POST /api/auth/reset-password/<token>` | 設定新密碼 | | 400 `LINK_EXPIRED` |
| `GET /api/cafe?placeIds=a,b` | 查設施資料，最多 50 間；只回傳已建檔的店 | | |
| `GET /api/cafe/<舊編號>` | 舊網址編號換成 Google 編號 | | 404 `NOT_FOUND` |
| `PUT`、`DELETE /api/favorite/<placeId>` | 加入、移除收藏；重複呼叫結果相同 | 是 | 401 `UNAUTHORIZED` |
| `POST /api/report` | 送出回報 | 是 | 409 `ALREADY_REPORTED` |

共通錯誤：400 `INVALID_INPUT`、503 `UNAVAILABLE`（資料庫連不上，約等 5 秒）、500 `INTERNAL_ERROR`。

## 頁面

| 網址 | 產生方式 |
| --- | --- |
| `/map`、`/favorite`、`/profile`、`/login`、`/register`、`/forgot-password` | 建置時做好 |
| `/map/<編號>` | 第一次有人開啟時做好，之後重複使用 |
| `/reset-password/<token>` | 每次產生 |
| `/` | 轉到 `/map` |

## 使用的工具

執行時共 8 個：`next`、`react`、`react-dom`（網站框架）、`mongodb`（資料庫）、`jose`（登入憑證）、`bcryptjs`（密碼雜湊）、`zod`（檢查 API 輸入，只在伺服器）、`lucide-react`（圖示）。

開發時另外使用 TypeScript、Tailwind CSS、ESLint、Prettier。
