import { useState } from 'react'
import FileDropZone from '../components/FileDropZone'
import { useTaskStore } from '../stores/taskStore'
import { FileText, Settings, Play, Type, Palette } from 'lucide-react'

type SubtitleMode = 'extract' | 'embed' | 'burn'

const subtitleFormats = ['srt', 'ass', 'vtt', 'sub']
const fontSizes = ['16', '18', '20', '22', '24', '26', '28', '32', '36', '40']
const positions = ['top', 'middle', 'bottom']

export default function Subtitle() {
  const [mode, setMode] = useState<SubtitleMode>('extract')
  const [selectedFiles, setSelectedFiles] = useState<string[]>([])
  const [subtitleFile, setSubtitleFile] = useState<string>('')
  const [format, setFormat] = useState('srt')
  const [isProcessing, setIsProcessing] = useState(false)

  // Subtitle styling options
  const [fontSize, setFontSize] = useState('24')
  const [fontColor, setFontColor] = useState('#FFFFFF')
  const [outlineColor, setOutlineColor] = useState('#000000')
  const [position, setPosition] = useState('bottom')
  const [backgroundColor, setBackgroundColor] = useState('#00000080')

  const { addTask } = useTaskStore()

  const handleFilesSelected = (files: string[]) => {
    if (mode === 'extract') {
      setSelectedFiles(files)
    } else {
      // For embed/burn, only take first video file
      setSelectedFiles([files[0]])
    }
  }

  const handleRemoveFile = (file: string) => {
    setSelectedFiles(selectedFiles.filter((f) => f !== file))
  }

  const handleSelectSubtitleFile = async () => {
    try {
      const files = await window.electronAPI.openFile({
        filters: [
          { name: 'Subtitle Files', extensions: ['srt', 'ass', 'vtt', 'sub'] },
        ],
      })
      if (files && files.length > 0) {
        setSubtitleFile(files[0])
      }
    } catch (error) {
      console.error('Select subtitle file error:', error)
    }
  }

  const handleProcess = async () => {
    if (selectedFiles.length === 0) return
    if ((mode === 'embed' || mode === 'burn') && !subtitleFile) return

    setIsProcessing(true)

    try {
      for (const inputFile of selectedFiles) {
        if (mode === 'extract') {
          const outputFile = await window.electronAPI.saveFile({
            defaultPath: inputFile.replace(/\.[^/.]+$/, `.${format}`),
            filters: [{ name: 'Subtitle Files', extensions: [format] }],
          })

          if (!outputFile) continue

          const taskId = await window.electronAPI.extractSubtitle({
            input: inputFile,
            output: outputFile,
            format,
          })

          addTask({
            type: 'audio', // Reuse audio type temporarily
            inputFile,
            outputFile,
          }, taskId)
        } else if (mode === 'embed') {
          const ext = inputFile.split('.').pop()
          const outputFile = await window.electronAPI.saveFile({
            defaultPath: inputFile.replace(/\.[^/.]+$/, `_subtitled.${ext}`),
            filters: [{ name: 'Video Files', extensions: [ext || 'mp4'] }],
          })

          if (!outputFile) continue

          const taskId = await window.electronAPI.embedSubtitle({
            input: inputFile,
            output: outputFile,
            subtitleFile,
          })

          addTask({
            type: 'audio',
            inputFile: `${inputFile} + ${subtitleFile}`,
            outputFile,
          }, taskId)
        } else if (mode === 'burn') {
          const ext = inputFile.split('.').pop()
          const outputFile = await window.electronAPI.saveFile({
            defaultPath: inputFile.replace(/\.[^/.]+$/, `_burned.${ext}`),
            filters: [{ name: 'Video Files', extensions: [ext || 'mp4'] }],
          })

          if (!outputFile) continue

          const taskId = await window.electronAPI.burnSubtitle({
            input: inputFile,
            output: outputFile,
            subtitleFile,
            fontSize: parseInt(fontSize),
            fontColor,
            outlineColor,
            position: position as 'top' | 'middle' | 'bottom',
            backgroundColor,
          })

          addTask({
            type: 'audio',
            inputFile: `${inputFile} + ${subtitleFile}`,
            outputFile,
          }, taskId)
        }
      }
    } catch (error) {
      console.error('Subtitle processing error:', error)
    }

    setIsProcessing(false)
    setSelectedFiles([])
    setSubtitleFile('')
  }

  return (
    <div className="max-w-3xl mx-auto space-y-6">
      <div>
        <h2 className="text-2xl font-bold text-text mb-2">字幕处理</h2>
        <p className="text-text-muted">提取、嵌入或烧录字幕到视频中</p>
      </div>

      {/* Mode Selector */}
      <div className="grid grid-cols-3 gap-2">
        <button
          onClick={() => {
            setMode('extract')
            setSelectedFiles([])
            setSubtitleFile('')
          }}
          className={`py-3 px-4 rounded-lg font-medium transition-colors ${
            mode === 'extract'
              ? 'bg-primary text-white'
              : 'bg-card text-text-muted hover:text-text'
          }`}
        >
          <FileText size={18} className="inline mr-2" />
          提取字幕
        </button>
        <button
          onClick={() => {
            setMode('embed')
            setSelectedFiles([])
            setSubtitleFile('')
          }}
          className={`py-3 px-4 rounded-lg font-medium transition-colors ${
            mode === 'embed'
              ? 'bg-primary text-white'
              : 'bg-card text-text-muted hover:text-text'
          }`}
        >
          <Settings size={18} className="inline mr-2" />
          嵌入字幕
        </button>
        <button
          onClick={() => {
            setMode('burn')
            setSelectedFiles([])
            setSubtitleFile('')
          }}
          className={`py-3 px-4 rounded-lg font-medium transition-colors ${
            mode === 'burn'
              ? 'bg-primary text-white'
              : 'bg-card text-text-muted hover:text-text'
          }`}
        >
          <Type size={18} className="inline mr-2" />
          烧录字幕
        </button>
      </div>

      <FileDropZone
        onFilesSelected={handleFilesSelected}
        accept="video"
        multiple={mode === 'extract'}
        selectedFiles={selectedFiles}
        onRemoveFile={handleRemoveFile}
      />

      {(mode === 'embed' || mode === 'burn') && selectedFiles.length > 0 && (
        <div className="bg-card rounded-xl p-4">
          <label className="block text-text-muted text-sm mb-2">
            选择字幕文件
          </label>
          <div className="flex space-x-2">
            <input
              type="text"
              value={subtitleFile ? subtitleFile.split('/').pop() : ''}
              readOnly
              placeholder="未选择字幕文件"
              className="flex-1 bg-sidebar border border-sidebar rounded-lg px-4 py-2 text-text"
            />
            <button
              onClick={handleSelectSubtitleFile}
              className="px-4 py-2 bg-sidebar hover:bg-primary/20 rounded-lg text-text transition-colors"
            >
              选择
            </button>
          </div>
        </div>
      )}

      {selectedFiles.length > 0 && (
        <>
          <div className="bg-card rounded-xl p-6 space-y-6">
            <div className="flex items-center space-x-2 text-text">
              <Settings size={20} />
              <h3 className="font-semibold">输出设置</h3>
            </div>

            {mode === 'extract' && (
              <div>
                <label className="block text-text-muted text-sm mb-2">输出格式</label>
                <select
                  value={format}
                  onChange={(e) => setFormat(e.target.value)}
                  className="w-full bg-sidebar border border-sidebar rounded-lg px-4 py-2 text-text focus:outline-none focus:border-primary"
                >
                  {subtitleFormats.map((f) => (
                    <option key={f} value={f}>
                      {f.toUpperCase()}
                    </option>
                  ))}
                </select>
              </div>
            )}

            {mode === 'embed' && (
              <div className="text-sm text-text-muted">
                字幕将作为独立轨道嵌入视频，可在播放器中自由开关
              </div>
            )}

            {mode === 'burn' && (
              <div className="space-y-6">
                <div className="text-sm text-text-muted mb-4">
                  字幕将永久烧录到视频画面中，无法关闭
                </div>

                {/* Font Settings */}
                <div className="grid grid-cols-2 gap-6">
                  <div>
                    <label className="block text-text-muted text-sm mb-2">
                      <Type size={16} className="inline mr-1" />
                      字体大小
                    </label>
                    <select
                      value={fontSize}
                      onChange={(e) => setFontSize(e.target.value)}
                      className="w-full bg-sidebar border border-sidebar rounded-lg px-4 py-2 text-text focus:outline-none focus:border-primary"
                    >
                      {fontSizes.map((size) => (
                        <option key={size} value={size}>
                          {size}px
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className="block text-text-muted text-sm mb-2">位置</label>
                    <select
                      value={position}
                      onChange={(e) => setPosition(e.target.value)}
                      className="w-full bg-sidebar border border-sidebar rounded-lg px-4 py-2 text-text focus:outline-none focus:border-primary"
                    >
                      {positions.map((pos) => (
                        <option key={pos} value={pos}>
                          {pos === 'top' ? '顶部' : pos === 'middle' ? '中间' : '底部'}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                {/* Color Settings */}
                <div className="grid grid-cols-2 gap-6">
                  <div>
                    <label className="block text-text-muted text-sm mb-2">
                      <Palette size={16} className="inline mr-1" />
                      字体颜色
                    </label>
                    <div className="flex space-x-2">
                      <input
                        type="color"
                        value={fontColor}
                        onChange={(e) => setFontColor(e.target.value)}
                        className="w-12 h-10 rounded-lg cursor-pointer"
                      />
                      <input
                        type="text"
                        value={fontColor}
                        onChange={(e) => setFontColor(e.target.value)}
                        className="flex-1 bg-sidebar border border-sidebar rounded-lg px-4 py-2 text-text text-sm focus:outline-none focus:border-primary"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-text-muted text-sm mb-2">描边颜色</label>
                    <div className="flex space-x-2">
                      <input
                        type="color"
                        value={outlineColor}
                        onChange={(e) => setOutlineColor(e.target.value)}
                        className="w-12 h-10 rounded-lg cursor-pointer"
                      />
                      <input
                        type="text"
                        value={outlineColor}
                        onChange={(e) => setOutlineColor(e.target.value)}
                        className="flex-1 bg-sidebar border border-sidebar rounded-lg px-4 py-2 text-text text-sm focus:outline-none focus:border-primary"
                      />
                    </div>
                  </div>
                </div>

                <div>
                  <label className="block text-text-muted text-sm mb-2">背景颜色</label>
                  <div className="flex space-x-2">
                    <input
                      type="color"
                      value={backgroundColor.slice(0, 7)}
                      onChange={(e) => setBackgroundColor(e.target.value + backgroundColor.slice(7))}
                      className="w-12 h-10 rounded-lg cursor-pointer"
                    />
                    <input
                      type="text"
                      value={backgroundColor}
                      onChange={(e) => setBackgroundColor(e.target.value)}
                      placeholder="#RRGGBBAA"
                      className="flex-1 bg-sidebar border border-sidebar rounded-lg px-4 py-2 text-text text-sm focus:outline-none focus:border-primary"
                    />
                  </div>
                  <p className="text-xs text-text-muted mt-1">
                    使用 8 位十六进制表示透明度（例如: #00000080 = 半透明黑色）
                  </p>
                </div>

                {/* Preview */}
                <div className="bg-sidebar rounded-lg p-4">
                  <label className="block text-text-muted text-sm mb-2">样式预览</label>
                  <div className="bg-bg-dark rounded-lg p-4 flex items-center justify-center" style={{ minHeight: '100px' }}>
                    <div
                      style={{
                        fontSize: `${fontSize}px`,
                        color: fontColor,
                        textShadow: `2px 2px 2px ${outlineColor}, -1px -1px 0 ${outlineColor}, 1px -1px 0 ${outlineColor}, -1px 1px 0 ${outlineColor}, 1px 1px 0 ${outlineColor}`,
                        backgroundColor: backgroundColor,
                        padding: '8px 16px',
                        borderRadius: '4px',
                      }}
                    >
                      示例字幕文本
                    </div>
                  </div>
                </div>
              </div>
            )}
          </div>

          <button
            onClick={handleProcess}
            disabled={isProcessing || ((mode === 'embed' || mode === 'burn') && !subtitleFile)}
            className="w-full bg-primary hover:bg-primary-hover disabled:opacity-50 disabled:cursor-not-allowed text-white font-semibold py-3 px-6 rounded-xl transition-colors flex items-center justify-center space-x-2"
          >
            <Play size={20} />
            <span>
              {isProcessing
                ? '处理中...'
                : mode === 'extract'
                ? '开始提取'
                : mode === 'embed'
                ? '嵌入字幕'
                : '烧录字幕'}
            </span>
          </button>
        </>
      )}
    </div>
  )
}
