import { MongoClient } from 'mongodb'
import { DATABASE_URL } from './env'

/** 每次執行前清空測試資料庫，並建立與正式環境相同的索引 */
export default async function setup() {
  const client = await MongoClient.connect(DATABASE_URL)
  const db = client.db()
  await db.dropDatabase()
  await db.collection('User').createIndex({ email: 1 }, { unique: true })
  await db
    .collection('Cafe')
    .createIndex({ googlePlaceId: 1 }, { unique: true })
  await db
    .collection('Report')
    .createIndex({ cafeId: 1, userId: 1 }, { unique: true })
  await db.createCollection('Favorite')
  await client.close()
}
