/**
 * 開發時（pnpm dev）預設使用假地圖，不呼叫 Google，也就不會產生費用。
 * 需要真的地圖時才執行 pnpm dev:google。正式網站一律使用真的地圖。
 */
export const USE_FAKE_GOOGLE =
  process.env.NODE_ENV === 'development' && !process.env.REAL_GOOGLE_MAPS

/** Google Maps 程式網址；伺服器預先載入與瀏覽器載入必須使用同一個網址 */
export const GOOGLE_MAPS_URL =
  'https://maps.googleapis.com/maps/api/js?' +
  new URLSearchParams({
    key: process.env.NEXT_PUBLIC_GOOGLE_MAPS_API_KEY ?? '',
    v: 'weekly',
    libraries: 'places',
    loading: 'async',
    callback: '__onGoogleMaps',
  })
