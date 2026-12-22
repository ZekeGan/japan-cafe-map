# 資料模型

最後更新：2026-12-23，版本 0.2.0

**何時讀**：要查某個欄位的意思，或準備改動資料庫時。查欄位讀該資料表或「設施欄位」；要改動時讀「改動資料庫之前」。

資料庫是 MongoDB Atlas（東京）。程式定義在 `src/lib/server/db.ts`，**所有讀寫都集中在 `src/lib/server/store.ts`**。

0.2.0 沿用原本的資料，**沒有修改、搬移或刪除任何既有資料，也沒有更動索引**。

## 四個資料表

```mermaid
erDiagram
  User ||--o{ Favorite : "收藏"
  User ||--o{ Report : "回報"
  Cafe ||--o{ Favorite : "被收藏"
  Cafe ||--o{ Report : "被回報"
```

### User：會員

| 欄位 | 說明 |
| --- | --- |
| `_id` | 會員編號 |
| `email` | 唯一；一律存小寫 |
| `password` | bcrypt 雜湊，不是原文 |
| `name` | 可為空；目前沒有修改名稱的畫面 |
| `createdAt` | 註冊時間 |
| `resetPasswordToken`、`resetPasswordExpires` | 重設密碼連結的雜湊與期限；用完清空 |

### Cafe：店家的社群資料

| 欄位 | 說明 |
| --- | --- |
| `_id` | 內部編號，也是 0.2.0 以前的網址編號 |
| `googlePlaceId` | Google 店家編號，唯一 |
| `createdAt` | 建檔時間 |
| `lastReportId` | 最近一筆回報的編號，用來讓同時送出的回報依序處理（0.2.0 新增，舊資料沒有） |
| 下方的設施欄位 | 由所有回報彙整而成 |

店家只在**第一次被收藏或回報時**建檔。舊資料還有店名、地址、座標等 Google 欄位，新程式不讀也不寫。

### Favorite：收藏

`_id`、`userId`、`cafeId`、`createdAt`。新收藏的 `_id` 由會員與店家編號計算而來，相同組合必定得到相同編號，資料庫因此會拒絕重複。

### Report：每個人的回報

`_id`、`userId`、`cafeId`、`createdAt` 加上設施欄位。`cafeId + userId` 唯一，所以每人每店只能一筆。

## 設施欄位（Cafe 與 Report 共用）

定義在 `src/lib/cafe.ts`，畫面、後端與資料庫共用同一份。

空值代表**不知道**，和「否」不同。

| 欄位 | 可能的值 |
| --- | --- |
| `hasWifi` | 是／否 |
| `outletCoverage` | 插座：`NONE` 沒有、`SOME` 少數、`MOST` 多數、`EVERY` 每個座位 |
| `seatCapacity` | 座位數，由少到多：`MINIMAL`、`LIMITED`、`STANDARD`、`GENEROUS` |
| `noiseLevel` | 噪音，由小到大：`SILENT`、`QUIET`、`MODERATE`、`VIBRANT` |
| `smokingAreaType` | `NONE` 沒有、`INDOOR_TABLE` 座位可吸、`INDOOR_SEPARATED` 室內專區、`OUTDOOR` 室外 |
| `allowCigaretteType` | 可多選：`TRADITIONAL`、`ELECTRONIC`、`VAPE`、`OTHER` |
| `minConsumption` | **false 代表只需一杯飲料**，true 代表有其他低消 |
| `timeLimit` | **false 代表沒有時限**，true 代表有限時 |
| `isBookingRequired` | true 代表需要預約 |

後三個欄位「false 才是好消息」，舊版曾因此把篩選做反。修改時請看 F-03 的測試。

## 目前的索引（2026-12-22 唯讀查詢）

| 資料表 | 唯一索引 |
| --- | --- |
| User | `email` |
| Cafe | `googlePlaceId` |
| Report | `cafeId + userId` |
| Favorite | 只有 `_id` |

資料量很小，不需要再加索引。若收藏超過數千筆，再考慮為 `userId` 建立索引。

## 改動資料庫之前

1. 說明原因、影響的資料，以及如何復原。
2. 確認有可用的備份。目前**備份狀態未確認**。
3. 先在本機測試資料庫執行，再由專案主人同意後才碰正式資料。
