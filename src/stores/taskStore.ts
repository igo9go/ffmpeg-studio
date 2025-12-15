import { create } from 'zustand'
import { useSettingsStore } from './settingsStore'

export type TaskType = 'convert' | 'audio' | 'trim' | 'crop' | 'merge' | 'stream'
export type TaskStatus = 'pending' | 'processing' | 'completed' | 'error' | 'paused'

export interface Task {
  id: string
  type: TaskType
  inputFile: string | string[]  // 支持多输入（如 merge 操作）
  outputFile: string
  status: TaskStatus
  progress: number
  error?: string
  createdAt: number

  // 新增字段：命令透明化和日志
  command?: string                 // 完整 FFmpeg 命令
  parameters?: Record<string, any> // 结构化参数快照
  startTime?: number               // 执行开始时间
  endTime?: number                 // 执行结束时间
  logs?: {                         // 执行日志
    stdout: string[]
    stderr: string[]
  }
}

// Queue item for pending operations
interface QueuedOperation {
  taskId: string
  operation: () => Promise<void>
}

interface TaskStore {
  tasks: Task[]
  maxConcurrent: number
  operationQueue: QueuedOperation[]
  addTask: (task: Omit<Task, 'id' | 'status' | 'progress' | 'createdAt'>, taskId?: string) => string
  updateTask: (id: string, updates: Partial<Task>) => void
  removeTask: (id: string) => void
  cancelTask: (id: string) => void
  pauseTask: (id: string) => void
  resumeTask: (id: string) => void
  retryTask: (id: string) => void
  cloneTask: (id: string) => string
  clearCompleted: () => void
  setMaxConcurrent: (max: number) => void
  // Queue management
  canStartNewTask: () => boolean
  processQueue: () => void
}

export const useTaskStore = create<TaskStore>((set, get) => ({
  tasks: [],
  maxConcurrent: useSettingsStore.getState().settings.maxConcurrentTasks, // Initialize from settings
  operationQueue: [],

  // Check if we can start a new task based on concurrent limit
  canStartNewTask: () => {
    const { tasks, maxConcurrent } = get()
    const processingCount = tasks.filter(t => t.status === 'processing').length
    return processingCount < maxConcurrent
  },

  // Process queued operations when slots become available
  processQueue: () => {
    const { operationQueue, canStartNewTask } = get()

    if (operationQueue.length === 0 || !canStartNewTask()) {
      return
    }

    // Take the first operation from queue
    const [nextOp, ...remainingQueue] = operationQueue

    set({ operationQueue: remainingQueue })

    // Execute the queued operation
    nextOp.operation().catch(error => {
      console.error('Queued operation failed:', error)
      get().updateTask(nextOp.taskId, {
        status: 'error',
        error: error.message || '操作失败',
      })
    })
  },

  addTask: (task, taskId) => {
    const id = taskId || Date.now().toString()
    const newTask: Task = {
      ...task,
      id,
      status: 'pending',
      progress: 0,
      createdAt: Date.now(),
    }

    set((state) => ({
      tasks: [...state.tasks, newTask],
    }))

    return id
  },

  updateTask: (id, updates) => {
    set((state) => ({
      tasks: state.tasks.map((task) =>
        task.id === id ? { ...task, ...updates } : task
      ),
    }))

    // If a task completed or errored, try to process queued operations
    if (updates.status === 'completed' || updates.status === 'error') {
      // Use setTimeout to avoid state update conflicts
      setTimeout(() => {
        get().processQueue()
      }, 100)
    }
  },

  removeTask: (id) => {
    set((state) => ({
      tasks: state.tasks.filter((task) => task.id !== id),
    }))
  },

  cancelTask: (id) => {
    window.electronAPI?.cancelTask(id)
    set((state) => ({
      tasks: state.tasks.map((task) =>
        task.id === id ? { ...task, status: 'error', error: '已取消' } : task
      ),
    }))
  },

  pauseTask: (id) => {
    // TODO: 后端需要实现暂停功能
    // window.electronAPI?.pauseTask(id)
    set((state) => ({
      tasks: state.tasks.map((task) =>
        task.id === id ? { ...task, status: 'paused' } : task
      ),
    }))
  },

  resumeTask: (id) => {
    // TODO: 后端需要实现恢复功能
    // window.electronAPI?.resumeTask(id)
    set((state) => ({
      tasks: state.tasks.map((task) =>
        task.id === id ? { ...task, status: 'processing' } : task
      ),
    }))
  },

  retryTask: (id) => {
    const task = get().tasks.find(t => t.id === id)
    if (!task) return

    // 重新创建任务，保留原始参数
    const newTaskData = {
      type: task.type,
      inputFile: task.inputFile,
      outputFile: task.outputFile,
      parameters: task.parameters,
    }

    // 根据任务类型调用相应的 API
    // 这里需要根据具体的任务类型和参数重新提交
    // 暂时只更新状态为 pending，实际需要重新调用对应的 electronAPI
    set((state) => ({
      tasks: state.tasks.map((t) =>
        t.id === id ? { ...t, status: 'pending', progress: 0, error: undefined } : t
      ),
    }))
  },

  cloneTask: (id) => {
    const task = get().tasks.find(t => t.id === id)
    if (!task) return ''

    const newTask: Task = {
      ...task,
      id: Date.now().toString(),
      status: 'pending',
      progress: 0,
      createdAt: Date.now(),
      command: undefined,
      logs: undefined,
      startTime: undefined,
      endTime: undefined,
      error: undefined,
    }

    set((state) => ({
      tasks: [...state.tasks, newTask],
    }))

    return newTask.id
  },

  clearCompleted: () => {
    set((state) => ({
      tasks: state.tasks.filter((task) => task.status !== 'completed'),
    }))
  },

  setMaxConcurrent: (max) => {
    set({ maxConcurrent: Math.max(1, Math.min(max, 10)) }) // 限制在 1-10 之间
    // After changing limit, try to process queue
    setTimeout(() => {
      get().processQueue()
    }, 100)
  },
}))

// Helper function to execute FFmpeg operations with queue management
// Usage: await executeWithQueue(taskData, async (taskId) => { /* operation */ })
export async function executeWithQueue<T>(
  taskData: Omit<Task, 'id' | 'status' | 'progress' | 'createdAt'>,
  operation: (taskId: string) => Promise<T>
): Promise<T> {
  const store = useTaskStore.getState()

  // Create task with pending status
  const taskId = store.addTask(taskData)

  // If we can start immediately, do so
  if (store.canStartNewTask()) {
    try {
      const result = await operation(taskId)
      return result
    } catch (error) {
      store.updateTask(taskId, {
        status: 'error',
        error: error instanceof Error ? error.message : '操作失败'
      })
      throw error
    }
  } else {
    // Queue the operation by directly mutating the store
    return new Promise((resolve, reject) => {
      const queuedOp = {
        taskId,
        operation: async () => {
          try {
            const result = await operation(taskId)
            resolve(result)
          } catch (error) {
            reject(error)
          }
        }
      }

      // Mutate the queue directly (Zustand allows this for getState())
      useTaskStore.setState((state) => ({
        operationQueue: [...state.operationQueue, queuedOp]
      }))
    })
  }
}

// Sync maxConcurrent with settings changes
useSettingsStore.subscribe(
  (state) => state.settings.maxConcurrentTasks,
  (maxConcurrentTasks) => {
    useTaskStore.getState().setMaxConcurrent(maxConcurrentTasks)
  }
)
