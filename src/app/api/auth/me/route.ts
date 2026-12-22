import { currentUserId, route } from '@/lib/server/respond'
import { findMember } from '@/lib/server/store'

/** 未登入回傳 { user: null }；資料庫故障會回 503，不會被誤認為登出 */
export const GET = route(async () => {
  const userId = await currentUserId()
  return Response.json({ user: userId ? await findMember(userId) : null })
})
