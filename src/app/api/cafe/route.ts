import { isPlaceId } from '@/lib/rules'
import { fail, route } from '@/lib/server/respond'
import { findCafes } from '@/lib/server/store'

const MAX_IDS = 50

/** 查詢多間店的社群資料。只讀取、不建檔；沒有資料的店不會出現在結果中。 */
export const GET = route(async (req: Request) => {
  const ids = new URL(req.url).searchParams.get('placeIds')?.split(',') ?? []
  if (ids.length === 0 || ids.length > MAX_IDS || !ids.every(isPlaceId)) {
    return fail(400, 'INVALID_INPUT')
  }
  return Response.json(await findCafes(ids))
})
