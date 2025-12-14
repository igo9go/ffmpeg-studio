export interface ElectronAPI {
  openFile: (options?: { filters?: { name: string; extensions: string[] }[] }) => Promise<string[]>
  saveFile: (options?: { filters?: { name: string; extensions: string[] }[]; defaultPath?: string }) => Promise<string | undefined>
  getMediaInfo: (filePath: string) => Promise<MediaInfo>
  convert: (options: ConvertOptions) => Promise<string>
  extractAudio: (options: ExtractAudioOptions) => Promise<string>
  trim: (options: TrimOptions) => Promise<string>
  merge: (options: MergeOptions) => Promise<string>
  downloadStream: (options: StreamDownloadOptions) => Promise<string>
  screenshot: (options: ScreenshotOptions) => Promise<{ success: boolean; error?: string }>
  createGif: (options: GifOptions) => Promise<string>
  addTextWatermark: (options: TextWatermarkOptions) => Promise<string>
  addImageWatermark: (options: ImageWatermarkOptions) => Promise<string>
  cancelTask: (taskId: string) => Promise<void>
  // Event handlers now return unsubscribe functions
  onProgress: (callback: (data: { taskId: string; progress: number }) => void) => () => void
  onComplete: (callback: (data: { taskId: string }) => void) => () => void
  onError: (callback: (data: { taskId: string; error: string }) => void) => () => void
  minimize: () => void
  maximize: () => void
  close: () => void
}

export interface MediaInfo {
  duration: number
  width?: number
  height?: number
  codec?: string
  audioCodec?: string
  bitrate?: number
  fps?: number
}

export interface ConvertOptions {
  input: string
  output: string
  format?: string
  resolution?: string
  crf?: number
  codec?: string
  audioBitrate?: string
}

export interface ExtractAudioOptions {
  input: string
  output: string
  format?: string
  bitrate?: string
}

export interface TrimOptions {
  input: string
  output: string
  startTime: string
  endTime?: string
  duration?: string
}

export interface MergeOptions {
  inputs: string[]
  output: string
}

export interface StreamDownloadOptions {
  url: string
  output: string
}

export interface ScreenshotOptions {
  input: string
  output: string
  time: number
}

export interface GifOptions {
  input: string
  output: string
  startTime: number
  duration: number
  fps: number
  width: number
}

export interface TextWatermarkOptions {
  input: string
  output: string
  text: string
  fontSize: number
  fontColor: string
  position: 'top-left' | 'top-right' | 'bottom-left' | 'bottom-right' | 'center'
  opacity: number
}

export interface ImageWatermarkOptions {
  input: string
  output: string
  watermarkImage: string
  position: 'top-left' | 'top-right' | 'bottom-left' | 'bottom-right' | 'center'
  scale: number
  opacity: number
}

declare global {
  interface Window {
    electronAPI: ElectronAPI
  }
}
