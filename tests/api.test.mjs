import assert from 'node:assert/strict'
import { beforeEach, test } from 'node:test'
import bcrypt from 'bcryptjs'
import { SignJWT } from 'jose'
import {
  blankReport,
  load,
  mock,
  params,
  PASSWORD,
  PLACE,
  post,
  session,
  USER,
} from './helpers.mjs'

// 用假的資料層測試每個 API；沒有設定的函式一旦被呼叫就會讓測試失敗。
const STORE = [
  'findCafes',
  'findPlaceIdByLegacyId',
  'findUserByEmail',
  'createUser',
  'findMember',
  'savePasswordResetToken',
  'resetPassword',
  'addFavorite',
  'removeFavorite',
  'addReport',
]
const store = {}
beforeEach(() => {
  session.token = undefined
  for (const name of STORE) {
    store[name] = () => assert.fail(`不應該存取資料庫：${name}`)
  }
})
for (const name of STORE) store[name] = () => {}
mock('@/lib/server/store', store)

const api = file => load(`src/app/api/${file}/route.ts`)
const { POST: login } = await api('auth/login')
const { POST: logout } = await api('auth/logout')
const { GET: me } = await api('auth/me')
const { POST: register } = await api('auth/register')
const { POST: forgot } = await api('auth/forgot-password')
const { POST: reset } = await api('auth/reset-password/[token]')
const { GET: query } = await api('cafe')
const { GET: legacy } = await api('cafe/[id]')
const { POST: report } = await api('report')
const { PUT: like, DELETE: unlike } = await api('favorite/[placeId]')
const { createToken } = await load('src/lib/server/token.ts')

const expectError = async (response, status, error) => {
  assert.equal(response.status, status)
  assert.deepEqual(await response.json(), { error })
}

test('F-05 登入：密碼錯誤與帳號不存在都回 INVALID_CREDENTIALS', async () => {
  store.findUserByEmail = async () => null
  await expectError(
    await login(post({ email: 'a@b.co', password: 'x' })),
    401,
    'INVALID_CREDENTIALS'
  )
  const password = await bcrypt.hash(PASSWORD, 4)
  store.findUserByEmail = async () => ({ _id: USER, password })
  await expectError(
    await login(post({ email: 'a@b.co', password: 'x' })),
    401,
    'INVALID_CREDENTIALS'
  )
})

test('F-05 登入成功：設定前端讀不到的 cookie；登出後清除', async () => {
  const password = await bcrypt.hash(PASSWORD, 4)
  store.findUserByEmail = async () => ({ _id: USER, password })
  const response = await login(post({ email: 'a@b.co', password: PASSWORD }))
  assert.equal(response.status, 200)
  const cookie = response.headers.get('set-cookie')
  assert.match(cookie, /^auth-token=.+HttpOnly/i)
  assert.match(cookie, /SameSite=lax/i)
  assert.match((await logout()).headers.get('set-cookie'), /^auth-token=;/)
})

test('F-05 會員資料：未登入回 null；資料庫故障回 503，不會看似被登出', async context => {
  assert.deepEqual(await (await me()).json(), { user: null })
  context.mock.method(console, 'error', () => {})
  session.token = await createToken(USER)
  store.findMember = async () => {
    throw Object.assign(new Error('down'), {
      name: 'MongoServerSelectionError',
    })
  }
  await expectError(await me(), 503, 'UNAVAILABLE')
})

test('F-06 註冊：重複 email 回 EMAIL_EXISTS，弱密碼不進資料庫', async () => {
  await expectError(
    await register(post({ email: 'a@b.co', password: 'weak' })),
    400,
    'INVALID_INPUT'
  )
  store.createUser = async () => false
  await expectError(
    await register(post({ email: 'a@b.co', password: PASSWORD })),
    409,
    'EMAIL_EXISTS'
  )
  store.createUser = async (_email, hash) => {
    assert.ok(await bcrypt.compare(PASSWORD, hash))
    return true
  }
  const body = { email: 'a@b.co', password: PASSWORD }
  assert.equal((await register(post(body))).status, 201)
})

test('F-07 忘記密碼：信中是原始連結，資料庫只存雜湊值', async context => {
  let saved, mail
  store.findUserByEmail = async () => ({ _id: USER, email: 'a@b.co' })
  store.savePasswordResetToken = async (_id, hash) => {
    saved = hash
  }
  context.mock.method(globalThis, 'fetch', async (url, options) => {
    assert.equal(url, 'https://api.resend.com/emails')
    mail = JSON.parse(options.body)
    return new Response('{}')
  })
  process.env.NEXT_PUBLIC_APP_URL = 'https://example.test'
  const body = { email: 'a@b.co', locale: 'ja' }
  assert.equal((await forgot(post(body))).status, 200)
  const token = mail.html.match(
    /https:\/\/example\.test\/reset-password\/([a-f\d]{64})"/
  )[1]
  assert.notEqual(saved, token)

  store.resetPassword = async hash => hash === saved
  const again = value => reset(post({ password: PASSWORD }), params(value))
  assert.equal((await again({ token })).status, 200)
  await expectError(await again({ token: saved }), 400, 'LINK_EXPIRED')
})

test('F-07 忘記密碼：寄信失敗時回報失敗', async context => {
  context.mock.method(console, 'error', () => {})
  context.mock.method(
    globalThis,
    'fetch',
    async () => new Response('{}', { status: 403 })
  )
  store.findUserByEmail = async () => ({ _id: USER, email: 'a@b.co' })
  store.savePasswordResetToken = async () => {}
  await expectError(
    await forgot(post({ email: 'a@b.co' })),
    500,
    'INTERNAL_ERROR'
  )
})

test('F-07 重設密碼：弱密碼與格式錯誤不進資料庫', async () => {
  for (const body of [{ password: 'weak' }, {}, 'not json']) {
    const response = await reset(post(body), params({ token: 'x' }))
    await expectError(response, 400, 'INVALID_INPUT')
  }
})

test('F-02 查詢店家：拒絕不合格的編號與過長清單', async () => {
  const get = ids => query(new Request(`http://localhost/api?placeIds=${ids}`))
  for (const ids of ['', 'bad id', Array(51).fill(PLACE).join(',')]) {
    await expectError(await get(ids), 400, 'INVALID_INPUT')
  }
  store.findCafes = async ids => {
    assert.deepEqual(ids, [PLACE])
    return []
  }
  assert.deepEqual(await (await get(PLACE)).json(), [])
})

test('F-04 舊網址：格式錯誤或不存在都回 404，不再是 500', async () => {
  await expectError(await legacy(null, params({ id: 'abc' })), 404, 'NOT_FOUND')
  store.findPlaceIdByLegacyId = async () => null
  await expectError(await legacy(null, params({ id: USER })), 404, 'NOT_FOUND')
  store.findPlaceIdByLegacyId = async () => PLACE
  const found = await legacy(null, params({ id: USER }))
  assert.deepEqual(await found.json(), { placeId: PLACE })
})

test('F-08/F-09 沒有有效登入憑證時，收藏與回報一律拒絕', async () => {
  const sign = (claims, secret = process.env.JWT_SECRET, expires = '1h') =>
    new SignJWT(claims)
      .setProtectedHeader({ alg: 'HS256' })
      .setExpirationTime(expires)
      .sign(new TextEncoder().encode(secret))
  const tokens = [
    undefined,
    'forged',
    await sign({ sub: USER }, 'another-secret'),
    await sign({ sub: USER }, undefined, '0s'),
    await sign({ sub: '' }),
  ]
  for (const token of tokens) {
    session.token = token
    const context = params({ placeId: PLACE })
    await expectError(await like(null, context), 401, 'UNAUTHORIZED')
    await expectError(await unlike(null, context), 401, 'UNAUTHORIZED')
    const body = { ...blankReport, hasWifi: true }
    await expectError(await report(post(body)), 401, 'UNAUTHORIZED')
  }
})

test('F-08 收藏：身分取自登入憑證', async () => {
  session.token = await createToken(USER)
  const calls = []
  store.addFavorite = async (...args) => calls.push(['add', ...args])
  store.removeFavorite = async (...args) => calls.push(['remove', ...args])
  await like(null, params({ placeId: PLACE }))
  await unlike(null, params({ placeId: PLACE }))
  assert.deepEqual(calls, [
    ['add', USER, PLACE],
    ['remove', USER, PLACE],
  ])
  const bad = await like(null, params({ placeId: 'bad id' }))
  await expectError(bad, 400, 'INVALID_INPUT')
})

test('F-09 回報：空白、非法值被拒絕；多餘欄位不會寫入；重複回 409', async () => {
  session.token = await createToken(USER)
  for (const body of [
    blankReport,
    { ...blankReport, hasWifi: 'yes' },
    { ...blankReport, hasWifi: true, placeId: 'bad id' },
    'not json',
  ]) {
    await expectError(await report(post(body)), 400, 'INVALID_INPUT')
  }
  store.addReport = async (userId, placeId, stats) => {
    assert.equal(userId, USER)
    assert.equal(placeId, PLACE)
    assert.equal('userId' in stats || 'createdAt' in stats, false)
    return { placeId }
  }
  const body = { ...blankReport, hasWifi: true, userId: 'x', createdAt: '2000' }
  assert.equal((await report(post(body))).status, 201)
  store.addReport = async () => null
  await expectError(await report(post(body)), 409, 'ALREADY_REPORTED')
})
