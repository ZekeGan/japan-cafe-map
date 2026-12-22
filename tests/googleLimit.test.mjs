import assert from 'node:assert/strict'
import { beforeEach, mock as fake, test } from 'node:test'
import { load } from './helpers.mjs'

// F-11：避免意外的 Google 費用

const { countGoogleCall, DAILY_LIMITS, GoogleLimitError } = await load(
  'src/lib/client/googleLimit.ts'
)
const { searchNearby, getPlace } = await load('src/lib/client/places.ts')

let saved
let calls
const at = (lat, lng = 139.767) => ({ lat, lng })

beforeEach(() => {
  saved = {}
  calls = { search: 0, details: 0 }
  globalThis.localStorage = {
    getItem: key => saved[key] ?? null,
    setItem: (key, value) => (saved[key] = value),
  }
  globalThis.window = globalThis
  globalThis.document = {
    createElement: () => ({}),
    head: { append: () => globalThis.__onGoogleMaps() },
  }
  class Place {
    static async searchNearby() {
      calls.search++
      return { places: [] }
    }
    async fetchFields() {
      calls.details++
      throw new Error('NOT_FOUND')
    }
  }
  globalThis.google = { maps: { places: { Place } } }
})

test('F-11 位置幾乎相同的搜尋沿用結果；移動較遠或範圍不同才再查詢', async () => {
  fake.timers.enable({ apis: ['Date'], now: new Date('2027-01-01T12:00:00') })
  await searchNearby(at(35.681), 1500)
  await searchNearby(at(35.6815), 1500) // 約 56 公尺
  assert.equal(calls.search, 1)
  await searchNearby(at(35.681), 500)
  assert.equal(calls.search, 2)
  await searchNearby(at(35.684), 1500) // 約 330 公尺
  assert.equal(calls.search, 3)
  fake.timers.reset()
})

test('F-11 到達每日上限後不再呼叫 Google，隔天恢復', async () => {
  fake.timers.enable({ apis: ['Date'], now: new Date('2027-01-02T12:00:00') })
  for (let i = 0; i < DAILY_LIMITS.search; i++) {
    await searchNearby(at(10 + i), 1500)
  }
  await assert.rejects(searchNearby(at(80), 1500), GoogleLimitError)
  assert.equal(calls.search, DAILY_LIMITS.search)

  // 模擬程式出錯，不斷重複查詢同一間找不到的店
  for (let i = 0; i < 1000; i++) await getPlace('gone').catch(() => {})
  assert.equal(calls.details, DAILY_LIMITS.details)

  fake.timers.setTime(new Date('2027-01-03T12:00:00').getTime())
  await searchNearby(at(80), 1500)
  assert.equal(calls.search, DAILY_LIMITS.search + 1)
  fake.timers.reset()
})

test('F-11 瀏覽器不能儲存資料時，上限仍有效', () => {
  fake.timers.enable({ apis: ['Date'], now: new Date('2027-01-04T12:00:00') })
  const blocked = () => {
    throw new Error('blocked')
  }
  globalThis.localStorage = { getItem: blocked, setItem: blocked }
  for (let i = 0; i < DAILY_LIMITS.search; i++) countGoogleCall('search')
  assert.throws(() => countGoogleCall('search'), GoogleLimitError)
  fake.timers.reset()
})
