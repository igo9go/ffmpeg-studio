import { useEffect, useRef, useState } from 'react'

interface Keyframe {
  time: number
  frame: number
  type: 'I' | 'P' | 'B'
  pts: number
}

interface AdvancedTimelineProps {
  duration: number
  currentTime: number
  startTime?: number
  endTime?: number
  keyframes: Keyframe[]
  snapToKeyframes?: boolean
  showFrameNumbers?: boolean
  onCurrentTimeChange: (time: number) => void
  onStartTimeChange?: (time: number) => void
  onEndTimeChange?: (time: number) => void
}

export default function AdvancedTimeline({
  duration,
  currentTime,
  startTime,
  endTime,
  keyframes,
  snapToKeyframes = false,
  showFrameNumbers = false,
  onCurrentTimeChange,
  onStartTimeChange,
  onEndTimeChange,
}: AdvancedTimelineProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const containerRef = useRef<HTMLDivElement>(null)
  const [dragging, setDragging] = useState<'current' | 'start' | 'end' | null>(null)
  const [hovering, setHovering] = useState<'current' | 'start' | 'end' | null>(null)

  // Draw I-frame markers on canvas
  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas) return

    const ctx = canvas.getContext('2d')
    if (!ctx) return

    const rect = canvas.getBoundingClientRect()
    canvas.width = rect.width
    canvas.height = rect.height

    // Clear canvas
    ctx.clearRect(0, 0, canvas.width, canvas.height)

    // Draw I-frame markers
    keyframes.forEach(kf => {
      const x = (kf.time / duration) * canvas.width
      ctx.beginPath()
      ctx.moveTo(x, 0)
      ctx.lineTo(x, canvas.height)
      ctx.strokeStyle = '#3b82f6'
      ctx.lineWidth = 1
      ctx.globalAlpha = 0.5
      ctx.stroke()
      ctx.globalAlpha = 1.0
    })
  }, [keyframes, duration])

  // Find nearest keyframe within threshold
  const findNearestKeyframe = (time: number, threshold = 0.5): number => {
    if (!snapToKeyframes || keyframes.length === 0) return time

    const nearest = keyframes.reduce((prev, curr) => {
      return Math.abs(curr.time - time) < Math.abs(prev.time - time) ? curr : prev
    })

    return Math.abs(nearest.time - time) < threshold ? nearest.time : time
  }

  // Handle mouse events
  const handleMouseDown = (e: React.MouseEvent, handle: 'current' | 'start' | 'end') => {
    e.preventDefault()
    setDragging(handle)
  }

  const handleMouseMove = (e: React.MouseEvent) => {
    if (!containerRef.current) return

    const rect = containerRef.current.getBoundingClientRect()
    const x = e.clientX - rect.left
    const time = Math.max(0, Math.min(duration, (x / rect.width) * duration))
    const snappedTime = findNearestKeyframe(time)

    if (dragging === 'current') {
      onCurrentTimeChange(snappedTime)
    } else if (dragging === 'start' && onStartTimeChange) {
      onStartTimeChange(snappedTime)
    } else if (dragging === 'end' && onEndTimeChange) {
      onEndTimeChange(snappedTime)
    }
  }

  const handleMouseUp = () => {
    setDragging(null)
  }

  // Click on timeline to seek
  const handleTimelineClick = (e: React.MouseEvent) => {
    if (dragging || !containerRef.current) return

    const rect = containerRef.current.getBoundingClientRect()
    const x = e.clientX - rect.left
    const time = Math.max(0, Math.min(duration, (x / rect.width) * duration))
    const snappedTime = findNearestKeyframe(time)
    onCurrentTimeChange(snappedTime)
  }

  // Format time as MM:SS.mmm
  const formatTime = (seconds: number): string => {
    const mins = Math.floor(seconds / 60)
    const secs = Math.floor(seconds % 60)
    const ms = Math.floor((seconds % 1) * 1000)
    return `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}.${ms.toString().padStart(3, '0')}`
  }

  // Calculate handle positions
  const currentPos = (currentTime / duration) * 100
  const startPos = startTime !== undefined ? (startTime / duration) * 100 : null
  const endPos = endTime !== undefined ? (endTime / duration) * 100 : null

  return (
    <div className="space-y-2">
      <div
        ref={containerRef}
        className="relative h-16 bg-gray-800 rounded-lg cursor-pointer select-none"
        onMouseMove={handleMouseMove}
        onMouseUp={handleMouseUp}
        onMouseLeave={handleMouseUp}
        onClick={handleTimelineClick}
      >
        {/* Canvas for I-frame markers */}
        <canvas
          ref={canvasRef}
          className="absolute inset-0 w-full h-full rounded-lg pointer-events-none"
        />

        {/* Selected range highlight */}
        {startPos !== null && endPos !== null && (
          <div
            className="absolute top-0 bottom-0 bg-blue-500/20 pointer-events-none"
            style={{
              left: `${startPos}%`,
              width: `${endPos - startPos}%`,
            }}
          />
        )}

        {/* Start handle */}
        {startPos !== null && onStartTimeChange && (
          <div
            className="absolute top-0 bottom-0 w-1 bg-green-500 cursor-ew-resize group"
            style={{ left: `${startPos}%` }}
            onMouseDown={(e) => handleMouseDown(e, 'start')}
            onMouseEnter={() => setHovering('start')}
            onMouseLeave={() => setHovering(null)}
          >
            <div className="absolute -left-1 top-1/2 -translate-y-1/2 w-3 h-8 bg-green-500 rounded group-hover:bg-green-400 transition-colors" />
            {(hovering === 'start' || dragging === 'start') && (
              <div className="absolute -top-8 left-1/2 -translate-x-1/2 px-2 py-1 bg-black/80 text-white text-xs rounded whitespace-nowrap">
                {formatTime(startTime!)}
              </div>
            )}
          </div>
        )}

        {/* End handle */}
        {endPos !== null && onEndTimeChange && (
          <div
            className="absolute top-0 bottom-0 w-1 bg-red-500 cursor-ew-resize group"
            style={{ left: `${endPos}%` }}
            onMouseDown={(e) => handleMouseDown(e, 'end')}
            onMouseEnter={() => setHovering('end')}
            onMouseLeave={() => setHovering(null)}
          >
            <div className="absolute -left-1 top-1/2 -translate-y-1/2 w-3 h-8 bg-red-500 rounded group-hover:bg-red-400 transition-colors" />
            {(hovering === 'end' || dragging === 'end') && (
              <div className="absolute -top-8 left-1/2 -translate-x-1/2 px-2 py-1 bg-black/80 text-white text-xs rounded whitespace-nowrap">
                {formatTime(endTime!)}
              </div>
            )}
          </div>
        )}

        {/* Current time handle */}
        <div
          className="absolute top-0 bottom-0 w-0.5 bg-white cursor-ew-resize group"
          style={{ left: `${currentPos}%` }}
          onMouseDown={(e) => handleMouseDown(e, 'current')}
          onMouseEnter={() => setHovering('current')}
          onMouseLeave={() => setHovering(null)}
        >
          <div className="absolute -left-1.5 -top-1 w-4 h-4 bg-white rounded-full shadow-lg group-hover:bg-gray-200 transition-colors" />
          {(hovering === 'current' || dragging === 'current') && (
            <div className="absolute -top-8 left-1/2 -translate-x-1/2 px-2 py-1 bg-black/80 text-white text-xs rounded whitespace-nowrap">
              {formatTime(currentTime)}
            </div>
          )}
        </div>
      </div>

      {/* Time labels and info */}
      <div className="flex justify-between items-center text-xs text-gray-400">
        <span>{formatTime(0)}</span>
        <div className="flex items-center gap-4">
          {showFrameNumbers && keyframes.length > 0 && (
            <span>{keyframes.length} I-frames</span>
          )}
          {snapToKeyframes && (
            <span className="text-blue-400">🧲 Snap enabled</span>
          )}
        </div>
        <span>{formatTime(duration)}</span>
      </div>
    </div>
  )
}
