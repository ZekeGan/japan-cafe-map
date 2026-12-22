# 自動檢查與上線（CI/CD）

最後更新：2026-12-23。**目前狀態：設定檔已寫好，尚未在 GitHub 上執行過；下方的一次性設定完成前，推送到 `main` 仍會直接上線。**

- **CI（自動檢查）**：每次上傳程式，GitHub 用一台乾淨的電腦自動測一遍。
- **CD（自動上線）**：檢查通過後，Vercel 自動把新版本換上正式網站。

## 每項檢查在防什麼

四項同時進行，互不等待。設定在 `.github/workflows/ci.yml`。

| 檢查                 | 做什麼                    | 防什麼                                                                      |
| -------------------- | ------------------------- | --------------------------------------------------------------------------- |
| 風格、型別、單元測試 | `pnpm check`              | 打錯字、資料格式不符、計算規則或權限被改壞                                  |
| 建置與下載量         | `pnpm build`、`pnpm size` | 無法上線的程式、頁面變得太大而變慢                                          |
| 資料庫測試           | `pnpm test:db`            | 收藏、回報、註冊存錯資料。使用臨時資料庫，不碰正式資料                      |
| 界面測試             | `pnpm test:e2e`           | 按鈕沒反應、流程走不完。由程式操作真的 Chrome，地圖是假的，不花 Google 費用 |
| **ci-passed**        | 確認以上四項全部成功      | GitHub 與 Vercel 只看這一項。**名稱不可更改**                               |

檢查不需要任何密碼或金鑰。

## 從修改到上線

```mermaid
flowchart LR
  A[在另一條分支修改] --> B[開 PR]
  B --> C{ci-passed}
  C -- 紅 --> A
  C -- 綠 --> D[合併到 main]
  D --> E[Vercel 建置新版本<br>先不換上]
  D --> F{再檢查一次}
  E --> G[換上正式網站]
  F -- 綠 --> G
  F -- 紅 --> H[正式網站維持舊版]
```

第一關由 GitHub 擋住合併，第二關由 Vercel 擋住上線。

## 主人要做的一次性設定

請依序進行。選單名稱取自 2026-12-23 的官方文件，畫面可能略有不同。

**第 0 步：讓檢查先跑過一次。** 請 AI 推送分支並開 PR，等 `ci-passed` 變綠，**先不要合併**。

**第 1 步：GitHub，沒通過就不能合併。** 公開儲存庫免費可用。

1. 開啟 GitHub 上的專案 → **Settings** → 左側 **Rulesets** → 再點 **Rulesets**。
2. **New ruleset** → **New branch ruleset**，名稱填 `main`，狀態改為 **Active**。
3. **Bypass list** 保持空白，代表沒有人可以跳過。
4. **Target branches** → **Add a target** → 選擇預設分支（default branch）。
5. 勾選要求先開 PR 的規則（Require a pull request before merging）。需要的核准人數設為 **0**，因為自己不能核准自己的 PR。
6. 勾選 **Require status checks before merging**，輸入 `ci-passed`，按 **＋** 加入。
7. 按最下方的 **Create**。

**第 2 步：Vercel，沒通過就不換上正式網站。**

1. 開啟 Vercel 的專案 → **Settings** → **Environments** → **Production**，確認 **Auto-assign Custom Production Domains** 是開啟的。
2. **Settings** → **Build and Deployment** → **Deployment Checks** → **Add Checks**。
3. 選 **GitHub**，搜尋並選取 `ci-passed`，儲存。
4. 合併第 0 步的 PR，到 **Deployments** 確認新版本會等檢查通過才換上。

**免費的 Hobby 方案能否使用：未確認。** Vercel 公告寫「所有連結 GitHub 的專案都能使用」，但沒有點名 Hobby。若看不到或要求付費，跳過這步即可，第 1 步仍會擋住沒通過的程式。

**第 3 步（建議）：安全更新。** GitHub 專案的 **Settings** → **Advanced Security**，開啟 **Dependabot alerts** 與 **Dependabot security updates**。2026-12-23 查詢時兩者都是關閉的。

## 套件更新（Dependabot）

GitHub 每月自動開最多兩個 PR：一個是套件的小版本，一個是檢查流程用的工具。綠色就可以合併，紅色就請 AI 看。大版本不會自動開 PR，需要時請 AI 評估。設定在 `.github/dependabot.yml`。

合併時請選 **Create a merge commit**。Vercel 的免費方案會核對「這次修改的作者」是不是帳號主人；公開儲存庫是否也受此限制，未確認。

## 檢查變紅時怎麼辦

紅色代表問題**被擋下來了**，正式網站不受影響（前提是上面的設定已完成）。

1. 在 PR 頁面點進紅色的那一項，複製最後幾十行訊息交給 AI。
2. 如果是界面測試：**Actions** → 點該次執行 → 最下方 **Artifacts** 下載 `test-results`（保留 7 天），一併交給 AI。裡面有當時的操作紀錄。
3. 看起來像網路問題（例如下載失敗），按 **Re-run failed jobs** 重跑一次。重跑後時好時壞，代表測試或程式真的有問題，不要一直重跑。

不要為了變綠而刪除測試或調高上限。Vercel 有跳過檢查的 **Force Promote**，只在正式網站已經壞掉、必須立刻修復時使用。

## 上線後才發現問題

見操作手冊的[復原到上一版](maintenance.md#復原到上一版)。Vercel 復原後會**停止自動換上新版本**；修好後，要在 Vercel 手動 Promote 新版本，才會恢復自動上線。

## 查證來源

[Vercel Deployment Checks](https://vercel.com/docs/deployment-checks)、[Vercel 公告](https://vercel.com/changelog/block-vercel-deployment-promotions-with-github-actions)、[Vercel Instant Rollback](https://vercel.com/docs/instant-rollback)、[GitHub Rulesets](https://docs.github.com/en/repositories/configuring-branches-and-merges-in-your-repository/managing-rulesets/creating-rulesets-for-a-repository)、[Dependabot 支援 pnpm 7–12](https://docs.github.com/en/code-security/dependabot/ecosystems-supported-by-dependabot/supported-ecosystems-and-repositories)
