'use client'

import { useRouter } from 'next/navigation'
import { useEffect, useState } from 'react'
import NotFoundView from '@/components/notFoundView'
import { Loading } from '@/components/ui'
import { api } from '@/lib/client/api'
import { useTranslation } from '@/lib/client/i18n'

/** 0.2.0 以前的店家網址使用資料庫編號，這裡轉到新網址，舊連結不會失效 */
export default function LegacyRedirect({ id }: { id: string }) {
  const { t } = useTranslation()
  const router = useRouter()
  const [missing, setMissing] = useState(false)

  useEffect(() => {
    api<{ placeId: string }>(`cafe/${id}`).then(
      ({ placeId }) => router.replace(`/map/${placeId}`),
      () => setMissing(true)
    )
  }, [id, router])

  return missing ? <NotFoundView /> : <Loading label={t.common.loading} />
}
