import { useTaskStore, Task } from '../stores/taskStore'
import { X, CheckCircle, AlertCircle, Loader2 } from 'lucide-react'
import ProgressBar from './ProgressBar'

export default function TaskQueue() {
  const { tasks, removeTask, cancelTask } = useTaskStore()

  if (tasks.length === 0) return null

  const getStatusIcon = (task: Task) => {
    switch (task.status) {
      case 'completed':
        return <CheckCircle size={16} className="text-green-400" />
      case 'error':
        return <AlertCircle size={16} className="text-red-400" />
      case 'processing':
        return <Loader2 size={16} className="text-primary animate-spin" />
      default:
        return <div className="w-4 h-4 rounded-full bg-text-muted/30" />
    }
  }

  const getFileName = (path: string) => path.split('/').pop() || path

  return (
    <div className="bg-sidebar border-t border-card px-4 py-3">
      <div className="flex items-center justify-between mb-2">
        <h3 className="text-text font-medium text-sm">任务队列</h3>
        <span className="text-text-muted text-xs">
          {tasks.filter((t) => t.status === 'processing').length} 进行中 / {tasks.length} 总计
        </span>
      </div>

      <div className="space-y-2 max-h-32 overflow-y-auto">
        {tasks.map((task) => (
          <div
            key={task.id}
            className="flex items-center gap-3 bg-card rounded-lg px-3 py-2"
          >
            {getStatusIcon(task)}

            <div className="flex-1 min-w-0">
              <div className="flex items-center justify-between mb-1">
                <span className="text-text text-sm truncate">
                  {getFileName(task.inputFile)}
                </span>
                <span className="text-text-muted text-xs ml-2">
                  {task.type === 'convert' && '转换'}
                  {task.type === 'audio' && '音频'}
                  {task.type === 'trim' && '裁剪'}
                  {task.type === 'merge' && '合并'}
                  {task.type === 'stream' && '下载'}
                </span>
              </div>

              {task.status === 'processing' && (
                <ProgressBar progress={task.progress} size="sm" showPercentage={false} />
              )}

              {task.status === 'error' && (
                <p className="text-red-400 text-xs truncate">{task.error}</p>
              )}
            </div>

            <button
              onClick={() => {
                if (task.status === 'processing') {
                  cancelTask(task.id)
                } else {
                  removeTask(task.id)
                }
              }}
              className="p-1 hover:bg-bg-dark rounded transition-colors"
              title={task.status === 'processing' ? '取消' : '移除'}
            >
              <X size={14} className="text-text-muted hover:text-red-400" />
            </button>
          </div>
        ))}
      </div>
    </div>
  )
}
