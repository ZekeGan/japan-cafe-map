import { cookies } from 'next/headers'
import { AUTH_COOKIE, verifyToken } from '@/lib/server/token'

/** API 回傳的錯誤代碼；畫面文字由前端依語言翻譯 */
export type ErrorCode =
  | 'INVALID_INPUT'
  | 'UNAUTHORIZED'
  | 'INVALID_CREDENTIALS'
  | 'EMAIL_EXISTS'
  | 'EMAIL_NOT_FOUND'
  | 'LINK_EXPIRED'
  | 'NOT_FOUND'
  | 'ALREADY_REPORTED'
  | 'UNAVAILABLE'
  | 'INTERNAL_ERROR'

export const fail = (status: number, error: ErrorCode) =>
  Response.json({ error }, { status })

export const readBody = (req: Request): Promise<unknown> =>
  req.json().catch(() => null)

/** 由伺服器驗證的會員編號；絕不採用前端傳來的 userId */
export async function currentUserId() {
  return verifyToken((await cookies()).get(AUTH_COOKIE)?.value)
}

/** 統一處理未預期的錯誤：資料庫連不上回 503，其餘回 500 */
export const route =
  <T extends unknown[]>(handler: (...args: T) => Promise<Response>) =>
  async (...args: T): Promise<Response> => {
    try {
      return await handler(...args)
    } catch (error) {
      const { name = '', message = '' } = (error ?? {}) as Error
      console.error('API_ERROR', name, message)
      return /Mongo(ServerSelection|Network|Topology|PoolCleared)/.test(name)
        ? fail(503, 'UNAVAILABLE')
        : fail(500, 'INTERNAL_ERROR')
    }
  }
