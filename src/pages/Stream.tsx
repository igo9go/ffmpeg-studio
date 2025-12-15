import { useState } from 'react'
import { useTaskStore } from '../stores/taskStore'
import { useSettingsStore } from '../stores/settingsStore'
import { useTranslation } from '../hooks/useTranslation'
import { Download, Link } from 'lucide-react'

export default function Stream() {
  const t = useTranslation()
  const { settings } = useSettingsStore()
  const [url, setUrl] = useState('')
  const [isProcessing, setIsProcessing] = useState(false)

  const { addTask } = useTaskStore()

  const handleDownload = async () => {
    if (!url.trim()) return

    setIsProcessing(true)

    try {
      const outputFile = await window.electronAPI.saveFile({
        defaultPath: 'downloaded_video.mp4',
        filters: [{ name: 'Video Files', extensions: ['mp4'] }],
      })

      if (outputFile) {
        // Get taskId from API call first
        const taskId = await window.electronAPI.downloadStream({
          url,
          output: outputFile,
        })

        // Add task to store with the same taskId
        addTask({
          type: 'stream',
          inputFile: url,
          outputFile,
        }, taskId)

        setUrl('')
      }
    } catch (error) {
      console.error('Download error:', error)
    }

    setIsProcessing(false)
  }

  const isValidUrl = (str: string) => {
    try {
      new URL(str)
      return str.includes('.m3u8') || str.includes('http')
    } catch {
      return false
    }
  }

  return (
    <div className="max-w-3xl mx-auto space-y-6">
      <div>
        <h2 className="text-2xl font-bold text-text mb-2">{t.stream.title}</h2>
        <p className="text-text-muted">{t.stream.description}</p>
      </div>

      <div className="bg-card rounded-xl p-6 space-y-4">
        <div className="flex items-center space-x-2 text-text mb-2">
          <Link size={20} />
          <h3 className="font-semibold">{t.stream.urlLabel}</h3>
        </div>

        <div className="relative">
          <input
            type="text"
            value={url}
            onChange={(e) => setUrl(e.target.value)}
            placeholder={t.stream.urlPlaceholder}
            className="w-full bg-sidebar border border-sidebar rounded-lg px-4 py-3 text-text placeholder-text-muted focus:outline-none focus:border-primary"
          />
        </div>

        <div className="text-text-muted text-sm space-y-1">
          <p>{t.stream.supportedTypes}</p>
          <ul className="list-disc list-inside ml-2 space-y-1">
            <li>{t.stream.m3u8}</li>
            <li>{t.stream.hls}</li>
            <li>{t.stream.rtmp}</li>
          </ul>
        </div>
      </div>

      <div className="bg-card/50 rounded-xl p-4 border border-card">
        <h4 className="text-text font-medium mb-2">💡 {t.stream.tips}</h4>
        <ul className="text-text-muted text-sm space-y-1">
          <li>• {t.stream.tip1}</li>
          <li>• {t.stream.tip2}</li>
          <li>• {t.stream.tip3}</li>
        </ul>
      </div>

      <button
        onClick={handleDownload}
        disabled={isProcessing || !isValidUrl(url)}
        className="w-full bg-primary hover:bg-primary-hover disabled:opacity-50 disabled:cursor-not-allowed text-white font-semibold py-3 px-6 rounded-xl transition-colors flex items-center justify-center space-x-2"
      >
        <Download size={20} />
        <span>{isProcessing ? t.stream.downloading : t.stream.download}</span>
      </button>
    </div>
  )
}
