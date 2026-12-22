import { emptyCafe, type CafeInfo, type Member } from '@/lib/cafe'
import { api } from '@/lib/client/api'
import {
  cachedPlace,
  locatePlaces,
  searchNearby,
  type Place,
} from '@/lib/client/places'
import { createStore } from '@/lib/client/store'

/** 地圖上的一間店：位置來自 Google，設施資料來自社群 */
export type Shop = {
  placeId: string
  location: google.maps.LatLngLiteral
  info: CafeInfo
}

// 離開地圖頁再回來時，已搜尋到的店家仍會保留
const store = createStore<Record<string, Shop>>({})
export const useShops = store.use

const addShops = (shops: Shop[]) =>
  store.set({
    ...store.get(),
    ...Object.fromEntries(shops.map(shop => [shop.placeId, shop])),
  })

export function updateShopInfo(info: CafeInfo) {
  const shop = store.get()[info.placeId]
  if (shop) addShops([{ ...shop, info }])
}

async function fetchInfo(placeIds: string[]) {
  if (placeIds.length === 0) return []
  return api<CafeInfo[]>(`cafe?placeIds=${placeIds.join(',')}`)
}

/**
 * 搜尋附近店家。Google 有結果就先顯示；
 * 我們的資料庫暫時故障時，地圖仍可使用，並回傳 false 讓畫面提示。
 */
export async function searchShops(
  center: google.maps.LatLngLiteral,
  radius: number
) {
  const places = await searchNearby(center, radius)
  const show = (infos: CafeInfo[]) => {
    const byId = new Map(infos.map(info => [info.placeId, info]))
    const known = store.get()
    addShops(
      places.map(({ placeId, location }) => ({
        placeId,
        location,
        info: byId.get(placeId) ?? known[placeId]?.info ?? emptyCafe(placeId),
      }))
    )
  }
  show([])
  try {
    show(await fetchInfo(places.map(place => place.placeId)))
    return true
  } catch {
    return false
  }
}

/** 登入後把收藏的店家也放到地圖上 */
export async function showFavorites(favorites: Member['favorites']) {
  const infoById = new Map(favorites.map(cafe => [cafe.placeId, cafe]))
  const missing = [...infoById.keys()].filter(id => !store.get()[id])
  if (missing.length === 0) return
  const located = await locatePlaces([...infoById.keys()])
  addShops(
    located
      .filter(({ placeId }) => !store.get()[placeId])
      .map(shop => ({ ...shop, info: infoById.get(shop.placeId)! }))
  )
}

/** 單一店家的社群資料；地圖上已有時不需要連線 */
export async function getShopInfo(placeId: string): Promise<CafeInfo> {
  const known = store.get()[placeId]
  if (known) return known.info
  return (await fetchInfo([placeId]))[0] ?? emptyCafe(placeId)
}

export const isClosed = (placeId: string) => {
  const status: Place['status'] | undefined = cachedPlace(placeId)?.status
  return status !== undefined && status !== 'OPERATIONAL'
}
