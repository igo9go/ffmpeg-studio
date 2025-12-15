import { zh } from './zh'
import { en } from './en'

export const translations = {
  zh,
  en,
}

export type Language = keyof typeof translations
export type Translation = typeof zh

export function getTranslation(lang: Language): Translation {
  return translations[lang] || translations.zh
}
