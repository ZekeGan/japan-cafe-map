import type { CafeStats } from '@/lib/cafe'

/** 每個篩選：true 符合、false 不符合、null 還沒有資料 */
const has = (value: string | null) => (value === null ? null : value !== 'NONE')
const not = (value: boolean | null) => (value === null ? null : !value)

export const FILTERS = {
  smokingArea: (c: CafeStats) => has(c.smokingAreaType),
  wifi: (c: CafeStats) => c.hasWifi,
  powerOutlets: (c: CafeStats) => has(c.outletCoverage),
  timeLimit: (c: CafeStats) => not(c.timeLimit),
  noBookingRequired: (c: CafeStats) => not(c.isBookingRequired),
  minConsumption: (c: CafeStats) => not(c.minConsumption),
}

export type FilterKey = keyof typeof FILTERS
export const FILTER_KEYS = Object.keys(FILTERS) as FilterKey[]

/** 選多個條件時，符合任一個就顯示；沒選條件時全部顯示 */
export const matchesFilters = (cafe: CafeStats, active: FilterKey[]) =>
  active.length === 0 || active.some(key => FILTERS[key](cafe) === true)

/** 所選條件全都還沒有人回報過 */
export const isUnknown = (cafe: CafeStats, active: FilterKey[]) =>
  active.length > 0 && active.every(key => FILTERS[key](cafe) === null)
