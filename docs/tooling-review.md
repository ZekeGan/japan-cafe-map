# 工具評估：別人的 Next.js 產品配備什麼，我們要不要跟

查證日期：2026-12-23。這份文件只提供建議，**列在這裡不代表已經做了**。

**後續進度**：「值得現在加」的第 1 項（更新 Next.js、zod）與第 3 項（出錯畫面）已於 2026-12-23 完成，已隨 0.2.0 上線。第 2、4、5 項需要主人在網站後台操作，尚未進行。

## 結論

1. **測試與自動檢查已經夠用**，做法和知名開源產品是同一類，不必再換工具。
2. **最該先做的是更新 Next.js**（已完成）。原本的 16.1.4 有已公開的安全漏洞，新版已修好。這比加任何新工具都重要。
3. 除此之外，現在只值得補四樣：漏洞通知、出錯畫面、登入次數限制、資料庫備份。都不需要新註冊帳號；前三樣免費，備份可以免費手動做。
4. 其他常見工具多半是為「多人團隊」或「大量使用者」準備的，現在加只會增加維護負擔。

## 別人用什麼，我們有沒有

看了四個公開專案的設定檔：

- **Boilerplate**（ixartz/Next-js-Boilerplate）：熱門的起始範本。
- **Cal**（calcom/cal.com，現已改名 cal.diy）：預約系統的社群版；商業版 Cal.com 的做法可能不同。
- **Dub**（dubinc/dub）：短網址產品。
- **next-forge**（vercel/next-forge）：Vercel 的大型範本。

「未見」是指在設定檔裡沒找到，對方仍可能在網站後台另外設定。四個樣本不能代表整個市場。

| 項目（白話） | Boilerplate | Cal | Dub | next-forge | 我們 |
| --- | --- | --- | --- | --- | --- |
| 單元測試：檢查一小段程式 | Vitest | Vitest | Vitest | Vitest | 有，Node 內建工具 |
| 界面測試：自動操作瀏覽器 | Playwright | Playwright | Playwright | 未見 | 有，Playwright（剛加入） |
| CI：上傳程式時自動檢查 | 有 | 有，很多項 | 有 | 只有發布流程 | 有，含真實資料庫測試 |
| 依賴更新：自動提議更新套件 | Dependabot | 未見 | 有執行紀錄 | Dependabot | 有，2026-12-23 啟用 |
| CodeQL：GitHub 掃描程式漏洞 | 未見 | 未見，另查套件漏洞 | 有 | 有 | 無 |
| 錯誤監控：網站出錯時通知 | Sentry | Sentry、Axiom | Axiom | Sentry、Logtail | 無，只有 Vercel 紀錄 |
| 流量統計：有多少人來 | 未見 | PostHog | 自家套件 | Vercel Analytics、PostHog | 無 |
| 請求次數限制：擋大量嘗試 | Arcjet（防護套件） | 有 | Upstash | Upstash | 無（K-03） |
| 出錯畫面 `error`／`global-error` | 後者 | 兩者 | 未見 | 後者 | 有（本次加入） |
| CSP：限制網頁能載入誰的程式 | 未見 | 有 | 未見 | 預設關閉 | 無，但有三個安全標頭 |
| `sitemap`／`robots`：給搜尋引擎看 | 兩者 | robots | 兩者 | 兩者 | 無 |
| 無障礙檢查：視障等使用者能否操作 | Storybook 外掛 | 未見 | 未見 | 未見 | 只有 ESLint 的基本規則 |
| Knip：找出沒用到的程式 | 有 | 未見 | 未見 | 未見 | 無 |
| 提交前檢查：存檔前先跑檢查 | Lefthook | Husky | 未見 | 未見 | 無，由 CI 負責 |
| 運作監控：網站掛掉時通知 | 未見 | Checkly | 未見 | 未見 | 無 |
| 資料庫備份 | 未查到 | 未查到 | 未查到 | 未查到 | 未確認（K-05） |

另外，GitHub 的**密鑰掃描**（發現密碼被誤傳時警告並阻擋）在我們的專案**已經開啟**。

**測試工具的調查數字**（State of JS 2025）。「用過」不等於「現在正在用」，「滿意」是用過且表態的人中給正面評價的比例：

| | Jest | Vitest | Playwright | Node 內建 |
| --- | --- | --- | --- | --- |
| 用過 | 75% | 54% | 50% | 12% |
| 滿意 | 65% | 97% | 94% | 84% |

我們的 Playwright 是主流選擇；Node 內建工具較少人用，但不用安裝，滿意度也不低，沒有理由更換。

## 值得現在加

依順序做，每項可獨立完成。

### 1. 更新 Next.js（最優先）

- **問題**：GitHub 漏洞資料庫中，16.1.4 有 45 筆公告，其中 4 筆為「嚴重」。多數有前提，例如使用圖片最佳化、特定快取功能或自架 Windows 伺服器，而我們的程式沒有主動使用前兩者，也部署在 Vercel，所以**實際風險應該較低，但沒有逐筆驗證**。會員頁的登入檢查也有被繞過的公告；會員資料另由 API 自行驗證，不會因此外洩。
- **代價**：約改兩個檔案，再完整測一次。免費，不需帳號。
- **怎麼做**：在 `package.json` 把 `next` 與 `eslint-config-next` 一起改為 16.5.3（查證當日最新版，查無已知漏洞；最低不可低於 16.4.5），並把 `zod` 更新到 4.6.6 以上（檢查輸入資料的套件，現有版本有 1 筆「高」風險公告）。執行 `pnpm install` 更新 `pnpm-lock.yaml`，再跑 `pnpm check`、`pnpm build`、`pnpm size`、`pnpm test:db`、`pnpm test:e2e`。

### 2. 開啟漏洞通知（Dependabot alerts 與 security updates）

- **好處**：第 1 項這種情況，以後 GitHub 會主動通知並提出修正，不必靠人發現。每月一次的一般更新不能取代它。
- **代價**：主人在 GitHub 按兩個開關，步驟見 [ci-cd.md](ci-cd.md)「主人要做的一次性設定」。免費，不改檔案。新版合併到 `main` 之前，通知可能包含舊版才有的套件。

### 3. 出錯畫面

- **好處**：頁面程式出錯時，顯示看得懂的說明和「再試一次」，而不是 Next.js 的預設錯誤頁。Next.js 官方上線清單也列出這一項。
- **代價**：兩個小檔案，免費，不需帳號。
- **怎麼做**（先完成第 1 項，因為「重試」的正式寫法 `retry` 從 16.3 才有）：
  - 新增 `src/app/error.tsx`：沿用 `notFoundView.tsx` 的版面，文字加到 `src/lib/i18n/locales/` 的 `zh.json`、`en.json`、`ja.json`。
  - 新增 `src/app/global-error.tsx`：整個外框都壞掉時才出現。必須自帶 `<html>`、`<body>` 與樣式，並直接寫三種語言的短句，不依賴可能已經壞掉的翻譯功能。
  - 補一項測試，並用 `pnpm size` 確認下載量。

### 4. 限制登入嘗試次數（K-03）

- **好處**：擋住有人用程式大量猜密碼、大量註冊或狂寄重設信。
- **代價**：主人在 Vercel 後台設定，不改程式。免費方案可設 1 條規則、內含 100 萬次請求。它按網路位址計算，共用網路的人會合併計算，也擋不住換位址的攻擊者。
- **怎麼做**：Vercel 專案 → Firewall → Configure → New Rule。條件為「路徑開頭是 `/api/auth/`」且「方法是 POST」，動作選 Rate Limit，按 IP 計算。可從 10 分鐘 20 次開始（這是建議值，不是官方數字），先選 Log 只記錄，確認沒有誤傷再改為阻擋。完成後更新 `docs/project-status.md` 的 K-03。

### 5. 資料庫備份（K-05）

- **好處**：程式壞了可以退回，會員、收藏和回報刪掉就回不來。上線 0.2.0 前、清理舊店家前都應該先備份。
- **代價**：主人先登入 MongoDB Atlas 查看方案。
  - 免費方案（M0）：官方有付費備份，每天 0.10 美元、每月最多 3 美元，但仍在小範圍試行，不一定看得到。
  - 也可用官方工具 `mongodump` 免費手動匯出。它的說明頁沒有寫明是否支援 M0，要實際試一次。
- **怎麼做**：試一次匯出，並**還原到測試資料庫確認可用**，再把步驟寫進 `docs/maintenance.md`。備份檔含會員 email，不可放進公開的 GitHub。資料變動很少，重大改動前手動備份即可，不必做自動排程。

## 以後再說

| 項目 | 好處 | 代價與費用 | 什麼時候再做 |
| --- | --- | --- | --- |
| 允許手指放大＋無障礙檢查 | 目前 `src/app/layout.tsx` 禁止放大頁面，視力不佳的人不方便。`@axe-core/playwright` 可在界面測試中自動找出部分問題 | 免費、不需帳號；要用真實手機確認地圖與輸入框 | 下次改畫面時，優先度最高 |
| 分享預覽圖（OG 圖） | 把網址貼到聊天或社群時會出現圖片，對展示作品有幫助 | 免費；加一張圖與網址設定 | 準備對外分享時 |
| 流量統計（Vercel Analytics） | 知道有沒有人來 | 免費方案每月 5 萬次、保留 1 個月；要在後台開啟、加一個套件，頁面會多下載一點 | 上線後想知道使用情況時 |
| 真實速度統計（Speed Insights） | 看訪客實際感受的速度 | 免費方案只有總分，細項每月 10 美元起，還須付費方案 | 上線後；先用免費的 Lighthouse 手動測即可 |
| 錯誤監控（Sentry） | 出錯時主動通知。Vercel 免費方案的紀錄**只保留 1 小時**，事後很難查 | 免費方案 5,000 筆錯誤、1 人；要註冊帳號，頁面會變大 | 有固定使用者，或出現查不到原因的錯誤時 |
| 運作監控（如 UptimeRobot） | 網站掛掉時通知 | 免費方案 50 個監控、每 5 分鐘一次；要註冊帳號 | 對外推廣後 |
| CodeQL | 掃描程式中的漏洞寫法 | 公開專案免費，在 GitHub 按幾下；但結果要懂程式的人或 AI 判讀 | 前五項完成後 |
| Knip | 找出重構後遺留的無用程式 | 免費；可能誤判，刪除前要核對 | 重構合併後跑一次，不必常駐 |
| `sitemap`／`robots` | 幫助搜尋引擎收錄 | 免費，兩個小檔案 | 想從搜尋引擎獲得訪客時。目前頁面主要是地圖，可收錄的文字很少 |

## 不需要

| 項目 | 為什麼不適合這個網站 |
| --- | --- |
| 完整的 CSP | 官方的嚴格做法要求每頁現場產生，會失去這次重構換來的靜態頁速度；不必現場產生的做法仍在實驗階段。寬鬆做法要允許網頁內嵌程式，保護有限，還可能弄壞 Google 地圖。現有標頭已能防止網站被嵌入別人的頁面 |
| 提交前檢查（Lefthook、Husky） | 主人不寫程式，AI 會執行檢查，CI 也會再查一次 |
| Renovate | 和 Dependabot 功能重疊，選一個就好 |
| 改用 Vitest 或 Jest | 現有測試能用，更換只會增加套件，不會多抓到錯誤 |
| Upstash、Arcjet 等限制次數服務 | 要多一個帳號與套件；Vercel 內建的一條規則已夠用 |
| Storybook、Chromatic、Codecov | 分別是元件展示、逐像素比對畫面、測試覆蓋率報表，主要幫助多人協作 |
| 自動發版、提交訊息檢查 | 為多人頻繁發布設計；我們手動更新 `CHANGELOG.md` 即可 |

## 查不到或未驗證

- 「多少比例的 Next.js 產品使用某工具」：沒有找到可靠統計，所以本文不寫比例。
- 四個專案如何備份資料庫、後台另開了什麼：公開檔案看不到。
- 各工具加入後會讓我們的頁面變大多少：未安裝，沒有量測。
- Vercel 是否已在平台端擋下所有上述漏洞：未查到。針對 2026 年 5 月那一批，Vercel 明說只有更新才算完整解決。

## 來源

- Next.js：[上線清單](https://nextjs.org/docs/app/guides/production-checklist)、[出錯畫面](https://nextjs.org/docs/app/api-reference/file-conventions/error)、[CSP](https://nextjs.org/docs/app/guides/content-security-policy)、[robots](https://nextjs.org/docs/app/api-reference/file-conventions/metadata/robots)、[2026 年 11 月安全更新](https://nextjs.org/blog/november-2026-security-release)
- 漏洞：[GitHub 上的 next 公告](https://github.com/advisories?query=ecosystem%3Anpm+affects%3Anext)、[zod 公告](https://github.com/advisories/GHSA-mrhx-c7xc-m3w5)、[Vercel 2026 年 5 月說明](https://vercel.com/changelog/next-js-may-2026-security-release)
- 開源專案：[Next-js-Boilerplate](https://github.com/ixartz/Next-js-Boilerplate)、[cal.diy](https://github.com/calcom/cal.diy)、[dub](https://github.com/dubinc/dub)、[next-forge](https://github.com/vercel/next-forge)（各看 `package.json`、`.github` 與檔案清單）
- 調查：[State of JS 2025 測試工具](https://2025.stateofjs.com/en-US/libraries/testing/)（數字取自該頁內含的圖表資料）
- GitHub：[公開專案的免費安全功能](https://docs.github.com/en/get-started/learning-about-github/about-github-advanced-security)、[Dependabot 安全更新](https://docs.github.com/en/code-security/dependabot/dependabot-security-updates/configuring-dependabot-security-updates)、[密鑰掃描](https://docs.github.com/en/code-security/secret-scanning/introduction/about-secret-scanning)、[CodeQL 設定](https://docs.github.com/en/code-security/code-scanning/enabling-code-scanning/configuring-default-setup-for-code-scanning)
- Vercel：[次數限制](https://vercel.com/docs/vercel-firewall/vercel-waf/rate-limiting)、[流量統計費用](https://vercel.com/docs/analytics/limits-and-pricing)、[速度統計費用](https://vercel.com/docs/speed-insights/limits-and-pricing)、[紀錄保留時間](https://vercel.com/docs/logs/runtime)
- MongoDB：[免費方案備份](https://www.mongodb.com/docs/atlas/backup/cloud-backup/free-cluster-backup/)、[mongodump](https://www.mongodb.com/docs/database-tools/mongodump/)
- 其他：[Playwright 無障礙測試](https://playwright.dev/docs/accessibility-testing)、[W3C 文字放大要求](https://www.w3.org/WAI/WCAG22/Understanding/resize-text.html)、[Google 地圖與 CSP](https://developers.google.com/maps/documentation/javascript/content-security-policy)、[Sentry 價格](https://sentry.io/pricing/)、[UptimeRobot 價格](https://uptimerobot.com/pricing/)、[Knip](https://knip.dev/)、[Lefthook](https://lefthook.dev/)
