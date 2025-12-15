// Shared type definitions for FFmpeg operations
// Used by both backend (wrapper.ts) and frontend (electron.d.ts)

export interface MediaInfo {
  duration: number
  width?: number
  height?: number
  codec?: string
  audioCodec?: string
  bitrate?: number
  fps?: number
}

export interface Keyframe {
  time: number        // Time in seconds
  frame: number       // Frame number
  type: 'I' | 'P' | 'B'
  pts: number         // Presentation timestamp
}

export interface KeyframeOptions {
  input: string
  maxFrames?: number  // Maximum number of keyframes to return (default: all)
}

export interface KeyframeResult {
  success: boolean
  keyframes?: Keyframe[]
  error?: string
}

export interface CropOptions {
  input: string
  output: string
  x: number
  y: number
  width: number
  height: number
}

export interface ConvertOptions {
  input: string
  output: string
  format?: string
  resolution?: string
  crf?: number
  codec?: string
  videoBitrate?: string  // Video bitrate for smart compression (e.g., '2000k')
  audioBitrate?: string
  // Advanced encoding parameters
  preset?: 'ultrafast' | 'superfast' | 'veryfast' | 'faster' | 'fast' | 'medium' | 'slow' | 'slower' | 'veryslow'
  profile?: 'baseline' | 'main' | 'high' | 'high10' | 'high422' | 'high444'
  level?: '3.0' | '3.1' | '3.2' | '4.0' | '4.1' | '4.2' | '5.0' | '5.1' | '5.2'
  tune?: 'film' | 'animation' | 'grain' | 'stillimage' | 'fastdecode' | 'zerolatency'
  pixelFormat?: string  // e.g., yuv420p, yuv444p, rgb24
  fps?: number
  keyframeInterval?: number  // GOP size
}

export interface ExtractAudioOptions {
  input: string
  output: string
  format?: string
  bitrate?: string
  sampleRate?: number
  channels?: number
  volume?: number
  fadeIn?: number
  fadeOut?: number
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

export interface ExtractSubtitleOptions {
  input: string
  output: string
  format?: string
}

export interface EmbedSubtitleOptions {
  input: string
  output: string
  subtitleFile: string
}

export interface BurnSubtitleOptions {
  input: string
  output: string
  subtitleFile: string
  fontSize: number
  fontColor: string
  outlineColor: string
  position: 'top' | 'middle' | 'bottom'
  backgroundColor: string
}
