'use client'

import { useRouter } from 'next/navigation'
import type { ReactNode } from 'react'
import { ChevronLeft } from 'lucide-react'
import Footer from '@/components/footer'
import { Button } from '@/components/ui'
import { useTranslation } from '@/lib/client/i18n'

/** 地圖以外的頁面：上方返回鍵、中間內容、下方導覽列 */
export default function DetailLayout({ children }: { children: ReactNode }) {
  const router = useRouter()
  const { common } = useTranslation().t

  return (
    <div className="flex min-h-dvh flex-col">
      <header className="flex border-b-2 px-4 py-1">
        <Button
          variant="ghost"
          size="icon"
          aria-label={common.back}
          onClick={() =>
            // 直接開啟連結時沒有上一頁，改為回到地圖
            history.length > 1 ? router.back() : router.push('/map')
          }
        >
          <ChevronLeft />
        </Button>
      </header>
      <main className="flex flex-1 flex-col pb-14">{children}</main>
      <div className="fixed inset-x-0 bottom-0 z-10">
        <Footer />
      </div>
    </div>
  )
}
