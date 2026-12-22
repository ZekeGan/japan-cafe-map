import { randomUUID } from 'node:crypto'
import { fileURLToPath } from 'node:url'
import { expect, test as base, type Page } from '@playwright/test'
import bcrypt from 'bcryptjs'
import { SignJWT } from 'jose'
import { MongoClient, ObjectId } from 'mongodb'
import { DATABASE_URL, JWT_SECRET } from './env'

// 每個界面測試共用的工具：假 Google、隔離的資料，以及常用操作。

export { expect }
export const PASSWORD = 'Abcdefg1'

const client = new MongoClient(DATABASE_URL)
export const collection = (name: string) => client.db().collection(name)

type Shops = { alpha: string; beta: string; closed: string }

export class App {
  /** 每個測試使用自己的店家編號，彼此同時執行也不干擾 */
  readonly shops: Shops
  constructor(readonly page: Page) {
    const id = randomUUID().slice(0, 13)
    this.shops = {
      alpha: `place-${id}-alpha`,
      beta: `place-${id}-beta`,
      closed: `place-${id}-closed`,
    }
  }

  async prepare() {
    // 任何對外連線一律擋下，避免測試影響真實服務
    await this.page.route(/^https?:\/\/(?!localhost)/, route => route.abort())
    await this.page.route('https://maps.googleapis.com/**', route =>
      route.fulfill({
        contentType: 'text/javascript',
        path: fileURLToPath(
          new URL('../../src/dev/fakeGoogle.js', import.meta.url)
        ),
      })
    )
    const { alpha, beta, closed } = this.shops
    const shop = (id: string, name: string, lng: number, status: string) => ({
      id,
      displayName: name,
      shortFormattedAddress: `${name} Street`,
      googleMapsURI: `https://maps.google.com/?q=${id}`,
      businessStatus: status,
      location: { lat: 35.681, lng },
    })
    await this.page.addInitScript(
      shops => {
        Object.assign(window, {
          __fake: {
            shops,
            state: { searches: [], details: [], maps: 0, searchFails: false },
          },
        })
      },
      [
        shop(alpha, 'Alpha Cafe', 139.763, 'OPERATIONAL'),
        shop(beta, 'Beta Cafe', 139.767, 'OPERATIONAL'),
        shop(closed, 'Closed Cafe', 139.771, 'CLOSED_TEMPORARILY'),
      ]
    )
  }

  // ---------- 畫面元素 ----------

  button = (name: string | RegExp) =>
    this.page.getByRole('button', { name, exact: typeof name === 'string' })
  marker = (name: string) =>
    this.page.locator('button[data-lat]').and(this.page.getByLabel(name))
  get markers() {
    return this.page.locator('button[data-lat]')
  }
  get drawer() {
    return this.page.getByRole('dialog')
  }
  get searchButton() {
    return this.button('Search This Area')
  }

  // ---------- 常用操作 ----------

  async openMap() {
    await this.page.goto('/map')
    await expect(this.searchButton).toBeVisible()
  }
  async search() {
    await this.openMap()
    await this.searchButton.click()
    await expect(this.markers).toHaveCount(3)
  }
  async openShop(name = 'Alpha Cafe') {
    await this.search()
    await this.marker(name).click()
    await expect(this.drawer.getByRole('heading', { name })).toBeVisible()
    await this.settle()
  }
  /** 等抽屜動畫結束，座標才會固定 */
  settle = () =>
    this.drawer.evaluate(element =>
      Promise.all(element.getAnimations().map(item => item.finished))
    )
  async drag(distance: number) {
    const box = (await this.drawer.boundingBox())!
    const x = box.x + box.width / 2
    await this.page.mouse.move(x, box.y + 20)
    await this.page.mouse.down()
    await this.page.mouse.move(x, box.y + 20 + distance, { steps: 5 })
    await this.page.mouse.up()
  }
  /** 讓某個 API 失敗 */
  breakApi = (url: string | RegExp, status = 503) =>
    this.page.route(url, route =>
      route.fulfill({ status, json: { error: 'UNAVAILABLE' } })
    )

  // ---------- 直接準備資料 ----------

  async addCafe(placeId: string, stats: object = {}) {
    const _id = new ObjectId()
    await collection('Cafe').insertOne({
      _id,
      googlePlaceId: placeId,
      createdAt: new Date(),
      ...stats,
    })
    return _id
  }
  async addUser(extra: object = {}) {
    const _id = new ObjectId()
    const email = `${_id}@example.com`
    const password = await bcrypt.hash(PASSWORD, 4)
    const createdAt = new Date()
    await collection('User').insertOne({
      _id,
      email,
      password,
      createdAt,
      ...extra,
    })
    return { _id, email }
  }
  /** 建立會員並直接成為登入狀態，不必每次都操作登入畫面 */
  async signIn() {
    const user = await this.addUser()
    const value = await new SignJWT({ sub: user._id.toString() })
      .setProtectedHeader({ alg: 'HS256' })
      .setExpirationTime('1h')
      .sign(new TextEncoder().encode(JWT_SECRET))
    await this.page
      .context()
      .addCookies([{ name: 'auth-token', value, url: 'http://localhost:3200' }])
    return user
  }
}

export const test = base.extend<{ app: App }, { database: void }>({
  app: async ({ page }, provide) => {
    const app = new App(page)
    const crashes: Error[] = []
    page.on('pageerror', error => crashes.push(error))
    await app.prepare()
    await provide(app)
    // 任何測試中，網頁都不該出現未處理的程式錯誤
    expect(crashes).toEqual([])
  },
  database: [
    async ({}, provide) => {
      await client.connect()
      await provide()
      await client.close()
    },
    { scope: 'worker', auto: true },
  ],
})
