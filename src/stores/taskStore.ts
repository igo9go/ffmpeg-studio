import { create } from 'zustand'

export type TaskType = 'convert' | 'audio' | 'trim' | 'merge' | 'stream'
export type TaskStatus = 'pending' | 'processing' | 'completed' | 'error'

export interface Task {
  id: string
  type: TaskType
  inputFile: string
  outputFile: string
  status: TaskStatus
  progress: number
  error?: string
  createdAt: number
}

interface TaskStore {
  tasks: Task[]
  addTask: (task: Omit<Task, 'id' | 'status' | 'progress' | 'createdAt'>, taskId?: string) => string
  updateTask: (id: string, updates: Partial<Task>) => void
  removeTask: (id: string) => void
  cancelTask: (id: string) => void
  clearCompleted: () => void
}

export const useTaskStore = create<TaskStore>((set) => ({
  tasks: [],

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

  clearCompleted: () => {
    set((state) => ({
      tasks: state.tasks.filter((task) => task.status !== 'completed'),
    }))
  },
}))
