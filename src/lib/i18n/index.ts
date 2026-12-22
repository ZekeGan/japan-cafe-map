import zh from './locales/zh.json'
import en from './locales/en.json'
import ja from './locales/ja.json'

// 伺服器寄信使用。瀏覽器請用 lib/client/i18n.ts，只下載需要的語言。
export type Translation = typeof en
export const translations: Record<'zh' | 'en' | 'ja', Translation> = {
  zh,
  en,
  ja,
}
export type Locale = keyof typeof translations
