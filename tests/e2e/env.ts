// 界面測試會寫入並清空資料庫，因此只接受本機 MongoDB，並使用獨立的資料庫名稱。
const url = process.env.TEST_DATABASE_URL ?? ''
if (!/^mongodb:\/\/(127\.0\.0\.1|localhost)[:/]/.test(url)) {
  throw new Error('請把 TEST_DATABASE_URL 設為本機 MongoDB（需為 replica set）')
}
const separate = new URL(url)
separate.pathname = '/jcm_e2e'

export const DATABASE_URL = separate.toString()
export const JWT_SECRET = 'e2e-only-not-a-real-secret'
