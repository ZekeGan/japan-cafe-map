# 操作手冊

最後更新：2026-12-23，版本 0.2.0

**何時讀**：要啟動、設定、測試、上線、復原網站，或網站出問題時。依標題讀需要的那一節。

## 第一次在電腦上執行

需要 Node.js 24 與 pnpm（版本寫在 `package.json`）。在專案資料夾執行：

```bash
pnpm install --frozen-lockfile
pnpm dev
```

再用瀏覽器開啟 <http://localhost:3000>。

> **注意**：`.env` 若填的是正式資料庫，在本機註冊、收藏、回報都會寫進正式資料。

**搬動專案資料夾後**，請重新執行 `pnpm install`。套件之間的連結記著舊位置，搬家後會失效，出現「不是內部或外部命令」。2026-12 就發生過一次。

## 環境設定

放在專案根目錄的 `.env`，正式環境設定在 Vercel。**不要貼到對話、截圖或上傳 GitHub。**

| 名稱 | 用途 | 從哪裡取得 | 可公開 |
| --- | --- | --- | --- |
| `NEXT_PUBLIC_GOOGLE_MAPS_API_KEY` | 地圖與店家搜尋 | Google Cloud | 會出現在瀏覽器，務必限制網域與 API |
| `DATABASE_URL` | 連接資料庫，需為 replica set | MongoDB Atlas | 否 |
| `JWT_SECRET` | 簽發登入憑證；更換後所有人需重新登入 | 自行產生隨機長字串 | 否 |
| `RESEND_API_KEY` | 寄重設密碼信 | Resend | 否 |
| `NEXT_PUBLIC_APP_URL` | 重設信中的網址 | 網站網址，結尾不加 `/` | 是 |

`NEXT_PUBLIC_` 開頭的值在建置時寫入，更改後要重新建置。

## 指令

| 指令 | 用途 | 需要什麼 |
| --- | --- | --- |
| `pnpm dev` | 開發用網站，使用**假地圖**，不產生 Google 費用 | `.env` |
| `pnpm dev:google` | 同上，但使用真的 Google 地圖，**會計入用量** | `.env`，金鑰需允許 `localhost` |
| `pnpm check` | 程式風格、型別、單元測試 | 無 |
| `pnpm test:db` | 真實資料庫測試 | 本機 MongoDB，見下方 |
| `pnpm test:e2e` | 界面測試 | 同上，並先執行 `pnpm build`；見 [testing.md](testing.md) |
| `pnpm build` | 建置正式版本 | 無，不連資料庫 |
| `pnpm size` | 檢查每頁下載量 | 先執行 `pnpm build` |
| `pnpm start` | 執行建置好的版本 | `.env` |
| `pnpm format <檔案>` | 整理格式 | 無 |

### 資料庫測試

這裡只說明資料庫測試的準備；其他測試與涵蓋範圍見 [testing.md](testing.md)。

測試會**清空**它使用的資料庫，因此程式只接受本機網址。以 Docker 啟動的例子：

```bash
docker run -d --name jcm-mongo -p 27017:27017 mongo:8 --replSet rs0
docker exec jcm-mongo mongosh --eval "rs.initiate({_id:'rs0',members:[{_id:0,host:'127.0.0.1:27017'}]})"
```

再把環境變數 `TEST_DATABASE_URL` 設為 `mongodb://127.0.0.1:27017/jcm_test?replicaSet=rs0`，執行 `pnpm test:db`。

## 避免 Google 費用

Google 地圖依次數收費，每月有免費額度，超過才收錢。以下為 2026-12-23 查詢的[官方價格](https://developers.google.com/maps/billing-and-pricing/pricing)：

| 動作 | 每月免費 | 超過後每 1,000 次 | 什麼時候算一次 |
| --- | --- | --- | --- |
| 載入地圖 | 10,000 次 | 7 美元 | 打開或重新整理地圖頁。同一分頁內切換頁面不重算 |
| 搜尋附近店家 | 5,000 次 | 32 美元 | 按「搜尋此區域」。附近剛搜過就不重算 |
| 查一間店的名稱 | 5,000 次 | 17 美元 | 收藏頁的每一間店，以及直接打開店家網址 |
| 查一間店的座標 | 10,000 次 | 5 美元 | 在地圖上標示收藏，每間店 30 天一次 |

程式裡已有的保護見[決策紀錄 D-10](decisions.md#d-10-控制-google-費用)。但程式只能管住單一瀏覽器，**真正的總開關在 Google 後台，需要主人設定一次**。

**第 1 步：設定每日上限（最重要）。** 到達上限後，當天的請求會失敗，因此不會無止境地累積。

1. 開啟 [Google 地圖的配額頁](https://console.cloud.google.com/google/maps-apis/quotas)，確認上方是這個網站的專案。
2. 選 **Maps JavaScript API**，找到「每日地圖載入次數」（map loads per day），按編輯，設為 **300**。
3. 選 **Places API (New)**，找到 SearchNearby 的每日次數，設為 **150**；GetPlace 的每日次數，也設為 **150**。
4. 其他用不到的 Places 每日項目（例如 Text Search、Autocomplete、Photo）設為 **0** 或最低值。

數字來自官方建議：每月免費額度除以 31 天，再取低一點。官方文件沒有寫出項目的確切名稱，畫面可能略有不同。每日次數在太平洋時間午夜重置，大約是台灣下午三、四點。到達上限時，網站會顯示載入失敗，隔天自動恢復。

**第 2 步：限制金鑰。** 金鑰在瀏覽器裡看得到，不限制的話別人可以拿去用，帳單算你的。到 [憑證頁](https://console.cloud.google.com/google/maps-apis/credentials)點選金鑰：

- **應用程式限制**選「網站」，只填 `https://japan-cafe-map.vercel.app/*`。平常開發使用假地圖，不需要加入 `localhost`。
- **API 限制**只勾選 Maps JavaScript API 與 Places API (New)。

**第 3 步：設定預算通知。** 到 [預算頁](https://console.cloud.google.com/billing/budgets)建立一個很小的預算（例如 1 美元），超過時寄信通知。它**只會通知，不會停止扣款**，所以不能取代第 1 步。

## 上線

自動檢查與自動部署的細節見 [ci-cd.md](ci-cd.md)。

推送到 GitHub 的 `main` 分支後，**Vercel 會自動部署到正式網站**。推送到 `main` 等於上線。

1. 在另一條分支修改，執行 `pnpm check`、`pnpm build`、`pnpm size`。
2. 推送該分支並開 PR，等 CI 通過。
3. 在 Vercel 的預覽網址確認。預覽是否連到正式資料庫取決於 Vercel 的設定，**目前未確認**，測試寫入功能前請先查看。
4. 合併到 `main`。
5. 上線後檢查：開啟地圖、搜尋一次、開一間店、登入、收藏再取消。

## 復原到上一版

在 Vercel 的 Deployments 找到上一個正常版本，選擇 Instant Rollback，再用 Git 還原程式。

**從 0.2.0 退回 0.1.x 要注意**：0.2.0 新建的店家沒有店名與地址，而舊版把它們當必填，讀到時會出錯。退回前需替這些店家補上欄位或移除（先備份）。

程式復原不會還原資料庫的資料。

Instant Rollback 之後，Vercel 會停止自動換上新版本；修好後要手動 Promote 新版本才會恢復。免費方案只能退回前一個版本。

## 故障排除

| 看到什麼 | 先檢查 |
| --- | --- |
| 地圖空白或「地圖載入失敗」 | Google Cloud 的金鑰限制、帳單，以及是否到達每日上限 |
| 地圖正常但「暫時無法取得社群資料」 | MongoDB Atlas 是否暫停，或連線是否被擋 |
| 登入顯示系統連線錯誤 | 同上；再看 Vercel 的 Logs，搜尋 `API_ERROR` |
| 所有人突然被登出 | `JWT_SECRET` 是否被更換 |
| 收不到重設信 | 目前的寄信限制，見[專案狀態](project-status.md#已知問題) K-02 |
| 重設信的連結打不開 | `NEXT_PUBLIC_APP_URL` 是否正確，連結是否超過一小時 |
| 在自己電腦上地圖是一片淺綠色 | 正常，`pnpm dev` 使用假地圖，見[避免 Google 費用](#避免-google-費用) |
| 「今天的搜尋次數已達上限」 | 單一瀏覽器一天搜尋超過 60 次。若使用者沒有這樣操作，可能是程式重複呼叫 |
| 指令「不是內部或外部命令」 | 重新執行 `pnpm install` |
| CI 的 size 失敗 | 新功能讓頁面變大；先找原因，不要直接調高上限 |

伺服器紀錄只包含錯誤名稱與訊息（限制見[伺服器規則](rules/server.md)）。

## 展示前人工檢查

用手機開啟正式網站：

- [ ] 地圖出現，允許定位後移到目前位置
- [ ] 搜尋有結果，篩選有反應
- [ ] 開啟店家、往下拖可關閉
- [ ] 登入、收藏、收藏頁看得到、取消收藏
- [ ] 切換手機語言後文字正確

平時不需要定期巡檢，也不必安排 AI 定期檢查；收到安全通知時再評估更新套件。
