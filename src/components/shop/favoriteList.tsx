'use client'

import Link from 'next/link'
import { Link2, Trash } from 'lucide-react'
import { useEffect, useState } from 'react'
import MemberOnly from '@/components/memberOnly'
import { Badge, Button, buttonClass, Skeleton } from '@/components/ui'
import type { CafeInfo } from '@/lib/cafe'
import { useTranslation } from '@/lib/client/i18n'
import { cachedPlace, getPlace } from '@/lib/client/places'
import { toggleFavorite } from '@/lib/client/session'
import { FILTERS } from '@/lib/filters'

const FavoriteItem = ({ cafe }: { cafe: CafeInfo }) => {
  const { t } = useTranslation()
  const { placeId } = cafe
  const [name, setName] = useState(cachedPlace(placeId)?.name)

  useEffect(() => {
    let active = true
    getPlace(placeId).then(
      place => active && setName(place.name),
      () => active && setName(t.common.noData)
    )
    return () => {
      active = false
    }
  }, [placeId, t.common.noData])

  return (
    <li className="flex items-center gap-4 rounded-md border p-4 text-sm">
      <div className="flex flex-1 flex-col gap-1">
        {name ? (
          <h2 className="font-medium">{name}</h2>
        ) : (
          <Skeleton className="h-5" />
        )}
        <div className="flex flex-wrap gap-2">
          {FILTERS.wifi(cafe) && <Badge tone="light">{t.favorite.wifi}</Badge>}
          {FILTERS.smokingArea(cafe) && (
            <Badge tone="light">{t.favorite.smoking}</Badge>
          )}
          {FILTERS.powerOutlets(cafe) && (
            <Badge tone="light">{t.favorite.outlet}</Badge>
          )}
        </div>
      </div>
      <Link
        href={`/map/${placeId}`}
        aria-label={name}
        className={buttonClass({ variant: 'ghost', size: 'icon' })}
      >
        <Link2 />
      </Link>
      <Button
        variant="ghost"
        size="icon"
        aria-label={t.common.remove}
        className="text-red-500"
        onClick={() => toggleFavorite(cafe)}
      >
        <Trash />
      </Button>
    </li>
  )
}

export default function FavoriteList() {
  const { t } = useTranslation()

  return (
    <MemberOnly>
      {({ favorites }) =>
        favorites.length > 0 ? (
          <ul className="flex flex-col gap-2 p-2">
            {favorites.map(cafe => (
              <FavoriteItem
                key={cafe.placeId}
                cafe={cafe}
              />
            ))}
          </ul>
        ) : (
          <p className="py-10 text-center text-muted-foreground">
            {t.favorite.noData}
          </p>
        )
      }
    </MemberOnly>
  )
}
