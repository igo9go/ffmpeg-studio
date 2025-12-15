import { NavLink } from 'react-router-dom'
import { Video, Music, Scissors, Download, Stamp, FileText, Wrench, Settings } from 'lucide-react'
import { useTranslation } from '../../hooks/useTranslation'

export default function Sidebar() {
  const t = useTranslation()
  
  const navItems = [
    { path: '/', icon: Video, label: t.nav.convert },
    { path: '/audio', icon: Music, label: t.nav.audio },
    { path: '/edit', icon: Scissors, label: t.nav.edit },
    { path: '/watermark', icon: Stamp, label: t.nav.watermark },
    { path: '/subtitle', icon: FileText, label: t.nav.subtitle },
    { path: '/tools', icon: Wrench, label: t.nav.tools },
    { path: '/stream', icon: Download, label: t.nav.stream },
  ]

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
        <span className="text-[10px] mt-1 font-medium">{t.nav.settings}</span>
      </NavLink>
    </aside>
  )
}
