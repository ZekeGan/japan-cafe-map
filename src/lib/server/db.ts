import { promises as dns } from 'node:dns'
import { MongoClient, type ObjectId } from 'mongodb'
import type { CafeStats } from '@/lib/cafe'

// 資料表（collection）名稱與欄位沿用既有資料庫，說明見 docs/data-model.md。

export type UserDoc = {
  _id: ObjectId
  email: string
  password: string
  name?: string | null
  createdAt: Date
  resetPasswordToken?: string | null
  resetPasswordExpires?: Date | null
}

/** 舊資料另有店名、地址等 Google 欄位；新程式不讀也不寫 */
export type CafeDoc = Partial<CafeStats> & {
  _id: ObjectId
  googlePlaceId: string
  createdAt: Date
  lastReportId?: ObjectId
}

export type FavoriteDoc = {
  _id: ObjectId
  userId: ObjectId
  cafeId: ObjectId
  createdAt: Date
}

export type ReportDoc = CafeStats & {
  _id: ObjectId
  userId: ObjectId
  cafeId: ObjectId
  createdAt: Date
}

// 同一個執行個體共用一條連線；開發模式熱更新時也不重複建立
const shared = globalThis as unknown as { mongo?: MongoClient }

export function getClient() {
  if (!shared.mongo) {
    const url = process.env.DATABASE_URL
    if (!url) throw new Error('DATABASE_URL is not set')
    // 部分 Windows 電腦上，Node.js 讀不到系統的 DNS 設定而退回 127.0.0.1，
    // 會查不到 Atlas 的位址（querySrv ECONNREFUSED），此時改用公用 DNS
    if (process.platform === 'win32' && dns.getServers().join() === '127.0.0.1')
      dns.setServers(['1.1.1.1', '8.8.8.8'])
    shared.mongo = new MongoClient(url, {
      serverSelectionTimeoutMS: 5000,
      maxPoolSize: 10,
    })
  }
  return shared.mongo
}

export const users = () => getClient().db().collection<UserDoc>('User')
export const cafes = () => getClient().db().collection<CafeDoc>('Cafe')
export const favorites = () =>
  getClient().db().collection<FavoriteDoc>('Favorite')
export const reports = () => getClient().db().collection<ReportDoc>('Report')

export const isDuplicateKey = (error: unknown) =>
  (error as { code?: unknown } | null)?.code === 11000
