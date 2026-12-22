'use client'

import { useEffect, useRef, type ReactNode } from 'react'
import { initLocale } from '@/lib/client/i18n'
import { refreshSession } from '@/lib/client/session'
import { toasts } from '@/lib/client/toast'

/** 每個頁面共用：決定語言、確認登入狀態、顯示通知 */
export default function AppShell({ children }: { children: ReactNode }) {
  const messages = toasts.use()
  const area = useRef<HTMLDivElement>(null)

  useEffect(() => {
    initLocale()
    refreshSession()
  }, [])

  // 用 popover 顯示，通知才不會被店家抽屜（dialog）蓋住
  useEffect(() => {
    const element = area.current!
    if (element.matches(':popover-open')) element.hidePopover()
    if (messages.length > 0) element.showPopover()
  }, [messages])

  return (
    <>
      {children}
      <div
        ref={area}
        popover="manual"
        aria-live="polite"
        className="pointer-events-none inset-x-0 top-4 m-0 w-full bg-transparent px-4"
      >
        {messages.map(({ id, message }) => (
          <p
            key={id}
            className="mx-auto mb-2 w-fit rounded-lg border bg-background px-4 py-3 text-sm shadow-lg"
          >
            {message}
          </p>
        ))}
      </div>
    </>
  )
}
