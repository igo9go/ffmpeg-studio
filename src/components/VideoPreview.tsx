import { useRef, useState, useEffect } from 'react'
import { Play, Pause, Volume2, VolumeX, Maximize } from 'lucide-react'

interface VideoPreviewProps {
  src: string
  onTimeUpdate?: (currentTime: number) => void
  onDurationChange?: (duration: number) => void
  startTime?: number
  endTime?: number
}

export default function VideoPreview({
  src,
  onTimeUpdate,
  onDurationChange,
  startTime = 0,
  endTime,
}: VideoPreviewProps) {
  const videoRef = useRef<HTMLVideoElement>(null)
  const [isPlaying, setIsPlaying] = useState(false)
  const [currentTime, setCurrentTime] = useState(0)
  const [duration, setDuration] = useState(0)
  const [isMuted, setIsMuted] = useState(false)
  const [volume, setVolume] = useState(1)

  useEffect(() => {
    const video = videoRef.current
    if (!video) return

    const handleLoadedMetadata = () => {
      setDuration(video.duration)
      onDurationChange?.(video.duration)
    }

    const handleTimeUpdate = () => {
      setCurrentTime(video.currentTime)
      onTimeUpdate?.(video.currentTime)

      // Auto pause at end time
      if (endTime && video.currentTime >= endTime) {
        video.pause()
        setIsPlaying(false)
      }
    }

    video.addEventListener('loadedmetadata', handleLoadedMetadata)
    video.addEventListener('timeupdate', handleTimeUpdate)

    return () => {
      video.removeEventListener('loadedmetadata', handleLoadedMetadata)
      video.removeEventListener('timeupdate', handleTimeUpdate)
    }
  }, [endTime, onDurationChange, onTimeUpdate])

  useEffect(() => {
    if (videoRef.current && startTime !== undefined) {
      videoRef.current.currentTime = startTime
    }
  }, [startTime])

  const togglePlay = () => {
    const video = videoRef.current
    if (!video) return

    if (isPlaying) {
      video.pause()
    } else {
      if (startTime !== undefined) {
        video.currentTime = startTime
      }
      video.play()
    }
    setIsPlaying(!isPlaying)
  }

  const toggleMute = () => {
    const video = videoRef.current
    if (!video) return
    video.muted = !isMuted
    setIsMuted(!isMuted)
  }

  const handleVolumeChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const newVolume = parseFloat(e.target.value)
    setVolume(newVolume)
    if (videoRef.current) {
      videoRef.current.volume = newVolume
    }
  }

  const handleSeek = (e: React.ChangeEvent<HTMLInputElement>) => {
    const time = parseFloat(e.target.value)
    if (videoRef.current) {
      videoRef.current.currentTime = time
    }
  }

  const handleFullscreen = () => {
    videoRef.current?.requestFullscreen()
  }

  const formatTime = (seconds: number): string => {
    const h = Math.floor(seconds / 3600)
    const m = Math.floor((seconds % 3600) / 60)
    const s = Math.floor(seconds % 60)
    if (h > 0) {
      return `${h}:${m.toString().padStart(2, '0')}:${s.toString().padStart(2, '0')}`
    }
    return `${m}:${s.toString().padStart(2, '0')}`
  }

  const trimStart = duration > 0 ? (startTime / duration) * 100 : 0
  const trimEnd = duration > 0 && endTime ? (endTime / duration) * 100 : 100

  return (
    <div className="bg-black rounded-xl overflow-hidden">
      <div className="relative aspect-video">
        <video
          ref={videoRef}
          src={`media://${src}`}
          className="w-full h-full object-contain"
          onClick={togglePlay}
        />

        {/* Play overlay */}
        {!isPlaying && (
          <div
            className="absolute inset-0 flex items-center justify-center bg-black/30 cursor-pointer"
            onClick={togglePlay}
          >
            <div className="w-16 h-16 bg-primary/80 rounded-full flex items-center justify-center">
              <Play size={32} className="text-white ml-1" />
            </div>
          </div>
        )}
      </div>

      {/* Controls */}
      <div className="bg-sidebar p-3 space-y-2">
        {/* Timeline with trim markers */}
        <div className="relative">
          {/* Trim region indicator */}
          <div
            className="absolute h-1 bg-primary/30 rounded top-1/2 -translate-y-1/2"
            style={{
              left: `${trimStart}%`,
              width: `${trimEnd - trimStart}%`
            }}
          />

          <input
            type="range"
            min="0"
            max={duration}
            step="0.1"
            value={currentTime}
            onChange={handleSeek}
            className="w-full relative z-10"
          />
        </div>

        <div className="flex items-center justify-between">
          <div className="flex items-center space-x-3">
            <button
              onClick={togglePlay}
              className="p-2 hover:bg-card rounded-lg transition-colors"
            >
              {isPlaying ? (
                <Pause size={20} className="text-text" />
              ) : (
                <Play size={20} className="text-text" />
              )}
            </button>

            <div className="flex items-center space-x-2">
              <button
                onClick={toggleMute}
                className="p-2 hover:bg-card rounded-lg transition-colors"
              >
                {isMuted ? (
                  <VolumeX size={18} className="text-text-muted" />
                ) : (
                  <Volume2 size={18} className="text-text" />
                )}
              </button>
              <input
                type="range"
                min="0"
                max="1"
                step="0.1"
                value={volume}
                onChange={handleVolumeChange}
                className="w-20"
              />
            </div>
          </div>

          <div className="flex items-center space-x-3">
            <span className="text-text-muted text-sm">
              {formatTime(currentTime)} / {formatTime(duration)}
            </span>

            <button
              onClick={handleFullscreen}
              className="p-2 hover:bg-card rounded-lg transition-colors"
            >
              <Maximize size={18} className="text-text-muted" />
            </button>
          </div>
        </div>
      </div>
    </div>
  )
}
