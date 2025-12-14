import { useToastStore, ToastType } from '../stores/toastStore'
import { X, CheckCircle, AlertCircle, AlertTriangle, Info } from 'lucide-react'

const iconMap: Record<ToastType, typeof CheckCircle> = {
  success: CheckCircle,
  error: AlertCircle,
  warning: AlertTriangle,
  info: Info,
}

const colorMap: Record<ToastType, string> = {
  success: 'bg-green-500/10 border-green-500 text-green-400',
  error: 'bg-red-500/10 border-red-500 text-red-400',
  warning: 'bg-yellow-500/10 border-yellow-500 text-yellow-400',
  info: 'bg-blue-500/10 border-blue-500 text-blue-400',
}

const iconColorMap: Record<ToastType, string> = {
  success: 'text-green-400',
  error: 'text-red-400',
  warning: 'text-yellow-400',
  info: 'text-blue-400',
}

export default function ToastContainer() {
  const { toasts, removeToast } = useToastStore()

  if (toasts.length === 0) return null

  return (
    <div className="fixed bottom-4 right-4 z-50 space-y-2 max-w-sm">
      {toasts.map((toast) => {
        const Icon = iconMap[toast.type]
        return (
          <div
            key={toast.id}
            className={`
              flex items-start space-x-3 p-4 rounded-xl border
              backdrop-blur-sm shadow-lg
              animate-slide-in
              ${colorMap[toast.type]}
            `}
          >
            <Icon size={20} className={`flex-shrink-0 mt-0.5 ${iconColorMap[toast.type]}`} />

            <div className="flex-1 min-w-0">
              <p className="font-medium text-text">{toast.title}</p>
              {toast.message && (
                <p className="text-sm text-text-muted mt-1">{toast.message}</p>
              )}
            </div>

            <button
              onClick={() => removeToast(toast.id)}
              className="flex-shrink-0 p-1 hover:bg-white/10 rounded transition-colors"
            >
              <X size={16} className="text-text-muted" />
            </button>
          </div>
        )
      })}
    </div>
  )
}
