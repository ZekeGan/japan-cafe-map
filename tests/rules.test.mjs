import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import path from 'node:path'
import { test } from 'node:test'
import { blankReport, load, root } from './helpers.mjs'

const { summarizeReports } = await load('src/lib/cafeStats.ts')
const { matchesFilters, isUnknown } = await load('src/lib/filters.ts')
const { EMPTY_STATS, isBlank } = await load('src/lib/cafe.ts')
const rules = await load('src/lib/rules.ts')

test('R-01 彙整：多數決', () => {
  const votes = [{ hasWifi: false }, { hasWifi: true }, { hasWifi: true }]
  assert.equal(summarizeReports(votes).hasWifi, true)
})

test('R-02 彙整：同票時以較新的回報為準，結果穩定', () => {
  assert.equal(
    summarizeReports([{ hasWifi: true }, { hasWifi: false }]).hasWifi,
    true
  )
  assert.equal(
    summarizeReports([{ noiseLevel: 'QUIET' }, { noiseLevel: 'VIBRANT' }])
      .noiseLevel,
    'QUIET'
  )
})

test('R-03 彙整：沒有人回答的欄位不會輸出，既有資料不被蓋掉', () => {
  assert.deepEqual(summarizeReports([blankReport]), {})
  assert.deepEqual(summarizeReports([{ ...blankReport, timeLimit: false }]), {
    timeLimit: false,
  })
})

test('R-04 彙整：菸品需超過 20% 回報者提到', () => {
  const others = Array(5).fill({ allowCigaretteType: ['VAPE'] })
  assert.deepEqual(
    summarizeReports([{ allowCigaretteType: ['OTHER'] }, ...others])
      .allowCigaretteType,
    ['VAPE']
  )
})

test('F-03 篩選：無預約、一杯飲料、無時限的方向正確', () => {
  const free = {
    ...EMPTY_STATS,
    isBookingRequired: false,
    minConsumption: false,
    timeLimit: false,
  }
  const strict = {
    ...EMPTY_STATS,
    isBookingRequired: true,
    minConsumption: true,
    timeLimit: true,
  }
  for (const key of ['noBookingRequired', 'minConsumption', 'timeLimit']) {
    assert.equal(matchesFilters(free, [key]), true, key)
    assert.equal(matchesFilters(strict, [key]), false, key)
    assert.equal(matchesFilters(EMPTY_STATS, [key]), false, key)
  }
})

test('F-03 篩選：多個條件符合任一個即可；沒選時全部顯示', () => {
  const wifiOnly = { ...EMPTY_STATS, hasWifi: true, outletCoverage: 'NONE' }
  assert.equal(matchesFilters(wifiOnly, ['wifi', 'powerOutlets']), true)
  assert.equal(matchesFilters(wifiOnly, ['powerOutlets']), false)
  assert.equal(matchesFilters(EMPTY_STATS, []), true)
})

test('F-03 篩選：只把完全沒有資料的店算成「暫無資料」', () => {
  assert.equal(isUnknown(EMPTY_STATS, ['wifi']), true)
  assert.equal(isUnknown({ ...EMPTY_STATS, hasWifi: false }, ['wifi']), false)
  assert.equal(isUnknown(EMPTY_STATS, []), false)
})

test('輸入規則：email、密碼、店家編號', () => {
  assert.equal(rules.isEmail('a@b.co'), true)
  assert.equal(rules.isEmail('a@b'), false)
  assert.equal(rules.isStrongPassword('Abcdefg1'), true)
  for (const weak of ['Abcdef1', 'abcdefg1', 'ABCDEFG1', 'Abcdefgh']) {
    assert.equal(rules.isStrongPassword(weak), false, weak)
  }
  assert.equal(rules.isPlaceId('ChIJN1t_tDeuEmsRUsoyG83frY4'), true)
  assert.equal(rules.isPlaceId('a'.repeat(24)), false)
  assert.equal(rules.isPlaceId('../../etc/passwd'), false)
  assert.equal(isBlank(EMPTY_STATS), true)
  assert.equal(isBlank({ ...EMPTY_STATS, hasWifi: false }), false)
})

test('F-10 三種語言的翻譯項目完全一致，且沒有空白', () => {
  const read = lang =>
    JSON.parse(
      readFileSync(path.join(root, `src/lib/i18n/locales/${lang}.json`), 'utf8')
    )
  const keys = (value, prefix = '') =>
    Object.entries(value).flatMap(([key, item]) => {
      if (typeof item === 'object') return keys(item, `${prefix}${key}.`)
      assert.ok(item.trim(), `${prefix}${key} 是空白`)
      return `${prefix}${key}`
    })
  assert.deepEqual(keys(read('zh')), keys(read('en')))
  assert.deepEqual(keys(read('ja')), keys(read('en')))
})

test('F-10 語言選擇：上次選擇優先，其次瀏覽器，最後英文', async () => {
  const { pickLocale } = await load('src/lib/client/i18n.ts')
  assert.equal(pickLocale('ja', ['zh-TW']), 'ja')
  assert.equal(pickLocale(null, ['fr-FR', 'zh-TW']), 'zh')
  assert.equal(pickLocale('xx', ['fr']), 'en')
})
