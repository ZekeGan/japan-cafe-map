'use client'

import { useRouter } from 'next/navigation'
import { useEffect, type ReactNode } from 'react'
import { Loading } from '@/components/ui'
import type { Member } from '@/lib/cafe'
import { useTranslation } from '@/lib/client/i18n'
import { useSession } from '@/lib/client/session'

/** 會員頁面共用：載入中、服務故障、未登入三種狀況都有明確畫面 */
export default function MemberOnly({
  children,
}: {
  children: (user: Member) => ReactNode
}) {
  const { t } = useTranslation()
  const router = useRouter()
  const { status, user } = useSession()
  const isGuest = status === 'ready' && !user

  useEffect(() => {
    if (isGuest) router.replace('/login')
  }, [isGuest, router])

  if (user) return children(user)
  if (status === 'error') {
    return <p className="p-8 text-center">{t.error.unavailable}</p>
  }
  return <Loading label={t.common.loading} />
}
