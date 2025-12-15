import { useState } from 'react'
import { useToastStore } from '@/stores/toastStore'

interface CommandPreviewProps {
  command?: string
  parameters?: Record<string, any>
  className?: string
}

export default function CommandPreview({ command, parameters, className = '' }: CommandPreviewProps) {
  const [expanded, setExpanded] = useState(false)
  const { addToast } = useToastStore()

  if (!command && !parameters) {
    return null
  }

  const handleCopy = () => {
    if (command) {
      navigator.clipboard.writeText(command)
      addToast({
        id: Date.now().toString(),
        type: 'success',
        message: '命令已复制到剪贴板',
        duration: 2000,
      })
    }
  }

  return (
    <div className={`bg-gray-900 rounded-lg overflow-hidden ${className}`}>
      {/* Header */}
      <div className="flex items-center justify-between px-4 py-2 bg-gray-800">
        <button
          onClick={() => setExpanded(!expanded)}
          className="flex items-center gap-2 text-sm font-medium text-gray-300 hover:text-white transition-colors"
        >
          <svg
            className={`w-4 h-4 transition-transform ${expanded ? 'rotate-90' : ''}`}
            fill="none"
            stroke="currentColor"
            viewBox="0 0 24 24"
          >
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
          </svg>
          <span>FFmpeg 命令</span>
        </button>

        {command && (
          <button
            onClick={handleCopy}
            className="flex items-center gap-1 px-2 py-1 text-xs text-gray-400 hover:text-white hover:bg-gray-700 rounded transition-colors"
            title="复制命令"
          >
            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M8 16H6a2 2 0 01-2-2V6a2 2 0 012-2h8a2 2 0 012 2v2m-6 12h8a2 2 0 002-2v-8a2 2 0 00-2-2h-8a2 2 0 00-2 2v8a2 2 0 002 2z"
              />
            </svg>
            <span>复制</span>
          </button>
        )}
      </div>

      {/* Content */}
      {expanded && (
        <div className="p-4 space-y-3">
          {/* Command */}
          {command && (
            <div>
              <div className="text-xs text-gray-500 mb-1">完整命令:</div>
              <pre className="text-xs text-gray-300 font-mono bg-black/30 p-3 rounded overflow-x-auto">
                {command}
              </pre>
            </div>
          )}

          {/* Parameters */}
          {parameters && Object.keys(parameters).length > 0 && (
            <div>
              <div className="text-xs text-gray-500 mb-1">参数详情:</div>
              <div className="bg-black/30 p-3 rounded">
                <table className="w-full text-xs">
                  <tbody>
                    {Object.entries(parameters).map(([key, value]) => (
                      <tr key={key} className="border-b border-gray-800 last:border-0">
                        <td className="py-1 pr-3 text-gray-500 font-mono">{key}:</td>
                        <td className="py-1 text-gray-300 font-mono">
                          {typeof value === 'object' ? JSON.stringify(value) : String(value)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  )
}
