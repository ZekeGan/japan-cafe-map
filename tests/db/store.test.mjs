import assert from 'node:assert/strict'
import { after, before, test } from 'node:test'
import { blankReport, load } from '../helpers.mjs'

// 對真正的 MongoDB 讀寫。只接受本機資料庫，避免誤用正式資料。
const url = process.env.TEST_DATABASE_URL ?? ''
if (!/^mongodb:\/\/(127\.0\.0\.1|localhost)[:/]/.test(url)) {
  throw new Error('請把 TEST_DATABASE_URL 設為本機 MongoDB（需為 replica set）')
}
process.env.DATABASE_URL = url

const store = await load('src/lib/server/store.ts')
const db = await load('src/lib/server/db.ts')
const { ObjectId } = await import('mongodb')
const blank = { ...blankReport }
delete blank.placeId
let userId

before(async () => {
  await db.getClient().db().dropDatabase()
  // 與正式資料庫目前的索引相同
  await db.users().createIndex({ email: 1 }, { unique: true })
  await db.cafes().createIndex({ googlePlaceId: 1 }, { unique: true })
  await db.reports().createIndex({ cafeId: 1, userId: 1 }, { unique: true })
  await db.getClient().db().createCollection('Favorite')
  assert.equal(await store.createUser('Foo@Example.co', 'hash'), true)
  userId = (await store.findUserByEmail('foo@example.CO'))._id.toString()
})
after(async () => {
  await db.getClient().db().dropDatabase()
  await db.getClient().close()
})

test('email 不分大小寫，不能重複註冊', async () => {
  assert.equal(await store.createUser('FOO@example.co', 'hash'), false)
})

test('查詢不會建立店家；第一次收藏才建檔，且不含店名地址', async () => {
  assert.deepEqual(await store.findCafes(['place-read-only']), [])
  assert.equal(await db.cafes().countDocuments(), 0)
  await store.addFavorite(userId, 'place-favorite')
  const [cafe] = await db.cafes().find().toArray()
  assert.deepEqual(Object.keys(cafe).sort(), [
    '_id',
    'createdAt',
    'googlePlaceId',
  ])
})

test('同時按 10 次收藏也只有一筆；移除後歸零', async () => {
  const cafes = Array(10).fill('place-race')
  await Promise.all(cafes.map(id => store.addFavorite(userId, id)))
  const cafe = await db.cafes().findOne({ googlePlaceId: 'place-race' })
  const count = () => db.favorites().countDocuments({ cafeId: cafe._id })
  assert.equal(await count(), 1)
  await store.removeFavorite(userId, 'place-race')
  assert.equal(await count(), 0)
})

test('舊資料的收藏（隨機編號）不會被重複加入', async () => {
  const cafeId = new ObjectId()
  await db.cafes().insertOne({
    _id: cafeId,
    googlePlaceId: 'place-legacy',
    displayName: '舊店名',
    createdAt: new Date(),
  })
  await db.favorites().insertOne({
    _id: new ObjectId(),
    userId: new ObjectId(userId),
    cafeId,
    createdAt: new Date(),
  })
  await store.addFavorite(userId, 'place-legacy')
  assert.equal(await db.favorites().countDocuments({ cafeId }), 1)
  assert.equal(
    await store.findPlaceIdByLegacyId(cafeId.toString()),
    'place-legacy'
  )
})

test('回報：更新彙整、保留既有資料、同一人只能一次', async () => {
  await db.cafes().insertOne({
    _id: new ObjectId(),
    googlePlaceId: 'place-report',
    createdAt: new Date(),
    outletCoverage: 'MOST',
    hasWifi: false,
  })
  const report = { ...blank, hasWifi: true, noiseLevel: 'QUIET' }
  const cafe = await store.addReport(userId, 'place-report', report)
  assert.equal(cafe.hasWifi, true)
  assert.equal(cafe.noiseLevel, 'QUIET')
  assert.equal(cafe.outletCoverage, 'MOST', '沒有人回答的欄位要保留')
  assert.equal(cafe.reportCount, 1)
  assert.equal(await store.addReport(userId, 'place-report', report), null)
  assert.equal((await store.findCafes(['place-report']))[0].reportCount, 1)
})

test('多人同時回報，彙整結果包含所有人', async () => {
  // 這類錯誤時有時無，因此重複多次
  for (let round = 0; round < 10; round++) {
    const place = `place-crowd-${round}`
    const people = Array.from({ length: 5 }, () => new ObjectId().toString())
    await Promise.all(
      people.map((id, index) =>
        store.addReport(id, place, { ...blank, hasWifi: index < 3 })
      )
    )
    const [cafe] = await store.findCafes([place])
    assert.equal(cafe.reportCount, 5)
    assert.equal(cafe.hasWifi, true, `第 ${round + 1} 輪`)
  }
})

test('會員資料：收藏由新到舊、附設施資料，回報列出店家編號', async () => {
  await store.addFavorite(userId, 'place-report')
  const member = await store.findMember(userId)
  assert.equal(member.email, 'foo@example.co')
  assert.equal(member.favorites[0].placeId, 'place-report')
  assert.equal(member.favorites[0].noiseLevel, 'QUIET')
  assert.deepEqual(member.reports, ['place-report'])
  assert.equal(await store.findMember(new ObjectId().toString()), null)
})

test('重設連結只能用一次，過期無效', async () => {
  const user = await store.findUserByEmail('foo@example.co')
  const later = new Date(Date.now() + 60_000)
  await store.savePasswordResetToken(user._id, 'token', later)
  assert.equal(await store.resetPassword('token', 'new-hash'), true)
  assert.equal(await store.resetPassword('token', 'again'), false)
  await store.savePasswordResetToken(user._id, 'old', new Date(0))
  assert.equal(await store.resetPassword('old', 'x'), false)
  const saved = await store.findUserByEmail('foo@example.co')
  assert.equal(saved.password, 'new-hash')
})
