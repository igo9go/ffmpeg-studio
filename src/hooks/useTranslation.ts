import { useSettingsStore } from '../stores/settingsStore'
import { getTranslation, type Translation } from '../locales'

export function useTranslation(): Translation {
  const { settings } = useSettingsStore()
  return getTranslation(settings.language)
}
