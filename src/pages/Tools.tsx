import { useState, useEffect } from 'react'
import FileDropZone from '../components/FileDropZone'
import VideoPreview from '../components/VideoPreview'
import MediaInfoCard from '../components/MediaInfoCard'
import { useTaskStore } from '../stores/taskStore'
import { toast } from '../stores/toastStore'
import { Camera, Film, Play, ImageIcon, ImagePlus } from 'lucide-react'
import { MediaInfo } from '../types/electron.d'

type ToolMode = 'screenshot' | 'gif' | 'frames'
type FramesMode = 'manual' | 'batch'

export default function Tools() {
  const [mode, setMode] = useState<ToolMode>('screenshot')
  const [selectedFile, setSelectedFile] = useState<string | null>(null)
  const [mediaInfo, setMediaInfo] = useState<MediaInfo | null>(null)
  const [currentTime, setCurrentTime] = useState(0)
  const [isProcessing, setIsProcessing] = useState(false)

  // GIF settings
  const [gifStartTime, setGifStartTime] = useState(0)
  const [gifDuration, setGifDuration] = useState(5)
  const [gifFps, setGifFps] = useState(10)
  const [gifWidth, setGifWidth] = useState(480)

  // Frames settings
  const [framesMode, setFramesMode] = useState<FramesMode>('manual')
  const [frameInterval, setFrameInterval] = useState(10) // 每10秒一帧

  const { addTask, updateTask } = useTaskStore()

  useEffect(() => {
    if (selectedFile) {
      loadMediaInfo(selectedFile)
    }
  }, [selectedFile])

  const loadMediaInfo = async (file: string) => {
    try {
      const info = await window.electronAPI.getMediaInfo(file)
      setMediaInfo(info)
    } catch (error) {
      toast.error('无法读取文件信息')
    }
  }

  const handleFilesSelected = (files: string[]) => {
    if (files.length > 0) {
      setSelectedFile(files[0])
      setCurrentTime(0)
      setGifStartTime(0)
    }
  }

  const handleRemoveFile = () => {
    setSelectedFile(null)
    setMediaInfo(null)
  }

  const handleScreenshot = async () => {
    if (!selectedFile) return

    setIsProcessing(true)
    try {
      const outputFile = await window.electronAPI.saveFile({
        defaultPath: `screenshot_${Math.floor(currentTime)}.png`,
        filters: [{ name: 'Image Files', extensions: ['png', 'jpg'] }],
      })

      if (outputFile) {
        const taskId = addTask({
          type: 'convert',
          inputFile: selectedFile,
          outputFile,
        })

        updateTask(taskId, { status: 'processing' })

        const result = await window.electronAPI.screenshot({
          input: selectedFile,
          output: outputFile,
          time: currentTime,
        })

        if (result.success) {
          toast.success('截图已保存', outputFile)
          updateTask(taskId, { status: 'completed', progress: 100 })
        } else {
          toast.error('截图失败', result.error)
          updateTask(taskId, { status: 'error' })
        }
      }
    } catch (error) {
      toast.error('截图失败', String(error))
    }
    setIsProcessing(false)
  }

  const handleCreateGif = async () => {
    if (!selectedFile) return

    setIsProcessing(true)
    try {
      const outputFile = await window.electronAPI.saveFile({
        defaultPath: `animation_${Date.now()}.gif`,
        filters: [{ name: 'GIF Image', extensions: ['gif'] }],
      })

      if (outputFile) {
        toast.info('GIF 生成中...', '这可能需要一些时间')

        // Get taskId from IPC call first
        const ipcTaskId = await window.electronAPI.createGif({
          input: selectedFile,
          output: outputFile,
          startTime: gifStartTime,
          duration: gifDuration,
          fps: gifFps,
          width: gifWidth,
        })

        // Use the IPC taskId when adding task to store
        addTask({
          type: 'convert',
          inputFile: selectedFile,
          outputFile,
        }, ipcTaskId)

        updateTask(ipcTaskId, { status: 'processing' })

        // Set up listeners with cleanup
        const unsubscribeComplete = window.electronAPI.onComplete((data) => {
          if (data.taskId === ipcTaskId) {
            toast.success('GIF 已生成', outputFile)
            updateTask(ipcTaskId, { status: 'completed', progress: 100 })
            setIsProcessing(false)
            // Clean up listeners
            unsubscribeComplete()
            unsubscribeError()
          }
        })

        const unsubscribeError = window.electronAPI.onError((data) => {
          if (data.taskId === ipcTaskId) {
            toast.error('GIF 生成失败', data.error)
            updateTask(ipcTaskId, { status: 'error' })
            setIsProcessing(false)
            // Clean up listeners
            unsubscribeComplete()
            unsubscribeError()
          }
        })
      } else {
        setIsProcessing(false)
      }
    } catch (error) {
      toast.error('GIF 生成失败', String(error))
      setIsProcessing(false)
    }
  }

  const handleExtractFrames = async () => {
    if (!selectedFile || !mediaInfo) return

    setIsProcessing(true)
    try {
      if (framesMode === 'manual') {
        // 手动模式：导出当前帧
        const outputFile = await window.electronAPI.saveFile({
          defaultPath: `frame_${Math.floor(currentTime)}.png`,
          filters: [{ name: 'Image Files', extensions: ['png', 'jpg'] }],
        })

        if (outputFile) {
          const result = await window.electronAPI.screenshot({
            input: selectedFile,
            output: outputFile,
            time: currentTime,
          })

          if (result.success) {
            toast.success('帧已导出', outputFile)
          } else {
            toast.error('导出失败', result.error)
          }
        }
      } else {
        // 批量模式：每隔N秒导出一帧
        const baseName = selectedFile.split('/').pop()?.replace(/\.[^/.]+$/, '') || 'video'
        const duration = mediaInfo.duration
        const numFrames = Math.floor(duration / frameInterval)

        if (numFrames === 0) {
          toast.error('视频太短', '无法提取帧')
          setIsProcessing(false)
          return
        }

        // 询问输出目录（使用第一帧的路径作为基础）
        const firstFramePath = await window.electronAPI.saveFile({
          defaultPath: `${baseName}_frame_001.png`,
          filters: [{ name: 'Image Files', extensions: ['png'] }],
        })

        if (!firstFramePath) {
          setIsProcessing(false)
          return
        }

        // 提取基础路径和扩展名
        const baseDir = firstFramePath.substring(0, firstFramePath.lastIndexOf('/'))
        const ext = firstFramePath.split('.').pop() || 'png'

        toast.info(`正在提取 ${numFrames + 1} 帧...`, '请稍候')

        // 批量提取帧
        for (let i = 0; i <= numFrames; i++) {
          const time = i * frameInterval
          const outputFile = `${baseDir}/${baseName}_frame_${String(i + 1).padStart(3, '0')}.${ext}`

          await window.electronAPI.screenshot({
            input: selectedFile,
            output: outputFile,
            time: Math.min(time, duration - 0.1), // 确保不超过视频长度
          })
        }

        toast.success(`成功提取 ${numFrames + 1} 帧`, baseDir)
      }
    } catch (error) {
      toast.error('提取失败', String(error))
    }
    setIsProcessing(false)
  }

  const formatTime = (seconds: number): string => {
    const m = Math.floor(seconds / 60)
    const s = Math.floor(seconds % 60)
    return `${m}:${s.toString().padStart(2, '0')}`
  }

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      <div>
        <h2 className="text-2xl font-bold text-text mb-2">工具箱</h2>
        <p className="text-text-muted">截图、帧提取、GIF 生成等实用工具</p>
      </div>

      {/* Mode Switch */}
      <div className="grid grid-cols-3 gap-2">
        <button
          onClick={() => setMode('screenshot')}
          className={`py-3 px-4 rounded-lg font-medium transition-colors flex items-center justify-center space-x-2 ${
            mode === 'screenshot'
              ? 'bg-primary text-white'
              : 'bg-card text-text-muted hover:text-text'
          }`}
        >
          <Camera size={20} />
          <span>视频截图</span>
        </button>
        <button
          onClick={() => setMode('frames')}
          className={`py-3 px-4 rounded-lg font-medium transition-colors flex items-center justify-center space-x-2 ${
            mode === 'frames'
              ? 'bg-primary text-white'
              : 'bg-card text-text-muted hover:text-text'
          }`}
        >
          <ImagePlus size={20} />
          <span>提取帧</span>
        </button>
        <button
          onClick={() => setMode('gif')}
          className={`py-3 px-4 rounded-lg font-medium transition-colors flex items-center justify-center space-x-2 ${
            mode === 'gif'
              ? 'bg-primary text-white'
              : 'bg-card text-text-muted hover:text-text'
          }`}
        >
          <Film size={20} />
          <span>生成 GIF</span>
        </button>
      </div>

      {/* File Selection */}
      {!selectedFile ? (
        <FileDropZone
          onFilesSelected={handleFilesSelected}
          accept="video"
          multiple={false}
        />
      ) : (
        <div className="space-y-4">
          {/* Video Preview */}
          <VideoPreview
            src={selectedFile}
            onTimeUpdate={setCurrentTime}
            startTime={mode === 'gif' ? gifStartTime : undefined}
            endTime={mode === 'gif' ? gifStartTime + gifDuration : undefined}
          />

          {/* Media Info */}
          {mediaInfo && (
            <MediaInfoCard
              info={mediaInfo}
              fileName={selectedFile.split('/').pop()}
            />
          )}

          {/* Tool Options */}
          {mode === 'screenshot' ? (
            <div className="bg-card rounded-xl p-6 space-y-4">
              <h3 className="text-text font-semibold flex items-center space-x-2">
                <Camera size={20} />
                <span>截图设置</span>
              </h3>

              <div className="flex items-center justify-between">
                <span className="text-text-muted">当前时间点</span>
                <span className="text-primary font-mono text-lg">
                  {formatTime(currentTime)}
                </span>
              </div>

              <p className="text-text-muted text-sm">
                提示: 使用视频播放器定位到想要截图的画面
              </p>

              <button
                onClick={handleScreenshot}
                disabled={isProcessing}
                className="w-full bg-primary hover:bg-primary-hover disabled:opacity-50 text-white font-semibold py-3 px-6 rounded-xl transition-colors flex items-center justify-center space-x-2"
              >
                <ImageIcon size={20} />
                <span>{isProcessing ? '处理中...' : '保存截图'}</span>
              </button>
            </div>
          ) : mode === 'frames' ? (
            <div className="bg-card rounded-xl p-6 space-y-4">
              <h3 className="text-text font-semibold flex items-center space-x-2">
                <ImagePlus size={20} />
                <span>帧提取设置</span>
              </h3>

              {/* 模式选择 */}
              <div className="grid grid-cols-2 gap-2">
                <button
                  onClick={() => setFramesMode('manual')}
                  className={`py-2 px-4 rounded-lg font-medium transition-colors ${
                    framesMode === 'manual'
                      ? 'bg-primary text-white'
                      : 'bg-sidebar text-text-muted hover:text-text'
                  }`}
                >
                  手动选择
                </button>
                <button
                  onClick={() => setFramesMode('batch')}
                  className={`py-2 px-4 rounded-lg font-medium transition-colors ${
                    framesMode === 'batch'
                      ? 'bg-primary text-white'
                      : 'bg-sidebar text-text-muted hover:text-text'
                  }`}
                >
                  批量提取
                </button>
              </div>

              {framesMode === 'manual' ? (
                <>
                  <div className="flex items-center justify-between">
                    <span className="text-text-muted">当前时间点</span>
                    <span className="text-primary font-mono text-lg">
                      {formatTime(currentTime)}
                    </span>
                  </div>

                  <p className="text-text-muted text-sm">
                    提示: 使用视频播放器定位到想要导出的帧
                  </p>
                </>
              ) : (
                <>
                  <div>
                    <label className="block text-text-muted text-sm mb-2">
                      提取间隔: 每 {frameInterval} 秒一帧
                    </label>
                    <input
                      type="range"
                      min="1"
                      max="60"
                      value={frameInterval}
                      onChange={(e) => setFrameInterval(parseInt(e.target.value))}
                      className="w-full"
                    />
                    <div className="flex justify-between text-xs text-text-muted mt-1">
                      <span>1秒</span>
                      <span>60秒</span>
                    </div>
                  </div>

                  {mediaInfo && (
                    <div className="bg-sidebar rounded-lg p-3">
                      <div className="text-text-muted text-sm">
                        <p>将生成约 <span className="text-primary font-semibold">{Math.floor(mediaInfo.duration / frameInterval) + 1}</span> 张图片</p>
                        <p className="mt-1">视频时长: {formatTime(mediaInfo.duration)}</p>
                      </div>
                    </div>
                  )}
                </>
              )}

              <button
                onClick={handleExtractFrames}
                disabled={isProcessing}
                className="w-full bg-primary hover:bg-primary-hover disabled:opacity-50 text-white font-semibold py-3 px-6 rounded-xl transition-colors flex items-center justify-center space-x-2"
              >
                <ImageIcon size={20} />
                <span>
                  {isProcessing
                    ? '处理中...'
                    : framesMode === 'manual'
                    ? '导出当前帧'
                    : '批量提取'}
                </span>
              </button>
            </div>
          ) : (
            <div className="bg-card rounded-xl p-6 space-y-4">
              <h3 className="text-text font-semibold flex items-center space-x-2">
                <Film size={20} />
                <span>GIF 设置</span>
              </h3>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-text-muted text-sm mb-2">
                    开始时间 ({formatTime(gifStartTime)})
                  </label>
                  <input
                    type="range"
                    min="0"
                    max={mediaInfo?.duration || 100}
                    step="0.1"
                    value={gifStartTime}
                    onChange={(e) => setGifStartTime(parseFloat(e.target.value))}
                    className="w-full"
                  />
                </div>

                <div>
                  <label className="block text-text-muted text-sm mb-2">
                    持续时间 ({gifDuration}秒)
                  </label>
                  <input
                    type="range"
                    min="1"
                    max="30"
                    value={gifDuration}
                    onChange={(e) => setGifDuration(parseInt(e.target.value))}
                    className="w-full"
                  />
                </div>

                <div>
                  <label className="block text-text-muted text-sm mb-2">
                    帧率 ({gifFps} fps)
                  </label>
                  <input
                    type="range"
                    min="5"
                    max="30"
                    value={gifFps}
                    onChange={(e) => setGifFps(parseInt(e.target.value))}
                    className="w-full"
                  />
                </div>

                <div>
                  <label className="block text-text-muted text-sm mb-2">
                    宽度 ({gifWidth}px)
                  </label>
                  <input
                    type="range"
                    min="200"
                    max="800"
                    step="20"
                    value={gifWidth}
                    onChange={(e) => setGifWidth(parseInt(e.target.value))}
                    className="w-full"
                  />
                </div>
              </div>

              <div className="bg-sidebar rounded-lg p-3 text-sm">
                <p className="text-text-muted">
                  预计大小: ~{Math.round(gifWidth * 0.6 * gifDuration * gifFps * 0.5 / 1024)} KB
                </p>
              </div>

              <button
                onClick={handleCreateGif}
                disabled={isProcessing}
                className="w-full bg-primary hover:bg-primary-hover disabled:opacity-50 text-white font-semibold py-3 px-6 rounded-xl transition-colors flex items-center justify-center space-x-2"
              >
                <Play size={20} />
                <span>{isProcessing ? '生成中...' : '生成 GIF'}</span>
              </button>
            </div>
          )}

          {/* Change File */}
          <button
            onClick={handleRemoveFile}
            className="w-full py-2 text-text-muted hover:text-text transition-colors"
          >
            选择其他文件
          </button>
        </div>
      )}
    </div>
  )
}
