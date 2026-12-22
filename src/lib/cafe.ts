// 店家設施的「詞彙表」：前端表單、後端驗證與資料庫共用同一份定義。

export const OUTLET_COVERAGE = ['NONE', 'SOME', 'MOST', 'EVERY'] as const
export const SEAT_CAPACITY = [
  'MINIMAL',
  'LIMITED',
  'STANDARD',
  'GENEROUS',
] as const
export const NOISE_LEVEL = ['SILENT', 'QUIET', 'MODERATE', 'VIBRANT'] as const
export const SMOKING_AREA = [
  'NONE',
  'INDOOR_TABLE',
  'INDOOR_SEPARATED',
  'OUTDOOR',
] as const
export const CIGARETTE_TYPE = [
  'TRADITIONAL',
  'ELECTRONIC',
  'VAPE',
  'OTHER',
] as const

type OneOf<T extends readonly string[]> = T[number]

/** 社群回報的設施資料。null 代表「還沒有人知道」，不等於「沒有」。 */
export type CafeStats = {
  hasWifi: boolean | null
  outletCoverage: OneOf<typeof OUTLET_COVERAGE> | null
  seatCapacity: OneOf<typeof SEAT_CAPACITY> | null
  noiseLevel: OneOf<typeof NOISE_LEVEL> | null
  smokingAreaType: OneOf<typeof SMOKING_AREA> | null
  allowCigaretteType: OneOf<typeof CIGARETTE_TYPE>[]
  minConsumption: boolean | null
  timeLimit: boolean | null
  isBookingRequired: boolean | null
}

/** 後端回傳的店家資料。店名、地址由瀏覽器向 Google 取得，不存在這裡。 */
export type CafeInfo = CafeStats & { placeId: string; reportCount: number }

export type Member = {
  id: string
  email: string
  name: string | null
  favorites: CafeInfo[]
  /** 已回報過的店家 placeId */
  reports: string[]
}

export const EMPTY_STATS: CafeStats = {
  hasWifi: null,
  outletCoverage: null,
  seatCapacity: null,
  noiseLevel: null,
  smokingAreaType: null,
  allowCigaretteType: [],
  minConsumption: null,
  timeLimit: null,
  isBookingRequired: null,
}

export const STAT_KEYS = Object.keys(EMPTY_STATS) as (keyof CafeStats)[]

export const emptyCafe = (placeId: string): CafeInfo => ({
  ...EMPTY_STATS,
  placeId,
  reportCount: 0,
})

/** 整份回報是否一項都沒填 */
export const isBlank = (stats: CafeStats) =>
  STAT_KEYS.every(key =>
    key === 'allowCigaretteType' ? stats[key].length === 0 : stats[key] === null
  )
