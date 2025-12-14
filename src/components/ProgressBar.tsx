interface ProgressBarProps {
  progress: number
  showPercentage?: boolean
  size?: 'sm' | 'md' | 'lg'
  className?: string
}

export default function ProgressBar({
  progress,
  showPercentage = true,
  size = 'md',
  className = '',
}: ProgressBarProps) {
  const heights = {
    sm: 'h-1',
    md: 'h-2',
    lg: 'h-3',
  }

  const clampedProgress = Math.min(100, Math.max(0, progress))

  return (
    <div className={`flex items-center gap-3 ${className}`}>
      <div className={`flex-1 bg-sidebar rounded-full overflow-hidden ${heights[size]}`}>
        <div
          className="h-full bg-gradient-to-r from-primary to-primary-hover transition-all duration-300 ease-out"
          style={{ width: `${clampedProgress}%` }}
        />
      </div>
      {showPercentage && (
        <span className="text-text-muted text-sm font-medium min-w-[3rem] text-right">
          {clampedProgress.toFixed(0)}%
        </span>
      )}
    </div>
  )
}
