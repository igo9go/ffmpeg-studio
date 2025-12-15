import { useState, useEffect } from 'react'

interface Keyframe {
  time: number
  frame: number
  type: 'I' | 'P' | 'B'
  pts: number
}

export function useKeyframes(videoPath: string | null) {
  const [keyframes, setKeyframes] = useState<Keyframe[]>([])
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    if (!videoPath) {
      setKeyframes([])
      return
    }

    setLoading(true)
    setError(null)

    window.electronAPI.getKeyframes({ input: videoPath })
      .then(result => {
        if (result.success && result.keyframes) {
          setKeyframes(result.keyframes)
        } else {
          setError(result.error || 'Failed to get keyframes')
        }
      })
      .catch(err => setError(err.message))
      .finally(() => setLoading(false))
  }, [videoPath])

  // Find nearest I-frame within threshold
  const snapToKeyframe = (time: number, threshold = 0.5): number => {
    if (keyframes.length === 0) return time

    const nearest = keyframes.reduce((prev, curr) => {
      return Math.abs(curr.time - time) < Math.abs(prev.time - time) ? curr : prev
    })

    return Math.abs(nearest.time - time) < threshold ? nearest.time : time
  }

  return { keyframes, loading, error, snapToKeyframe }
}
