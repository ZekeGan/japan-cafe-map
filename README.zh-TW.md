# ☕ Japan Cafe Map

[English](README.md) | **繁體中文** | [日本語](README.ja.md)

<p align="center">
  <img src="./public/preview1.png" height="500" alt="地圖畫面" />
  <img src="./public/preview2.png" height="500" alt="店家詳情" />
</p>

> 幫你在日本找到**適合工作的咖啡店**。店家資料來自 Google Maps，並加上使用者回報的實際設施資訊。

![Next.js](https://img.shields.io/badge/Next.js-000000?style=flat&logo=nextdotjs&logoColor=white)
![TypeScript](https://img.shields.io/badge/TypeScript-3178C6?style=flat&logo=typescript&logoColor=white)
![Google Maps API](https://img.shields.io/badge/Google%20Maps%20API-4285F4?style=flat&logo=googlemaps&logoColor=white)

[🌐 線上展示](https://japan-cafe-map.vercel.app/)

---

## 簡介

Google Maps 只告訴你咖啡店在哪裡，卻不會告訴你有沒有插座、Wi-Fi 穩不穩，或是安靜到足以連續工作三小時。Japan Cafe Map 從 Google Maps 取得店家，再加上**使用者回報的資訊**，讓遠端工作者和工程師出門前就能找到適合工作的店。

大多數地圖應用著重在美食和人氣，不太在意能不能工作。作者是住在日本的遠端工程師，常常找不到 Wi-Fi 穩定、有插座、待起來舒服的咖啡店，所以做了這個專案。

---

## 功能

- 🗺️ **Google Maps 整合**：用 Places API 搜尋附近的咖啡店（名稱、地址、位置）
- 📝 **社群回報**：登入後可以回報和工作有關的資訊：
  - 🔌 插座
  - 📶 Wi-Fi
  - 🔇 噪音
  - 🪑 座位
  - ⏱️ 限時、低消、預約、吸菸規定
- 🔍 **篩選**：依回報的設施條件篩選店家（同時選多個條件時，符合其中任一個就會顯示）
- ❤️ **收藏**：把喜歡的店家加入自己的清單
- 📍 **定位**：把地圖移到你目前的位置，並搜尋附近的店家
- 🌏 **三種語言**：English、日本語、繁體中文

---

## 路線圖

- 社群留言
- AI 咖啡店推薦

---

## 技術棧

| 層級   | 技術                                     |
| ------ | ---------------------------------------- |
| 前端   | Next.js（App Router）、React、TypeScript |
| 樣式   | Tailwind CSS                             |
| 地圖   | Google Maps JavaScript API、Places API   |
| 後端   | Next.js Route Handlers                   |
| 資料庫 | MongoDB（官方驅動程式）                  |
| 郵件   | Resend（密碼重設）                       |
| 部署   | Vercel                                   |

---

## 架構重點

- **靜態頁面**：所有頁面都事先產生，不需等待資料庫。資料庫停擺時，地圖與搜尋仍可使用。
- **不保存 Google 的資料**：店名與地址由瀏覽器直接向 Google 取得，資料庫只存店家編號與社群回報。
- **回報與收藏需要登入**：這兩個 API 只採用伺服器驗證過的登入身分，不會相信前端傳來的 userId。送出失敗時，表單內容會保留。
- **社群回報的彙整方式**：每個欄位取最多人選的答案，同票時以較新的回報為準。「未知」和「否」會分開處理，每位使用者對同一間店只能回報一次。
- **大小上限**：任何頁面的 JavaScript 超過 150 KB（brotli 壓縮後），CI 就會失敗。

---

## 快速開始

### 前置需求

- Node.js 24
- pnpm（版本固定於 `package.json`）
- 一個 [Google Cloud](https://console.cloud.google.com/) 專案，並已啟用 **Maps JavaScript API** 和 **Places API**
- 支援交易（transaction）的 MongoDB，例如 replica set 或 MongoDB Atlas
- Resend 帳號，用來寄送密碼重設郵件

### 安裝

```bash
git clone https://github.com/ZekeGan/japan-cafe-map.git
cd japan-cafe-map
pnpm install --frozen-lockfile
```

### 環境變數

在專案根目錄建立 `.env`（已被 Git 忽略，請勿提交金鑰）：

```env
NEXT_PUBLIC_GOOGLE_MAPS_API_KEY=your_browser_maps_key
DATABASE_URL=your_mongodb_connection_string
JWT_SECRET=your_random_server_secret
RESEND_API_KEY=your_resend_key
NEXT_PUBLIC_APP_URL=http://localhost:3000
```

- 請在 Google Cloud 限制瀏覽器用的 Maps 金鑰，只允許你的網站和需要的 API 使用。
- `DATABASE_URL`、`JWT_SECRET`、`RESEND_API_KEY` 只能在伺服器端使用，不要公開。
- `NEXT_PUBLIC_APP_URL` 用來組成密碼重設連結，請填入實際的網站網址。修改設定後要重新啟動伺服器。
- 寄件者目前是 `onboarding@resend.dev`（見 `src/lib/server/mail.ts`），只能寄到你註冊 Resend 時使用的信箱。想寄給其他人，需要先在 Resend 驗證自己的網域，再更換寄件者。

### 本機執行

```bash
pnpm dev
```

開啟 [http://localhost:3000](http://localhost:3000)。

### 指令

| 指令                 | 用途                                     |
| -------------------- | ---------------------------------------- |
| `pnpm dev`           | 開發伺服器（假地圖，不產生 Google 費用） |
| `pnpm dev:google`    | 同上，但使用真的 Google 地圖（會計費）   |
| `pnpm check`         | lint、型別檢查與測試（不需資料庫或寄信） |
| `pnpm test:db`       | 以本機 MongoDB replica set 執行的測試    |
| `pnpm test:e2e`      | 界面測試（先建置；使用相同資料庫）       |
| `pnpm build`         | 建置正式版本                             |
| `pnpm size`          | 建置後檢查頁面大小                       |
| `pnpm start`         | 啟動建置好的正式版本                     |
| `pnpm format <檔案>` | 用 Prettier 格式化指定的檔案             |

部署到正式環境時，請在代管平台上設定這些環境變數。

---

## 文件

不熟悉程式也沒關係，請從[文件總覽](docs/README.md)開始：
[規格書](docs/spec.md) · [架構](docs/architecture.md) · [資料模型](docs/data-model.md) · [決策紀錄](docs/decisions.md) · [操作手冊](docs/maintenance.md) · [測試](docs/testing.md) · [自動檢查與上線](docs/ci-cd.md) · [專案狀態](docs/project-status.md) · [變更紀錄](CHANGELOG.md)

---

## 作者

**Zeke Gan** — [GitHub](https://github.com/ZekeGan)
