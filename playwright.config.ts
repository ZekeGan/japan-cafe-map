import { defineConfig } from '@playwright/test'
import { DATABASE_URL, JWT_SECRET } from './tests/e2e/env'

// 自動操作真正的瀏覽器。使用電腦已安裝的 Chrome，不另外下載。
// 請先執行 pnpm build；做法見 docs/testing.md。

const PORT = 3200
const baseURL = `http://localhost:${PORT}`

export default defineConfig({
  testDir: 'tests/e2e',
  globalSetup: './tests/e2e/setup.ts',
  fullyParallel: true,
  forbidOnly: Boolean(process.env.CI),
  // 不自動重試：時好時壞的測試代表真的有問題
  retries: 0,
  workers: 4,
  timeout: 20_000,
  reporter: 'list',
  use: {
    baseURL,
    channel: 'chrome',
    locale: 'en-US',
    trace: 'retain-on-failure',
  },
  projects: [
    { name: 'mobile', use: { viewport: { width: 375, height: 812 } } },
    {
      // 桌面只重跑版面不同的地圖與店家頁，會員流程與螢幕大小無關
      name: 'desktop',
      testMatch: /(map|shop)\.spec\.ts/,
      use: { viewport: { width: 1280, height: 800 } },
    },
  ],
  webServer: {
    command: `node node_modules/next/dist/bin/next start -p ${PORT}`,
    url: `${baseURL}/login`,
    reuseExistingServer: false,
    // 覆蓋 .env，確保不會碰到正式資料庫，也不會真的寄信
    env: {
      DATABASE_URL,
      JWT_SECRET,
      RESEND_API_KEY: 'e2e-not-a-real-key',
      NEXT_PUBLIC_APP_URL: baseURL,
    },
  },
})
