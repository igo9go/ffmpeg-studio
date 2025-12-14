import { useState } from 'react'
import { useTaskStore } from '../stores/taskStore'
import { Download, Link } from 'lucide-react'

export default function Stream() {
  const [url, setUrl] = useState('')
  const [isProcessing, setIsProcessing] = useState(false)

  const { addTask, updateTask } = useTaskStore()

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
        <h2 className="text-2xl font-bold text-text mb-2">流媒体下载</h2>
        <p className="text-text-muted">下载 M3U8/HLS 在线视频流</p>
      </div>

      <div className="bg-card rounded-xl p-6 space-y-4">
        <div className="flex items-center space-x-2 text-text mb-2">
          <Link size={20} />
          <h3 className="font-semibold">视频链接</h3>
        </div>

        <div className="relative">
          <input
            type="text"
            value={url}
            onChange={(e) => setUrl(e.target.value)}
            placeholder="输入 M3U8 或视频流地址..."
            className="w-full bg-sidebar border border-sidebar rounded-lg px-4 py-3 text-text placeholder-text-muted focus:outline-none focus:border-primary"
          />
        </div>

        <div className="text-text-muted text-sm space-y-1">
          <p>支持的链接类型:</p>
          <ul className="list-disc list-inside ml-2 space-y-1">
            <li>M3U8 播放列表 (*.m3u8)</li>
            <li>HLS 直播流</li>
            <li>RTMP 流媒体</li>
          </ul>
        </div>
      </div>

      <div className="bg-card/50 rounded-xl p-4 border border-card">
        <h4 className="text-text font-medium mb-2">💡 使用提示</h4>
        <ul className="text-text-muted text-sm space-y-1">
          <li>• 在浏览器开发者工具的网络面板中查找 .m3u8 链接</li>
          <li>• 部分网站可能有防盗链，下载可能失败</li>
          <li>• 直播流会持续录制，手动取消任务停止</li>
        </ul>
      </div>

      <button
        onClick={handleDownload}
        disabled={isProcessing || !isValidUrl(url)}
        className="w-full bg-primary hover:bg-primary-hover disabled:opacity-50 disabled:cursor-not-allowed text-white font-semibold py-3 px-6 rounded-xl transition-colors flex items-center justify-center space-x-2"
      >
        <Download size={20} />
        <span>{isProcessing ? '下载中...' : '开始下载'}</span>
      </button>
    </div>
  )
}
