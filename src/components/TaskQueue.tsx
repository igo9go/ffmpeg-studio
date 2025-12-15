import { useState } from 'react'
import { useTaskStore, Task } from '../stores/taskStore'
import { X, CheckCircle, AlertCircle, Loader2, ChevronDown, ChevronUp, Terminal, Pause, Play, RotateCcw, Copy, Trash2, XCircle, CheckSquare, Square, Lightbulb } from 'lucide-react'
import ProgressBar from './ProgressBar'
import CommandPreview from './CommandPreview'
import { diagnoseError, getCategoryName, getCategoryIcon } from '../utils/errorDiagnosis'

export default function TaskQueue() {
  const { tasks, removeTask, cancelTask, pauseTask, resumeTask, retryTask, cloneTask } = useTaskStore()
  const [expandedTask, setExpandedTask] = useState<string | null>(null)
  const [showLogs, setShowLogs] = useState<string | null>(null)
  const [selectedTasks, setSelectedTasks] = useState<Set<string>>(new Set())

  if (tasks.length === 0) return null

  // Check if all tasks are selected
  const allSelected = tasks.length > 0 && selectedTasks.size === tasks.length

  // Toggle select all
  const toggleSelectAll = () => {
    if (allSelected) {
      setSelectedTasks(new Set())
    } else {
      setSelectedTasks(new Set(tasks.map(t => t.id)))
    }
  }

  // Toggle individual task selection
  const toggleTaskSelection = (taskId: string) => {
    const newSelected = new Set(selectedTasks)
    if (newSelected.has(taskId)) {
      newSelected.delete(taskId)
    } else {
      newSelected.add(taskId)
    }
    setSelectedTasks(newSelected)
  }

  // Batch operations
  const batchRemove = () => {
    const removableTasks = tasks.filter(t =>
      selectedTasks.has(t.id) && (t.status === 'completed' || t.status === 'error' || t.status === 'paused' || t.status === 'pending')
    )
    removableTasks.forEach(t => removeTask(t.id))
    setSelectedTasks(new Set())
  }

  const batchCancel = () => {
    const cancellableTasks = tasks.filter(t =>
      selectedTasks.has(t.id) && t.status === 'processing'
    )
    cancellableTasks.forEach(t => cancelTask(t.id))
    setSelectedTasks(new Set())
  }

  const batchRetry = () => {
    const retryableTasks = tasks.filter(t =>
      selectedTasks.has(t.id) && t.status === 'error'
    )
    retryableTasks.forEach(t => retryTask(t.id))
    setSelectedTasks(new Set())
  }

  const getStatusIcon = (task: Task) => {
    switch (task.status) {
      case 'completed':
        return <CheckCircle size={16} className="text-green-400" />
      case 'error':
        return <AlertCircle size={16} className="text-red-400" />
      case 'processing':
        return <Loader2 size={16} className="text-primary animate-spin" />
      case 'paused':
        return <Pause size={16} className="text-yellow-400" />
      default:
        return <div className="w-4 h-4 rounded-full bg-text-muted/30" />
    }
  }

  const getFileName = (path: string) => path.split('/').pop() || path

  return (
    <div className="bg-sidebar border-t border-card px-4 py-3">
      <div className="flex items-center justify-between mb-2">
        <div className="flex items-center gap-3">
          {/* Select All Checkbox */}
          <button
            onClick={toggleSelectAll}
            className="p-1 hover:bg-bg-dark rounded transition-colors"
            title={allSelected ? "取消全选" : "全选"}
          >
            {allSelected ? (
              <CheckSquare size={16} className="text-primary" />
            ) : (
              <Square size={16} className="text-text-muted" />
            )}
          </button>

          <h3 className="text-text font-medium text-sm">任务队列</h3>

          {/* Batch Action Buttons (visible when tasks are selected) */}
          {selectedTasks.size > 0 && (
            <div className="flex items-center gap-2">
              <button
                onClick={batchRemove}
                className="flex items-center gap-1 px-2 py-1 text-xs bg-card hover:bg-bg-dark text-text-muted hover:text-red-400 rounded transition-colors"
                title="批量移除"
                disabled={!tasks.some(t => selectedTasks.has(t.id) && (t.status === 'completed' || t.status === 'error' || t.status === 'paused' || t.status === 'pending'))}
              >
                <Trash2 size={12} />
                移除 ({selectedTasks.size})
              </button>
              <button
                onClick={batchCancel}
                className="flex items-center gap-1 px-2 py-1 text-xs bg-card hover:bg-bg-dark text-text-muted hover:text-yellow-400 rounded transition-colors"
                title="批量取消"
                disabled={!tasks.some(t => selectedTasks.has(t.id) && t.status === 'processing')}
              >
                <XCircle size={12} />
                取消
              </button>
              <button
                onClick={batchRetry}
                className="flex items-center gap-1 px-2 py-1 text-xs bg-card hover:bg-bg-dark text-text-muted hover:text-primary rounded transition-colors"
                title="批量重试"
                disabled={!tasks.some(t => selectedTasks.has(t.id) && t.status === 'error')}
              >
                <RotateCcw size={12} />
                重试
              </button>
            </div>
          )}
        </div>

        <span className="text-text-muted text-xs">
          {tasks.filter((t) => t.status === 'processing').length} 进行中 / {tasks.length} 总计
        </span>
      </div>

      <div className="space-y-2 max-h-32 overflow-y-auto">
        {tasks.map((task) => (
          <div
            key={task.id}
            className={`flex items-center gap-3 bg-card rounded-lg px-3 py-2 ${
              selectedTasks.has(task.id) ? 'ring-2 ring-primary' : ''
            }`}
          >
            {/* Checkbox */}
            <button
              onClick={() => toggleTaskSelection(task.id)}
              className="p-1 hover:bg-bg-dark rounded transition-colors flex-shrink-0"
            >
              {selectedTasks.has(task.id) ? (
                <CheckSquare size={14} className="text-primary" />
              ) : (
                <Square size={14} className="text-text-muted" />
              )}
            </button>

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
                  {task.type === 'crop' && '画面裁剪'}
                  {task.type === 'merge' && '合并'}
                  {task.type === 'stream' && '下载'}
                </span>
              </div>

              {task.status === 'processing' && (
                <ProgressBar progress={task.progress} size="sm" showPercentage={false} />
              )}

              {task.status === 'error' && task.error && (
                <div className="mt-2 bg-red-900/20 rounded-lg p-3 space-y-2">
                  {(() => {
                    const diagnosis = diagnoseError(task.error)
                    return (
                      <>
                        <div className="flex items-center gap-2">
                          <span className="text-lg">{getCategoryIcon(diagnosis.category)}</span>
                          <span className="text-red-400 text-xs font-semibold">
                            {getCategoryName(diagnosis.category)}错误
                          </span>
                        </div>
                        <p className="text-red-300 text-xs">{diagnosis.reason}</p>
                        {diagnosis.suggestions.length > 0 && (
                          <div className="space-y-1">
                            <div className="flex items-center gap-1">
                              <Lightbulb size={12} className="text-yellow-400" />
                              <span className="text-yellow-300 text-xs font-medium">解决建议:</span>
                            </div>
                            <ul className="list-disc list-inside space-y-0.5 text-xs text-text-muted pl-4">
                              {diagnosis.suggestions.map((suggestion, idx) => (
                                <li key={idx}>{suggestion}</li>
                              ))}
                            </ul>
                          </div>
                        )}
                      </>
                    )
                  })()}
                </div>
              )}

              {/* Command Preview and Logs */}
              {(task.command || task.logs) && (
                <div className="mt-2 space-y-2">
                  {task.command && expandedTask === task.id && (
                    <CommandPreview command={task.command} parameters={task.parameters} />
                  )}

                  {task.logs && showLogs === task.id && (
                    <div className="bg-black/50 rounded-lg p-3 max-h-48 overflow-y-auto">
                      <div className="flex items-center gap-2 mb-2">
                        <Terminal size={14} className="text-text-muted" />
                        <span className="text-text-muted text-xs">执行日志</span>
                      </div>
                      <pre className="text-xs text-text-muted font-mono whitespace-pre-wrap">
                        {task.logs.stderr.join('\n')}
                      </pre>
                    </div>
                  )}

                  {/* Toggle Buttons */}
                  <div className="flex gap-2">
                    {task.command && (
                      <button
                        onClick={() => setExpandedTask(expandedTask === task.id ? null : task.id)}
                        className="flex items-center gap-1 px-2 py-1 text-xs text-text-muted hover:text-primary rounded transition-colors"
                      >
                        {expandedTask === task.id ? (
                          <>
                            <ChevronUp size={12} />
                            隐藏命令
                          </>
                        ) : (
                          <>
                            <ChevronDown size={12} />
                            查看命令
                          </>
                        )}
                      </button>
                    )}

                    {task.logs && task.logs.stderr.length > 0 && (
                      <button
                        onClick={() => setShowLogs(showLogs === task.id ? null : task.id)}
                        className="flex items-center gap-1 px-2 py-1 text-xs text-text-muted hover:text-primary rounded transition-colors"
                      >
                        {showLogs === task.id ? (
                          <>
                            <ChevronUp size={12} />
                            隐藏日志
                          </>
                        ) : (
                          <>
                            <Terminal size={12} />
                            查看日志
                          </>
                        )}
                      </button>
                    )}
                  </div>
                </div>
              )}
            </div>

            {/* Action Buttons */}
            <div className="flex items-center gap-1">
              {/* Pause Button (when processing) */}
              {task.status === 'processing' && (
                <button
                  onClick={() => pauseTask(task.id)}
                  className="p-1 hover:bg-bg-dark rounded transition-colors"
                  title="暂停"
                >
                  <Pause size={14} className="text-text-muted hover:text-yellow-400" />
                </button>
              )}

              {/* Resume Button (when paused) */}
              {task.status === 'paused' && (
                <button
                  onClick={() => resumeTask(task.id)}
                  className="p-1 hover:bg-bg-dark rounded transition-colors"
                  title="继续"
                >
                  <Play size={14} className="text-text-muted hover:text-primary" />
                </button>
              )}

              {/* Retry Button (when error) */}
              {task.status === 'error' && (
                <button
                  onClick={() => retryTask(task.id)}
                  className="p-1 hover:bg-bg-dark rounded transition-colors"
                  title="重试"
                >
                  <RotateCcw size={14} className="text-text-muted hover:text-primary" />
                </button>
              )}

              {/* Clone Button (for completed/error tasks) */}
              {(task.status === 'completed' || task.status === 'error') && (
                <button
                  onClick={() => cloneTask(task.id)}
                  className="p-1 hover:bg-bg-dark rounded transition-colors"
                  title="克隆"
                >
                  <Copy size={14} className="text-text-muted hover:text-primary" />
                </button>
              )}

              {/* Cancel/Remove Button */}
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
          </div>
        ))}
      </div>
    </div>
  )
}
