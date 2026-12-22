// Google 依次數收費。每個瀏覽器每天有上限，萬一程式出錯而不斷重複呼叫，
// 也會在這裡停下。整個網站的總上限另在 Google 後台設定，見 docs/maintenance.md。

export const DAILY_LIMITS = { search: 60, details: 120 }
type Kind = keyof typeof DAILY_LIMITS
type Usage = Record<Kind, number> & { day: string }

const KEY = 'google-usage'
let current: Usage | null = null

export class GoogleLimitError extends Error {}

function read(day: string): Usage {
  let saved: Usage | null = null
  try {
    saved = JSON.parse(localStorage.getItem(KEY) ?? 'null')
  } catch {
    // 瀏覽器不允許儲存時，只計算這個分頁的次數
  }
  // 取較大者：其他分頁也可能用過
  const count = (kind: Kind) =>
    Math.max(
      ...[saved, current].map(usage =>
        usage?.day === day ? Number(usage[kind]) || 0 : 0
      )
    )
  return { day, search: count('search'), details: count('details') }
}

/** 每次呼叫 Google 前先登記；超過今日上限就丟出錯誤，不會送出 */
export function countGoogleCall(kind: Kind) {
  const usage = read(new Date().toDateString())
  if (usage[kind] >= DAILY_LIMITS[kind]) throw new GoogleLimitError(kind)
  usage[kind]++
  current = usage
  try {
    localStorage.setItem(KEY, JSON.stringify(usage))
  } catch {
    // 同上
  }
}
