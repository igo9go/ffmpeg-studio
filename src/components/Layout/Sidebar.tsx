import { NavLink } from 'react-router-dom'
import { Video, Music, Scissors, Download, Stamp, FileText, Wrench, Settings } from 'lucide-react'

const navItems = [
  { path: '/', icon: Video, label: '视频转换' },
  { path: '/audio', icon: Music, label: '音频处理' },
  { path: '/edit', icon: Scissors, label: '视频剪辑' },
  { path: '/watermark', icon: Stamp, label: '添加水印' },
  { path: '/subtitle', icon: FileText, label: '字幕处理' },
  { path: '/tools', icon: Wrench, label: '工具箱' },
  { path: '/stream', icon: Download, label: '流媒体' },
]

export default function Sidebar() {
  return (
    <aside className="w-20 bg-sidebar flex flex-col items-center py-4 space-y-1">
      {navItems.map(({ path, icon: Icon, label }) => (
        <NavLink
          key={path}
          to={path}
          className={({ isActive }) =>
            `flex flex-col items-center justify-center w-16 h-14 rounded-xl transition-all duration-200 group ${
              isActive
                ? 'bg-primary text-white'
                : 'text-text-muted hover:bg-card hover:text-text'
            }`
          }
        >
          <Icon size={22} />
          <span className="text-[10px] mt-1 font-medium">{label}</span>
        </NavLink>
      ))}

      {/* Spacer */}
      <div className="flex-1" />

      {/* Settings at bottom */}
      <NavLink
        to="/settings"
        className={({ isActive }) =>
          `flex flex-col items-center justify-center w-16 h-14 rounded-xl transition-all duration-200 ${
            isActive
              ? 'bg-primary text-white'
              : 'text-text-muted hover:bg-card hover:text-text'
          }`
        }
      >
        <Settings size={22} />
        <span className="text-[10px] mt-1 font-medium">设置</span>
      </NavLink>
    </aside>
  )
}
