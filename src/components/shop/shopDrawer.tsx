'use client'

import { useEffect, useRef, type PointerEvent } from 'react'
import ShopPanel from '@/components/shop/shopPanel'
import { useTranslation } from '@/lib/client/i18n'

/** 往下拖超過這個距離（像素）就關閉 */
const CLOSE_DISTANCE = 100

/** 從下方滑出的店家詳情。使用瀏覽器內建 dialog，自動處理焦點與 Esc 鍵。 */
export default function ShopDrawer({
  placeId,
  onClose,
}: {
  placeId: string
  onClose: () => void
}) {
  const { t } = useTranslation()
  const dialog = useRef<HTMLDialogElement>(null)
  const startY = useRef<number | null>(null)

  useEffect(() => {
    const element = dialog.current!
    if (!element.open) element.showModal()
    return () => element.close()
  }, [])

  const close = async () => {
    const element = dialog.current!
    const from = element.style.transform || 'none'
    await element.animate(
      [{ transform: from }, { transform: 'translateY(100%)' }],
      { duration: 200, easing: 'ease-in', fill: 'forwards' }
    ).finished
    onClose()
  }

  const drag = (event: PointerEvent) => {
    if (startY.current === null) return
    const distance = Math.max(0, event.clientY - startY.current)
    dialog.current!.style.transform = `translateY(${distance}px)`
  }
  const drop = (event: PointerEvent) => {
    if (startY.current === null) return
    const distance = event.clientY - startY.current
    startY.current = null
    if (distance > CLOSE_DISTANCE) close()
    else dialog.current!.style.transform = ''
  }

  return (
    <dialog
      ref={dialog}
      aria-label={t.map.aria.cafeLocation}
      onCancel={event => {
        event.preventDefault()
        close()
      }}
      onClick={event => event.target === dialog.current && close()}
      className="mx-0 mt-auto mb-0 h-[80dvh] max-h-none w-full max-w-none animate-drawer-in flex-col overflow-hidden rounded-t-lg border-t bg-background open:flex backdrop:bg-black/50"
    >
      <div
        className="shrink-0 cursor-grab touch-none py-4"
        onPointerDown={event => {
          startY.current = event.clientY
          event.currentTarget.setPointerCapture(event.pointerId)
        }}
        onPointerMove={drag}
        onPointerUp={drop}
        onPointerCancel={drop}
      >
        <div className="mx-auto h-2 w-25 rounded-full bg-muted" />
      </div>
      <div className="flex-1 overflow-y-auto overscroll-contain">
        <ShopPanel
          key={placeId}
          placeId={placeId}
        />
      </div>
    </dialog>
  )
}
