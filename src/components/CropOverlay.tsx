import { useState } from 'react'

export type AspectRatio = '16:9' | '4:3' | '1:1' | '9:16' | 'free'

interface CropRect {
  x: number
  y: number
  width: number
  height: number
}

interface CropOverlayProps {
  videoWidth: number
  videoHeight: number
  displayWidth: number
  displayHeight: number
  cropRect: CropRect
  aspectRatio: AspectRatio
  showGrid?: boolean
  onCropChange: (rect: CropRect) => void
}

export default function CropOverlay({
  videoWidth,
  videoHeight,
  displayWidth,
  displayHeight,
  cropRect,
  aspectRatio,
  showGrid = true,
  onCropChange,
}: CropOverlayProps) {
  const [dragging, setDragging] = useState<'move' | 'nw' | 'ne' | 'sw' | 'se' | null>(null)
  const [dragStart, setDragStart] = useState<{ x: number; y: number } | null>(null)
  const [initialRect, setInitialRect] = useState<CropRect | null>(null)

  // Calculate scale factors
  const scaleX = displayWidth / videoWidth
  const scaleY = displayHeight / videoHeight

  // Convert video coordinates to display coordinates
  const toDisplay = (rect: CropRect): CropRect => ({
    x: rect.x * scaleX,
    y: rect.y * scaleY,
    width: rect.width * scaleX,
    height: rect.height * scaleY,
  })

  // Convert display coordinates to video coordinates
  // const toVideo = (rect: CropRect): CropRect => ({
  //   x: Math.round(rect.x / scaleX),
  //   y: Math.round(rect.y / scaleY),
  //   width: Math.round(rect.width / scaleX),
  //   height: Math.round(rect.height / scaleY),
  // })

  // Get aspect ratio value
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

  // Constrain rect to aspect ratio
  const constrainAspectRatio = (rect: CropRect, handle?: string): CropRect => {
    const ratio = getAspectRatioValue()
    if (!ratio) return rect

    let { x, y, width, height } = rect

    if (handle === 'nw' || handle === 'ne' || handle === 'sw' || handle === 'se') {
      // Resizing: maintain aspect ratio
      const currentRatio = width / height
      if (currentRatio > ratio) {
        width = height * ratio
      } else {
        height = width / ratio
      }

      // Adjust position for top handles
      if (handle === 'nw' || handle === 'ne') {
        y = rect.y + rect.height - height
      }
      if (handle === 'nw' || handle === 'sw') {
        x = rect.x + rect.width - width
      }
    }

    return { x, y, width, height }
  }

  // Constrain rect to video bounds
  const constrainToBounds = (rect: CropRect): CropRect => {
    let { x, y, width, height } = rect

    // Ensure minimum size
    width = Math.max(32, width)
    height = Math.max(32, height)

    // Constrain to bounds
    x = Math.max(0, Math.min(x, videoWidth - width))
    y = Math.max(0, Math.min(y, videoHeight - height))
    width = Math.min(width, videoWidth - x)
    height = Math.min(height, videoHeight - y)

    return { x, y, width, height }
  }

  // Handle mouse down
  const handleMouseDown = (e: React.MouseEvent, handle: 'move' | 'nw' | 'ne' | 'sw' | 'se') => {
    e.preventDefault()
    e.stopPropagation()
    setDragging(handle)
    setDragStart({ x: e.clientX, y: e.clientY })
    setInitialRect(cropRect)
  }

  // Handle mouse move
  const handleMouseMove = (e: React.MouseEvent) => {
    if (!dragging || !dragStart || !initialRect) return

    const dx = (e.clientX - dragStart.x) / scaleX
    const dy = (e.clientY - dragStart.y) / scaleY

    let newRect = { ...initialRect }

    if (dragging === 'move') {
      newRect.x = initialRect.x + dx
      newRect.y = initialRect.y + dy
    } else if (dragging === 'nw') {
      newRect.x = initialRect.x + dx
      newRect.y = initialRect.y + dy
      newRect.width = initialRect.width - dx
      newRect.height = initialRect.height - dy
    } else if (dragging === 'ne') {
      newRect.y = initialRect.y + dy
      newRect.width = initialRect.width + dx
      newRect.height = initialRect.height - dy
    } else if (dragging === 'sw') {
      newRect.x = initialRect.x + dx
      newRect.width = initialRect.width - dx
      newRect.height = initialRect.height + dy
    } else if (dragging === 'se') {
      newRect.width = initialRect.width + dx
      newRect.height = initialRect.height + dy
    }

    newRect = constrainAspectRatio(newRect, dragging)
    newRect = constrainToBounds(newRect)
    onCropChange(newRect)
  }

  // Handle mouse up
  const handleMouseUp = () => {
    setDragging(null)
    setDragStart(null)
    setInitialRect(null)
  }

  const displayRect = toDisplay(cropRect)

  return (
    <svg
      className="absolute inset-0 w-full h-full"
      onMouseMove={handleMouseMove}
      onMouseUp={handleMouseUp}
      onMouseLeave={handleMouseUp}
      style={{ touchAction: 'none' }}
    >
      {/* Darkened overlay outside crop area */}
      <defs>
        <mask id="crop-mask">
          <rect width="100%" height="100%" fill="white" />
          <rect
            x={displayRect.x}
            y={displayRect.y}
            width={displayRect.width}
            height={displayRect.height}
            fill="black"
          />
        </mask>
      </defs>
      <rect
        width="100%"
        height="100%"
        fill="black"
        opacity="0.5"
        mask="url(#crop-mask)"
        pointerEvents="none"
      />

      {/* Crop rectangle */}
      <rect
        x={displayRect.x}
        y={displayRect.y}
        width={displayRect.width}
        height={displayRect.height}
        fill="transparent"
        stroke="white"
        strokeWidth="2"
        style={{ cursor: dragging === 'move' ? 'grabbing' : 'grab' }}
        pointerEvents="all"
        onMouseDown={(e) => handleMouseDown(e, 'move')}
      />

      {/* Rule of thirds grid */}
      {showGrid && (
        <g stroke="white" strokeWidth="1" opacity="0.5" pointerEvents="none">
          <line
            x1={displayRect.x + displayRect.width / 3}
            y1={displayRect.y}
            x2={displayRect.x + displayRect.width / 3}
            y2={displayRect.y + displayRect.height}
          />
          <line
            x1={displayRect.x + (displayRect.width * 2) / 3}
            y1={displayRect.y}
            x2={displayRect.x + (displayRect.width * 2) / 3}
            y2={displayRect.y + displayRect.height}
          />
          <line
            x1={displayRect.x}
            y1={displayRect.y + displayRect.height / 3}
            x2={displayRect.x + displayRect.width}
            y2={displayRect.y + displayRect.height / 3}
          />
          <line
            x1={displayRect.x}
            y1={displayRect.y + (displayRect.height * 2) / 3}
            x2={displayRect.x + displayRect.width}
            y2={displayRect.y + (displayRect.height * 2) / 3}
          />
        </g>
      )}

      {/* Corner handles */}
      {['nw', 'ne', 'sw', 'se'].map((handle) => {
        const size = 12
        const x = handle.includes('w') ? displayRect.x : displayRect.x + displayRect.width
        const y = handle.includes('n') ? displayRect.y : displayRect.y + displayRect.height

        // Determine cursor style based on handle position
        const getCursor = () => {
          if (handle === 'nw' || handle === 'se') return 'nwse-resize'
          if (handle === 'ne' || handle === 'sw') return 'nesw-resize'
          return 'nwse-resize'
        }

        return (
          <rect
            key={handle}
            x={x - size / 2}
            y={y - size / 2}
            width={size}
            height={size}
            fill="white"
            stroke="black"
            strokeWidth="2"
            style={{ cursor: getCursor() }}
            pointerEvents="all"
            onMouseDown={(e) => handleMouseDown(e, handle as any)}
          />
        )
      })}

      {/* Dimension display */}
      <text
        x={displayRect.x + displayRect.width / 2}
        y={displayRect.y - 10}
        textAnchor="middle"
        fill="white"
        fontSize="14"
        fontWeight="bold"
        pointerEvents="none"
        style={{ textShadow: '0 0 4px black' }}
      >
        {Math.round(cropRect.width)} × {Math.round(cropRect.height)}
      </text>
    </svg>
  )
}
