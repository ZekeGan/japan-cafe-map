'use client'

import { Coffee, Heart } from 'lucide-react'
import { useLayoutEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { createMarkerLayer } from '@/components/map/markerLayer'
import { useTranslation } from '@/lib/client/i18n'
import { cachedPlace } from '@/lib/client/places'
import { isClosed, type Shop } from '@/lib/client/shops'

type Position = google.maps.LatLngLiteral

export default function Markers({
  map,
  shops,
  favorites,
  userPosition,
  onSelect,
}: {
  map: google.maps.Map
  shops: Shop[]
  favorites: Set<string>
  userPosition: Position | null
  onSelect: (placeId: string) => void
}) {
  const { aria } = useTranslation().t.map
  const [container] = useState(() => document.createElement('div'))
  const layer = useRef<ReturnType<typeof createMarkerLayer>>(null)

  useLayoutEffect(() => {
    const created = createMarkerLayer(map, container)
    layer.current = created
    return () => created.remove()
  }, [map, container])

  // 標記內容改變後，重新計算位置
  useLayoutEffect(() => layer.current?.draw())

  return createPortal(
    <>
      {shops.map(({ placeId, location }) => {
        const closed = isClosed(placeId)
        const liked = favorites.has(placeId)
        const Icon = liked ? Heart : Coffee
        const name = cachedPlace(placeId)?.name ?? aria.cafeLocation
        return (
          <button
            key={placeId}
            type="button"
            data-lat={location.lat}
            data-lng={location.lng}
            aria-label={name + (closed ? aria.closed : '')}
            onClick={() => onSelect(placeId)}
            className="absolute -translate-1/2"
          >
            <span className="flex -rotate-45 items-center justify-center rounded-full rounded-bl-none bg-white shadow-sm">
              <span
                className={`m-0.5 flex size-6 items-center justify-center rounded-full ${closed ? 'bg-gray-500' : liked ? 'bg-rose-500' : 'bg-amber-900'}`}
              >
                <Icon
                  size={16}
                  className={`rotate-45 text-white ${liked ? 'fill-white' : 'mt-px ml-px'}`}
                />
              </span>
            </span>
          </button>
        )
      })}
      {userPosition && (
        <div
          data-lat={userPosition.lat}
          data-lng={userPosition.lng}
          className="absolute flex size-5 -translate-1/2 items-center justify-center rounded-full bg-white shadow-[0_0_10px_rgba(0,0,0,0.2)]"
        >
          <div className="size-3.5 rounded-full border-[0.5px] border-blue-700 bg-[#4285F4]" />
        </div>
      )}
    </>,
    container
  )
}
