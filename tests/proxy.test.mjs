import assert from 'node:assert/strict'
import { test } from 'node:test'
import { load, require, USER } from './helpers.mjs'

const { proxy, config } = await load('src/proxy.ts')
const { createToken } = await load('src/lib/server/token.ts')
const { NextRequest } = require('next/server.js')

const visit = (path, token) =>
  proxy(
    new NextRequest(`http://localhost${path}`, {
      headers: token ? { cookie: `auth-token=${token}` } : {},
    })
  )

test('F-05 會員頁：沒有或偽造憑證會導向登入，有效憑證放行', async () => {
  for (const path of ['/favorite', '/profile']) {
    for (const token of [undefined, 'forged']) {
      const { headers } = await visit(path, token)
      assert.equal(headers.get('location'), 'http://localhost/login')
    }
    const allowed = await visit(path, await createToken(USER))
    assert.equal(allowed.headers.get('location'), null)
  }
  assert.deepEqual(config.matcher, ['/profile/:path*', '/favorite/:path*'])
})
