import { useSyncExternalStore } from 'react'

/** 極簡的共用狀態：任何元件都能讀取，更新時自動重新繪製 */
export function createStore<T>(initial: T) {
  let value = initial
  const listeners = new Set<() => void>()

  const get = () => value
  const set = (next: T) => {
    value = next
    listeners.forEach(listener => listener())
  }
  const subscribe = (listener: () => void) => {
    listeners.add(listener)
    return () => listeners.delete(listener)
  }
  const use = () => useSyncExternalStore(subscribe, get, () => initial)

  return { get, set, use }
}
