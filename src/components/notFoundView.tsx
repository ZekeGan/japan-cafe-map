'use client'

import Link from 'next/link'
import { Home, Map } from 'lucide-react'
import { buttonClass } from '@/components/ui'
import { useTranslation } from '@/lib/client/i18n'

export default function NotFoundView() {
  const { notFound } = useTranslation().t.error

  return (
    <main className="flex min-h-[80vh] flex-col items-center justify-center px-4 text-center">
      <h1 className="mb-2 text-4xl font-bold">{notFound.title}</h1>
      <p className="mb-6 text-muted-foreground">{notFound.description}</p>
      <div className="flex gap-4">
        <Link
          href="/"
          className={buttonClass()}
        >
          <Home />
          {notFound.backHome}
        </Link>
        <Link
          href="/map"
          className={buttonClass({ variant: 'outline' })}
        >
          <Map />
          {notFound.goMap}
        </Link>
      </div>
    </main>
  )
}
