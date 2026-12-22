import type { CafeInfo, Member } from '@/lib/cafe'
import { api } from '@/lib/client/api'
import { getTranslation } from '@/lib/client/i18n'
import { createStore } from '@/lib/client/store'
import { toast } from '@/lib/client/toast'

type Session = {
  /** loading 確認中、ready 已確認、error 伺服器暫時無法確認 */
  status: 'loading' | 'ready' | 'error'
  user: Member | null
}

const store = createStore<Session>({ status: 'loading', user: null })
export const useSession = store.use

export async function refreshSession() {
  try {
    const { user } = await api<{ user: Member | null }>('auth/me')
    store.set({ status: 'ready', user })
  } catch {
    store.set({ ...store.get(), status: 'error' })
  }
}

/** 先更新畫面再通知伺服器；失敗時還原 */
export async function toggleFavorite(cafe: CafeInfo) {
  const { user } = store.get()
  if (!user) return
  const liked = user.favorites.some(item => item.placeId === cafe.placeId)
  const setLiked = (value: boolean) => {
    const current = store.get().user
    if (!current) return
    const others = current.favorites.filter(i => i.placeId !== cafe.placeId)
    store.set({
      ...store.get(),
      user: { ...current, favorites: value ? [cafe, ...others] : others },
    })
  }

  setLiked(!liked)
  try {
    await api(`favorite/${cafe.placeId}`, liked ? 'DELETE' : 'PUT')
  } catch {
    setLiked(liked)
    toast(getTranslation().shopInfo.error.toggleFavoriteFailed)
  }
}
