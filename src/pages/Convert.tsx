import { useState } from 'react'
import FileDropZone from '../components/FileDropZone'
import { useTaskStore } from '../stores/taskStore'
import { Settings, Play } from 'lucide-react'

const formats = ['mp4', 'mkv', 'avi', 'mov', 'webm']
const resolutions = ['原始', '3840x2160', '1920x1080', '1280x720', '854x480']
const codecs = ['h264', 'h265']

export default function Convert() {
  const [selectedFiles, setSelectedFiles] = useState<string[]>([])
  const [format, setFormat] = useState('mp4')
  const [resolution, setResolution] = useState('原始')
  const [codec, setCodec] = useState('h264')
  const [crf, setCrf] = useState(23)
  const [isProcessing, setIsProcessing] = useState(false)

  const { addTask, updateTask } = useTaskStore()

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

        // Get taskId from the API call first
        const taskId = await window.electronAPI.convert({
          input: inputFile,
          output: outputFile,
          format,
          resolution: resolution === '原始' ? undefined : resolution,
          codec,
          crf,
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
        <h2 className="text-2xl font-bold text-text mb-2">视频转换</h2>
        <p className="text-text-muted">转换视频格式、调整分辨率和压缩质量</p>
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
                  {formats.map((f) => (
                    <option key={f} value={f}>
                      {f.toUpperCase()}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-text-muted text-sm mb-2">分辨率</label>
                <select
                  value={resolution}
                  onChange={(e) => setResolution(e.target.value)}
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
                <label className="block text-text-muted text-sm mb-2">编码器</label>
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
                  质量 (CRF: {crf})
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
                  <span>最高质量</span>
                  <span>最小体积</span>
                </div>
              </div>
            </div>
          </div>

          <button
            onClick={handleConvert}
            disabled={isProcessing}
            className="w-full bg-primary hover:bg-primary-hover disabled:opacity-50 disabled:cursor-not-allowed text-white font-semibold py-3 px-6 rounded-xl transition-colors flex items-center justify-center space-x-2"
          >
            <Play size={20} />
            <span>{isProcessing ? '处理中...' : '开始转换'}</span>
          </button>
        </>
      )}
    </div>
  )
}
