import { createStore } from '@/lib/client/store'

export type Toast = { id: number; message: string }

export const toasts = createStore<Toast[]>([])
let nextId = 0

/** 在畫面上方顯示一則訊息，4 秒後自動消失 */
export function toast(message: string) {
  if (toasts.get().some(item => item.message === message)) return
  const id = nextId++
  toasts.set([...toasts.get(), { id, message }])
  setTimeout(
    () => toasts.set(toasts.get().filter(item => item.id !== id)),
    4000
  )
}
