import { useState, useEffect } from 'react'
import FileDropZone from '../components/FileDropZone'
import VideoPreview from '../components/VideoPreview'
import MediaInfoCard from '../components/MediaInfoCard'
import { useTaskStore } from '../stores/taskStore'
import { useSettingsStore } from '../stores/settingsStore'
import { useTranslation } from '../hooks/useTranslation'
import { toast } from '../stores/toastStore'
import { Stamp, Type, Image, Play } from 'lucide-react'
import { MediaInfo } from '../types/electron.d'

type WatermarkType = 'text' | 'image'
type Position = 'top-left' | 'top-right' | 'bottom-left' | 'bottom-right' | 'center'

export default function Watermark() {
  const t = useTranslation()
  const { settings } = useSettingsStore()
  
  const positions: { value: Position; label: string }[] = [
    { value: 'top-left', label: t.watermark.topLeft },
    { value: 'top-right', label: t.watermark.topRight },
    { value: 'bottom-left', label: t.watermark.bottomLeft },
    { value: 'bottom-right', label: t.watermark.bottomRight },
    { value: 'center', label: t.watermark.center },
  ]
  
  const [selectedFile, setSelectedFile] = useState<string | null>(null)
  const [mediaInfo, setMediaInfo] = useState<MediaInfo | null>(null)
  const [watermarkType, setWatermarkType] = useState<WatermarkType>('text')
  const [isProcessing, setIsProcessing] = useState(false)

  // Text watermark settings
  const [text, setText] = useState('FFmpeg Studio')
  const [fontSize, setFontSize] = useState(24)
  const [textColor, setTextColor] = useState('#ffffff')
  const [position, setPosition] = useState<Position>('bottom-right')
  const [opacity, setOpacity] = useState(80)

  // Image watermark settings
  const [watermarkImage, setWatermarkImage] = useState<string | null>(null)
  const [imageScale, setImageScale] = useState(20)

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
      toast.error(settings.language === 'en' ? 'Unable to read file information' : '无法读取文件信息')
    }
  }

  const handleFilesSelected = (files: string[]) => {
    if (files.length > 0) {
      setSelectedFile(files[0])
    }
  }

  const handleSelectWatermarkImage = async () => {
    try {
      const files = await window.electronAPI.openFile({
        filters: [{ name: 'Image Files', extensions: ['png', 'jpg', 'jpeg', 'gif'] }],
      })
      if (files && files.length > 0) {
        setWatermarkImage(files[0])
      }
    } catch (error) {
      toast.error(settings.language === 'en' ? 'Failed to select image' : '选择图片失败')
    }
  }

  const handleApplyWatermark = async () => {
    if (!selectedFile) return

    setIsProcessing(true)
    try {
      const ext = selectedFile.split('.').pop()
      const outputFile = await window.electronAPI.saveFile({
        defaultPath: selectedFile.replace(/\.[^/.]+$/, `_watermarked.${ext}`),
        filters: [{ name: 'Video Files', extensions: [ext || 'mp4'] }],
      })

      if (outputFile) {
        toast.info(settings.language === 'en' ? 'Adding watermark...' : '正在添加水印...', settings.language === 'en' ? 'Please wait while processing' : '处理中请稍候')

        // Get taskId from IPC call first
        let ipcTaskId: string

        if (watermarkType === 'text') {
          ipcTaskId = await window.electronAPI.addTextWatermark({
            input: selectedFile,
            output: outputFile,
            text,
            fontSize,
            fontColor: textColor,
            position,
            opacity,
          })
        } else if (watermarkImage) {
          ipcTaskId = await window.electronAPI.addImageWatermark({
            input: selectedFile,
            output: outputFile,
            watermarkImage,
            position,
            scale: imageScale,
            opacity,
          })
        } else {
          setIsProcessing(false)
          return
        }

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
            toast.success(settings.language === 'en' ? 'Watermark added' : '水印已添加', outputFile)
            updateTask(ipcTaskId, { status: 'completed', progress: 100 })
            setIsProcessing(false)
            // Clean up listeners
            unsubscribeComplete()
            unsubscribeError()
          }
        })

        const unsubscribeError = window.electronAPI.onError((data) => {
          if (data.taskId === ipcTaskId) {
            toast.error(settings.language === 'en' ? 'Failed to add watermark' : '添加水印失败', data.error)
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
      toast.error(settings.language === 'en' ? 'Failed to add watermark' : '添加水印失败', String(error))
      setIsProcessing(false)
    }
  }

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      <div>
        <h2 className="text-2xl font-bold text-text mb-2">{t.watermark.title}</h2>
        <p className="text-text-muted">{t.watermark.description}</p>
      </div>

      {/* Watermark Type Switch */}
      <div className="flex space-x-2">
        <button
          onClick={() => setWatermarkType('text')}
          className={`flex-1 py-3 px-4 rounded-lg font-medium transition-colors flex items-center justify-center space-x-2 ${
            watermarkType === 'text'
              ? 'bg-primary text-white'
              : 'bg-card text-text-muted hover:text-text'
          }`}
        >
          <Type size={20} />
          <span>{t.watermark.textWatermark}</span>
        </button>
        <button
          onClick={() => setWatermarkType('image')}
          className={`flex-1 py-3 px-4 rounded-lg font-medium transition-colors flex items-center justify-center space-x-2 ${
            watermarkType === 'image'
              ? 'bg-primary text-white'
              : 'bg-card text-text-muted hover:text-text'
          }`}
        >
          <Image size={20} />
          <span>{t.watermark.imageWatermark}</span>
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
          <VideoPreview src={selectedFile} />

          {/* Media Info */}
          {mediaInfo && (
            <MediaInfoCard
              info={mediaInfo}
              fileName={selectedFile.split('/').pop()}
            />
          )}

          {/* Watermark Settings */}
          <div className="bg-card rounded-xl p-6 space-y-4">
            <h3 className="text-text font-semibold flex items-center space-x-2">
              <Stamp size={20} />
              <span>{t.watermark.settings}</span>
            </h3>

            {watermarkType === 'text' ? (
              <div className="space-y-4">
                <div>
                  <label className="block text-text-muted text-sm mb-2">{t.watermark.text}</label>
                  <input
                    type="text"
                    value={text}
                    onChange={(e) => setText(e.target.value)}
                    placeholder={t.watermark.textPlaceholder}
                    className="w-full bg-sidebar border border-sidebar rounded-lg px-4 py-2 text-text focus:outline-none focus:border-primary"
                  />
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-text-muted text-sm mb-2">
                      {t.watermark.fontSize} ({fontSize}px)
                    </label>
                    <input
                      type="range"
                      min="12"
                      max="72"
                      value={fontSize}
                      onChange={(e) => setFontSize(parseInt(e.target.value))}
                      className="w-full"
                    />
                  </div>

                  <div>
                    <label className="block text-text-muted text-sm mb-2">{t.watermark.textColor}</label>
                    <div className="flex space-x-2">
                      <input
                        type="color"
                        value={textColor}
                        onChange={(e) => setTextColor(e.target.value)}
                        className="w-12 h-10 rounded cursor-pointer"
                      />
                      <input
                        type="text"
                        value={textColor}
                        onChange={(e) => setTextColor(e.target.value)}
                        className="flex-1 bg-sidebar border border-sidebar rounded-lg px-3 text-text text-sm"
                      />
                    </div>
                  </div>
                </div>
              </div>
            ) : (
              <div className="space-y-4">
                <div>
                  <label className="block text-text-muted text-sm mb-2">{t.watermark.image}</label>
                  <div className="flex space-x-2">
                    <input
                      type="text"
                      value={watermarkImage || (settings.language === 'en' ? 'Not selected' : '未选择')}
                      readOnly
                      className="flex-1 bg-sidebar border border-sidebar rounded-lg px-4 py-2 text-text"
                    />
                    <button
                      onClick={handleSelectWatermarkImage}
                      className="px-4 py-2 bg-sidebar hover:bg-primary/20 rounded-lg text-text transition-colors"
                    >
                      {settings.language === 'en' ? 'Select' : '选择'}
                    </button>
                  </div>
                </div>

                <div>
                  <label className="block text-text-muted text-sm mb-2">
                    {t.watermark.scale} ({imageScale}%)
                  </label>
                  <input
                    type="range"
                    min="5"
                    max="50"
                    value={imageScale}
                    onChange={(e) => setImageScale(parseInt(e.target.value))}
                    className="w-full"
                  />
                </div>
              </div>
            )}

            {/* Common Settings */}
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-text-muted text-sm mb-2">{t.watermark.position}</label>
                <select
                  value={position}
                  onChange={(e) => setPosition(e.target.value as Position)}
                  className="w-full bg-sidebar border border-sidebar rounded-lg px-4 py-2 text-text focus:outline-none focus:border-primary"
                >
                  {positions.map((p) => (
                    <option key={p.value} value={p.value}>{p.label}</option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-text-muted text-sm mb-2">
                  {t.watermark.opacity} ({opacity}%)
                </label>
                <input
                  type="range"
                  min="10"
                  max="100"
                  value={opacity}
                  onChange={(e) => setOpacity(parseInt(e.target.value))}
                  className="w-full"
                />
              </div>
            </div>

            {/* Preview */}
            <div className="bg-sidebar rounded-lg p-4">
              <p className="text-text-muted text-sm mb-2">{t.watermark.preview}</p>
              <div className="relative bg-black/50 rounded h-32 flex items-center justify-center">
                <div
                  className={`absolute p-2 ${
                    position === 'top-left' ? 'top-2 left-2' :
                    position === 'top-right' ? 'top-2 right-2' :
                    position === 'bottom-left' ? 'bottom-2 left-2' :
                    position === 'bottom-right' ? 'bottom-2 right-2' :
                    'top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2'
                  }`}
                  style={{ opacity: opacity / 100 }}
                >
                  {watermarkType === 'text' ? (
                    <span
                      style={{
                        fontSize: `${Math.min(fontSize, 24)}px`,
                        color: textColor,
                      }}
                    >
                      {text || t.watermark.watermarkPlaceholder}
                    </span>
                  ) : (
                    <div className="w-16 h-16 bg-gray-500 rounded flex items-center justify-center text-white text-xs">
                      LOGO
                    </div>
                  )}
                </div>
              </div>
            </div>
          </div>

          {/* Apply Button */}
          <button
            onClick={handleApplyWatermark}
            disabled={isProcessing || (watermarkType === 'image' && !watermarkImage)}
            className="w-full bg-primary hover:bg-primary-hover disabled:opacity-50 text-white font-semibold py-3 px-6 rounded-xl transition-colors flex items-center justify-center space-x-2"
          >
            <Play size={20} />
            <span>{isProcessing ? t.common.processing : t.watermark.addWatermark}</span>
          </button>

          {/* Change File */}
          <button
            onClick={() => setSelectedFile(null)}
            className="w-full py-2 text-text-muted hover:text-text transition-colors"
          >
            {t.watermark.changeFile}
          </button>
        </div>
      )}
    </div>
  )
}
