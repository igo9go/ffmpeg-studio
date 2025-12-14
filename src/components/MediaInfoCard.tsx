import { MediaInfo } from '../types/electron.d'
import { Film, Music, Clock, Gauge, Monitor, Zap } from 'lucide-react'

interface MediaInfoCardProps {
  info: MediaInfo
  fileName?: string
}

export default function MediaInfoCard({ info, fileName }: MediaInfoCardProps) {
  const formatDuration = (seconds: number): string => {
    const h = Math.floor(seconds / 3600)
    const m = Math.floor((seconds % 3600) / 60)
    const s = Math.floor(seconds % 60)
    if (h > 0) {
      return `${h}时 ${m}分 ${s}秒`
    }
    return `${m}分 ${s}秒`
  }

  const formatBitrate = (bitrate?: number): string => {
    if (!bitrate) return '-'
    if (bitrate > 1000000) {
      return `${(bitrate / 1000000).toFixed(1)} Mbps`
    }
    return `${(bitrate / 1000).toFixed(0)} Kbps`
  }

  const infoItems = [
    {
      icon: Clock,
      label: '时长',
      value: formatDuration(info.duration),
    },
    {
      icon: Monitor,
      label: '分辨率',
      value: info.width && info.height ? `${info.width} × ${info.height}` : '-',
    },
    {
      icon: Film,
      label: '视频编码',
      value: info.codec?.toUpperCase() || '-',
    },
    {
      icon: Music,
      label: '音频编码',
      value: info.audioCodec?.toUpperCase() || '-',
    },
    {
      icon: Gauge,
      label: '码率',
      value: formatBitrate(info.bitrate),
    },
    {
      icon: Zap,
      label: '帧率',
      value: info.fps ? `${info.fps.toFixed(2)} fps` : '-',
    },
  ]

  return (
    <div className="bg-card rounded-xl p-4">
      {fileName && (
        <div className="mb-3 pb-3 border-b border-sidebar">
          <h4 className="text-text font-medium truncate" title={fileName}>
            {fileName}
          </h4>
        </div>
      )}

      <div className="grid grid-cols-2 md:grid-cols-3 gap-3">
        {infoItems.map(({ icon: Icon, label, value }) => (
          <div key={label} className="flex items-center space-x-2">
            <div className="w-8 h-8 bg-sidebar rounded-lg flex items-center justify-center">
              <Icon size={16} className="text-primary" />
            </div>
            <div>
              <p className="text-text-muted text-xs">{label}</p>
              <p className="text-text text-sm font-medium">{value}</p>
            </div>
          </div>
        ))}
      </div>
    </div>
  )
}
