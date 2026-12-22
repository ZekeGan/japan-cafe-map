import { STAT_KEYS, type CafeStats } from '@/lib/cafe'

/** 出現最多次的答案；同票時以較新的回報為準（votes 由新到舊排列） */
function mostVoted<T>(votes: T[]): T {
  const counts = new Map<T, number>()
  for (const vote of votes) counts.set(vote, (counts.get(vote) ?? 0) + 1)
  // Map 會保留「先出現」的順序，嚴格大於即可讓較新的答案在同票時勝出
  let winner = votes[0]
  for (const [vote, count] of counts) {
    if (count > counts.get(winner)!) winner = vote
  }
  return winner
}

/**
 * 把同一間店的所有回報彙整成一份結果。
 * 沒有人回答的欄位不會出現在結果中，呼叫端就不會用「不知道」蓋掉既有資料。
 *
 * @param reports 由新到舊排列
 */
export function summarizeReports(
  reports: Partial<CafeStats>[]
): Partial<CafeStats> {
  const result: Record<string, unknown> = {}

  for (const key of STAT_KEYS) {
    if (key === 'allowCigaretteType') continue
    const votes = reports.map(r => r[key]).filter(v => v != null)
    if (votes.length > 0) result[key] = mostVoted<unknown>(votes)
  }

  // 菸品可複選：保留超過 20% 回報者提到的種類
  const types = reports.flatMap(r => r.allowCigaretteType ?? [])
  if (types.length > 0) {
    result.allowCigaretteType = [...new Set(types)].filter(
      type => types.filter(t => t === type).length > reports.length * 0.2
    )
  }

  return result as Partial<CafeStats>
}
