'use client'

import { useEffect } from 'react'
import { Button } from '@/components/ui'
import { useTranslation } from '@/lib/client/i18n'

/** 頁面程式出錯時顯示。重新載入整頁，才能一併清掉造成錯誤的資料。 */
export default function ErrorPage({ error }: { error: Error }) {
  const { crashed } = useTranslation().t.error

  useEffect(() => console.error('PAGE_CRASHED', error), [error])

  return (
    <main
      role="alert"
      className="flex min-h-[80vh] flex-col items-center justify-center px-4 text-center"
    >
      <h1 className="mb-2 text-2xl font-bold">{crashed.title}</h1>
      <p className="mb-6 text-muted-foreground">{crashed.description}</p>
      <Button onClick={() => location.reload()}>{crashed.retry}</Button>
    </main>
  )
}
