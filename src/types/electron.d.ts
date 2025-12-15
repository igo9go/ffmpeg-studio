// Import shared types from electron/types.ts
import type {
  MediaInfo,
  Keyframe,
  KeyframeOptions,
  KeyframeResult,
  CropOptions,
  ConvertOptions,
  ExtractAudioOptions,
  TrimOptions,
  MergeOptions,
  StreamDownloadOptions,
  ScreenshotOptions,
  GifOptions,
  TextWatermarkOptions,
  ImageWatermarkOptions,
  ExtractSubtitleOptions,
  EmbedSubtitleOptions,
  BurnSubtitleOptions,
} from '../../electron/types'

export interface ElectronAPI {
  openFile: (options?: { filters?: { name: string; extensions: string[] }[] }) => Promise<string[]>
  saveFile: (options?: { filters?: { name: string; extensions: string[] }[]; defaultPath?: string }) => Promise<string | undefined>
  getMediaInfo: (filePath: string) => Promise<MediaInfo>
  getKeyframes: (options: KeyframeOptions) => Promise<KeyframeResult>
  crop: (options: CropOptions) => Promise<string>
  convert: (options: ConvertOptions) => Promise<string>
  extractAudio: (options: ExtractAudioOptions) => Promise<string>
  trim: (options: TrimOptions) => Promise<string>
  merge: (options: MergeOptions) => Promise<string>
  downloadStream: (options: StreamDownloadOptions) => Promise<string>
  screenshot: (options: ScreenshotOptions) => Promise<{ success: boolean; error?: string }>
  createGif: (options: GifOptions) => Promise<string>
  addTextWatermark: (options: TextWatermarkOptions) => Promise<string>
  addImageWatermark: (options: ImageWatermarkOptions) => Promise<string>
  extractSubtitle: (options: ExtractSubtitleOptions) => Promise<string>
  embedSubtitle: (options: EmbedSubtitleOptions) => Promise<string>
  burnSubtitle: (options: BurnSubtitleOptions) => Promise<string>
  cancelTask: (taskId: string) => Promise<void>
  // Event handlers now return unsubscribe functions
  onProgress: (callback: (data: { taskId: string; progress: number }) => void) => () => void
  onComplete: (callback: (data: { taskId: string }) => void) => () => void
  onError: (callback: (data: { taskId: string; error: string }) => void) => () => void
  // New: Command and log capture events
  onCommand?: (callback: (data: { taskId: string; command: string }) => void) => () => void
  onLog?: (callback: (data: { taskId: string; type: 'stdout' | 'stderr'; line: string }) => void) => () => void
  minimize: () => void
  maximize: () => void
  close: () => void
  getPlatform: () => Promise<NodeJS.Platform>
}

// Re-export shared types for convenience
export type {
  MediaInfo,
  Keyframe,
  KeyframeOptions,
  KeyframeResult,
  CropOptions,
  ConvertOptions,
  ExtractAudioOptions,
  TrimOptions,
  MergeOptions,
  StreamDownloadOptions,
  ScreenshotOptions,
  GifOptions,
  TextWatermarkOptions,
  ImageWatermarkOptions,
  ExtractSubtitleOptions,
  EmbedSubtitleOptions,
  BurnSubtitleOptions,
}

declare global {
  interface Window {
    electronAPI: ElectronAPI
  }
}
