import { useCallback, useState } from 'react'
import { Upload, FileVideo, FileAudio, X } from 'lucide-react'

interface FileDropZoneProps {
  onFilesSelected: (files: string[]) => void
  accept?: 'video' | 'audio' | 'all'
  multiple?: boolean
  selectedFiles?: string[]
  onRemoveFile?: (file: string) => void
}

export default function FileDropZone({
  onFilesSelected,
  accept = 'all',
  multiple = false,
  selectedFiles = [],
  onRemoveFile,
}: FileDropZoneProps) {
  const [isDragging, setIsDragging] = useState(false)

  const getFilters = () => {
    switch (accept) {
      case 'video':
        return [{ name: 'Video Files', extensions: ['mp4', 'mkv', 'avi', 'mov', 'webm', 'flv', 'm4v'] }]
      case 'audio':
        return [{ name: 'Audio Files', extensions: ['mp3', 'wav', 'aac', 'flac', 'ogg', 'm4a'] }]
      default:
        return [
          { name: 'Media Files', extensions: ['mp4', 'mkv', 'avi', 'mov', 'webm', 'mp3', 'wav', 'aac', 'flac'] },
          { name: 'All Files', extensions: ['*'] },
        ]
    }
  }

  const handleClick = async () => {
    try {
      const files = await window.electronAPI.openFile({
        filters: getFilters(),
      })
      if (files && files.length > 0) {
        onFilesSelected(multiple ? files : [files[0]])
      }
    } catch (error) {
      console.error('Error selecting files:', error)
    }
  }

  const handleDragOver = useCallback((e: React.DragEvent) => {
    e.preventDefault()
    setIsDragging(true)
  }, [])

  const handleDragLeave = useCallback((e: React.DragEvent) => {
    e.preventDefault()
    setIsDragging(false)
  }, [])

  const handleDrop = useCallback((e: React.DragEvent) => {
    e.preventDefault()
    setIsDragging(false)

    // In Electron, File objects have a 'path' property with the full filesystem path
    const files = Array.from(e.dataTransfer.files)
      .map((file) => (file as File & { path: string }).path)
      .filter((path) => path)

    if (files.length > 0) {
      onFilesSelected(multiple ? files : [files[0]])
    }
  }, [multiple, onFilesSelected])

  const getFileName = (path: string) => path.split('/').pop() || path

  const getFileIcon = (path: string) => {
    const ext = path.split('.').pop()?.toLowerCase()
    const videoExts = ['mp4', 'mkv', 'avi', 'mov', 'webm', 'flv', 'm4v']
    return videoExts.includes(ext || '') ? FileVideo : FileAudio
  }

  return (
    <div className="space-y-4">
      <div
        onClick={handleClick}
        onDragOver={handleDragOver}
        onDragLeave={handleDragLeave}
        onDrop={handleDrop}
        className={`
          border-2 border-dashed rounded-xl p-8 text-center cursor-pointer
          transition-all duration-200
          ${isDragging
            ? 'border-primary bg-primary/10'
            : 'border-card hover:border-primary/50 hover:bg-card/50'
          }
        `}
      >
        <Upload
          size={48}
          className={`mx-auto mb-4 ${isDragging ? 'text-primary' : 'text-text-muted'}`}
        />
        <p className="text-text font-medium mb-2">
          拖拽文件到这里，或点击选择
        </p>
        <p className="text-text-muted text-sm">
          {accept === 'video' && '支持 MP4, MKV, AVI, MOV, WebM 等格式'}
          {accept === 'audio' && '支持 MP3, WAV, AAC, FLAC 等格式'}
          {accept === 'all' && '支持视频和音频文件'}
        </p>
      </div>

      {selectedFiles.length > 0 && (
        <div className="space-y-2">
          {selectedFiles.map((file) => {
            const Icon = getFileIcon(file)
            return (
              <div
                key={file}
                className="flex items-center justify-between bg-card rounded-lg p-3"
              >
                <div className="flex items-center space-x-3 overflow-hidden">
                  <Icon size={20} className="text-primary flex-shrink-0" />
                  <span className="text-text text-sm truncate">
                    {getFileName(file)}
                  </span>
                </div>
                {onRemoveFile && (
                  <button
                    onClick={(e) => {
                      e.stopPropagation()
                      onRemoveFile(file)
                    }}
                    className="p-1 hover:bg-bg-dark rounded transition-colors"
                  >
                    <X size={16} className="text-text-muted hover:text-red-400" />
                  </button>
                )}
              </div>
            )
          })}
        </div>
      )}
    </div>
  )
}
