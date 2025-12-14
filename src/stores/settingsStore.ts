import { create } from 'zustand'
import { persist } from 'zustand/middleware'

export interface Settings {
  // Output settings
  outputDirectory: string
  autoOpenOutput: boolean

  // Video defaults
  defaultVideoFormat: string
  defaultVideoCodec: string
  defaultCrf: number
  defaultResolution: string

  // Audio defaults
  defaultAudioFormat: string
  defaultAudioBitrate: string

  // UI settings
  theme: 'dark' | 'light'
  language: 'zh' | 'en'
  showPreview: boolean

  // Advanced
  hardwareAcceleration: boolean
  maxConcurrentTasks: number
}

interface SettingsStore {
  settings: Settings
  updateSettings: (updates: Partial<Settings>) => void
  resetSettings: () => void
}

const defaultSettings: Settings = {
  outputDirectory: '',
  autoOpenOutput: false,

  defaultVideoFormat: 'mp4',
  defaultVideoCodec: 'h264',
  defaultCrf: 23,
  defaultResolution: '原始',

  defaultAudioFormat: 'mp3',
  defaultAudioBitrate: '192k',

  theme: 'dark',
  language: 'zh',
  showPreview: true,

  hardwareAcceleration: true,
  maxConcurrentTasks: 2,
}

export const useSettingsStore = create<SettingsStore>()(
  persist(
    (set) => ({
      settings: defaultSettings,

      updateSettings: (updates) =>
        set((state) => ({
          settings: { ...state.settings, ...updates },
        })),

      resetSettings: () =>
        set({ settings: defaultSettings }),
    }),
    {
      name: 'ffmpeg-studio-settings',
    }
  )
)
