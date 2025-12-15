import { useState, useEffect } from 'react'
import FileDropZone from '../components/FileDropZone'
import { useTaskStore } from '../stores/taskStore'
import { useSettingsStore } from '../stores/settingsStore'
import { useTranslation } from '../hooks/useTranslation'
import { Settings, Play, ChevronDown, ChevronUp, Terminal, Sliders, Save, FolderOpen, Trash2 } from 'lucide-react'
import type { ConvertOptions } from '../types/electron'

const formats = ['mp4', 'mkv', 'avi', 'mov', 'webm']
const resolutions = ['原始', '3840x2160', '1920x1080', '1280x720', '854x480']
const codecs = ['h264', 'h265']
const presets = ['ultrafast', 'superfast', 'veryfast', 'faster', 'fast', 'medium', 'slow', 'slower', 'veryslow']
const profiles = ['baseline', 'main', 'high', 'high10', 'high422', 'high444']
const levels = ['3.0', '3.1', '3.2', '4.0', '4.1', '4.2', '5.0', '5.1', '5.2']
const tunes = ['film', 'animation', 'grain', 'stillimage', 'fastdecode', 'zerolatency']

type ParameterMode = 'ui' | 'command'

interface ParameterTemplate {
  id: string
  name: string
  format: string
  resolution: string
  codec: string
  crf: number
  preset: string
  profile: string
  level: string
  tune: string
  pixelFormat: string
  fps: number
  keyframeInterval: number
  createdAt: number
}

const TEMPLATES_STORAGE_KEY = 'ffmpeg-studio-templates'

export default function Convert() {
  const t = useTranslation()
  const { settings } = useSettingsStore()
  const [selectedFiles, setSelectedFiles] = useState<string[]>([])
  const [format, setFormat] = useState('mp4')
  const [resolution, setResolution] = useState(settings.language === 'en' ? 'Original' : '原始')
  const [codec, setCodec] = useState('h264')
  const [crf, setCrf] = useState(23)
  const [isProcessing, setIsProcessing] = useState(false)

  // Parameter mode (UI or Command)
  const [parameterMode, setParameterMode] = useState<ParameterMode>('ui')
  const [customCommand, setCustomCommand] = useState('')

  // Advanced encoding parameters
  const [showAdvanced, setShowAdvanced] = useState(false)
  const [preset, setPreset] = useState<string>('medium')
  const [profile, setProfile] = useState<string>('')
  const [level, setLevel] = useState<string>('')
  const [tune, setTune] = useState<string>('')
  const [pixelFormat, setPixelFormat] = useState<string>('')
  const [fps, setFps] = useState<number>(0)
  const [keyframeInterval, setKeyframeInterval] = useState<number>(0)

  // Template management
  const [templates, setTemplates] = useState<ParameterTemplate[]>([])
  const [templateName, setTemplateName] = useState('')
  const [showTemplates, setShowTemplates] = useState(false)

  // Smart Compression
  const [compressionMode, setCompressionMode] = useState<'none' | 'size' | 'bitrate'>('none')
  const [targetSize, setTargetSize] = useState<number>(100) // MB
  const [targetBitrate, setTargetBitrate] = useState<number>(2000) // kbps
  const [videoDuration, setVideoDuration] = useState<number>(0) // seconds

  const { addTask } = useTaskStore()

  // Load templates from localStorage on mount
  useEffect(() => {
    const loadTemplates = () => {
      try {
        const stored = localStorage.getItem(TEMPLATES_STORAGE_KEY)
        if (stored) {
          setTemplates(JSON.parse(stored))
        }
      } catch (error) {
        console.error('Failed to load templates:', error)
      }
    }
    loadTemplates()
  }, [])

  // Save template
  const saveTemplate = () => {
    if (!templateName.trim()) return

    const newTemplate: ParameterTemplate = {
      id: Date.now().toString(),
      name: templateName.trim(),
      format,
      resolution,
      codec,
      crf,
      preset,
      profile,
      level,
      tune,
      pixelFormat,
      fps,
      keyframeInterval,
      createdAt: Date.now(),
    }

    const updatedTemplates = [...templates, newTemplate]
    setTemplates(updatedTemplates)
    localStorage.setItem(TEMPLATES_STORAGE_KEY, JSON.stringify(updatedTemplates))
    setTemplateName('')
  }

  // Load template
  const loadTemplate = (template: ParameterTemplate) => {
    setFormat(template.format)
    setResolution(template.resolution)
    setCodec(template.codec)
    setCrf(template.crf)
    setPreset(template.preset)
    setProfile(template.profile)
    setLevel(template.level)
    setTune(template.tune)
    setPixelFormat(template.pixelFormat)
    setFps(template.fps)
    setKeyframeInterval(template.keyframeInterval)
  }

  // Delete template
  const deleteTemplate = (id: string) => {
    const updatedTemplates = templates.filter((t) => t.id !== id)
    setTemplates(updatedTemplates)
    localStorage.setItem(TEMPLATES_STORAGE_KEY, JSON.stringify(updatedTemplates))
  }

  // Calculate bitrate from target file size
  const calculateBitrateFromSize = (sizeMB: number, durationSec: number): number => {
    if (durationSec === 0) return 0
    // Formula: bitrate (kbps) = (size in MB * 8192) / duration in seconds
    // Subtract ~10% for audio overhead
    const totalKbits = sizeMB * 8192
    const videoBitrate = (totalKbits / durationSec) * 0.9
    return Math.floor(videoBitrate)
  }

  // Get video duration when files selected
  useEffect(() => {
    const getDuration = async () => {
      if (selectedFiles.length > 0 && compressionMode !== 'none') {
        try {
          const info = await window.electronAPI.getMediaInfo(selectedFiles[0])
          if (info.duration) {
            setVideoDuration(info.duration)
          }
        } catch (error) {
          console.error('Failed to get video info:', error)
        }
      }
    }
    getDuration()
  }, [selectedFiles, compressionMode])

  // Calculate estimated bitrate based on compression mode
  const getEstimatedBitrate = (): number | undefined => {
    if (compressionMode === 'size' && videoDuration > 0) {
      return calculateBitrateFromSize(targetSize, videoDuration)
    } else if (compressionMode === 'bitrate') {
      return targetBitrate
    }
    return undefined
  }

  // Generate FFmpeg command from UI parameters
  const generateCommand = (input: string, output: string): string => {
    let cmd = `ffmpeg -i "${input}"`

    // Video codec
    if (codec === 'h264') {
      cmd += ' -c:v libx264'
    } else if (codec === 'h265') {
      cmd += ' -c:v libx265'
    }

    // Smart compression: use bitrate or CRF
    const estimatedBitrate = getEstimatedBitrate()
    if (estimatedBitrate) {
      cmd += ` -b:v ${estimatedBitrate}k`
    } else {
      // CRF mode
      cmd += ` -crf ${crf}`
    }

    // Preset
    if (preset) {
      cmd += ` -preset ${preset}`
    }

    // Profile
    if (profile) {
      cmd += ` -profile:v ${profile}`
    }

    // Level
    if (level) {
      cmd += ` -level ${level}`
    }

    // Tune
    if (tune) {
      cmd += ` -tune ${tune}`
    }

    // Resolution
    if (resolution !== '原始' && resolution !== 'Original') {
      cmd += ` -s ${resolution}`
    }

    // Pixel format
    if (pixelFormat) {
      cmd += ` -pix_fmt ${pixelFormat}`
    }

    // FPS
    if (fps > 0) {
      cmd += ` -r ${fps}`
    }

    // Keyframe interval
    if (keyframeInterval > 0) {
      cmd += ` -g ${keyframeInterval}`
    }

    cmd += ` "${output}"`

    return cmd
  }

  const handleFilesSelected = (files: string[]) => {
    setSelectedFiles(files)
  }

  const handleRemoveFile = (file: string) => {
    setSelectedFiles(selectedFiles.filter((f) => f !== file))
  }

  const handleConvert = async () => {
    if (selectedFiles.length === 0) return

    setIsProcessing(true)

    for (const inputFile of selectedFiles) {
      try {
        const outputFile = await window.electronAPI.saveFile({
          defaultPath: inputFile.replace(/\.[^/.]+$/, `.${format}`),
          filters: [{ name: 'Video Files', extensions: [format] }],
        })

        if (!outputFile) continue

        // Calculate bitrate for smart compression
        const estimatedBitrate = getEstimatedBitrate()

        // Get taskId from the API call first
        const taskId = await window.electronAPI.convert({
          input: inputFile,
          output: outputFile,
          format,
          resolution: (resolution === '原始' || resolution === 'Original') ? undefined : resolution,
          codec,
          crf,
          // Smart compression: apply video bitrate if calculated
          videoBitrate: estimatedBitrate ? `${estimatedBitrate}k` : undefined,
          // Advanced encoding parameters
          preset: preset ? preset as ConvertOptions['preset'] : undefined,
          profile: profile ? profile as ConvertOptions['profile'] : undefined,
          level: level ? level as ConvertOptions['level'] : undefined,
          tune: tune ? tune as ConvertOptions['tune'] : undefined,
          pixelFormat: pixelFormat || undefined,
          fps: fps > 0 ? fps : undefined,
          keyframeInterval: keyframeInterval > 0 ? keyframeInterval : undefined,
        })

        // Add task to store with the same taskId
        addTask({
          type: 'convert',
          inputFile,
          outputFile,
        }, taskId)
      } catch (error) {
        console.error('Convert error:', error)
      }
    }

    setIsProcessing(false)
    setSelectedFiles([])
  }

  return (
    <div className="max-w-3xl mx-auto space-y-6">
      <div>
        <h2 className="text-2xl font-bold text-text mb-2">{t.convert.title}</h2>
        <p className="text-text-muted">{t.convert.description}</p>
      </div>

      <FileDropZone
        onFilesSelected={handleFilesSelected}
        accept="video"
        multiple
        selectedFiles={selectedFiles}
        onRemoveFile={handleRemoveFile}
      />

      {selectedFiles.length > 0 && (
        <>
          {/* Parameter Mode Toggle */}
          <div className="bg-card rounded-xl p-4">
            <div className="flex items-center space-x-2">
              <button
                onClick={() => setParameterMode('ui')}
                className={`flex-1 flex items-center justify-center space-x-2 py-2 px-4 rounded-lg font-medium transition-colors ${
                  parameterMode === 'ui'
                    ? 'bg-primary text-white'
                    : 'bg-sidebar text-text-muted hover:text-text'
                }`}
              >
                <Sliders size={18} />
                <span>{settings.language === 'en' ? 'UI Mode' : '界面模式'}</span>
              </button>
              <button
                onClick={() => {
                  setParameterMode('command')
                  // Generate command from current UI settings
                  if (selectedFiles.length > 0) {
                    const dummyOutput = selectedFiles[0].replace(/\.[^/.]+$/, `.${format}`)
                    setCustomCommand(generateCommand(selectedFiles[0], dummyOutput))
                  }
                }}
                className={`flex-1 flex items-center justify-center space-x-2 py-2 px-4 rounded-lg font-medium transition-colors ${
                  parameterMode === 'command'
                    ? 'bg-primary text-white'
                    : 'bg-sidebar text-text-muted hover:text-text'
                }`}
              >
                <Terminal size={18} />
                <span>{settings.language === 'en' ? 'Command Mode' : '命令模式'}</span>
              </button>
            </div>
          </div>

          {/* Template Management */}
          {parameterMode === 'ui' && (
            <div className="bg-card rounded-xl p-6 space-y-4">
              <button
                onClick={() => setShowTemplates(!showTemplates)}
                className="w-full flex items-center justify-between text-text hover:text-primary transition-colors"
              >
                <div className="flex items-center space-x-2">
                  <FolderOpen size={20} />
                  <h3 className="font-semibold">{settings.language === 'en' ? 'Parameter Templates' : '参数模板'}</h3>
                  {templates.length > 0 && (
                    <span className="text-xs text-text-muted">({templates.length})</span>
                  )}
                </div>
                {showTemplates ? <ChevronUp size={20} /> : <ChevronDown size={20} />}
              </button>

              {showTemplates && (
                <div className="space-y-4 pt-4 border-t border-sidebar">
                  {/* Save Template */}
                  <div className="space-y-2">
                    <label className="block text-text-muted text-sm">{settings.language === 'en' ? 'Save current parameters as template' : '保存当前参数为模板'}</label>
                    <div className="flex space-x-2">
                      <input
                        type="text"
                        value={templateName}
                        onChange={(e) => setTemplateName(e.target.value)}
                        placeholder={settings.language === 'en' ? 'Enter template name...' : '输入模板名称...'}
                        className="flex-1 bg-sidebar border border-sidebar rounded-lg px-4 py-2 text-text focus:outline-none focus:border-primary"
                        onKeyPress={(e) => e.key === 'Enter' && saveTemplate()}
                      />
                      <button
                        onClick={saveTemplate}
                        disabled={!templateName.trim()}
                        className="px-4 py-2 bg-primary hover:bg-primary-hover disabled:opacity-50 disabled:cursor-not-allowed text-white rounded-lg transition-colors flex items-center space-x-2"
                      >
                        <Save size={18} />
                        <span>{settings.language === 'en' ? 'Save' : '保存'}</span>
                      </button>
                    </div>
                  </div>

                  {/* Template List */}
                  {templates.length > 0 && (
                    <div className="space-y-2">
                      <label className="block text-text-muted text-sm">{settings.language === 'en' ? 'Saved templates' : '已保存的模板'}</label>
                      <div className="space-y-2">
                        {templates.map((template) => (
                          <div
                            key={template.id}
                            className="flex items-center justify-between bg-sidebar rounded-lg px-4 py-3"
                          >
                            <div className="flex-1">
                              <div className="text-text font-medium">{template.name}</div>
                              <div className="text-xs text-text-muted mt-1">
                                {template.codec.toUpperCase()} · {template.resolution === '原始' || template.resolution === 'Original' ? (settings.language === 'en' ? 'Original resolution' : '原始分辨率') : template.resolution} · CRF {template.crf}
                              </div>
                            </div>
                            <div className="flex items-center space-x-2">
                              <button
                                onClick={() => loadTemplate(template)}
                                className="px-3 py-1 bg-primary hover:bg-primary-hover text-white text-sm rounded-lg transition-colors"
                              >
                                {settings.language === 'en' ? 'Load' : '加载'}
                              </button>
                              <button
                                onClick={() => deleteTemplate(template.id)}
                                className="p-1 hover:bg-bg-dark rounded transition-colors"
                              >
                                <Trash2 size={16} className="text-text-muted hover:text-red-400" />
                              </button>
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                  {templates.length === 0 && (
                    <div className="text-center text-text-muted text-sm py-4">
                      {settings.language === 'en' ? 'No templates saved yet' : '还没有保存任何模板'}
                    </div>
                  )}
                </div>
              )}
            </div>
          )}

          {/* Smart Compression */}
          {parameterMode === 'ui' && (
            <div className="bg-card rounded-xl p-6 space-y-4">
              <div className="flex items-center space-x-2 text-text">
                <Settings size={20} />
                <h3 className="font-semibold">{t.convert.smartCompression}</h3>
              </div>

              <div className="space-y-4">
                {/* Compression Mode Selector */}
                <div>
                  <label className="block text-text-muted text-sm mb-2">{settings.language === 'en' ? 'Compression Mode' : '压缩模式'}</label>
                  <div className="grid grid-cols-3 gap-2">
                    <button
                      onClick={() => setCompressionMode('none')}
                      className={`py-2 px-4 rounded-lg font-medium transition-colors ${
                        compressionMode === 'none'
                          ? 'bg-primary text-white'
                          : 'bg-sidebar text-text-muted hover:text-text'
                      }`}
                    >
                      {settings.language === 'en' ? 'Quality First' : '质量优先'}
                    </button>
                    <button
                      onClick={() => setCompressionMode('size')}
                      className={`py-2 px-4 rounded-lg font-medium transition-colors ${
                        compressionMode === 'size'
                          ? 'bg-primary text-white'
                          : 'bg-sidebar text-text-muted hover:text-text'
                      }`}
                    >
                      {settings.language === 'en' ? 'Target Size' : '目标体积'}
                    </button>
                    <button
                      onClick={() => setCompressionMode('bitrate')}
                      className={`py-2 px-4 rounded-lg font-medium transition-colors ${
                        compressionMode === 'bitrate'
                          ? 'bg-primary text-white'
                          : 'bg-sidebar text-text-muted hover:text-text'
                      }`}
                    >
                      {settings.language === 'en' ? 'Target Bitrate' : '目标码率'}
                    </button>
                  </div>
                </div>

                {/* Target Size Input */}
                {compressionMode === 'size' && (
                  <div className="space-y-2">
                    <label className="block text-text-muted text-sm">
                      {t.convert.targetSize}: {targetSize} MB
                    </label>
                    <input
                      type="range"
                      min="10"
                      max="1000"
                      step="10"
                      value={targetSize}
                      onChange={(e) => setTargetSize(parseInt(e.target.value))}
                      className="w-full"
                    />
                    <div className="flex justify-between text-xs text-text-muted">
                      <span>10 MB</span>
                      <span>500 MB</span>
                      <span>1000 MB</span>
                    </div>
                    {videoDuration > 0 && (
                      <div className="text-xs text-text-muted mt-2">
                        {settings.language === 'en' ? 'Estimated video bitrate' : '预计视频码率'}: {calculateBitrateFromSize(targetSize, videoDuration).toLocaleString()} kbps
                      </div>
                    )}
                    {videoDuration === 0 && (
                      <div className="text-xs text-yellow-400 mt-2">
                        ⚠️ {settings.language === 'en' ? 'Need video duration to calculate bitrate' : '需要获取视频时长来计算码率'}
                      </div>
                    )}
                  </div>
                )}

                {/* Target Bitrate Input */}
                {compressionMode === 'bitrate' && (
                  <div className="space-y-2">
                    <label className="block text-text-muted text-sm">
                      {t.convert.videoBitrate}: {targetBitrate} kbps
                    </label>
                    <input
                      type="range"
                      min="500"
                      max="10000"
                      step="100"
                      value={targetBitrate}
                      onChange={(e) => setTargetBitrate(parseInt(e.target.value))}
                      className="w-full"
                    />
                    <div className="flex justify-between text-xs text-text-muted">
                      <span>500 kbps</span>
                      <span>5000 kbps</span>
                      <span>10000 kbps</span>
                    </div>
                    {videoDuration > 0 && (
                      <div className="text-xs text-text-muted mt-2">
                        {settings.language === 'en' ? 'Estimated file size' : '预计文件大小'}: {Math.round((targetBitrate * videoDuration) / 8192)} MB
                      </div>
                    )}
                  </div>
                )}

                {/* Quality Mode Description */}
                {compressionMode === 'none' && (
                  <div className="text-sm text-text-muted">
                    {settings.language === 'en'
                      ? 'Uses CRF quality mode, automatically adjusts bitrate based on slider setting to achieve target quality'
                      : '使用 CRF 质量模式，根据滑块设置自动调节码率以达到目标质量'}
                  </div>
                )}
              </div>
            </div>
          )}

          {/* Command Mode Editor */}
          {parameterMode === 'command' && (
            <div className="bg-card rounded-xl p-6 space-y-4">
              <div className="flex items-center space-x-2 text-text">
                <Terminal size={20} />
                <h3 className="font-semibold">FFmpeg {settings.language === 'en' ? 'Command' : '命令'}</h3>
              </div>
              <textarea
                value={customCommand}
                onChange={(e) => setCustomCommand(e.target.value)}
                placeholder={settings.language === 'en' ? 'Enter custom FFmpeg command...' : '输入自定义 FFmpeg 命令...'}
                className="w-full h-32 bg-sidebar border border-sidebar rounded-lg px-4 py-3 text-text font-mono text-sm focus:outline-none focus:border-primary resize-none"
              />
              <p className="text-xs text-text-muted">
                {settings.language === 'en'
                  ? 'Tip: Input and output file paths will be automatically replaced with actual paths during execution'
                  : '提示：输入和输出文件路径会在执行时自动替换为实际路径'}
              </p>
            </div>
          )}

          {/* UI Mode Settings */}
          {parameterMode === 'ui' && (
            <>
              <div className="bg-card rounded-xl p-6 space-y-6">
                <div className="flex items-center space-x-2 text-text">
                  <Settings size={20} />
                  <h3 className="font-semibold">{settings.language === 'en' ? 'Output Settings' : '输出设置'}</h3>
                </div>

            <div className="grid grid-cols-2 gap-6">
              <div>
                <label className="block text-text-muted text-sm mb-2">{t.convert.format}</label>
                <select
                  value={format}
                  onChange={(e) => setFormat(e.target.value)}
                  className="w-full bg-sidebar border border-sidebar rounded-lg px-4 py-2 text-text focus:outline-none focus:border-primary"
                >
                  {formats.map((f) => (
                    <option key={f} value={f}>
                      {f.toUpperCase()}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-text-muted text-sm mb-2">{t.convert.resolution}</label>
                <select
                  value={resolution}
                  onChange={(e) => setResolution(e.target.value)}
                  className="w-full bg-sidebar border border-sidebar rounded-lg px-4 py-2 text-text focus:outline-none focus:border-primary"
                >
                  {resolutions.map((r) => (
                    <option key={r} value={r}>
                      {r === '原始' ? t.convert.original : r.split('x')[1] + 'p'}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-text-muted text-sm mb-2">{t.convert.codec}</label>
                <select
                  value={codec}
                  onChange={(e) => setCodec(e.target.value)}
                  className="w-full bg-sidebar border border-sidebar rounded-lg px-4 py-2 text-text focus:outline-none focus:border-primary"
                >
                  {codecs.map((c) => (
                    <option key={c} value={c}>
                      {c.toUpperCase()}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-text-muted text-sm mb-2">
                  {t.convert.quality} (CRF: {crf})
                </label>
                <input
                  type="range"
                  min="0"
                  max="51"
                  value={crf}
                  onChange={(e) => setCrf(parseInt(e.target.value))}
                  className="w-full"
                />
                <div className="flex justify-between text-xs text-text-muted mt-1">
                  <span>{settings.language === 'en' ? 'Best Quality' : '最高质量'}</span>
                  <span>{settings.language === 'en' ? 'Smallest Size' : '最小体积'}</span>
                </div>
              </div>
            </div>
          </div>

              {/* Advanced Parameters Section */}
              <div className="bg-card rounded-xl p-6 space-y-6">
            <button
              onClick={() => setShowAdvanced(!showAdvanced)}
              className="w-full flex items-center justify-between text-text hover:text-primary transition-colors"
            >
              <div className="flex items-center space-x-2">
                <Settings size={20} />
                <h3 className="font-semibold">{settings.language === 'en' ? 'Advanced Encoding Parameters' : '高级编码参数'}</h3>
              </div>
              {showAdvanced ? <ChevronUp size={20} /> : <ChevronDown size={20} />}
            </button>

            {showAdvanced && (
              <div className="grid grid-cols-2 gap-6 pt-4 border-t border-sidebar">
                {/* Preset */}
                <div>
                  <label className="block text-text-muted text-sm mb-2">
                    编码速度预设 (Preset)
                  </label>
                  <select
                    value={preset}
                    onChange={(e) => setPreset(e.target.value)}
                    className="w-full bg-sidebar border border-sidebar rounded-lg px-4 py-2 text-text focus:outline-none focus:border-primary"
                  >
                    {presets.map((p) => (
                      <option key={p} value={p}>
                        {p}
                      </option>
                    ))}
                  </select>
                  <p className="text-xs text-text-muted mt-1">
                    ultrafast 最快但质量低，veryslow 最慢但质量高
                  </p>
                </div>

                {/* Profile */}
                <div>
                  <label className="block text-text-muted text-sm mb-2">
                    编码档次 (Profile)
                  </label>
                  <select
                    value={profile}
                    onChange={(e) => setProfile(e.target.value)}
                    className="w-full bg-sidebar border border-sidebar rounded-lg px-4 py-2 text-text focus:outline-none focus:border-primary"
                  >
                    <option value="">自动</option>
                    {profiles.map((p) => (
                      <option key={p} value={p}>
                        {p}
                      </option>
                    ))}
                  </select>
                  <p className="text-xs text-text-muted mt-1">
                    控制编码特性和兼容性
                  </p>
                </div>

                {/* Level */}
                <div>
                  <label className="block text-text-muted text-sm mb-2">
                    编码级别 (Level)
                  </label>
                  <select
                    value={level}
                    onChange={(e) => setLevel(e.target.value)}
                    className="w-full bg-sidebar border border-sidebar rounded-lg px-4 py-2 text-text focus:outline-none focus:border-primary"
                  >
                    <option value="">自动</option>
                    {levels.map((l) => (
                      <option key={l} value={l}>
                        {l}
                      </option>
                    ))}
                  </select>
                  <p className="text-xs text-text-muted mt-1">
                    限制解码器复杂度和资源使用
                  </p>
                </div>

                {/* Tune */}
                <div>
                  <label className="block text-text-muted text-sm mb-2">
                    优化调节 (Tune)
                  </label>
                  <select
                    value={tune}
                    onChange={(e) => setTune(e.target.value)}
                    className="w-full bg-sidebar border border-sidebar rounded-lg px-4 py-2 text-text focus:outline-none focus:border-primary"
                  >
                    <option value="">无</option>
                    {tunes.map((t) => (
                      <option key={t} value={t}>
                        {t}
                      </option>
                    ))}
                  </select>
                  <p className="text-xs text-text-muted mt-1">
                    针对特定内容类型优化
                  </p>
                </div>

                {/* Pixel Format */}
                <div>
                  <label className="block text-text-muted text-sm mb-2">
                    像素格式 (Pixel Format)
                  </label>
                  <input
                    type="text"
                    value={pixelFormat}
                    onChange={(e) => setPixelFormat(e.target.value)}
                    placeholder="例如: yuv420p"
                    className="w-full bg-sidebar border border-sidebar rounded-lg px-4 py-2 text-text focus:outline-none focus:border-primary"
                  />
                  <p className="text-xs text-text-muted mt-1">
                    留空使用默认值，常用: yuv420p, yuv444p
                  </p>
                </div>

                {/* FPS */}
                <div>
                  <label className="block text-text-muted text-sm mb-2">
                    帧率 (FPS: {fps > 0 ? fps : '原始'})
                  </label>
                  <input
                    type="range"
                    min="0"
                    max="120"
                    step="1"
                    value={fps}
                    onChange={(e) => setFps(parseInt(e.target.value))}
                    className="w-full"
                  />
                  <div className="flex justify-between text-xs text-text-muted mt-1">
                    <span>原始</span>
                    <span>24</span>
                    <span>30</span>
                    <span>60</span>
                    <span>120</span>
                  </div>
                </div>

                {/* Keyframe Interval (GOP) */}
                <div className="col-span-2">
                  <label className="block text-text-muted text-sm mb-2">
                    关键帧间隔 (GOP: {keyframeInterval > 0 ? keyframeInterval : '自动'})
                  </label>
                  <input
                    type="range"
                    min="0"
                    max="300"
                    step="10"
                    value={keyframeInterval}
                    onChange={(e) => setKeyframeInterval(parseInt(e.target.value))}
                    className="w-full"
                  />
                  <div className="flex justify-between text-xs text-text-muted mt-1">
                    <span>自动</span>
                    <span>小 GOP (更多关键帧)</span>
                    <span>大 GOP (更好压缩)</span>
                  </div>
                  <p className="text-xs text-text-muted mt-2">
                    0 = 自动，较小值提供更好的搜索精度但文件更大
                  </p>
                </div>
              </div>
            )}
          </div>
            </>
          )}

          <button
            onClick={handleConvert}
            disabled={isProcessing}
            className="w-full bg-primary hover:bg-primary-hover disabled:opacity-50 disabled:cursor-not-allowed text-white font-semibold py-3 px-6 rounded-xl transition-colors flex items-center justify-center space-x-2"
          >
            <Play size={20} />
            <span>{isProcessing ? t.common.processing : t.convert.startConvert}</span>
          </button>
        </>
      )}
    </div>
  )
}
