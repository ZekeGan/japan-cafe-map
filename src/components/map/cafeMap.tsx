'use client'

import dynamic from 'next/dynamic'
import {
  CalendarOff,
  Cigarette,
  Coffee,
  Infinity,
  Navigation,
  Plug,
  Wifi,
  type LucideIcon,
} from 'lucide-react'
import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import Footer from '@/components/footer'
import Markers from '@/components/map/markers'
import { Button, Loading } from '@/components/ui'
import { useTranslation } from '@/lib/client/i18n'
import { GoogleLimitError } from '@/lib/client/googleLimit'
import { loadGoogleMaps } from '@/lib/client/places'
import { useSession } from '@/lib/client/session'
import { searchShops, showFavorites, useShops } from '@/lib/client/shops'
import { toast } from '@/lib/client/toast'
import {
  FILTER_KEYS,
  isUnknown,
  matchesFilters,
  type FilterKey,
} from '@/lib/filters'

const ShopDrawer = dynamic(() => import('@/components/shop/shopDrawer'), {
  ssr: false,
})

const TOKYO_STATION = { lat: 35.681236, lng: 139.767125 }
const DEFAULT_ZOOM = 15
/** 比這個更遠時範圍太大，不提供搜尋 */
const MIN_SEARCH_ZOOM = 15
const radiusFor = (zoom: number) => (zoom >= 17 ? 500 : 1500)

const FILTER_ICONS: Record<FilterKey, LucideIcon> = {
  smokingArea: Cigarette,
  wifi: Wifi,
  powerOutlets: Plug,
  timeLimit: Infinity,
  noBookingRequired: CalendarOff,
  minConsumption: Coffee,
}

const MAP_OPTIONS: google.maps.MapOptions = {
  center: TOKYO_STATION,
  zoom: DEFAULT_ZOOM,
  streetViewControl: false,
  cameraControl: false,
  mapTypeControl: false,
  fullscreenControl: false,
  clickableIcons: false,
  gestureHandling: 'greedy',
  keyboardShortcuts: false,
  styles: [
    {
      featureType: 'poi',
      elementType: 'labels',
      stylers: [{ visibility: 'off' }],
    },
  ],
}

// 地圖建立後就一直重複使用：返回地圖頁時立即顯示，也不會多算一次 Google 用量
let saved: { map: google.maps.Map; element: HTMLDivElement } | null = null

function getMap() {
  if (!saved) {
    const element = document.createElement('div')
    element.className = 'size-full'
    saved = { element, map: new google.maps.Map(element, MAP_OPTIONS) }
  }
  return saved
}

export default function CafeMap() {
  const { t } = useTranslation()
  const { user } = useSession()
  const shops = useShops()

  const holder = useRef<HTMLDivElement>(null)
  const [map, setMap] = useState<google.maps.Map | null>(null)
  const [loadFailed, setLoadFailed] = useState(false)
  const [filters, setFilters] = useState<FilterKey[]>([])
  const [selected, setSelected] = useState<string | null>(null)
  const [userPosition, setUserPosition] =
    useState<google.maps.LatLngLiteral | null>(null)
  const [canSearch, setCanSearch] = useState(true)
  const [isSearching, setIsSearching] = useState(false)
  /** 搜尋途中地圖是否移動過；移動過就要保留按鈕，讓新位置也能搜尋 */
  const moved = useRef(false)

  useEffect(() => {
    let active = true
    const listeners: google.maps.MapsEventListener[] = []
    loadGoogleMaps().then(
      () => {
        if (!active) return
        const { map, element } = getMap()
        holder.current!.append(element)
        const onMoved = () => {
          moved.current = true
          setCanSearch((map.getZoom() ?? 0) >= MIN_SEARCH_ZOOM)
        }
        listeners.push(
          map.addListener('dragend', onMoved),
          map.addListener('zoom_changed', onMoved)
        )
        setMap(map)
      },
      () => active && setLoadFailed(true)
    )
    return () => {
      active = false
      listeners.forEach(listener => listener.remove())
    }
  }, [])

  const favorites = user?.favorites
  const favoriteIds = useMemo(
    () => new Set(favorites?.map(cafe => cafe.placeId)),
    [favorites]
  )
  useEffect(() => {
    if (map && favorites) showFavorites(favorites)
  }, [map, favorites])

  const allShops = useMemo(() => Object.values(shops), [shops])
  const visibleShops = allShops.filter(s => matchesFilters(s.info, filters))
  const unknownCount = allShops.filter(s => isUnknown(s.info, filters)).length

  const toggleFilter = (key: FilterKey) =>
    setFilters(current =>
      current.includes(key)
        ? current.filter(item => item !== key)
        : [...current, key]
    )

  const search = async () => {
    const center = map?.getCenter()?.toJSON()
    if (!map || !center) return
    setIsSearching(true)
    moved.current = false
    try {
      const complete = await searchShops(center, radiusFor(map.getZoom()!))
      if (!complete) toast(t.map.error.communityUnavailable)
      // 成功才收起按鈕，失敗時可以再按一次
      if (!moved.current) setCanSearch(false)
    } catch (error) {
      console.error('SEARCH_FAILED', error)
      toast(
        error instanceof GoogleLimitError
          ? t.map.error.dailyLimit
          : t.map.error.fetchCafesFailed
      )
    } finally {
      setIsSearching(false)
    }
  }

  const locate = () => {
    if (!navigator.geolocation) {
      toast(t.map.error.geolocationNotSupported)
      return
    }
    navigator.geolocation.getCurrentPosition(
      ({ coords }) => {
        const position = { lat: coords.latitude, lng: coords.longitude }
        setUserPosition(position)
        moved.current = true
        setCanSearch((map?.getZoom() ?? 0) >= MIN_SEARCH_ZOOM)
        map?.panTo(position)
      },
      error => {
        setUserPosition(null)
        toast(error.message)
      },
      { enableHighAccuracy: true, timeout: 10_000, maximumAge: 0 }
    )
  }

  const closeDrawer = useCallback(() => setSelected(null), [])

  return (
    <main className="relative h-dvh w-full overflow-hidden">
      <div
        ref={holder}
        className="size-full"
      />
      {!map &&
        (loadFailed ? (
          <p className="absolute inset-0 flex items-center justify-center p-4 text-center">
            {t.map.error.loadFailed}
          </p>
        ) : (
          <Loading label={t.common.loading} />
        ))}

      {map && (
        <>
          <Markers
            map={map}
            shops={visibleShops}
            favorites={favoriteIds}
            userPosition={userPosition}
            onSelect={setSelected}
          />

          <div className="pointer-events-none absolute inset-x-0 top-0 z-10 flex flex-col items-center gap-2">
            <div className="pointer-events-auto flex w-full gap-1 overflow-x-auto p-4 pb-2 [scrollbar-width:none]">
              {FILTER_KEYS.map(key => {
                const Icon = FILTER_ICONS[key]
                const active = filters.includes(key)
                return (
                  <Button
                    key={key}
                    size="pill"
                    variant="outline"
                    aria-pressed={active}
                    className="active:scale-95 aria-pressed:bg-gray-200"
                    onClick={() => toggleFilter(key)}
                  >
                    <Icon />
                    {t.map.filter[key]}
                  </Button>
                )
              })}
            </div>
            {unknownCount > 0 && (
              <p className="rounded-full bg-white/90 px-3 py-1 text-xs shadow-xs">
                {t.map.unknownCount.replace('{count}', String(unknownCount))}
              </p>
            )}
            {canSearch && (
              <Button
                variant="outline"
                className="pointer-events-auto"
                disabled={isSearching}
                onClick={search}
              >
                {isSearching ? t.common.loading : t.map.button.searchThisArea}
              </Button>
            )}
          </div>
        </>
      )}

      <div className="pointer-events-none absolute inset-x-0 bottom-0 z-10 flex flex-col *:pointer-events-auto">
        <Button
          variant="outline"
          size="round"
          className="m-4 self-end active:scale-95"
          aria-label={t.map.button.relocate}
          onClick={locate}
        >
          <Navigation />
        </Button>
        <Footer />
      </div>

      {selected && (
        <ShopDrawer
          placeId={selected}
          onClose={closeDrawer}
        />
      )}
    </main>
  )
}
