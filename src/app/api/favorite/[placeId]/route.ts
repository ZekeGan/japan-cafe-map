import { isPlaceId } from '@/lib/rules'
import { currentUserId, fail, route } from '@/lib/server/respond'
import { addFavorite, removeFavorite } from '@/lib/server/store'

type Context = { params: Promise<{ placeId: string }> }

// PUT＝加入、DELETE＝移除。重複送出結果相同，不會像「切換」那樣越按越亂。
const handle = (change: (userId: string, placeId: string) => Promise<void>) =>
  route(async (_req: Request, context: Context) => {
    const userId = await currentUserId()
    if (!userId) return fail(401, 'UNAUTHORIZED')

    const { placeId } = await context.params
    if (!isPlaceId(placeId)) return fail(400, 'INVALID_INPUT')

    await change(userId, placeId)
    return Response.json({ ok: true })
  })

export const PUT = handle(addFavorite)
export const DELETE = handle(removeFavorite)
