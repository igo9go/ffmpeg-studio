import ffmpeg, { FfmpegCommand } from 'fluent-ffmpeg'
import ffmpegPath from 'ffmpeg-static'
import ffprobePath from 'ffprobe-static'
import { ChildProcess } from 'child_process'
import { BrowserWindow } from 'electron'
import fs from 'fs'
import path from 'path'
import os from 'os'
import type {
  MediaInfo,
  Keyframe,
  KeyframeOptions,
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
} from '../types'

// Set ffmpeg and ffprobe paths
ffmpeg.setFfmpegPath(ffmpegPath!)
ffmpeg.setFfprobePath(ffprobePath.path)

export class FFmpegWrapper {
  private commands: Map<string, FfmpegCommand> = new Map()
  private taskCommands: Map<string, string> = new Map()
  private taskLogs: Map<string, { stdout: string[], stderr: string[] }> = new Map()
  private mainWindow: BrowserWindow | null = null

  // Set main window reference for IPC communication
  setMainWindow(window: BrowserWindow | null): void {
    this.mainWindow = window
  }

  // Register a command for potential cancellation
  private registerCommand(taskId: string, cmd: FfmpegCommand): void {
    this.commands.set(taskId, cmd)
  }

  // Clean up command reference
  private unregisterCommand(taskId: string): void {
    this.commands.delete(taskId)
    this.taskCommands.delete(taskId)
    this.taskLogs.delete(taskId)
  }

  // Capture FFmpeg command
  private captureCommand(cmd: FfmpegCommand, taskId: string): void {
    cmd.on('start', (commandLine: string) => {
      this.taskCommands.set(taskId, commandLine)
      this.mainWindow?.webContents.send('ffmpeg:command', {
        taskId,
        command: commandLine
      })
    })
  }

  // Capture logs
  private captureLogs(cmd: FfmpegCommand, taskId: string): void {
    const logs: { stdout: string[], stderr: string[] } = {
      stdout: [],
      stderr: []
    }
    this.taskLogs.set(taskId, logs)

    cmd.on('stderr', (line: string) => {
      logs.stderr.push(line)
      this.mainWindow?.webContents.send('ffmpeg:log', {
        taskId,
        type: 'stderr',
        line
      })
    })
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

  async getKeyframes(options: KeyframeOptions): Promise<Keyframe[]> {
    return new Promise((resolve, reject) => {
      const keyframes: Keyframe[] = []
      let frameCount = 0

      // Use ffprobe to get frame information
      const { spawn } = require('child_process')
      const ffprobeArgs = [
        '-select_streams', 'v:0',
        '-show_frames',
        '-show_entries', 'frame=pict_type,pts_time,coded_picture_number',
        '-of', 'json',
        options.input
      ]

      const ffprobeProcess = spawn(ffprobePath.path, ffprobeArgs)
      let stdout = ''
      let stderr = ''

      ffprobeProcess.stdout.on('data', (data: Buffer) => {
        stdout += data.toString()
      })

      ffprobeProcess.stderr.on('data', (data: Buffer) => {
        stderr += data.toString()
      })

      ffprobeProcess.on('close', (code: number) => {
        if (code !== 0) {
          reject(new Error(`ffprobe exited with code ${code}: ${stderr}`))
          return
        }

        try {
          const result = JSON.parse(stdout)

          if (result.frames) {
            for (const frame of result.frames) {
              // Only include I-frames (keyframes)
              if (frame.pict_type === 'I') {
                const time = parseFloat(frame.pts_time) || 0
                const frameNum = parseInt(frame.coded_picture_number) || 0

                keyframes.push({
                  time,
                  frame: frameNum,
                  type: 'I',
                  pts: time
                })

                // Stop if we've reached the max frames limit
                if (options.maxFrames && keyframes.length >= options.maxFrames) {
                  break
                }
              }
            }
          }

          resolve(keyframes)
        } catch (error: any) {
          reject(new Error(`Failed to parse ffprobe output: ${error.message}`))
        }
      })

      ffprobeProcess.on('error', (error: Error) => {
        reject(error)
      })
    })
  }

  async crop(
    options: CropOptions,
    onProgress?: (progress: number) => void,
    taskId?: string
  ): Promise<void> {
    return new Promise((resolve, reject) => {
      const cmd = ffmpeg(options.input)
        .output(options.output)
        .videoFilters(`crop=${options.width}:${options.height}:${options.x}:${options.y}`)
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

      if (taskId) {
        this.registerCommand(taskId, cmd)
        this.captureCommand(cmd, taskId)
        this.captureLogs(cmd, taskId)
      }
      cmd.run()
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

      // Quality (CRF) - only if no video bitrate specified
      if (options.crf !== undefined && !options.videoBitrate) {
        cmd = cmd.outputOptions([`-crf ${options.crf}`])
      }

      // Video bitrate (for smart compression)
      if (options.videoBitrate) {
        cmd = cmd.videoBitrate(options.videoBitrate)
      }

      // Audio bitrate
      if (options.audioBitrate) {
        cmd = cmd.audioBitrate(options.audioBitrate)
      }

      // Advanced encoding parameters
      if (options.preset) {
        cmd = cmd.outputOptions([`-preset ${options.preset}`])
      }

      if (options.profile) {
        cmd = cmd.outputOptions([`-profile:v ${options.profile}`])
      }

      if (options.level) {
        cmd = cmd.outputOptions([`-level ${options.level}`])
      }

      if (options.tune) {
        cmd = cmd.outputOptions([`-tune ${options.tune}`])
      }

      if (options.pixelFormat) {
        cmd = cmd.outputOptions([`-pix_fmt ${options.pixelFormat}`])
      }

      if (options.fps) {
        cmd = cmd.fps(options.fps)
      }

      if (options.keyframeInterval) {
        cmd = cmd.outputOptions([`-g ${options.keyframeInterval}`])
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

      if (taskId) {
        this.registerCommand(taskId, cmd)
        this.captureCommand(cmd, taskId)
        this.captureLogs(cmd, taskId)
      }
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

      if (taskId) {
        this.registerCommand(taskId, cmd)
        this.captureCommand(cmd, taskId)
        this.captureLogs(cmd, taskId)
      }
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

      if (taskId) {
        this.registerCommand(taskId, cmd)
        this.captureCommand(cmd, taskId)
        this.captureLogs(cmd, taskId)
      }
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

      if (taskId) {
        this.registerCommand(taskId, cmd)
        this.captureCommand(cmd, taskId)
        this.captureLogs(cmd, taskId)
      }
      cmd.run()
    })
  }

  // Helper method to check if hostname is a private/internal IP
  private isPrivateIP(hostname: string): boolean {
    // Remove brackets from IPv6 addresses
    const cleanHost = hostname.replace(/[\[\]]/g, '')

    // Check for localhost
    if (cleanHost === 'localhost' || cleanHost === '127.0.0.1' || cleanHost === '::1') {
      return true
    }

    // Check for private IPv4 ranges
    const ipv4Regex = /^(\d{1,3})\.(\d{1,3})\.(\d{1,3})\.(\d{1,3})$/
    const match = cleanHost.match(ipv4Regex)
    if (match) {
      const [, a, b, c, d] = match.map(Number)
      // 10.0.0.0/8
      if (a === 10) return true
      // 172.16.0.0/12
      if (a === 172 && b >= 16 && b <= 31) return true
      // 192.168.0.0/16
      if (a === 192 && b === 168) return true
      // 169.254.0.0/16 (link-local)
      if (a === 169 && b === 254) return true
    }

    // Check for private domain patterns
    if (cleanHost.endsWith('.local') || cleanHost.endsWith('.internal')) {
      return true
    }

    return false
  }

  async downloadStream(
    options: StreamDownloadOptions,
    onProgress?: (progress: number) => void,
    taskId?: string
  ): Promise<void> {
    return new Promise((resolve, reject) => {
      // Validate URL to prevent SSRF
      try {
        const url = new URL(options.url)

        // Only allow HTTP and HTTPS protocols
        if (!['http:', 'https:'].includes(url.protocol)) {
          reject(new Error('Only HTTP and HTTPS URLs are allowed'))
          return
        }

        // Block private/internal IP addresses
        if (this.isPrivateIP(url.hostname)) {
          reject(new Error('Cannot access internal network addresses'))
          return
        }

        // Additional security: block IP addresses that look suspicious
        // This catches things like 0.0.0.0, 255.255.255.255, etc.
        const ipv4Regex = /^(\d{1,3})\.(\d{1,3})\.(\d{1,3})\.(\d{1,3})$/
        const match = url.hostname.match(ipv4Regex)
        if (match) {
          const [, a] = match.map(Number)
          // Block 0.x.x.x and 255.x.x.x ranges
          if (a === 0 || a === 255) {
            reject(new Error('Invalid IP address'))
            return
          }
        }
      } catch (error) {
        reject(new Error('Invalid URL format'))
        return
      }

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

      if (taskId) {
        this.registerCommand(taskId, cmd)
        this.captureCommand(cmd, taskId)
        this.captureLogs(cmd, taskId)
      }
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

      if (taskId) {
        this.registerCommand(taskId, cmd)
        this.captureCommand(cmd, taskId)
        this.captureLogs(cmd, taskId)
      }
      cmd.run()
    })
  }

  // Helper: Escape text for FFmpeg filter strings to prevent command injection
  private escapeFFmpegFilterText(text: string): string {
    return text
      .replace(/\\/g, '\\\\')    // Backslash
      .replace(/'/g, "\\'")      // Single quote
      .replace(/:/g, '\\:')      // Colon
      .replace(/%/g, '\\%')      // Percent
      .replace(/\[/g, '\\[')     // Left bracket
      .replace(/\]/g, '\\]')     // Right bracket
      .replace(/,/g, '\\,')      // Comma
      .replace(/;/g, '\\;')      // Semicolon
  }

  // Helper: Escape file paths for FFmpeg filter strings
  private escapeFFmpegFilterPath(filePath: string): string {
    return filePath
      .replace(/\\/g, '/')       // Convert Windows backslashes to forward slashes
      .replace(/:/g, '\\:')      // Escape colons (Windows drive letters)
      .replace(/'/g, "\\'")      // Escape single quotes
      .replace(/\[/g, '\\[')     // Escape brackets
      .replace(/\]/g, '\\]')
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
    const escapedText = this.escapeFFmpegFilterText(options.text)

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

      if (taskId) {
        this.registerCommand(taskId, cmd)
        this.captureCommand(cmd, taskId)
        this.captureLogs(cmd, taskId)
      }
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

      if (taskId) {
        this.registerCommand(taskId, cmd)
        this.captureCommand(cmd, taskId)
        this.captureLogs(cmd, taskId)
      }
      cmd.run()
    })
  }

  async extractSubtitle(
    options: ExtractSubtitleOptions,
    onProgress?: (progress: number) => void,
    taskId?: string
  ): Promise<void> {
    return new Promise((resolve, reject) => {
      const cmd = ffmpeg(options.input)
        .output(options.output)
        .outputOptions([
          '-map 0:s:0', // Extract first subtitle stream
          '-c:s copy'    // Copy subtitle codec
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

      if (taskId) {
        this.registerCommand(taskId, cmd)
        this.captureCommand(cmd, taskId)
        this.captureLogs(cmd, taskId)
      }
      cmd.run()
    })
  }

  async embedSubtitle(
    options: EmbedSubtitleOptions,
    onProgress?: (progress: number) => void,
    taskId?: string
  ): Promise<void> {
    return new Promise((resolve, reject) => {
      const cmd = ffmpeg(options.input)
        .input(options.subtitleFile)
        .output(options.output)
        .outputOptions([
          '-c:v copy',    // Copy video codec
          '-c:a copy',    // Copy audio codec
          '-c:s mov_text', // Subtitle codec for MP4
          '-map 0:v',     // Map video from input 0
          '-map 0:a?',    // Map audio from input 0 (if exists)
          '-map 1:s'      // Map subtitle from input 1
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

      if (taskId) {
        this.registerCommand(taskId, cmd)
        this.captureCommand(cmd, taskId)
        this.captureLogs(cmd, taskId)
      }
      cmd.run()
    })
  }

  async burnSubtitle(
    options: BurnSubtitleOptions,
    onProgress?: (progress: number) => void,
    taskId?: string
  ): Promise<void> {
    // Convert hex colors to RGB
    const fontColorRgb = this.hexToRgb(options.fontColor)
    const outlineColorRgb = this.hexToRgb(options.outlineColor)

    // Parse background color (with alpha)
    const bgColor = options.backgroundColor
    const bgRgb = bgColor.length === 9
      ? `&H${bgColor.slice(7, 9)}${bgColor.slice(5, 7)}${bgColor.slice(3, 5)}${bgColor.slice(1, 3)}`
      : `&H80000000` // Default semi-transparent black

    // Calculate vertical position
    const marginV = options.position === 'top' ? 50
      : options.position === 'middle' ? 0
      : 50

    const alignment = options.position === 'top' ? 8
      : options.position === 'middle' ? 5
      : 2

    // Create ASS-style subtitle filter
    const subtitleStyle = [
      `Fontsize=${options.fontSize}`,
      `PrimaryColour=&H${fontColorRgb.b}${fontColorRgb.g}${fontColorRgb.r}`,
      `OutlineColour=&H${outlineColorRgb.b}${outlineColorRgb.g}${outlineColorRgb.r}`,
      `BackColour=${bgRgb}`,
      `Bold=1`,
      `Outline=2`,
      `Shadow=0`,
      `MarginV=${marginV}`,
      `Alignment=${alignment}`
    ].join(',')

    // Escape subtitle file path for FFmpeg using comprehensive escaping
    const subtitlePath = this.escapeFFmpegFilterPath(options.subtitleFile)

    return new Promise((resolve, reject) => {
      const cmd = ffmpeg(options.input)
        .output(options.output)
        .outputOptions([
          `-vf subtitles=${subtitlePath}:force_style='${subtitleStyle}'`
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

      if (taskId) {
        this.registerCommand(taskId, cmd)
        this.captureCommand(cmd, taskId)
        this.captureLogs(cmd, taskId)
      }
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

  private hexToRgb(hex: string): { r: string; g: string; b: string } {
    // Remove # if present
    hex = hex.replace('#', '')

    // Convert to RGB
    const r = parseInt(hex.substring(0, 2), 16)
    const g = parseInt(hex.substring(2, 4), 16)
    const b = parseInt(hex.substring(4, 6), 16)

    // Return as hex strings (2 digits each) for ASS format
    return {
      r: r.toString(16).padStart(2, '0').toUpperCase(),
      g: g.toString(16).padStart(2, '0').toUpperCase(),
      b: b.toString(16).padStart(2, '0').toUpperCase()
    }
  }
}
