import { collection, expect, test } from './app'

test('F-04 詳情顯示店名、地址、Google 連結，沒有資料時明說', async ({
  app,
}) => {
  await app.openShop()
  await expect(app.drawer.getByText('Alpha Cafe Street')).toBeVisible()
  await expect(
    app.drawer.getByRole('link', { name: 'Open in Google Maps' })
  ).toHaveAttribute('href', `https://maps.google.com/?q=${app.shops.alpha}`)
  await expect(app.drawer.getByText('No data')).toHaveCount(7)
})

test('F-04 設施的「是」與「否」顯示正確方向', async ({ app }) => {
  await app.addCafe(app.shops.alpha, {
    hasWifi: true,
    timeLimit: false,
    isBookingRequired: false,
    minConsumption: false,
  })
  await app.addCafe(app.shops.beta, {
    hasWifi: false,
    timeLimit: true,
    isBookingRequired: true,
    minConsumption: true,
  })
  await app.openShop('Alpha Cafe')
  for (const text of [
    'Wi-Fi available',
    'No time limit',
    'No booking required',
    'One drink minimum',
  ]) {
    await expect(app.drawer.getByText(text, { exact: true })).toBeVisible()
  }
  await app.page.keyboard.press('Escape')
  await expect(app.drawer).toBeHidden()

  await app.marker('Beta Cafe').click()
  for (const text of [
    'No Wi-Fi',
    'Time limited',
    'Booking required',
    'Package purchase required',
  ]) {
    await expect(app.drawer.getByText(text, { exact: true })).toBeVisible()
  }
})

test('F-04 抽屜：短拖彈回，長拖、背景、Esc 皆可關閉', async ({ app, page }) => {
  await app.openShop()
  await app.drag(60)
  await expect(app.drawer).toBeVisible()
  await app.settle()
  await app.drag(250)
  await expect(app.drawer).toBeHidden()

  await app.marker('Alpha Cafe').click()
  await expect(app.drawer).toBeVisible()
  await page.mouse.click(20, 20)
  await expect(app.drawer).toBeHidden()

  await app.marker('Alpha Cafe').click()
  await expect(app.drawer).toBeVisible()
  await page.keyboard.press('Escape')
  await expect(app.drawer).toBeHidden()
})

test('F-04 可分享的網址直接開啟店家；資料庫故障仍顯示店名', async ({
  app,
  page,
}) => {
  await app.addCafe(app.shops.alpha, { hasWifi: true })
  await page.goto(`/map/${app.shops.alpha}`)
  await expect(page.getByRole('heading', { name: 'Alpha Cafe' })).toBeVisible()
  await expect(page.getByText('Wi-Fi available')).toBeVisible()

  await app.breakApi('**/api/cafe?*')
  await page.reload()
  await expect(page.getByRole('heading', { name: 'Alpha Cafe' })).toBeVisible()
  await expect(page.getByText('Community data is')).toBeVisible()
})

test('F-04 舊網址轉到新網址', async ({ app, page }) => {
  const legacyId = await app.addCafe(app.shops.beta)
  await page.goto(`/map/${legacyId}`)
  await expect(page).toHaveURL(`/map/${app.shops.beta}`)
  await expect(page.getByRole('heading', { name: 'Beta Cafe' })).toBeVisible()
})

test('F-04 錯誤網址顯示 404，並可回到地圖', async ({ app, page }) => {
  for (const path of ['/nope', '/map/bad', `/map/${'0'.repeat(24)}`]) {
    await page.goto(path)
    await expect(page.getByRole('heading', { name: '404' }), path).toBeVisible()
  }
  await page.getByRole('link', { name: 'Go to Map' }).click()
  await expect(app.searchButton).toBeVisible()
})

test('F-08 收藏立即反應並存檔，地圖顯示愛心，可從清單移除', async ({
  app,
  page,
}) => {
  const user = await app.signIn()
  await app.addCafe(app.shops.alpha, { hasWifi: true })
  await app.openShop()
  const heart = app.drawer.getByRole('button', { name: 'Favorite' })
  await heart.click()
  await expect(heart).toHaveAttribute('aria-pressed', 'true')
  await expect
    .poll(() => collection('Favorite').countDocuments({ userId: user._id }))
    .toBe(1)

  // 重新整理後，不必搜尋也會出現在地圖上
  await page.reload()
  await expect(app.markers).toHaveCount(1)
  await expect(app.markers.locator('.bg-rose-500')).toBeVisible()

  await page.getByRole('link', { name: 'Favorite' }).click()
  const item = page.getByRole('listitem')
  await expect(item.getByRole('heading')).toHaveText('Alpha Cafe')
  await expect(item.getByText('Wi-Fi')).toBeVisible()
  await item.getByRole('button', { name: 'Remove' }).click()
  await expect(page.getByText('No favorite cafes yet')).toBeVisible()
  await expect
    .poll(() => collection('Favorite').countDocuments({ userId: user._id }))
    .toBe(0)
})

test('F-08 收藏失敗時還原並通知', async ({ app, page }) => {
  await app.signIn()
  await app.breakApi('**/api/favorite/**')
  await app.openShop()
  const heart = app.drawer.getByRole('button', { name: 'Favorite' })
  await heart.click()
  await expect(page.getByText('Operation failed')).toBeVisible()
  await expect(heart).toHaveAttribute('aria-pressed', 'false')
})

test('F-08/F-09 未登入時看不到收藏與回報按鈕', async ({ app }) => {
  await app.openShop()
  await expect(app.drawer.getByText('No data').first()).toBeVisible()
  await expect(app.drawer.getByRole('button')).toHaveCount(0)
})

test('F-09 回報：不可全空；失敗時保留內容；成功後更新且不能再報', async ({
  app,
  page,
}) => {
  const user = await app.signIn()
  await app.openShop()
  await app.button('Help edit shop info').click()
  const submit = app.button('Submit')
  const choose = (group: string, option: string) =>
    app.drawer
      .getByRole('group', { name: group })
      .getByRole('button', { name: option, exact: true })

  await submit.click()
  await expect(page.getByText('Please fill in at least one item')).toBeVisible()

  await choose('Wi-Fi available', 'Yes').click()
  await choose('Time limit', 'Unlimited').click()
  // 再按一次會取消選擇
  await choose('Noise level', 'Loud').click()
  await choose('Noise level', 'Loud').click()
  await choose('Allowed tobacco types', 'Vape').click()

  await app.breakApi('**/api/report')
  await submit.click()
  await expect(page.getByText('Could not submit the report')).toBeVisible()
  await expect(choose('Wi-Fi available', 'Yes')).toHaveAttribute(
    'aria-pressed',
    'true'
  )

  await page.unroute('**/api/report')
  await submit.click()
  await expect(app.drawer.getByText('1 people have reported')).toBeVisible()
  await expect(app.drawer.getByText('Wi-Fi available')).toBeVisible()
  await expect(app.drawer.getByText('No time limit')).toBeVisible()
  await expect(app.button('Help edit shop info')).toBeHidden()

  const saved = await collection('Report').findOne({ userId: user._id })
  expect(saved).toMatchObject({
    hasWifi: true,
    timeLimit: false,
    noiseLevel: null,
    allowCigaretteType: ['VAPE'],
  })
})
