import { useSettingsStore } from '../stores/settingsStore'
import { Settings as SettingsIcon, FolderOpen, Monitor, Palette, Cpu, RotateCcw } from 'lucide-react'
import { toast } from '../stores/toastStore'

const videoFormats = ['mp4', 'mkv', 'avi', 'mov', 'webm']
const videoCodecs = ['h264', 'h265']
const resolutions = ['原始', '3840x2160', '1920x1080', '1280x720', '854x480']
const audioFormats = ['mp3', 'aac', 'wav', 'flac', 'ogg']
const audioBitrates = ['128k', '192k', '256k', '320k']

export default function Settings() {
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
        toast.success('输出目录已更新')
      }
    } catch (error) {
      toast.error('选择目录失败')
    }
  }

  const handleReset = () => {
    resetSettings()
    toast.info('设置已重置为默认值')
  }

  return (
    <div className="max-w-3xl mx-auto space-y-6">
      <div>
        <h2 className="text-2xl font-bold text-text mb-2">设置</h2>
        <p className="text-text-muted">自定义应用程序行为和默认参数</p>
      </div>

      {/* Output Settings */}
      <div className="bg-card rounded-xl p-6 space-y-4">
        <div className="flex items-center space-x-2 text-text mb-2">
          <FolderOpen size={20} />
          <h3 className="font-semibold">输出设置</h3>
        </div>

        <div>
          <label className="block text-text-muted text-sm mb-2">默认输出目录</label>
          <div className="flex space-x-2">
            <input
              type="text"
              value={settings.outputDirectory || '与源文件相同'}
              readOnly
              className="flex-1 bg-sidebar border border-sidebar rounded-lg px-4 py-2 text-text"
            />
            <button
              onClick={handleSelectOutputDir}
              className="px-4 py-2 bg-sidebar hover:bg-primary/20 rounded-lg text-text transition-colors"
            >
              选择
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
          <span className="text-text">完成后自动打开输出文件夹</span>
        </label>
      </div>

      {/* Video Defaults */}
      <div className="bg-card rounded-xl p-6 space-y-4">
        <div className="flex items-center space-x-2 text-text mb-2">
          <Monitor size={20} />
          <h3 className="font-semibold">视频默认设置</h3>
        </div>

        <div className="grid grid-cols-2 gap-4">
          <div>
            <label className="block text-text-muted text-sm mb-2">默认格式</label>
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
            <label className="block text-text-muted text-sm mb-2">默认编码器</label>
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
            <label className="block text-text-muted text-sm mb-2">默认分辨率</label>
            <select
              value={settings.defaultResolution}
              onChange={(e) => updateSettings({ defaultResolution: e.target.value })}
              className="w-full bg-sidebar border border-sidebar rounded-lg px-4 py-2 text-text focus:outline-none focus:border-primary"
            >
              {resolutions.map((r) => (
                <option key={r} value={r}>
                  {r === '原始' ? r : r.split('x')[1] + 'p'}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-text-muted text-sm mb-2">
              默认质量 (CRF: {settings.defaultCrf})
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
          <h3 className="font-semibold">音频默认设置</h3>
        </div>

        <div className="grid grid-cols-2 gap-4">
          <div>
            <label className="block text-text-muted text-sm mb-2">默认格式</label>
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
            <label className="block text-text-muted text-sm mb-2">默认码率</label>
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
          <h3 className="font-semibold">界面设置</h3>
        </div>

        <label className="flex items-center space-x-3 cursor-pointer">
          <input
            type="checkbox"
            checked={settings.showPreview}
            onChange={(e) => updateSettings({ showPreview: e.target.checked })}
            className="w-5 h-5 rounded bg-sidebar border-sidebar text-primary focus:ring-primary"
          />
          <span className="text-text">显示视频预览</span>
        </label>

        <div>
          <label className="block text-text-muted text-sm mb-2">主题</label>
          <div className="flex space-x-2">
            <button
              onClick={() => updateSettings({ theme: 'dark' })}
              className={`flex-1 py-2 px-4 rounded-lg font-medium transition-colors ${
                settings.theme === 'dark'
                  ? 'bg-primary text-white'
                  : 'bg-sidebar text-text-muted hover:text-text'
              }`}
            >
              深色
            </button>
            <button
              onClick={() => updateSettings({ theme: 'light' })}
              className={`flex-1 py-2 px-4 rounded-lg font-medium transition-colors ${
                settings.theme === 'light'
                  ? 'bg-primary text-white'
                  : 'bg-sidebar text-text-muted hover:text-text'
              }`}
            >
              浅色
            </button>
          </div>
        </div>
      </div>

      {/* Advanced Settings */}
      <div className="bg-card rounded-xl p-6 space-y-4">
        <div className="flex items-center space-x-2 text-text mb-2">
          <Cpu size={20} />
          <h3 className="font-semibold">高级设置</h3>
        </div>

        <label className="flex items-center space-x-3 cursor-pointer">
          <input
            type="checkbox"
            checked={settings.hardwareAcceleration}
            onChange={(e) => updateSettings({ hardwareAcceleration: e.target.checked })}
            className="w-5 h-5 rounded bg-sidebar border-sidebar text-primary focus:ring-primary"
          />
          <span className="text-text">启用硬件加速 (如果可用)</span>
        </label>

        <div>
          <label className="block text-text-muted text-sm mb-2">
            最大并发任务数: {settings.maxConcurrentTasks}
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
        <span>重置为默认设置</span>
      </button>
    </div>
  )
}
