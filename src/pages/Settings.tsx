import { useSettingsStore } from '../stores/settingsStore'
import { useTranslation } from '../hooks/useTranslation'
import { Settings as SettingsIcon, FolderOpen, Monitor, Palette, Cpu, RotateCcw, Globe } from 'lucide-react'
import { toast } from '../stores/toastStore'

const videoFormats = ['mp4', 'mkv', 'avi', 'mov', 'webm']
const videoCodecs = ['h264', 'h265']
const resolutions = ['原始', '3840x2160', '1920x1080', '1280x720', '854x480']
const audioFormats = ['mp3', 'aac', 'wav', 'flac', 'ogg']
const audioBitrates = ['128k', '192k', '256k', '320k']

export default function Settings() {
  const t = useTranslation()
  const { settings, updateSettings, resetSettings } = useSettingsStore()

  const handleSelectOutputDir = async () => {
    try {
      const paths = await window.electronAPI.openFile({
        filters: [],
      })
      if (paths && paths.length > 0) {
        // Get directory from file path
        const dir = paths[0].substring(0, paths[0].lastIndexOf('/'))
        updateSettings({ outputDirectory: dir })
        toast.success(settings.language === 'en' ? 'Output directory updated' : '输出目录已更新')
      }
    } catch (error) {
      toast.error(settings.language === 'en' ? 'Failed to select directory' : '选择目录失败')
    }
  }

  const handleReset = () => {
    resetSettings()
    toast.info(settings.language === 'en' ? 'Settings reset to defaults' : '设置已重置为默认值')
  }

  return (
    <div className="max-w-3xl mx-auto space-y-6">
      <div>
        <h2 className="text-2xl font-bold text-text mb-2">{t.settings.title}</h2>
        <p className="text-text-muted">{t.settings.description}</p>
      </div>

      {/* Output Settings */}
      <div className="bg-card rounded-xl p-6 space-y-4">
        <div className="flex items-center space-x-2 text-text mb-2">
          <FolderOpen size={20} />
          <h3 className="font-semibold">{t.settings.output}</h3>
        </div>

        <div>
          <label className="block text-text-muted text-sm mb-2">{t.settings.outputDirectory}</label>
          <div className="flex space-x-2">
            <input
              type="text"
              value={settings.outputDirectory || (settings.language === 'en' ? 'Same as source' : '与源文件相同')}
              readOnly
              className="flex-1 bg-sidebar border border-sidebar rounded-lg px-4 py-2 text-text"
            />
            <button
              onClick={handleSelectOutputDir}
              className="px-4 py-2 bg-sidebar hover:bg-primary/20 rounded-lg text-text transition-colors"
            >
              {settings.language === 'en' ? 'Select' : '选择'}
            </button>
          </div>
        </div>

        <label className="flex items-center space-x-3 cursor-pointer">
          <input
            type="checkbox"
            checked={settings.autoOpenOutput}
            onChange={(e) => updateSettings({ autoOpenOutput: e.target.checked })}
            className="w-5 h-5 rounded bg-sidebar border-sidebar text-primary focus:ring-primary"
          />
          <span className="text-text">{t.settings.autoOpenOutput}</span>
        </label>
      </div>

      {/* Video Defaults */}
      <div className="bg-card rounded-xl p-6 space-y-4">
        <div className="flex items-center space-x-2 text-text mb-2">
          <Monitor size={20} />
          <h3 className="font-semibold">{t.settings.videoDefaults}</h3>
        </div>

        <div className="grid grid-cols-2 gap-4">
          <div>
            <label className="block text-text-muted text-sm mb-2">{t.settings.defaultFormat}</label>
            <select
              value={settings.defaultVideoFormat}
              onChange={(e) => updateSettings({ defaultVideoFormat: e.target.value })}
              className="w-full bg-sidebar border border-sidebar rounded-lg px-4 py-2 text-text focus:outline-none focus:border-primary"
            >
              {videoFormats.map((f) => (
                <option key={f} value={f}>{f.toUpperCase()}</option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-text-muted text-sm mb-2">{t.settings.defaultCodec}</label>
            <select
              value={settings.defaultVideoCodec}
              onChange={(e) => updateSettings({ defaultVideoCodec: e.target.value })}
              className="w-full bg-sidebar border border-sidebar rounded-lg px-4 py-2 text-text focus:outline-none focus:border-primary"
            >
              {videoCodecs.map((c) => (
                <option key={c} value={c}>{c.toUpperCase()}</option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-text-muted text-sm mb-2">{t.settings.defaultResolution}</label>
            <select
              value={settings.defaultResolution}
              onChange={(e) => updateSettings({ defaultResolution: e.target.value })}
              className="w-full bg-sidebar border border-sidebar rounded-lg px-4 py-2 text-text focus:outline-none focus:border-primary"
            >
              {resolutions.map((r) => (
                <option key={r} value={r}>
                  {r === '原始' ? (settings.language === 'en' ? 'Original' : '原始') : r.split('x')[1] + 'p'}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-text-muted text-sm mb-2">
              {t.settings.defaultQuality} (CRF: {settings.defaultCrf})
            </label>
            <input
              type="range"
              min="0"
              max="51"
              value={settings.defaultCrf}
              onChange={(e) => updateSettings({ defaultCrf: parseInt(e.target.value) })}
              className="w-full"
            />
          </div>
        </div>
      </div>

      {/* Audio Defaults */}
      <div className="bg-card rounded-xl p-6 space-y-4">
        <div className="flex items-center space-x-2 text-text mb-2">
          <SettingsIcon size={20} />
          <h3 className="font-semibold">{t.settings.audioDefaults}</h3>
        </div>

        <div className="grid grid-cols-2 gap-4">
          <div>
            <label className="block text-text-muted text-sm mb-2">{t.settings.defaultAudioFormat}</label>
            <select
              value={settings.defaultAudioFormat}
              onChange={(e) => updateSettings({ defaultAudioFormat: e.target.value })}
              className="w-full bg-sidebar border border-sidebar rounded-lg px-4 py-2 text-text focus:outline-none focus:border-primary"
            >
              {audioFormats.map((f) => (
                <option key={f} value={f}>{f.toUpperCase()}</option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-text-muted text-sm mb-2">{t.settings.defaultBitrate}</label>
            <select
              value={settings.defaultAudioBitrate}
              onChange={(e) => updateSettings({ defaultAudioBitrate: e.target.value })}
              className="w-full bg-sidebar border border-sidebar rounded-lg px-4 py-2 text-text focus:outline-none focus:border-primary"
            >
              {audioBitrates.map((b) => (
                <option key={b} value={b}>{b}</option>
              ))}
            </select>
          </div>
        </div>
      </div>

      {/* UI Settings */}
      <div className="bg-card rounded-xl p-6 space-y-4">
        <div className="flex items-center space-x-2 text-text mb-2">
          <Palette size={20} />
          <h3 className="font-semibold">{t.settings.general}</h3>
        </div>

        <div>
          <label className="block text-text-muted text-sm mb-2">{t.settings.language}</label>
          <div className="flex space-x-2">
            <button
              onClick={() => updateSettings({ language: 'zh' })}
              className={`flex-1 py-2 px-4 rounded-lg font-medium transition-colors ${
                settings.language === 'zh'
                  ? 'bg-primary text-white'
                  : 'bg-sidebar text-text-muted hover:text-text'
              }`}
            >
              {t.settings.languageZh}
            </button>
            <button
              onClick={() => updateSettings({ language: 'en' })}
              className={`flex-1 py-2 px-4 rounded-lg font-medium transition-colors ${
                settings.language === 'en'
                  ? 'bg-primary text-white'
                  : 'bg-sidebar text-text-muted hover:text-text'
              }`}
            >
              {t.settings.languageEn}
            </button>
          </div>
        </div>

        <label className="flex items-center space-x-3 cursor-pointer">
          <input
            type="checkbox"
            checked={settings.showPreview}
            onChange={(e) => updateSettings({ showPreview: e.target.checked })}
            className="w-5 h-5 rounded bg-sidebar border-sidebar text-primary focus:ring-primary"
          />
          <span className="text-text">{settings.language === 'en' ? 'Show video preview' : '显示视频预览'}</span>
        </label>

        <div>
          <label className="block text-text-muted text-sm mb-2">{t.settings.theme}</label>
          <div className="flex space-x-2">
            <button
              onClick={() => updateSettings({ theme: 'dark' })}
              className={`flex-1 py-2 px-4 rounded-lg font-medium transition-colors ${
                settings.theme === 'dark'
                  ? 'bg-primary text-white'
                  : 'bg-sidebar text-text-muted hover:text-text'
              }`}
            >
              {t.settings.themeDark}
            </button>
            <button
              onClick={() => updateSettings({ theme: 'light' })}
              className={`flex-1 py-2 px-4 rounded-lg font-medium transition-colors ${
                settings.theme === 'light'
                  ? 'bg-primary text-white'
                  : 'bg-sidebar text-text-muted hover:text-text'
              }`}
            >
              {t.settings.themeLight}
            </button>
          </div>
        </div>
      </div>

      {/* Advanced Settings */}
      <div className="bg-card rounded-xl p-6 space-y-4">
        <div className="flex items-center space-x-2 text-text mb-2">
          <Cpu size={20} />
          <h3 className="font-semibold">{t.settings.advanced}</h3>
        </div>

        <label className="flex items-center space-x-3 cursor-pointer">
          <input
            type="checkbox"
            checked={settings.hardwareAcceleration}
            onChange={(e) => updateSettings({ hardwareAcceleration: e.target.checked })}
            className="w-5 h-5 rounded bg-sidebar border-sidebar text-primary focus:ring-primary"
          />
          <span className="text-text">{t.settings.hardwareAcceleration} {settings.language === 'en' ? '(if available)' : '(如果可用)'}</span>
        </label>

        <div>
          <label className="block text-text-muted text-sm mb-2">
            {t.settings.maxConcurrentTasks}: {settings.maxConcurrentTasks}
          </label>
          <input
            type="range"
            min="1"
            max="10"
            value={settings.maxConcurrentTasks}
            onChange={(e) => updateSettings({ maxConcurrentTasks: parseInt(e.target.value) })}
            className="w-full"
          />
          <div className="flex justify-between text-xs text-text-muted mt-1">
            <span>1</span>
            <span>5</span>
            <span>10</span>
          </div>
        </div>
      </div>

      {/* Reset Button */}
      <button
        onClick={handleReset}
        className="w-full flex items-center justify-center space-x-2 py-3 px-6 bg-sidebar hover:bg-card text-text-muted hover:text-text rounded-xl transition-colors"
      >
        <RotateCcw size={18} />
        <span>{t.settings.resetSettings}</span>
      </button>
    </div>
  )
}
