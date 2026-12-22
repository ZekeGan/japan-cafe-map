import { createHash } from 'node:crypto'
import { ObjectId } from 'mongodb'
import {
  EMPTY_STATS,
  STAT_KEYS,
  type CafeInfo,
  type CafeStats,
  type Member,
} from '@/lib/cafe'
import { summarizeReports } from '@/lib/cafeStats'
import {
  cafes,
  favorites,
  getClient,
  isDuplicateKey,
  reports,
  users,
} from '@/lib/server/db'

// 所有資料庫讀寫都集中在這個檔案，API 只呼叫這裡的函式。

// ---------- 店家 ----------

/** 把 Cafe 文件轉成對外格式，並一次算好回報數 */
const cafeView = [
  {
    $lookup: {
      from: 'Report',
      localField: '_id',
      foreignField: 'cafeId',
      pipeline: [{ $count: 'n' }],
      as: 'counted',
    },
  },
  {
    $project: {
      _id: 0,
      placeId: '$googlePlaceId',
      reportCount: { $ifNull: [{ $first: '$counted.n' }, 0] },
      ...Object.fromEntries(
        STAT_KEYS.map(key => [
          key,
          { $ifNull: [`$${key}`, { $literal: EMPTY_STATS[key] }] },
        ])
      ),
    },
  },
]

export const findCafes = (placeIds: string[]) =>
  cafes()
    .aggregate<CafeInfo>([
      { $match: { googlePlaceId: { $in: placeIds } } },
      ...cafeView,
    ])
    .toArray()

/** 供舊網址 /map/<資料庫編號> 使用 */
export async function findPlaceIdByLegacyId(id: string) {
  const cafe = await cafes().findOne(
    { _id: new ObjectId(id) },
    { projection: { googlePlaceId: 1 } }
  )
  return cafe?.googlePlaceId ?? null
}

/** 取得店家的資料庫編號；第一次被收藏或回報時才建檔 */
async function ensureCafe(placeId: string): Promise<ObjectId> {
  const upsert = () =>
    cafes().findOneAndUpdate(
      { googlePlaceId: placeId },
      { $setOnInsert: { createdAt: new Date() } },
      { upsert: true, returnDocument: 'after', projection: { _id: 1 } }
    )
  try {
    return (await upsert())!._id
  } catch (error) {
    // 兩個人同時建立同一間店：後到的人改用已建立的那筆
    if (isDuplicateKey(error)) return (await upsert())!._id
    throw error
  }
}

// ---------- 會員 ----------

export const findUserByEmail = (email: string) =>
  users().findOne({ email: email.toLowerCase() })

/** 回傳 false 代表 email 已被註冊 */
export async function createUser(email: string, password: string) {
  try {
    await users().insertOne({
      _id: new ObjectId(),
      email: email.toLowerCase(),
      password,
      createdAt: new Date(),
    })
    return true
  } catch (error) {
    if (isDuplicateKey(error)) return false
    throw error
  }
}

export async function findMember(id: string): Promise<Member | null> {
  const userId = new ObjectId(id)
  const joinCafe = (pipeline: object[]) => [
    {
      $lookup: {
        from: 'Cafe',
        localField: 'cafeId',
        foreignField: '_id',
        pipeline,
        as: 'cafe',
      },
    },
    { $unwind: '$cafe' },
    { $replaceRoot: { newRoot: '$cafe' } },
  ]

  const [user, liked, reported] = await Promise.all([
    users().findOne({ _id: userId }, { projection: { email: 1, name: 1 } }),
    favorites()
      .aggregate<CafeInfo>([
        { $match: { userId } },
        { $sort: { createdAt: -1 } },
        ...joinCafe(cafeView),
      ])
      .toArray(),
    reports()
      .aggregate<{ placeId: string }>([
        { $match: { userId } },
        ...joinCafe([{ $project: { _id: 0, placeId: '$googlePlaceId' } }]),
      ])
      .toArray(),
  ])
  if (!user) return null

  return {
    id,
    email: user.email,
    name: user.name ?? null,
    favorites: [...new Map(liked.map(cafe => [cafe.placeId, cafe])).values()],
    reports: reported.map(cafe => cafe.placeId),
  }
}

export async function savePasswordResetToken(
  id: ObjectId,
  token: string,
  expires: Date
) {
  await users().updateOne(
    { _id: id },
    { $set: { resetPasswordToken: token, resetPasswordExpires: expires } }
  )
}

/** 一次完成「檢查連結有效」與「更新密碼」，同一個連結不會被用兩次 */
export async function resetPassword(token: string, password: string) {
  const { matchedCount } = await users().updateOne(
    { resetPasswordToken: token, resetPasswordExpires: { $gt: new Date() } },
    {
      $set: { password, resetPasswordToken: null, resetPasswordExpires: null },
    }
  )
  return matchedCount === 1
}

// ---------- 收藏 ----------

/** 同一會員、同一店家永遠算出同一個編號，資料庫因此拒絕重複收藏 */
const favoriteId = (userId: ObjectId, cafeId: ObjectId) =>
  new ObjectId(
    createHash('sha256')
      .update(`${userId}:${cafeId}`)
      .digest('hex')
      .slice(0, 24)
  )

export async function addFavorite(user: string, placeId: string) {
  const userId = new ObjectId(user)
  const cafeId = await ensureCafe(placeId)
  try {
    await favorites().updateOne(
      { userId, cafeId },
      {
        $setOnInsert: {
          _id: favoriteId(userId, cafeId),
          createdAt: new Date(),
        },
      },
      { upsert: true }
    )
  } catch (error) {
    if (!isDuplicateKey(error)) throw error // 已經收藏過，視為成功
  }
}

export async function removeFavorite(user: string, placeId: string) {
  const cafe = await cafes().findOne(
    { googlePlaceId: placeId },
    { projection: { _id: 1 } }
  )
  if (!cafe) return
  await favorites().deleteMany({
    userId: new ObjectId(user),
    cafeId: cafe._id,
  })
}

// ---------- 回報 ----------

/** 新增回報並更新店家彙整；回傳 null 代表這位會員已回報過 */
export async function addReport(
  user: string,
  placeId: string,
  stats: CafeStats
): Promise<CafeInfo | null> {
  const cafeId = await ensureCafe(placeId)
  const reportId = new ObjectId()
  try {
    // 交易：回報與彙整要嘛一起成功，要嘛一起取消
    await getClient().withSession(session =>
      session.withTransaction(async () => {
        // 先寫入必定不同的值，讓同時回報同一間店的人依序處理。
        // 不可省略：若彙整結果剛好沒變，MongoDB 不會察覺衝突，彙整就會漏算。
        await cafes().updateOne(
          { _id: cafeId },
          { $set: { lastReportId: reportId } },
          { session }
        )
        await reports().insertOne(
          {
            _id: reportId,
            userId: new ObjectId(user),
            cafeId,
            createdAt: new Date(),
            ...stats,
          },
          { session }
        )
        const all = await reports()
          .find({ cafeId }, { session })
          .sort({ createdAt: -1 })
          .toArray()
        const summary = summarizeReports(all)
        if (Object.keys(summary).length > 0) {
          await cafes().updateOne(
            { _id: cafeId },
            { $set: summary },
            { session }
          )
        }
      })
    )
  } catch (error) {
    if (isDuplicateKey(error)) return null
    throw error
  }
  return (await findCafes([placeId]))[0]
}
