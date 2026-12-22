import { countGoogleCall } from '@/lib/client/googleLimit'
import { GOOGLE_MAPS_URL, USE_FAKE_GOOGLE } from '@/lib/mapsUrl'

// 店名、地址等資料每次都直接向 Google 取得，只暫存在記憶體，關閉分頁即消失。
// 唯一的例外是座標：依 Google 規定最多可保存 30 天，用來在地圖上標示收藏。

export type Place = {
  placeId: string
  name: string
  address: string
  mapsUrl: string
  status: 'OPERATIONAL' | 'CLOSED_TEMPORARILY' | 'CLOSED_PERMANENTLY'
  location: google.maps.LatLngLiteral
}

const FIELDS = [
  'id',
  'location',
  'displayName',
  'businessStatus',
  'googleMapsURI',
  'shortFormattedAddress',
  'formattedAddress',
]

const memory = new Map<string, Place>()
const pending = new Map<string, Promise<Place>>()
let loading: Promise<void> | null = null

export function loadGoogleMaps() {
  if (process.env.NODE_ENV === 'development' && USE_FAKE_GOOGLE) {
    // @ts-expect-error 一般的瀏覽器腳本，沒有匯出內容
    loading ??= import('@/dev/fakeGoogle.js').then(() => {})
  }
  loading ??= new Promise<void>((resolve, reject) => {
    ;(window as unknown as Record<string, unknown>).__onGoogleMaps = resolve
    const script = document.createElement('script')
    script.src = GOOGLE_MAPS_URL
    script.async = true
    script.onerror = () => {
      loading = null // 允許之後重試
      script.remove()
      reject(new Error('Google Maps failed to load'))
    }
    document.head.append(script)
  })
  return loading
}

function remember(raw: google.maps.places.Place): Place {
  const place: Place = {
    placeId: raw.id,
    name: raw.displayName ?? '',
    address: raw.shortFormattedAddress || raw.formattedAddress || '',
    mapsUrl: raw.googleMapsURI ?? '',
    status: (raw.businessStatus as Place['status'] | null) ?? 'OPERATIONAL',
    location: raw.location!.toJSON(),
  }
  memory.set(place.placeId, place)
  return place
}

const searches: {
  center: google.maps.LatLngLiteral
  radius: number
  places: Place[]
}[] = []

/** 兩點的距離（公尺）。範圍很小，用平面近似即可 */
function distance(a: google.maps.LatLngLiteral, b: google.maps.LatLngLiteral) {
  const METERS_PER_DEGREE = 111_320
  const y = (a.lat - b.lat) * METERS_PER_DEGREE
  const x =
    (a.lng - b.lng) * METERS_PER_DEGREE * Math.cos((a.lat * Math.PI) / 180)
  return Math.hypot(x, y)
}

/** 搜尋附近店家。位置幾乎相同時沿用剛才的結果，不再向 Google 付費查詢 */
export async function searchNearby(
  center: google.maps.LatLngLiteral,
  radius: number
) {
  const same = searches.find(
    item =>
      item.radius === radius && distance(item.center, center) < radius / 10
  )
  if (same) return same.places

  await loadGoogleMaps()
  countGoogleCall('search')
  const { places } = await google.maps.places.Place.searchNearby({
    locationRestriction: { center, radius },
    includedTypes: ['cafe'],
    fields: FIELDS,
  })
  const found = places.filter(place => place.location).map(remember)
  searches.push({ center, radius, places: found })
  return found
}

export const cachedPlace = (placeId: string) => memory.get(placeId)

/** 取得單一店家；同一間店同時只會向 Google 詢問一次 */
export function getPlace(placeId: string): Promise<Place> {
  const cached = memory.get(placeId)
  if (cached) return Promise.resolve(cached)

  let request = pending.get(placeId)
  if (!request) {
    request = (async () => {
      await loadGoogleMaps()
      countGoogleCall('details')
      const place = new google.maps.places.Place({ id: placeId })
      await place.fetchFields({ fields: FIELDS })
      return remember(place)
    })().finally(() => pending.delete(placeId))
    pending.set(placeId, request)
  }
  return request
}

// ---------- 收藏店家的座標暫存 ----------

const COORDS_KEY = 'cafe-coords'
const THIRTY_DAYS = 30 * 24 * 60 * 60 * 1000
type Coords = Record<string, [lat: number, lng: number, savedAt: number]>

function readCoords(): Coords {
  try {
    const saved: Coords = JSON.parse(localStorage.getItem(COORDS_KEY) ?? '{}')
    return Object.fromEntries(
      Object.entries(saved).filter(([, c]) => Date.now() - c[2] < THIRTY_DAYS)
    )
  } catch {
    return {}
  }
}

/** 只取座標，單價比取得店名低一級 */
async function getLocation(placeId: string) {
  const cached = memory.get(placeId)
  if (cached) return cached.location
  await loadGoogleMaps()
  countGoogleCall('details')
  const place = new google.maps.places.Place({ id: placeId })
  await place.fetchFields({ fields: ['location'] })
  return place.location!.toJSON()
}

/** 取得收藏店家的位置。單一店家失敗不影響其他店家。 */
export async function locatePlaces(placeIds: string[]) {
  const coords = readCoords()
  await Promise.all(
    placeIds
      .filter(id => !coords[id])
      .map(async id => {
        try {
          const { lat, lng } = await getLocation(id)
          coords[id] = [lat, lng, Date.now()]
        } catch {
          // 店家可能已從 Google 移除，略過即可
        }
      })
  )
  const wanted = placeIds.filter(id => coords[id])
  localStorage.setItem(
    COORDS_KEY,
    JSON.stringify(Object.fromEntries(wanted.map(id => [id, coords[id]])))
  )
  return wanted.map(id => ({
    placeId: id,
    location: { lat: coords[id][0], lng: coords[id][1] },
  }))
}
