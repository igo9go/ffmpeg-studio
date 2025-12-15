import { useState, useEffect } from 'react'
import { Minus, Square, X, Film, Maximize2 } from 'lucide-react'

export default function Header() {
  const [isMac, setIsMac] = useState(false)

  useEffect(() => {
    // Detect platform on mount
    window.electronAPI?.getPlatform().then((platform) => {
      setIsMac(platform === 'darwin')
    })
  }, [])

  const handleMinimize = () => window.electronAPI?.minimize()
  const handleMaximize = () => window.electronAPI?.maximize()
  const handleClose = () => window.electronAPI?.close()

  // Window control buttons for Windows/Linux
  const WindowControls = () => (
    <div className="flex items-center space-x-1 no-drag">
      <button
        onClick={handleMinimize}
        className="w-10 h-8 flex items-center justify-center rounded hover:bg-card transition-colors"
        aria-label="Minimize"
      >
        <Minus size={16} className="text-text-muted" />
      </button>
      <button
        onClick={handleMaximize}
        className="w-10 h-8 flex items-center justify-center rounded hover:bg-card transition-colors"
        aria-label="Maximize"
      >
        <Maximize2 size={14} className="text-text-muted" />
      </button>
      <button
        onClick={handleClose}
        className="w-10 h-8 flex items-center justify-center rounded hover:bg-red-500 transition-colors group"
        aria-label="Close"
      >
        <X size={16} className="text-text-muted group-hover:text-white" />
      </button>
    </div>
  )

  return (
    <header className={`h-12 bg-sidebar flex items-center justify-between drag-region relative ${isMac ? 'pl-20 pr-4' : 'px-4'}`}>
      {isMac && (
        // macOS: window controls in absolute position at top-left
        <div className="absolute left-4 top-1/2 transform -translate-y-1/2 flex items-center space-x-2 no-drag z-10">
          <button
            onClick={handleClose}
            className="w-3 h-3 rounded-full bg-[#FF5F57] hover:bg-[#FF5F57] flex items-center justify-center group transition-all"
            aria-label="Close"
          >
            <X size={8} className="text-[#4D0000] opacity-0 group-hover:opacity-100 transition-opacity" />
          </button>
          <button
            onClick={handleMinimize}
            className="w-3 h-3 rounded-full bg-[#FEBC2E] hover:bg-[#FEBC2E] flex items-center justify-center group transition-all"
            aria-label="Minimize"
          >
            <Minus size={8} className="text-[#995700] opacity-0 group-hover:opacity-100 transition-opacity" />
          </button>
          <button
            onClick={handleMaximize}
            className="w-3 h-3 rounded-full bg-[#28C840] hover:bg-[#28C840] flex items-center justify-center group transition-all"
            aria-label="Fullscreen"
          >
            <Maximize2 size={7} className="text-[#006500] opacity-0 group-hover:opacity-100 transition-opacity" />
          </button>
        </div>
      )}
      
      {isMac ? (
        // macOS layout: title centered (accounting for left padding)
        <div className="flex-1 flex items-center justify-center space-x-3 no-drag">
          <div className="w-8 h-8 bg-primary rounded-lg flex items-center justify-center">
            <Film size={18} className="text-white" />
          </div>
          <h1 className="text-lg font-semibold text-text">FFmpeg Studio</h1>
        </div>
      ) : (
        // Windows/Linux layout: title on left, controls on right
        <>
          <div className="flex items-center space-x-3 no-drag">
            <div className="w-8 h-8 bg-primary rounded-lg flex items-center justify-center">
              <Film size={18} className="text-white" />
            </div>
            <h1 className="text-lg font-semibold text-text">FFmpeg Studio</h1>
          </div>
          <WindowControls />
        </>
      )}
    </header>
  )
}
