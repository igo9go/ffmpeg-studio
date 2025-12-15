import { useState } from 'react'
import FileDropZone from '../components/FileDropZone'
import { useTaskStore } from '../stores/taskStore'
import { useSettingsStore } from '../stores/settingsStore'
import { useTranslation } from '../hooks/useTranslation'
import { Music, Settings, Volume2, Shuffle, Merge } from 'lucide-react'

const audioFormats = ['mp3', 'aac', 'wav', 'flac', 'ogg']
const bitrates = ['96k', '128k', '192k', '256k', '320k']
const sampleRates = ['原始', '8000', '16000', '22050', '44100', '48000']
const channels = ['原始', '1', '2']

type AudioMode = 'extract' | 'replace' | 'merge' | 'volume'

export default function Audio() {
  const t = useTranslation()
  const { settings } = useSettingsStore()
  const [mode, setMode] = useState<AudioMode>('extract')
  const [selectedFiles, setSelectedFiles] = useState<string[]>([])
  const [audioTrack, setAudioTrack] = useState<string>('')
  const [format, setFormat] = useState('mp3')
  const [bitrate, setBitrate] = useState('192k')
  const [sampleRate, setSampleRate] = useState(settings.language === 'en' ? 'Original' : '原始')
  const [channelCount, setChannelCount] = useState(settings.language === 'en' ? 'Original' : '原始')
  const [volume, setVolume] = useState(100)
  const [fadeIn, setFadeIn] = useState(0)
  const [fadeOut, setFadeOut] = useState(0)
  const [isProcessing, setIsProcessing] = useState(false)

  const { addTask } = useTaskStore()

  const handleFilesSelected = (files: string[]) => {
    if (mode === 'extract' || mode === 'volume') {
      setSelectedFiles(files)
    } else if (mode === 'replace' || mode === 'merge') {
      // For replace/merge, only take first file as video
      setSelectedFiles([files[0]])
    }
  }

  const handleRemoveFile = (file: string) => {
    setSelectedFiles(selectedFiles.filter((f) => f !== file))
  }

  const handleSelectAudioTrack = async () => {
    try {
      const files = await window.electronAPI.openFile({
        filters: [
          { name: 'Audio Files', extensions: ['mp3', 'aac', 'wav', 'flac', 'ogg', 'm4a'] },
        ],
      })
      if (files && files.length > 0) {
        setAudioTrack(files[0])
      }
    } catch (error) {
      console.error('Select audio track error:', error)
    }
  }

  const handleProcess = async () => {
    if (selectedFiles.length === 0) return
    if ((mode === 'replace' || mode === 'merge') && !audioTrack) return

    setIsProcessing(true)

    try {
      for (const inputFile of selectedFiles) {
        if (mode === 'extract') {
          const outputFile = await window.electronAPI.saveFile({
            defaultPath: inputFile.replace(/\.[^/.]+$/, `.${format}`),
            filters: [{ name: 'Audio Files', extensions: [format] }],
          })

          if (!outputFile) continue

          const taskId = await window.electronAPI.extractAudio({
            input: inputFile,
            output: outputFile,
            format,
            bitrate,
            sampleRate: (sampleRate === '原始' || sampleRate === 'Original') ? undefined : parseInt(sampleRate),
            channels: (channelCount === '原始' || channelCount === 'Original') ? undefined : parseInt(channelCount),
          })

          addTask({
            type: 'audio',
            inputFile,
            outputFile,
          }, taskId)
        } else if (mode === 'volume') {
          const ext = inputFile.split('.').pop()
          const outputFile = await window.electronAPI.saveFile({
            defaultPath: inputFile.replace(/\.[^/.]+$/, `_volume${volume}.${ext}`),
            filters: [{ name: 'Audio Files', extensions: [ext || format] }],
          })

          if (!outputFile) continue

          // Volume adjustment with fade in/out
          // This will need to be implemented in the backend
          // For now, we'll use the extract audio endpoint with volume parameter
          const taskId = await window.electronAPI.extractAudio({
            input: inputFile,
            output: outputFile,
            format: ext || format,
            bitrate,
            volume,
            fadeIn,
            fadeOut,
          })

          addTask({
            type: 'audio',
            inputFile,
            outputFile,
          }, taskId)
        }
        // Note: 'replace' and 'merge' modes are disabled in UI until backend implementation
      }
    } catch (error) {
      console.error('Audio processing error:', error)
    }

    setIsProcessing(false)
    setSelectedFiles([])
    setAudioTrack('')
  }

  return (
    <div className="max-w-3xl mx-auto space-y-6">
      <div>
        <h2 className="text-2xl font-bold text-text mb-2">{t.audio.title}</h2>
        <p className="text-text-muted">{t.audio.description}</p>
      </div>

      <div className="grid grid-cols-4 gap-2">
        <button
          onClick={() => {
            setMode('extract')
            setSelectedFiles([])
            setAudioTrack('')
          }}
          className={`py-2 px-4 rounded-lg font-medium transition-colors ${
            mode === 'extract'
              ? 'bg-primary text-white'
              : 'bg-card text-text-muted hover:text-text'
          }`}
        >
          <Music size={18} className="inline mr-2" />
          {t.audio.extractAudio}
        </button>
        <button
          disabled
          title={settings.language === 'en' ? 'Feature in development, coming soon' : '功能开发中，即将推出'}
          className="py-2 px-4 rounded-lg font-medium transition-colors bg-card text-text-muted opacity-50 cursor-not-allowed"
        >
          <Shuffle size={18} className="inline mr-2" />
          {settings.language === 'en' ? 'Replace Track' : '替换音轨'}
        </button>
        <button
          disabled
          title={settings.language === 'en' ? 'Feature in development, coming soon' : '功能开发中，即将推出'}
          className="py-2 px-4 rounded-lg font-medium transition-colors bg-card text-text-muted opacity-50 cursor-not-allowed"
        >
          <Merge size={18} className="inline mr-2" />
          {settings.language === 'en' ? 'Merge Audio' : '合并音频'}
        </button>
        <button
          onClick={() => {
            setMode('volume')
            setSelectedFiles([])
            setAudioTrack('')
          }}
          className={`py-2 px-4 rounded-lg font-medium transition-colors ${
            mode === 'volume'
              ? 'bg-primary text-white'
              : 'bg-card text-text-muted hover:text-text'
          }`}
        >
          <Volume2 size={18} className="inline mr-2" />
          {t.audio.volume}
        </button>
      </div>

      <FileDropZone
        onFilesSelected={handleFilesSelected}
        accept={mode === 'extract' || mode === 'volume' ? 'all' : 'video'}
        multiple={mode === 'extract' || mode === 'volume'}
        selectedFiles={selectedFiles}
        onRemoveFile={handleRemoveFile}
      />

      {(mode === 'replace' || mode === 'merge') && selectedFiles.length > 0 && (
        <div className="bg-card rounded-xl p-4">
          <label className="block text-text-muted text-sm mb-2">
            {mode === 'replace'
              ? (settings.language === 'en' ? 'Select new audio track' : '选择新音轨')
              : (settings.language === 'en' ? 'Select audio to merge' : '选择要合并的音频')}
          </label>
          <div className="flex space-x-2">
            <input
              type="text"
              value={audioTrack ? audioTrack.split('/').pop() : ''}
              readOnly
              placeholder={settings.language === 'en' ? 'No audio file selected' : '未选择音频文件'}
              className="flex-1 bg-sidebar border border-sidebar rounded-lg px-4 py-2 text-text"
            />
            <button
              onClick={handleSelectAudioTrack}
              className="px-4 py-2 bg-sidebar hover:bg-primary/20 rounded-lg text-text transition-colors"
            >
              {settings.language === 'en' ? 'Select' : '选择'}
            </button>
          </div>
        </div>
      )}

      {selectedFiles.length > 0 && (
        <>
          <div className="bg-card rounded-xl p-6 space-y-6">
            <div className="flex items-center space-x-2 text-text">
              <Settings size={20} />
              <h3 className="font-semibold">{settings.language === 'en' ? 'Output Settings' : '输出设置'}</h3>
            </div>

            {(mode === 'extract' || mode === 'volume') && (
              <div className="grid grid-cols-2 gap-6">
                <div>
                  <label className="block text-text-muted text-sm mb-2">{t.audio.outputFormat}</label>
                  <select
                    value={format}
                    onChange={(e) => setFormat(e.target.value)}
                    className="w-full bg-sidebar border border-sidebar rounded-lg px-4 py-2 text-text focus:outline-none focus:border-primary"
                  >
                    {audioFormats.map((f) => (
                      <option key={f} value={f}>
                        {f.toUpperCase()}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-text-muted text-sm mb-2">{t.audio.bitrate}</label>
                  <select
                    value={bitrate}
                    onChange={(e) => setBitrate(e.target.value)}
                    className="w-full bg-sidebar border border-sidebar rounded-lg px-4 py-2 text-text focus:outline-none focus:border-primary"
                  >
                    {bitrates.map((b) => (
                      <option key={b} value={b}>
                        {b}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-text-muted text-sm mb-2">{t.audio.sampleRate}</label>
                  <select
                    value={sampleRate}
                    onChange={(e) => setSampleRate(e.target.value)}
                    className="w-full bg-sidebar border border-sidebar rounded-lg px-4 py-2 text-text focus:outline-none focus:border-primary"
                  >
                    {sampleRates.map((sr) => (
                      <option key={sr} value={sr}>
                        {sr === '原始' ? (settings.language === 'en' ? 'Original' : '原始') : `${parseInt(sr) / 1000}kHz`}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-text-muted text-sm mb-2">{t.audio.channels}</label>
                  <select
                    value={channelCount}
                    onChange={(e) => setChannelCount(e.target.value)}
                    className="w-full bg-sidebar border border-sidebar rounded-lg px-4 py-2 text-text focus:outline-none focus:border-primary"
                  >
                    {channels.map((ch) => (
                      <option key={ch} value={ch}>
                        {ch === '原始'
                          ? (settings.language === 'en' ? 'Original' : '原始')
                          : ch === '1'
                          ? (settings.language === 'en' ? 'Mono' : '单声道')
                          : (settings.language === 'en' ? 'Stereo' : '立体声')}
                      </option>
                    ))}
                  </select>
                </div>
              </div>
            )}

            {mode === 'volume' && (
              <div className="space-y-4 border-t border-sidebar pt-4">
                <div>
                  <label className="block text-text-muted text-sm mb-2">
                    {t.audio.volume}: {volume}%
                  </label>
                  <input
                    type="range"
                    min="0"
                    max="200"
                    step="5"
                    value={volume}
                    onChange={(e) => setVolume(parseInt(e.target.value))}
                    className="w-full"
                  />
                  <div className="flex justify-between text-xs text-text-muted mt-1">
                    <span>{settings.language === 'en' ? 'Mute' : '静音'}</span>
                    <span>100%</span>
                    <span>200%</span>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-text-muted text-sm mb-2">
                      {t.audio.fadeIn}: {fadeIn}{settings.language === 'en' ? 's' : '秒'}
                    </label>
                    <input
                      type="range"
                      min="0"
                      max="10"
                      step="0.5"
                      value={fadeIn}
                      onChange={(e) => setFadeIn(parseFloat(e.target.value))}
                      className="w-full"
                    />
                  </div>

                  <div>
                    <label className="block text-text-muted text-sm mb-2">
                      {t.audio.fadeOut}: {fadeOut}{settings.language === 'en' ? 's' : '秒'}
                    </label>
                    <input
                      type="range"
                      min="0"
                      max="10"
                      step="0.5"
                      value={fadeOut}
                      onChange={(e) => setFadeOut(parseFloat(e.target.value))}
                      className="w-full"
                    />
                  </div>
                </div>
              </div>
            )}
          </div>

          <button
            onClick={handleProcess}
            disabled={isProcessing || ((mode === 'replace' || mode === 'merge') && !audioTrack)}
            className="w-full bg-primary hover:bg-primary-hover disabled:opacity-50 disabled:cursor-not-allowed text-white font-semibold py-3 px-6 rounded-xl transition-colors flex items-center justify-center space-x-2"
          >
            <Music size={20} />
            <span>
              {isProcessing
                ? t.common.processing
                : mode === 'extract'
                ? t.audio.startExtract
                : mode === 'replace'
                ? (settings.language === 'en' ? 'Replace Track' : '替换音轨')
                : mode === 'merge'
                ? (settings.language === 'en' ? 'Merge Audio' : '合并音频')
                : (settings.language === 'en' ? 'Adjust Volume' : '调整音量')}
            </span>
          </button>
        </>
      )}
    </div>
  )
}
