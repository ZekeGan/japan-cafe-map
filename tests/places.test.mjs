import assert from 'node:assert/strict'
import { test } from 'node:test'
import { load } from './helpers.mjs'

test('Google 規定：座標暫存超過 30 天就重新取得，取消收藏即清除', async () => {
  const day = 24 * 60 * 60 * 1000
  const saved = {
    'cafe-coords': JSON.stringify({
      fresh: [1, 2, Date.now() - 29 * day],
      expired: [3, 4, Date.now() - 31 * day],
      removed: [5, 6, Date.now()],
    }),
  }
  globalThis.localStorage = {
    getItem: key => saved[key] ?? null,
    setItem: (key, value) => (saved[key] = value),
  }
  const asked = []
  globalThis.window = globalThis
  globalThis.document = {
    createElement: () => ({}),
    head: { append: () => globalThis.__onGoogleMaps() },
  }
  class Place {
    constructor({ id }) {
      this.id = id
    }
    async fetchFields() {
      asked.push(this.id)
      if (this.id === 'gone') throw new Error('NOT_FOUND')
      this.location = { toJSON: () => ({ lat: 7, lng: 8 }) }
    }
  }
  globalThis.google = { maps: { places: { Place } } }

  const { locatePlaces } = await load('src/lib/client/places.ts')
  const found = await locatePlaces(['fresh', 'expired', 'gone'])
  assert.deepEqual(asked.sort(), ['expired', 'gone'])
  assert.deepEqual(
    found.map(item => [item.placeId, item.location.lat]),
    [
      ['fresh', 1],
      ['expired', 7],
    ]
  )
  assert.deepEqual(Object.keys(JSON.parse(saved['cafe-coords'])).sort(), [
    'expired',
    'fresh',
  ])
})
