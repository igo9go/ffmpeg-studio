import { useState, useEffect } from 'react'
import FileDropZone from '../components/FileDropZone'
import { useTaskStore } from '../stores/taskStore'
import { Scissors, Play, Plus, ArrowUpDown, Grid3x3 } from 'lucide-react'
import { MediaInfo } from '../types/electron.d'

type EditMode = 'trim' | 'merge' | 'batch'

export default function Edit() {
  const [mode, setMode] = useState<EditMode>('trim')
  const [selectedFiles, setSelectedFiles] = useState<string[]>([])
  const [mediaInfo, setMediaInfo] = useState<MediaInfo | null>(null)
  const [startTime, setStartTime] = useState('00:00:00')
  const [endTime, setEndTime] = useState('00:00:00')
  const [isProcessing, setIsProcessing] = useState(false)
  const [batchInterval, setBatchInterval] = useState(60) // 默认60秒

  const { addTask, updateTask } = useTaskStore()

  useEffect(() => {
    if (selectedFiles.length === 1 && (mode === 'trim' || mode === 'batch')) {
      loadMediaInfo(selectedFiles[0])
    }
  }, [selectedFiles, mode])

  const loadMediaInfo = async (file: string) => {
    try {
      const info = await window.electronAPI.getMediaInfo(file)
      setMediaInfo(info)
      setEndTime(formatTime(info.duration))
    } catch (error) {
      console.error('Error loading media info:', error)
    }
  }

  const formatTime = (seconds: number): string => {
    const h = Math.floor(seconds / 3600)
    const m = Math.floor((seconds % 3600) / 60)
    const s = Math.floor(seconds % 60)
    return `${h.toString().padStart(2, '0')}:${m.toString().padStart(2, '0')}:${s.toString().padStart(2, '0')}`
  }

  const handleFilesSelected = (files: string[]) => {
    if (mode === 'trim' || mode === 'batch') {
      setSelectedFiles([files[0]])
    } else {
      setSelectedFiles((prev) => [...prev, ...files])
    }
  }

  const handleRemoveFile = (file: string) => {
    setSelectedFiles(selectedFiles.filter((f) => f !== file))
    if (selectedFiles.length === 1) {
      setMediaInfo(null)
    }
  }

  const moveFile = (index: number, direction: 'up' | 'down') => {
    const newFiles = [...selectedFiles]
    const newIndex = direction === 'up' ? index - 1 : index + 1
    if (newIndex >= 0 && newIndex < newFiles.length) {
      [newFiles[index], newFiles[newIndex]] = [newFiles[newIndex], newFiles[index]]
      setSelectedFiles(newFiles)
    }
  }

  const handleProcess = async () => {
    if (selectedFiles.length === 0) return

    setIsProcessing(true)

    try {
      if (mode === 'batch') {
        const inputFile = selectedFiles[0]
        const ext = inputFile.split('.').pop()
        const baseName = inputFile.split('/').pop()?.replace(/\.[^/.]+$/, '') || 'video'

        if (!mediaInfo) return

        // Calculate number of segments
        const duration = mediaInfo.duration
        const numSegments = Math.ceil(duration / batchInterval)

        // Ask user to select output directory
        const outputDir = await window.electronAPI.saveFile({
          defaultPath: `${baseName}_segments`,
          filters: [{ name: 'Directory', extensions: [] }],
        })

        if (outputDir) {
          // Create segments
          for (let i = 0; i < numSegments; i++) {
            const start = i * batchInterval
            const end = Math.min((i + 1) * batchInterval, duration)
            const outputFile = `${outputDir}_part${String(i + 1).padStart(3, '0')}.${ext}`

            const taskId = await window.electronAPI.trim({
              input: inputFile,
              output: outputFile,
              startTime: formatTime(start),
              endTime: formatTime(end),
            })

            addTask({
              type: 'trim',
              inputFile,
              outputFile,
            }, taskId)
          }
        }
      } else if (mode === 'trim') {
        const inputFile = selectedFiles[0]
        const ext = inputFile.split('.').pop()
        const outputFile = await window.electronAPI.saveFile({
          defaultPath: inputFile.replace(/\.[^/.]+$/, `_trimmed.${ext}`),
          filters: [{ name: 'Video Files', extensions: [ext || 'mp4'] }],
        })

        if (outputFile) {
          // Get taskId from API call first
          const taskId = await window.electronAPI.trim({
            input: inputFile,
            output: outputFile,
            startTime,
            endTime,
          })

          // Add task to store with the same taskId
          addTask({
            type: 'trim',
            inputFile,
            outputFile,
          }, taskId)
        }
      } else {
        const outputFile = await window.electronAPI.saveFile({
          defaultPath: 'merged_video.mp4',
          filters: [{ name: 'Video Files', extensions: ['mp4'] }],
        })

        if (outputFile) {
          // Get taskId from API call first
          const taskId = await window.electronAPI.merge({
            inputs: selectedFiles,
            output: outputFile,
          })

          // Add task to store with the same taskId
          addTask({
            type: 'merge',
            inputFile: selectedFiles.join(', '),
            outputFile,
          }, taskId)
        }
      }
    } catch (error) {
      console.error('Edit error:', error)
    }

    setIsProcessing(false)
    setSelectedFiles([])
    setMediaInfo(null)
  }

  return (
    <div className="max-w-3xl mx-auto space-y-6">
      <div>
        <h2 className="text-2xl font-bold text-text mb-2">视频剪辑</h2>
        <p className="text-text-muted">裁剪视频片段或合并多个视频</p>
      </div>

      <div className="grid grid-cols-3 gap-2">
        <button
          onClick={() => {
            setMode('trim')
            setSelectedFiles([])
          }}
          className={`py-2 px-4 rounded-lg font-medium transition-colors ${
            mode === 'trim'
              ? 'bg-primary text-white'
              : 'bg-card text-text-muted hover:text-text'
          }`}
        >
          <Scissors size={18} className="inline mr-2" />
          裁剪片段
        </button>
        <button
          onClick={() => {
            setMode('batch')
            setSelectedFiles([])
          }}
          className={`py-2 px-4 rounded-lg font-medium transition-colors ${
            mode === 'batch'
              ? 'bg-primary text-white'
              : 'bg-card text-text-muted hover:text-text'
          }`}
        >
          <Grid3x3 size={18} className="inline mr-2" />
          自动分段
        </button>
        <button
          onClick={() => {
            setMode('merge')
            setSelectedFiles([])
          }}
          className={`py-2 px-4 rounded-lg font-medium transition-colors ${
            mode === 'merge'
              ? 'bg-primary text-white'
              : 'bg-card text-text-muted hover:text-text'
          }`}
        >
          <Plus size={18} className="inline mr-2" />
          合并视频
        </button>
      </div>

      <FileDropZone
        onFilesSelected={handleFilesSelected}
        accept="video"
        multiple={mode === 'merge'}
        selectedFiles={selectedFiles}
        onRemoveFile={handleRemoveFile}
      />

      {mode === 'merge' && selectedFiles.length > 1 && (
        <div className="bg-card rounded-xl p-4">
          <div className="flex items-center justify-between mb-3">
            <h3 className="text-text font-semibold">合并顺序</h3>
            <span className="text-text-muted text-sm">拖拽调整顺序</span>
          </div>
          <div className="space-y-2">
            {selectedFiles.map((file, index) => (
              <div
                key={file}
                className="flex items-center justify-between bg-sidebar rounded-lg px-3 py-2"
              >
                <span className="text-text text-sm truncate flex-1">
                  {index + 1}. {file.split('/').pop()}
                </span>
                <div className="flex space-x-1">
                  <button
                    onClick={() => moveFile(index, 'up')}
                    disabled={index === 0}
                    className="p-1 hover:bg-card rounded disabled:opacity-30"
                  >
                    <ArrowUpDown size={14} className="text-text-muted rotate-180" />
                  </button>
                  <button
                    onClick={() => moveFile(index, 'down')}
                    disabled={index === selectedFiles.length - 1}
                    className="p-1 hover:bg-card rounded disabled:opacity-30"
                  >
                    <ArrowUpDown size={14} className="text-text-muted" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {mode === 'batch' && selectedFiles.length === 1 && mediaInfo && (
        <div className="bg-card rounded-xl p-6 space-y-4">
          <h3 className="text-text font-semibold">分段设置</h3>

          <div className="text-text-muted text-sm mb-2">
            视频时长: {formatTime(mediaInfo.duration)}
            {mediaInfo.width && mediaInfo.height && (
              <span className="ml-4">
                分辨率: {mediaInfo.width}x{mediaInfo.height}
              </span>
            )}
          </div>

          <div>
            <label className="block text-text-muted text-sm mb-2">
              分段间隔（秒）: {batchInterval}秒
            </label>
            <input
              type="range"
              min="10"
              max="600"
              step="10"
              value={batchInterval}
              onChange={(e) => setBatchInterval(parseInt(e.target.value))}
              className="w-full"
            />
            <div className="flex justify-between text-xs text-text-muted mt-1">
              <span>10秒</span>
              <span>10分钟</span>
            </div>
          </div>

          <div className="bg-sidebar rounded-lg p-3">
            <div className="text-text-muted text-sm">
              <p>将生成约 <span className="text-primary font-semibold">{Math.ceil(mediaInfo.duration / batchInterval)}</span> 个片段</p>
              <p className="mt-1">每个片段时长约 {formatTime(batchInterval)}</p>
            </div>
          </div>
        </div>
      )}

      {mode === 'trim' && selectedFiles.length === 1 && mediaInfo && (
        <div className="bg-card rounded-xl p-6 space-y-4">
          <h3 className="text-text font-semibold">时间范围</h3>

          <div className="text-text-muted text-sm mb-2">
            视频时长: {formatTime(mediaInfo.duration)}
            {mediaInfo.width && mediaInfo.height && (
              <span className="ml-4">
                分辨率: {mediaInfo.width}x{mediaInfo.height}
              </span>
            )}
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-text-muted text-sm mb-2">开始时间</label>
              <input
                type="text"
                value={startTime}
                onChange={(e) => setStartTime(e.target.value)}
                placeholder="00:00:00"
                className="w-full bg-sidebar border border-sidebar rounded-lg px-4 py-2 text-text focus:outline-none focus:border-primary"
              />
            </div>
            <div>
              <label className="block text-text-muted text-sm mb-2">结束时间</label>
              <input
                type="text"
                value={endTime}
                onChange={(e) => setEndTime(e.target.value)}
                placeholder="00:00:00"
                className="w-full bg-sidebar border border-sidebar rounded-lg px-4 py-2 text-text focus:outline-none focus:border-primary"
              />
            </div>
          </div>
        </div>
      )}

      {selectedFiles.length > 0 && (
        <button
          onClick={handleProcess}
          disabled={isProcessing || (mode === 'merge' && selectedFiles.length < 2)}
          className="w-full bg-primary hover:bg-primary-hover disabled:opacity-50 disabled:cursor-not-allowed text-white font-semibold py-3 px-6 rounded-xl transition-colors flex items-center justify-center space-x-2"
        >
          <Play size={20} />
          <span>
            {isProcessing
              ? '处理中...'
              : mode === 'trim'
              ? '开始裁剪'
              : mode === 'batch'
              ? '开始分段'
              : '开始合并'}
          </span>
        </button>
      )}
    </div>
  )
}
