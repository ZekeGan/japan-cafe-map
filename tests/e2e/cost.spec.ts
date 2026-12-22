import { expect, test } from './app'

// F-11：確認日常操作不會產生多餘的 Google 費用

const usage = () => {
  const { searches, details, maps } = (
    window as unknown as {
      __fake: {
        state: {
          searches: unknown[]
          details: { fields: string[] }[]
          maps: number
        }
      }
    }
  ).__fake.state
  return {
    searches: searches.length,
    details: details.map(item => item.fields.join()),
    maps,
  }
}

test('F-11 開啟、移動、縮放、篩選與返回地圖都不會自動搜尋，地圖只建立一次', async ({
  app,
  page,
}) => {
  await app.openMap()
  for (let i = 0; i < 20; i++) {
    await page.evaluate(`window.__map.emit('dragend')`)
    await page.evaluate(`window.__map.zoomTo(${15 + (i % 3)})`)
  }
  await app.button('Wi-Fi').click()
  await page.getByRole('link', { name: 'Login' }).click()
  await expect(page).toHaveURL('/login')
  await page.getByRole('link', { name: 'Map', exact: true }).click()
  await expect(app.searchButton).toBeVisible()
  expect(await page.evaluate(usage)).toEqual({
    searches: 0,
    details: [],
    maps: 1,
  })
})

test('F-11 同一位置重複搜尋、開啟已搜尋到的店家，都不再付費查詢', async ({
  app,
  page,
}) => {
  await app.search()
  for (let i = 0; i < 3; i++) {
    await page.evaluate(`window.__map.emit('dragend')`)
    await app.searchButton.click()
    await expect(app.button('Loading...')).toBeHidden()
  }
  await app.marker('Alpha Cafe').click()
  await expect(app.drawer.getByRole('heading')).toHaveText('Alpha Cafe')
  expect(await page.evaluate(usage)).toEqual({
    searches: 1,
    details: [],
    maps: 1,
  })
})

test('F-11 在地圖標示收藏時，只取較便宜的座標，且會暫存', async ({
  app,
  page,
}) => {
  await app.signIn()
  await app.addCafe(app.shops.alpha)
  await app.openShop()
  await app.drawer.getByRole('button', { name: 'Favorite' }).click()
  await page.waitForResponse('**/api/favorite/*')

  await page.reload()
  await expect(app.markers).toHaveCount(1)
  expect((await page.evaluate(usage)).details).toEqual(['location'])
  await page.reload()
  await expect(app.markers).toHaveCount(1)
  expect((await page.evaluate(usage)).details).toEqual([])
})

test('F-11 達到今日上限時顯示說明，不呼叫 Google', async ({ app, page }) => {
  await app.openMap()
  await page.evaluate(() =>
    localStorage.setItem(
      'google-usage',
      JSON.stringify({ day: new Date().toDateString(), search: 60, details: 0 })
    )
  )
  await app.searchButton.click()
  await expect(page.getByText("reached today's search limit")).toBeVisible()
  expect((await page.evaluate(usage)).searches).toBe(0)
})
