import { z } from 'zod'
import {
  CIGARETTE_TYPE,
  isBlank,
  NOISE_LEVEL,
  OUTLET_COVERAGE,
  SEAT_CAPACITY,
  SMOKING_AREA,
} from '@/lib/cafe'
import { isPlaceId } from '@/lib/rules'
import { currentUserId, fail, readBody, route } from '@/lib/server/respond'
import { addReport } from '@/lib/server/store'

const schema = z.object({
  placeId: z.string().refine(isPlaceId),
  hasWifi: z.boolean().nullable(),
  outletCoverage: z.enum(OUTLET_COVERAGE).nullable(),
  seatCapacity: z.enum(SEAT_CAPACITY).nullable(),
  noiseLevel: z.enum(NOISE_LEVEL).nullable(),
  smokingAreaType: z.enum(SMOKING_AREA).nullable(),
  allowCigaretteType: z.enum(CIGARETTE_TYPE).array().max(4),
  minConsumption: z.boolean().nullable(),
  timeLimit: z.boolean().nullable(),
  isBookingRequired: z.boolean().nullable(),
})

export const POST = route(async (req: Request) => {
  const userId = await currentUserId()
  if (!userId) return fail(401, 'UNAUTHORIZED')

  const input = schema.safeParse(await readBody(req))
  if (!input.success) return fail(400, 'INVALID_INPUT')

  const { placeId, ...stats } = input.data
  if (isBlank(stats)) return fail(400, 'INVALID_INPUT')

  const cafe = await addReport(userId, placeId, {
    ...stats,
    allowCigaretteType: [...new Set(stats.allowCigaretteType)],
  })
  return cafe
    ? Response.json(cafe, { status: 201 })
    : fail(409, 'ALREADY_REPORTED')
})
