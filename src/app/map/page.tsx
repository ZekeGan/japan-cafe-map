import { preconnect, preload } from 'react-dom'
import CafeMap from '@/components/map/cafeMap'
import { GOOGLE_MAPS_URL, USE_FAKE_GOOGLE } from '@/lib/mapsUrl'

export default function MapPage() {
  // 讓瀏覽器一開始就下載 Google 地圖，不必等我們的程式先跑完
  if (!USE_FAKE_GOOGLE) {
    preconnect('https://maps.gstatic.com')
    preload(GOOGLE_MAPS_URL, { as: 'script' })
  }

  return <CafeMap />
}
