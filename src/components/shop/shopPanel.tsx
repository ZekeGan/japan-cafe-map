'use client'

import dynamic from 'next/dynamic'
import { ExternalLink, Heart, MapPin, Pencil } from 'lucide-react'
import { useEffect, useState } from 'react'
import ShopDetail from '@/components/shop/shopDetail'
import { Button, buttonClass, Divider, Skeleton } from '@/components/ui'
import type { CafeInfo } from '@/lib/cafe'
import { useTranslation } from '@/lib/client/i18n'
import { cachedPlace, getPlace, type Place } from '@/lib/client/places'
import {
  refreshSession,
  toggleFavorite,
  useSession,
} from '@/lib/client/session'
import { getShopInfo, updateShopInfo, useShops } from '@/lib/client/shops'

const ShopForm = dynamic(() => import('@/components/shop/shopForm'), {
  ssr: false,
  loading: () => <Skeleton className="h-100" />,
})

/** 店家詳情：地圖抽屜與獨立頁面共用。換店家時請以 key 重新建立。 */
export default function ShopPanel({ placeId }: { placeId: string }) {
  const { t } = useTranslation()
  const s = t.shopInfo
  const { user } = useSession()
  const known = useShops()[placeId]?.info

  const [place, setPlace] = useState<Place | null>(cachedPlace(placeId) ?? null)
  const [info, setInfo] = useState<CafeInfo | null>(known ?? null)
  const [placeFailed, setPlaceFailed] = useState(false)
  const [infoFailed, setInfoFailed] = useState(false)
  const [isEditing, setIsEditing] = useState(false)

  // Google 資料與社群資料互相獨立：其中一邊失敗，另一邊仍可顯示
  useEffect(() => {
    let active = true
    getPlace(placeId).then(
      result => active && setPlace(result),
      () => active && setPlaceFailed(true)
    )
    getShopInfo(placeId).then(
      result => active && setInfo(result),
      () => active && setInfoFailed(true)
    )
    return () => {
      active = false
    }
  }, [placeId])

  const liked = user?.favorites.some(cafe => cafe.placeId === placeId)
  const reported = user?.reports.includes(placeId)

  const onReported = async (updated: CafeInfo) => {
    setInfo(updated)
    updateShopInfo(updated)
    await refreshSession()
    setIsEditing(false)
  }

  if (placeFailed) {
    return (
      <p className="p-8 text-center text-muted-foreground">
        {t.map.error.fetchShopInfoFailed}
      </p>
    )
  }

  return (
    <>
      <section className="flex flex-col gap-4 p-4 pt-0">
        {place ? (
          <>
            <div className="flex flex-col gap-2">
              <h1 className="text-xl font-bold">{place.name}</h1>
              {place.status !== 'OPERATIONAL' && (
                <p className="text-sm text-destructive">
                  {s.businessStatus[place.status]}
                </p>
              )}
            </div>
            <div className="flex items-center gap-4 rounded-4xl border p-4 text-sm font-medium">
              <MapPin className="w-4 shrink-0" />
              <span className="flex-1">{place.address}</span>
              {place.mapsUrl && (
                <a
                  href={place.mapsUrl}
                  target="_blank"
                  rel="noreferrer"
                  aria-label={s.button.openInGoogleMaps}
                  className={buttonClass({ variant: 'ghost', size: 'icon' })}
                >
                  <ExternalLink />
                </a>
              )}
            </div>
          </>
        ) : (
          <>
            <Skeleton className="h-7" />
            <Skeleton className="h-18" />
          </>
        )}

        {user && info && (
          <Button
            variant="outline"
            size="pill"
            aria-label={s.button.favorite}
            aria-pressed={liked}
            className="w-fit aria-pressed:bg-red-200"
            onClick={() => toggleFavorite(info)}
          >
            <Heart className={liked ? 'fill-current' : ''} />
          </Button>
        )}
      </section>

      <Divider />

      <section className="p-4 pb-12">
        {infoFailed ? (
          <p className="py-8 text-center text-muted-foreground">
            {t.map.error.communityUnavailable}
          </p>
        ) : info ? (
          <>
            <ShopDetail info={info} />
            {user && !reported && (
              <>
                <Divider />
                <div className="p-4">
                  {isEditing ? (
                    <ShopForm
                      placeId={placeId}
                      onReported={onReported}
                      onCancel={() => setIsEditing(false)}
                    />
                  ) : (
                    <Button
                      variant="outline"
                      size="pill"
                      className="w-full"
                      onClick={() => setIsEditing(true)}
                    >
                      <Pencil />
                      <span className="font-bold">{s.button.editInfo}</span>
                    </Button>
                  )}
                </div>
              </>
            )}
          </>
        ) : (
          <Skeleton className="h-100" />
        )}
      </section>
    </>
  )
}
