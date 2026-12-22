import { isLegacyId } from '@/lib/rules'
import { fail, route } from '@/lib/server/respond'
import { findPlaceIdByLegacyId } from '@/lib/server/store'

/** 把舊網址的資料庫編號換成 Google 店家編號 */
export const GET = route(
  async (_req: Request, context: { params: Promise<{ id: string }> }) => {
    const { id } = await context.params
    const placeId = isLegacyId(id) ? await findPlaceIdByLegacyId(id) : null
    return placeId ? Response.json({ placeId }) : fail(404, 'NOT_FOUND')
  }
)
