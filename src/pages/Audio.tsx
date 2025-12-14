import { useState } from 'react'
import FileDropZone from '../components/FileDropZone'
import { useTaskStore } from '../stores/taskStore'
import { Music, Settings } from 'lucide-react'

const audioFormats = ['mp3', 'aac', 'wav', 'flac', 'ogg']
const bitrates = ['128k', '192k', '256k', '320k']

export default function Audio() {
  const [selectedFiles, setSelectedFiles] = useState<string[]>([])
  const [format, setFormat] = useState('mp3')
  const [bitrate, setBitrate] = useState('192k')
  const [isProcessing, setIsProcessing] = useState(false)

  const { addTask, updateTask } = useTaskStore()

  const handleFilesSelected = (files: string[]) => {
    setSelectedFiles(files)
  }

  const handleRemoveFile = (file: string) => {
    setSelectedFiles(selectedFiles.filter((f) => f !== file))
  }

  const handleExtract = async () => {
    if (selectedFiles.length === 0) return

    setIsProcessing(true)

    for (const inputFile of selectedFiles) {
      try {
        const outputFile = await window.electronAPI.saveFile({
          defaultPath: inputFile.replace(/\.[^/.]+$/, `.${format}`),
          filters: [{ name: 'Audio Files', extensions: [format] }],
        })

        if (!outputFile) continue

        // Get taskId from API call first
        const taskId = await window.electronAPI.extractAudio({
          input: inputFile,
          output: outputFile,
          format,
          bitrate,
        })

        // Add task to store with the same taskId
        addTask({
          type: 'audio',
          inputFile,
          outputFile,
        }, taskId)
      } catch (error) {
        console.error('Extract audio error:', error)
      }
    }

    setIsProcessing(false)
    setSelectedFiles([])
  }

  return (
    <div className="max-w-3xl mx-auto space-y-6">
      <div>
        <h2 className="text-2xl font-bold text-text mb-2">音频处理</h2>
        <p className="text-text-muted">从视频中提取音频或转换音频格式</p>
      </div>

      <FileDropZone
        onFilesSelected={handleFilesSelected}
        accept="all"
        multiple
        selectedFiles={selectedFiles}
        onRemoveFile={handleRemoveFile}
      />

      {selectedFiles.length > 0 && (
        <>
          <div className="bg-card rounded-xl p-6 space-y-6">
            <div className="flex items-center space-x-2 text-text">
              <Settings size={20} />
              <h3 className="font-semibold">输出设置</h3>
            </div>

            <div className="grid grid-cols-2 gap-6">
              <div>
                <label className="block text-text-muted text-sm mb-2">输出格式</label>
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
                <label className="block text-text-muted text-sm mb-2">码率</label>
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
            </div>
          </div>

          <button
            onClick={handleExtract}
            disabled={isProcessing}
            className="w-full bg-primary hover:bg-primary-hover disabled:opacity-50 disabled:cursor-not-allowed text-white font-semibold py-3 px-6 rounded-xl transition-colors flex items-center justify-center space-x-2"
          >
            <Music size={20} />
            <span>{isProcessing ? '处理中...' : '提取音频'}</span>
          </button>
        </>
      )}
    </div>
  )
}
