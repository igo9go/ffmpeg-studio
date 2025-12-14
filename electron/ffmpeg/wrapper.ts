import ffmpeg, { FfmpegCommand } from 'fluent-ffmpeg'
import ffmpegPath from 'ffmpeg-static'
import ffprobePath from 'ffprobe-static'
import { ChildProcess } from 'child_process'
import fs from 'fs'
import path from 'path'
import os from 'os'

// Set ffmpeg and ffprobe paths
ffmpeg.setFfmpegPath(ffmpegPath!)
ffmpeg.setFfprobePath(ffprobePath.path)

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
  time: number // seconds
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

export class FFmpegWrapper {
  private commands: Map<string, FfmpegCommand> = new Map()

  // Register a command for potential cancellation
  private registerCommand(taskId: string, cmd: FfmpegCommand): void {
    this.commands.set(taskId, cmd)
  }

  // Clean up command reference
  private unregisterCommand(taskId: string): void {
    this.commands.delete(taskId)
  }

  async getMediaInfo(filePath: string): Promise<MediaInfo> {
    return new Promise((resolve, reject) => {
      ffmpeg.ffprobe(filePath, (err, metadata) => {
        if (err) {
          reject(err)
          return
        }

        const videoStream = metadata.streams.find(s => s.codec_type === 'video')
        const audioStream = metadata.streams.find(s => s.codec_type === 'audio')

        resolve({
          duration: metadata.format.duration || 0,
          width: videoStream?.width,
          height: videoStream?.height,
          codec: videoStream?.codec_name,
          audioCodec: audioStream?.codec_name,
          bitrate: metadata.format.bit_rate ? parseInt(metadata.format.bit_rate as string) : undefined,
          fps: videoStream?.r_frame_rate ? this.parseFps(videoStream.r_frame_rate) : undefined,
        })
      })
    })
  }

  async convert(
    options: ConvertOptions,
    onProgress?: (progress: number) => void,
    taskId?: string
  ): Promise<void> {
    const info = await this.getMediaInfo(options.input)

    return new Promise((resolve, reject) => {
      let cmd = ffmpeg(options.input)
        .output(options.output)
        .on('progress', (progress) => {
          const percent = (progress.percent || 0)
          onProgress?.(Math.min(100, Math.max(0, percent)))
        })
        .on('end', () => {
          if (taskId) this.unregisterCommand(taskId)
          resolve()
        })
        .on('error', (err) => {
          if (taskId) this.unregisterCommand(taskId)
          reject(err)
        })

      // Video codec
      if (options.codec) {
        cmd = cmd.videoCodec(options.codec === 'h265' ? 'libx265' : 'libx264')
      }

      // Resolution
      if (options.resolution) {
        const [width, height] = options.resolution.split('x')
        cmd = cmd.size(`${width}x${height}`)
      }

      // Quality (CRF)
      if (options.crf !== undefined) {
        cmd = cmd.outputOptions([`-crf ${options.crf}`])
      }

      // Audio bitrate
      if (options.audioBitrate) {
        cmd = cmd.audioBitrate(options.audioBitrate)
      }

      // Format - convert common format names to FFmpeg container names
      if (options.format) {
        const formatMap: Record<string, string> = {
          'mkv': 'matroska',
          'mp4': 'mp4',
          'avi': 'avi',
          'mov': 'mov',
          'webm': 'webm'
        }
        const ffmpegFormat = formatMap[options.format] || options.format
        cmd = cmd.format(ffmpegFormat)
      }

      if (taskId) this.registerCommand(taskId, cmd)
      cmd.run()
    })
  }

  async extractAudio(
    options: ExtractAudioOptions,
    onProgress?: (progress: number) => void,
    taskId?: string
  ): Promise<void> {
    return new Promise((resolve, reject) => {
      let cmd = ffmpeg(options.input)
        .output(options.output)
        .noVideo()
        .on('progress', (progress) => {
          onProgress?.(Math.min(100, Math.max(0, progress.percent || 0)))
        })
        .on('end', () => {
          if (taskId) this.unregisterCommand(taskId)
          resolve()
        })
        .on('error', (err) => {
          if (taskId) this.unregisterCommand(taskId)
          reject(err)
        })

      if (options.format) {
        cmd = cmd.format(options.format)
      }

      if (options.bitrate) {
        cmd = cmd.audioBitrate(options.bitrate)
      }

      if (taskId) this.registerCommand(taskId, cmd)
      cmd.run()
    })
  }

  async trim(
    options: TrimOptions,
    onProgress?: (progress: number) => void,
    taskId?: string
  ): Promise<void> {
    return new Promise((resolve, reject) => {
      let cmd = ffmpeg(options.input)
        .output(options.output)
        .setStartTime(options.startTime)
        .on('progress', (progress) => {
          onProgress?.(Math.min(100, Math.max(0, progress.percent || 0)))
        })
        .on('end', () => {
          if (taskId) this.unregisterCommand(taskId)
          resolve()
        })
        .on('error', (err) => {
          if (taskId) this.unregisterCommand(taskId)
          reject(err)
        })

      if (options.endTime) {
        cmd = cmd.setDuration(this.calculateDuration(options.startTime, options.endTime))
      } else if (options.duration) {
        cmd = cmd.setDuration(options.duration)
      }

      if (taskId) this.registerCommand(taskId, cmd)
      cmd.outputOptions(['-c copy']).run()
    })
  }

  async merge(
    options: MergeOptions,
    onProgress?: (progress: number) => void,
    taskId?: string
  ): Promise<void> {
    // Create a unique temporary file list for concat to avoid race conditions
    const listFile = path.join(os.tmpdir(), `ffmpeg_concat_${Date.now()}_${Math.random().toString(36).slice(2)}.txt`)
    const listContent = options.inputs.map(f => `file '${f}'`).join('\n')
    fs.writeFileSync(listFile, listContent)

    return new Promise((resolve, reject) => {
      const cmd = ffmpeg()
        .input(listFile)
        .inputOptions(['-f concat', '-safe 0'])
        .output(options.output)
        .outputOptions(['-c copy'])
        .on('progress', (progress) => {
          onProgress?.(Math.min(100, Math.max(0, progress.percent || 0)))
        })
        .on('end', () => {
          try { fs.unlinkSync(listFile) } catch {}
          if (taskId) this.unregisterCommand(taskId)
          resolve()
        })
        .on('error', (err) => {
          try { fs.unlinkSync(listFile) } catch {}
          if (taskId) this.unregisterCommand(taskId)
          reject(err)
        })

      if (taskId) this.registerCommand(taskId, cmd)
      cmd.run()
    })
  }

  async downloadStream(
    options: StreamDownloadOptions,
    onProgress?: (progress: number) => void,
    taskId?: string
  ): Promise<void> {
    return new Promise((resolve, reject) => {
      const cmd = ffmpeg(options.url)
        .output(options.output)
        .outputOptions(['-c copy', '-bsf:a aac_adtstoasc'])
        .on('progress', (progress) => {
          // For streams, progress.percent may not be accurate
          onProgress?.(progress.percent || 0)
        })
        .on('end', () => {
          if (taskId) this.unregisterCommand(taskId)
          resolve()
        })
        .on('error', (err) => {
          if (taskId) this.unregisterCommand(taskId)
          reject(err)
        })

      if (taskId) this.registerCommand(taskId, cmd)
      cmd.run()
    })
  }

  async screenshot(options: ScreenshotOptions): Promise<void> {
    return new Promise((resolve, reject) => {
      ffmpeg(options.input)
        .seekInput(options.time)
        .output(options.output)
        .outputOptions(['-frames:v 1', '-q:v 2'])
        .on('end', () => resolve())
        .on('error', (err) => reject(err))
        .run()
    })
  }

  async createGif(
    options: GifOptions,
    onProgress?: (progress: number) => void,
    taskId?: string
  ): Promise<void> {
    return new Promise((resolve, reject) => {
      // Create high-quality GIF using palette generation
      const paletteFilter = `fps=${options.fps},scale=${options.width}:-1:flags=lanczos`

      const cmd = ffmpeg(options.input)
        .seekInput(options.startTime)
        .duration(options.duration)
        .output(options.output)
        .outputOptions([
          `-vf ${paletteFilter},split[s0][s1];[s0]palettegen[p];[s1][p]paletteuse`,
          '-loop 0'
        ])
        .on('progress', (progress) => {
          onProgress?.(Math.min(100, Math.max(0, progress.percent || 0)))
        })
        .on('end', () => {
          if (taskId) this.unregisterCommand(taskId)
          resolve()
        })
        .on('error', (err) => {
          if (taskId) this.unregisterCommand(taskId)
          reject(err)
        })

      if (taskId) this.registerCommand(taskId, cmd)
      cmd.run()
    })
  }

  async addTextWatermark(
    options: TextWatermarkOptions,
    onProgress?: (progress: number) => void,
    taskId?: string
  ): Promise<void> {
    const position = this.getTextWatermarkPosition(options.position, options.fontSize)
    const opacity = options.opacity / 100
    const hexColor = options.fontColor.replace('#', '')
    // Escape special characters for FFmpeg drawtext filter
    const escapedText = options.text
      .replace(/\\/g, '\\\\')
      .replace(/'/g, "\\'")
      .replace(/:/g, '\\:')
      .replace(/%/g, '\\%')

    return new Promise((resolve, reject) => {
      const filterString = `drawtext=text='${escapedText}':fontsize=${options.fontSize}:fontcolor=${hexColor}@${opacity}:${position}`

      const cmd = ffmpeg(options.input)
        .output(options.output)
        .videoFilters(filterString)
        .on('progress', (progress) => {
          onProgress?.(Math.min(100, Math.max(0, progress.percent || 0)))
        })
        .on('end', () => {
          if (taskId) this.unregisterCommand(taskId)
          resolve()
        })
        .on('error', (err) => {
          if (taskId) this.unregisterCommand(taskId)
          reject(err)
        })

      if (taskId) this.registerCommand(taskId, cmd)
      cmd.run()
    })
  }

  async addImageWatermark(
    options: ImageWatermarkOptions,
    onProgress?: (progress: number) => void,
    taskId?: string
  ): Promise<void> {
    const position = this.getImageWatermarkPosition(options.position)
    const opacity = options.opacity / 100
    const scale = options.scale / 100

    return new Promise((resolve, reject) => {
      const cmd = ffmpeg(options.input)
        .input(options.watermarkImage)
        .output(options.output)
        .complexFilter([
          `[1:v]scale=iw*${scale}:ih*${scale},format=rgba,colorchannelmixer=aa=${opacity}[wm]`,
          `[0:v][wm]overlay=${position}[out]`
        ])
        .outputOptions(['-map [out]', '-map 0:a?'])
        .on('progress', (progress) => {
          onProgress?.(Math.min(100, Math.max(0, progress.percent || 0)))
        })
        .on('end', () => {
          if (taskId) this.unregisterCommand(taskId)
          resolve()
        })
        .on('error', (err) => {
          if (taskId) this.unregisterCommand(taskId)
          reject(err)
        })

      if (taskId) this.registerCommand(taskId, cmd)
      cmd.run()
    })
  }

  cancel(taskId: string): void {
    const cmd = this.commands.get(taskId)
    if (cmd) {
      cmd.kill('SIGTERM')
      this.commands.delete(taskId)
    }
  }

  private calculateDuration(start: string, end: string): string {
    const startSeconds = this.timeToSeconds(start)
    const endSeconds = this.timeToSeconds(end)
    return (endSeconds - startSeconds).toString()
  }

  private timeToSeconds(time: string): number {
    const parts = time.split(':').map(Number)
    if (parts.length === 3) {
      return parts[0] * 3600 + parts[1] * 60 + parts[2]
    } else if (parts.length === 2) {
      return parts[0] * 60 + parts[1]
    }
    return parts[0]
  }

  private parseFps(fpsString: string): number {
    // Handle format like "30/1" or "24000/1001"
    if (fpsString.includes('/')) {
      const [num, den] = fpsString.split('/').map(Number)
      return den !== 0 ? num / den : 0
    }
    return parseFloat(fpsString) || 0
  }

  private getTextWatermarkPosition(position: string, fontSize: number): string {
    const padding = 20
    switch (position) {
      case 'top-left':
        return `x=${padding}:y=${padding}`
      case 'top-right':
        return `x=w-tw-${padding}:y=${padding}`
      case 'bottom-left':
        return `x=${padding}:y=h-th-${padding}`
      case 'bottom-right':
        return `x=w-tw-${padding}:y=h-th-${padding}`
      case 'center':
        return `x=(w-tw)/2:y=(h-th)/2`
      default:
        return `x=${padding}:y=h-th-${padding}`
    }
  }

  private getImageWatermarkPosition(position: string): string {
    const padding = 20
    switch (position) {
      case 'top-left':
        return `${padding}:${padding}`
      case 'top-right':
        return `main_w-overlay_w-${padding}:${padding}`
      case 'bottom-left':
        return `${padding}:main_h-overlay_h-${padding}`
      case 'bottom-right':
        return `main_w-overlay_w-${padding}:main_h-overlay_h-${padding}`
      case 'center':
        return `(main_w-overlay_w)/2:(main_h-overlay_h)/2`
      default:
        return `main_w-overlay_w-${padding}:main_h-overlay_h-${padding}`
    }
  }
}
