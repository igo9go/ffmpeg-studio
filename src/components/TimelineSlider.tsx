import { useState, useRef, useCallback, useEffect } from 'react'

interface TimelineSliderProps {
  duration: number
  startTime: number
  endTime: number
  currentTime?: number
  onStartChange: (time: number) => void
  onEndChange: (time: number) => void
  onCurrentTimeChange?: (time: number) => void
}

export default function TimelineSlider({
  duration,
  startTime,
  endTime,
  currentTime = 0,
  onStartChange,
  onEndChange,
  onCurrentTimeChange,
}: TimelineSliderProps) {
  const trackRef = useRef<HTMLDivElement>(null)
  const [dragging, setDragging] = useState<'start' | 'end' | 'current' | null>(null)

  const formatTime = (seconds: number): string => {
    const h = Math.floor(seconds / 3600)
    const m = Math.floor((seconds % 3600) / 60)
    const s = Math.floor(seconds % 60)
    const ms = Math.floor((seconds % 1) * 100)
    if (h > 0) {
      return `${h}:${m.toString().padStart(2, '0')}:${s.toString().padStart(2, '0')}`
    }
    return `${m}:${s.toString().padStart(2, '0')}.${ms.toString().padStart(2, '0')}`
  }

  const getTimeFromPosition = useCallback((clientX: number): number => {
    if (!trackRef.current) return 0
    const rect = trackRef.current.getBoundingClientRect()
    const percentage = Math.max(0, Math.min(1, (clientX - rect.left) / rect.width))
    return percentage * duration
  }, [duration])

  const handleMouseDown = (type: 'start' | 'end' | 'current') => (e: React.MouseEvent) => {
    e.preventDefault()
    setDragging(type)
  }

  const handleMouseMove = useCallback((e: MouseEvent) => {
    if (!dragging) return

    const time = getTimeFromPosition(e.clientX)

    if (dragging === 'start') {
      onStartChange(Math.min(time, endTime - 0.1))
    } else if (dragging === 'end') {
      onEndChange(Math.max(time, startTime + 0.1))
    } else if (dragging === 'current' && onCurrentTimeChange) {
      onCurrentTimeChange(Math.max(startTime, Math.min(endTime, time)))
    }
  }, [dragging, getTimeFromPosition, startTime, endTime, onStartChange, onEndChange, onCurrentTimeChange])

  const handleMouseUp = useCallback(() => {
    setDragging(null)
  }, [])

  useEffect(() => {
    if (dragging) {
      window.addEventListener('mousemove', handleMouseMove)
      window.addEventListener('mouseup', handleMouseUp)
      return () => {
        window.removeEventListener('mousemove', handleMouseMove)
        window.removeEventListener('mouseup', handleMouseUp)
      }
    }
  }, [dragging, handleMouseMove, handleMouseUp])

  const startPercent = (startTime / duration) * 100
  const endPercent = (endTime / duration) * 100
  const currentPercent = (currentTime / duration) * 100

  return (
    <div className="space-y-2">
      {/* Time display */}
      <div className="flex justify-between text-sm">
        <div className="flex items-center space-x-2">
          <span className="text-text-muted">开始:</span>
          <span className="text-primary font-mono">{formatTime(startTime)}</span>
        </div>
        <div className="flex items-center space-x-2">
          <span className="text-text-muted">时长:</span>
          <span className="text-text font-mono">{formatTime(endTime - startTime)}</span>
        </div>
        <div className="flex items-center space-x-2">
          <span className="text-text-muted">结束:</span>
          <span className="text-primary font-mono">{formatTime(endTime)}</span>
        </div>
      </div>

      {/* Timeline track */}
      <div
        ref={trackRef}
        className="relative h-12 bg-sidebar rounded-lg cursor-pointer select-none"
      >
        {/* Background track with time markers */}
        <div className="absolute inset-0 flex items-end pb-1 px-2">
          {Array.from({ length: 11 }).map((_, i) => (
            <div
              key={i}
              className="flex-1 text-center"
            >
              <div className="h-2 border-l border-card" />
              <span className="text-[10px] text-text-muted">
                {formatTime((duration / 10) * i).split('.')[0]}
              </span>
            </div>
          ))}
        </div>

        {/* Selected region */}
        <div
          className="absolute top-0 bottom-0 bg-primary/20 border-l-2 border-r-2 border-primary"
          style={{
            left: `${startPercent}%`,
            width: `${endPercent - startPercent}%`,
          }}
        />

        {/* Current time indicator */}
        {onCurrentTimeChange && (
          <div
            className="absolute top-0 bottom-0 w-0.5 bg-white z-20 cursor-ew-resize"
            style={{ left: `${currentPercent}%` }}
            onMouseDown={handleMouseDown('current')}
          >
            <div className="absolute -top-1 left-1/2 -translate-x-1/2 w-3 h-3 bg-white rounded-full shadow" />
          </div>
        )}

        {/* Start handle */}
        <div
          className="absolute top-0 bottom-0 w-4 cursor-ew-resize z-10 group"
          style={{ left: `calc(${startPercent}% - 8px)` }}
          onMouseDown={handleMouseDown('start')}
        >
          <div className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 w-3 h-8 bg-primary rounded group-hover:scale-110 transition-transform" />
        </div>

        {/* End handle */}
        <div
          className="absolute top-0 bottom-0 w-4 cursor-ew-resize z-10 group"
          style={{ left: `calc(${endPercent}% - 8px)` }}
          onMouseDown={handleMouseDown('end')}
        >
          <div className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 w-3 h-8 bg-primary rounded group-hover:scale-110 transition-transform" />
        </div>
      </div>

      {/* Duration info */}
      <div className="text-center text-text-muted text-xs">
        总时长: {formatTime(duration)}
      </div>
    </div>
  )
}
