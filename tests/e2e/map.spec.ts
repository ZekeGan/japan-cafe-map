import { collection, expect, test } from './app'

test('F-01 首頁導向地圖，並載入 Google 地圖', async ({ app, page }) => {
  await page.goto('/')
  await expect(page).toHaveURL('/map')
  await expect(app.searchButton).toBeVisible()
})

test('F-01 Google 地圖載入失敗時顯示說明，而不是空白', async ({
  app,
  page,
}) => {
  await page.route('https://maps.googleapis.com/**', route => route.abort())
  await page.goto('/map')
  await expect(page.getByText('Failed to load the map')).toBeVisible()
  await expect(app.searchButton).toBeHidden()
})

test('F-01 同意定位後移到目前位置並顯示藍點', async ({ app, page }) => {
  await page.context().grantPermissions(['geolocation'])
  await page.context().setGeolocation({ latitude: 35.6812, longitude: 139.766 })
  await app.openMap()
  await app.button('Relocate').click()
  await expect(page.locator('div[data-lat="35.6812"]')).toBeVisible()
})

test('F-01 拒絕定位時顯示通知、沒有藍點，地圖仍可搜尋', async ({
  app,
  page,
}) => {
  await app.openMap()
  await app.button('Relocate').click()
  await expect(page.locator('[popover] p')).toBeVisible()
  await expect(page.locator('div[data-lat]')).toHaveCount(0)
  await app.searchButton.click()
  await expect(app.markers).toHaveCount(3)
})

test('F-01 離開再返回地圖，已搜尋的店家仍在', async ({ app, page }) => {
  await app.search()
  await page.getByRole('link', { name: 'Login' }).click()
  await expect(page).toHaveURL('/login')
  await page.getByRole('link', { name: 'Map', exact: true }).click()
  await expect(app.markers).toHaveCount(3)
})

test('F-02 搜尋成功後收起按鈕，移動或縮放後再出現', async ({ app, page }) => {
  const zoomTo = (zoom: number) => page.evaluate(`window.__map.zoomTo(${zoom})`)
  await app.search()
  await expect(app.searchButton).toBeHidden()

  await page.evaluate(`window.__map.emit('dragend')`)
  await expect(app.searchButton).toBeVisible()
  await zoomTo(14)
  await expect(app.searchButton).toBeHidden()
  await zoomTo(17)
  await app.searchButton.click()
  await expect(app.searchButton).toBeHidden()

  const radii = await page.evaluate(
    `window.__fake.state.searches.map(item => item.radius)`
  )
  expect(radii).toEqual([1500, 500])
})

test('F-02 搜尋途中移動地圖，完成後仍可搜尋新位置', async ({ app, page }) => {
  let finish = () => {}
  const waiting = new Promise<void>(resolve => (finish = resolve))
  await page.route('**/api/cafe?*', async route => {
    await waiting
    await route.continue()
  })
  await app.search()
  await page.evaluate(`window.__map.emit('dragend')`)
  const answered = page.waitForResponse('**/api/cafe?*')
  finish()
  await answered
  await expect(app.searchButton).toBeVisible()
})

test('F-02 搜尋不寫入資料庫', async ({ app }) => {
  await app.search()
  const saved = await collection('Cafe').countDocuments({
    googlePlaceId: { $in: Object.values(app.shops) },
  })
  expect(saved).toBe(0)
})

test('F-02 Google 搜尋失敗時保留按鈕，可以重試', async ({ app, page }) => {
  await app.openMap()
  await page.evaluate(`window.__fake.state.searchFails = true`)
  await app.searchButton.click()
  await expect(page.getByText('Failed to load nearby cafes')).toBeVisible()
  await page.evaluate(`window.__fake.state.searchFails = false`)
  await app.searchButton.click()
  await expect(app.markers).toHaveCount(3)
})

test('F-02 資料庫故障時仍顯示店家並通知', async ({ app, page }) => {
  await app.breakApi('**/api/cafe?*')
  await app.search()
  await expect(
    page.getByText('Community data is temporarily unavailable')
  ).toBeVisible()
})

test('F-02 歇業店家的標記有不同外觀與說明', async ({ app }) => {
  await app.search()
  await expect(app.marker('Closed Cafe(closed)')).toBeVisible()
  await expect(app.marker('Closed Cafe').locator('.bg-gray-500')).toBeVisible()
  await expect(app.marker('Alpha Cafe').locator('.bg-gray-500')).toHaveCount(0)
})

test('F-03 六種篩選都只留下符合的店，並告知幾家沒有資料', async ({
  app,
  page,
}) => {
  await app.addCafe(app.shops.alpha, {
    hasWifi: true,
    outletCoverage: 'SOME',
    smokingAreaType: 'OUTDOOR',
    timeLimit: false,
    isBookingRequired: false,
    minConsumption: false,
  })
  await app.addCafe(app.shops.beta, {
    hasWifi: false,
    outletCoverage: 'NONE',
    smokingAreaType: 'NONE',
    timeLimit: true,
    isBookingRequired: true,
    minConsumption: true,
  })
  await app.search()

  for (const name of [
    'Wi-Fi',
    'Outlets',
    'Smoking Area',
    'No Time Limit',
    'No Booking',
    'One Drink',
  ]) {
    await app.button(name).click()
    await expect(app.markers, name).toHaveCount(1)
    await expect(app.marker('Alpha Cafe'), name).toBeVisible()
    await expect(page.getByText('1 more cafes have no data yet')).toBeVisible()
    await app.button(name).click()
    await expect(app.markers, name).toHaveCount(3)
  }
})

for (const [locale, text] of [
  ['en-US', 'Search This Area'],
  ['ja-JP', 'このエリアを検索'],
  ['zh-TW', '搜尋此區域'],
  ['fr-FR', 'Search This Area'],
] as const) {
  test.describe(() => {
    test.use({ locale })
    test(`F-10 瀏覽器語言 ${locale}`, async ({ app, page }) => {
      await page.goto('/map')
      await expect(app.button(text)).toBeVisible()
    })
  })
}

test('F-10 上次選擇的語言優先於瀏覽器語言', async ({ app, page }) => {
  await page.addInitScript(() => localStorage.setItem('lang', 'ja'))
  await page.goto('/map')
  await expect(app.button('このエリアを検索')).toBeVisible()
  await expect(page.locator('html')).toHaveAttribute('lang', 'ja')
})

test('畫面不會超出螢幕寬度', async ({ app, page }) => {
  await app.signIn()
  for (const path of ['/map', '/profile', '/favorite', '/login', '/register']) {
    await page.goto(path)
    await expect(page.locator('nav')).toBeVisible()
    const overflow = await page.evaluate(
      () => document.documentElement.scrollWidth - window.innerWidth
    )
    expect(overflow, path).toBeLessThanOrEqual(0)
  }
})

test('頁面程式出錯時顯示說明，按「再試一次」可恢復', async ({ app, page }) => {
  await app.signIn()
  await page.route('**/api/auth/me', route =>
    route.fulfill({ json: { user: { favorites: null } } })
  )
  await page.goto('/favorite')
  await expect(page.getByText('Something went wrong')).toBeVisible()
  await page.unroute('**/api/auth/me')
  await app.button('Try again').click()
  await expect(page.getByText('No favorite cafes yet')).toBeVisible()
})
