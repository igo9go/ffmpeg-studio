import { Minus, Square, X, Film } from 'lucide-react'

export default function Header() {
  const handleMinimize = () => window.electronAPI?.minimize()
  const handleMaximize = () => window.electronAPI?.maximize()
  const handleClose = () => window.electronAPI?.close()

  return (
    <header className="h-12 bg-sidebar flex items-center justify-between px-4 drag-region">
      <div className="flex items-center space-x-3 no-drag">
        <div className="w-8 h-8 bg-primary rounded-lg flex items-center justify-center">
          <Film size={18} className="text-white" />
        </div>
        <h1 className="text-lg font-semibold text-text">FFmpeg Studio</h1>
      </div>

      <div className="flex items-center space-x-1 no-drag">
        <button
          onClick={handleMinimize}
          className="w-10 h-8 flex items-center justify-center rounded hover:bg-card transition-colors"
        >
          <Minus size={16} className="text-text-muted" />
        </button>
        <button
          onClick={handleMaximize}
          className="w-10 h-8 flex items-center justify-center rounded hover:bg-card transition-colors"
        >
          <Square size={14} className="text-text-muted" />
        </button>
        <button
          onClick={handleClose}
          className="w-10 h-8 flex items-center justify-center rounded hover:bg-red-500 transition-colors"
        >
          <X size={16} className="text-text-muted hover:text-white" />
        </button>
      </div>
    </header>
  )
}
