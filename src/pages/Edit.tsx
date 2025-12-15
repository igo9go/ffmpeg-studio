import { useState, useEffect, useRef } from 'react'
import FileDropZone from '../components/FileDropZone'
import AdvancedTimeline from '../components/AdvancedTimeline'
import CropOverlay from '../components/CropOverlay'
import { useKeyframes } from '../hooks/useKeyframes'
import { useTaskStore } from '../stores/taskStore'
import { useSettingsStore } from '../stores/settingsStore'
import { useTranslation } from '../hooks/useTranslation'
import { toast } from '../stores/toastStore'
import { Scissors, Play, Plus, ArrowUpDown, Grid3x3, Crop } from 'lucide-react'
import { MediaInfo } from '../types/electron.d'

type EditMode = 'trim' | 'merge' | 'batch' | 'crop'

export default function Edit() {
  const t = useTranslation()
  const { settings } = useSettingsStore()
  const [mode, setMode] = useState<EditMode>('trim')
  const [selectedFiles, setSelectedFiles] = useState<string[]>([])
  const [mediaInfo, setMediaInfo] = useState<MediaInfo | null>(null)
  const [startTime, setStartTime] = useState('00:00:00')
  const [endTime, setEndTime] = useState('00:00:00')
  const [isProcessing, setIsProcessing] = useState(false)
  const [batchInterval, setBatchInterval] = useState(60) // 默认60秒

  // Crop mode state
  const [cropRect, setCropRect] = useState({ x: 0, y: 0, width: 640, height: 480 })
  const [aspectRatio, setAspectRatio] = useState<'16:9' | '4:3' | '1:1' | '9:16' | 'free'>('16:9')
  const videoRef = useRef<HTMLVideoElement>(null)

  // Adjust crop rect when aspect ratio changes
  useEffect(() => {
    if (!mediaInfo || mode !== 'crop') return

    const getAspectRatioValue = (): number | null => {
      switch (aspectRatio) {
        case '16:9': return 16 / 9
        case '4:3': return 4 / 3
        case '1:1': return 1
        case '9:16': return 9 / 16
        case 'free': return null
        default: return null
      }
    }

    const ratio = getAspectRatioValue()
    if (!ratio) return // Free mode, don't adjust

    const currentRatio = cropRect.width / cropRect.height
    let newWidth = cropRect.width
    let newHeight = cropRect.height
    let newX = cropRect.x
    let newY = cropRect.y

    // Adjust dimensions to match new aspect ratio
    if (Math.abs(currentRatio - ratio) > 0.01) { // Only adjust if ratio is different
      if (currentRatio > ratio) {
        // Current is wider, adjust width
        newWidth = cropRect.height * ratio
      } else {
        // Current is taller, adjust height
        newHeight = cropRect.width / ratio
      }

      // Keep crop centered
      newX = cropRect.x + (cropRect.width - newWidth) / 2
      newY = cropRect.y + (cropRect.height - newHeight) / 2

      // Constrain to bounds
      if (newX < 0) newX = 0
      if (newY < 0) newY = 0
      if (newX + newWidth > mediaInfo.width!) {
        newX = mediaInfo.width! - newWidth
      }
      if (newY + newHeight > mediaInfo.height!) {
        newY = mediaInfo.height! - newHeight
      }

      // Ensure minimum size
      if (newWidth < 32) newWidth = 32
      if (newHeight < 32) newHeight = 32

      setCropRect({
        x: Math.round(newX),
        y: Math.round(newY),
        width: Math.round(newWidth),
        height: Math.round(newHeight)
      })
    }
  }, [aspectRatio, mediaInfo, mode])

  // Keyframes and timeline state
  const [enableSnap, setEnableSnap] = useState(true)
  const [currentTime, setCurrentTime] = useState(0)
  const { keyframes, loading: keyframesLoading } = useKeyframes(
    mode === 'trim' || mode === 'crop' ? selectedFiles[0] : null
  )

  const { addTask } = useTaskStore()

  useEffect(() => {
    if (selectedFiles.length === 1 && (mode === 'trim' || mode === 'batch' || mode === 'crop')) {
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
    if (mode === 'trim' || mode === 'batch' || mode === 'crop') {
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
      if (mode === 'crop') {
        // Validate crop dimensions (minimum 10 pixels to be practical)
        const MIN_DIMENSION = 10
        if (cropRect.width < MIN_DIMENSION || cropRect.height < MIN_DIMENSION) {
          toast.warning(
            settings.language === 'en' ? 'Crop area too small' : '裁剪区域太小',
            settings.language === 'en' ? `Crop area width and height must be at least ${MIN_DIMENSION} pixels` : `裁剪区域的宽度和高度必须至少为 ${MIN_DIMENSION} 像素`
          )
          setIsProcessing(false)
          return
        }

        // Handle crop mode
        const inputFile = selectedFiles[0]
        const ext = inputFile.split('.').pop()
        const outputFile = await window.electronAPI.saveFile({
          defaultPath: inputFile.replace(/\.[^/.]+$/, `_cropped.${ext}`),
          filters: [{ name: 'Video Files', extensions: [ext || 'mp4'] }],
        })

        if (outputFile) {
          const taskId = await window.electronAPI.crop({
            input: inputFile,
            output: outputFile,
            x: cropRect.x,
            y: cropRect.y,
            width: cropRect.width,
            height: cropRect.height,
          })

          addTask({
            type: 'crop',
            inputFile,
            outputFile,
          }, taskId)
        }
      } else if (mode === 'batch') {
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
        <h2 className="text-2xl font-bold text-text mb-2">{t.edit.title}</h2>
        <p className="text-text-muted">{t.edit.description}</p>
      </div>

      <div className="grid grid-cols-4 gap-2">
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
          {t.edit.trimClip}
        </button>
        <button
          onClick={() => {
            setMode('crop')
            setSelectedFiles([])
          }}
          className={`py-2 px-4 rounded-lg font-medium transition-colors ${
            mode === 'crop'
              ? 'bg-primary text-white'
              : 'bg-card text-text-muted hover:text-text'
          }`}
        >
          <Crop size={18} className="inline mr-2" />
          {t.edit.cropVideo}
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
          {t.edit.autoSegment}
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
          {t.edit.mergeVideos}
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
            <h3 className="text-text font-semibold">{t.edit.mergeOrder}</h3>
            <span className="text-text-muted text-sm">{t.edit.dragToReorder}</span>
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
          <h3 className="text-text font-semibold">{t.edit.segmentSettings}</h3>

          <div className="text-text-muted text-sm mb-2">
            {t.edit.videoDuration}: {formatTime(mediaInfo.duration)}
            {mediaInfo.width && mediaInfo.height && (
              <span className="ml-4">
                {t.edit.resolution}: {mediaInfo.width}x{mediaInfo.height}
              </span>
            )}
          </div>

          <div>
            <label className="block text-text-muted text-sm mb-2">
              {t.edit.segmentInterval}: {batchInterval}{settings.language === 'en' ? 's' : '秒'}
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
              <span>{settings.language === 'en' ? '10s' : '10秒'}</span>
              <span>{settings.language === 'en' ? '10 min' : '10分钟'}</span>
            </div>
          </div>

          <div className="bg-sidebar rounded-lg p-3">
            <div className="text-text-muted text-sm">
              <p>{settings.language === 'en' ? 'Will generate about ' : '将生成约 '}<span className="text-primary font-semibold">{Math.ceil(mediaInfo.duration / batchInterval)}</span>{settings.language === 'en' ? ' segments' : ' 个片段'}</p>
              <p className="mt-1">{settings.language === 'en' ? 'Each segment duration about' : '每个片段时长约'} {formatTime(batchInterval)}</p>
            </div>
          </div>
        </div>
      )}

      {mode === 'trim' && selectedFiles.length === 1 && mediaInfo && (
        <div className="bg-card rounded-xl p-6 space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="text-text font-semibold">{t.edit.timeRange}</h3>
            <label className="flex items-center space-x-2 text-text-muted text-sm cursor-pointer">
              <input
                type="checkbox"
                checked={enableSnap}
                onChange={(e) => setEnableSnap(e.target.checked)}
                className="rounded"
              />
              <span>{t.edit.snapToKeyframes}</span>
            </label>
          </div>

          <div className="text-text-muted text-sm mb-2">
            {t.edit.videoDuration}: {formatTime(mediaInfo.duration)}
            {mediaInfo.width && mediaInfo.height && (
              <span className="ml-4">
                {t.edit.resolution}: {mediaInfo.width}x{mediaInfo.height}
              </span>
            )}
          </div>

          {keyframesLoading && (
            <div className="text-text-muted text-sm">{t.edit.loadingKeyframes}</div>
          )}

          <AdvancedTimeline
            duration={mediaInfo.duration}
            currentTime={currentTime}
            startTime={parseFloat(startTime.split(':').reduce((acc, time) => (60 * acc) + +time, 0).toFixed(2))}
            endTime={parseFloat(endTime.split(':').reduce((acc, time) => (60 * acc) + +time, 0).toFixed(2))}
            keyframes={keyframes}
            snapToKeyframes={enableSnap}
            onCurrentTimeChange={setCurrentTime}
            onStartTimeChange={(time) => setStartTime(formatTime(time))}
            onEndTimeChange={(time) => setEndTime(formatTime(time))}
          />
        </div>
      )}

      {mode === 'crop' && selectedFiles.length === 1 && mediaInfo && (
        <div className="bg-card rounded-xl p-6 space-y-4">
          <h3 className="text-text font-semibold">{t.edit.videoCrop}</h3>

          <div className="text-text-muted text-sm mb-2">
            {t.edit.resolution}: {mediaInfo.width}x{mediaInfo.height}
          </div>

          {/* Aspect Ratio Controls */}
          <div>
            <label className="block text-text-muted text-sm mb-2">{t.edit.aspectRatio}</label>
            <div className="flex gap-2">
              {(['16:9', '4:3', '1:1', '9:16', 'free'] as const).map((ratio) => (
                <button
                  key={ratio}
                  onClick={() => setAspectRatio(ratio)}
                  className={`px-3 py-1 rounded-lg text-sm font-medium transition-colors ${
                    aspectRatio === ratio
                      ? 'bg-primary text-white'
                      : 'bg-sidebar text-text-muted hover:text-text'
                  }`}
                >
                  {ratio === 'free' ? (settings.language === 'en' ? 'Free' : '自由') : ratio}
                </button>
              ))}
            </div>
          </div>

          {/* Video Preview with Crop Overlay */}
          <div className="relative bg-black rounded-lg overflow-hidden" style={{ maxHeight: '400px' }}>
            <video
              ref={videoRef}
              src={`media://${selectedFiles[0]}`}
              className="w-full h-full"
              controls={false}
              style={{ maxHeight: '400px', objectFit: 'contain' }}
            />
            {videoRef.current && mediaInfo.width && mediaInfo.height && (
              <CropOverlay
                videoWidth={mediaInfo.width}
                videoHeight={mediaInfo.height}
                displayWidth={videoRef.current.offsetWidth}
                displayHeight={videoRef.current.offsetHeight}
                cropRect={cropRect}
                aspectRatio={aspectRatio}
                onCropChange={setCropRect}
              />
            )}
          </div>

          {/* Crop Info */}
          <div className="bg-sidebar rounded-lg p-3">
            <div className="text-text-muted text-sm">
              <p>{t.edit.cropArea}: {cropRect.width}x{cropRect.height}</p>
              <p className="mt-1">{t.edit.position}: ({cropRect.x}, {cropRect.y})</p>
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
              ? t.common.processing
              : mode === 'trim'
              ? t.edit.startTrim
              : mode === 'crop'
              ? t.edit.startCrop
              : mode === 'batch'
              ? t.edit.startSegment
              : t.edit.startMerge}
          </span>
        </button>
      )}
    </div>
  )
}
