import en from '@/lib/i18n/locales/en.json'
import type { Locale, Translation } from '@/lib/i18n'
import { createStore } from '@/lib/client/store'

// 英文隨網頁載入，中文與日文在需要時才下載
const loaders: Record<Locale, () => Promise<{ default: Translation }>> = {
  en: async () => ({ default: en }),
  zh: () => import('@/lib/i18n/locales/zh.json'),
  ja: () => import('@/lib/i18n/locales/ja.json'),
}

const store = createStore<{ locale: Locale; t: Translation }>({
  locale: 'en',
  t: en,
})

/** 優先使用上次的選擇，其次是瀏覽器語言，最後是英文 */
export function pickLocale(
  saved: string | null,
  preferred: readonly string[]
): Locale {
  const codes = [saved, ...preferred.map(lang => lang.split('-')[0])]
  return (codes.find(code => code && code in loaders) ?? 'en') as Locale
}

export async function initLocale() {
  const locale = pickLocale(localStorage.getItem('lang'), navigator.languages)
  document.documentElement.lang = locale === 'zh' ? 'zh-Hant' : locale
  if (locale === store.get().locale) return
  store.set({ locale, t: (await loaders[locale]()).default })
}

export const useTranslation = store.use
export const getTranslation = () => store.get().t
