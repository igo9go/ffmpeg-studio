import { BrowserRouter, Routes, Route } from 'react-router-dom'
import Layout from './components/Layout/Layout'
import ToastContainer from './components/ToastContainer'
import Convert from './pages/Convert'
import Audio from './pages/Audio'
import Edit from './pages/Edit'
import Stream from './pages/Stream'
import Watermark from './pages/Watermark'
import Subtitle from './pages/Subtitle'
import Tools from './pages/Tools'
import Settings from './pages/Settings'
import { useEffect } from 'react'
import { useSettingsStore } from './stores/settingsStore'
import { useTaskStore } from './stores/taskStore'

function App() {
  const { settings } = useSettingsStore()
  const { updateTask } = useTaskStore()

  // Apply theme
  useEffect(() => {
    document.documentElement.classList.toggle('light-theme', settings.theme === 'light')
  }, [settings.theme])

  // Setup IPC listeners
  useEffect(() => {
    if (!window.electronAPI) return

    const unsubscribeProgress = window.electronAPI.onProgress(({ taskId, progress }) => {
      console.log('Progress event:', taskId, progress)
      updateTask(taskId, {
        status: 'processing',
        progress,
      })
    })

    const unsubscribeComplete = window.electronAPI.onComplete(({ taskId }) => {
      console.log('Complete event:', taskId)
      updateTask(taskId, {
        status: 'completed',
        progress: 100,
        endTime: Date.now(),
      })
    })

    const unsubscribeError = window.electronAPI.onError(({ taskId, error }) => {
      console.log('Error event:', taskId, error)
      updateTask(taskId, {
        status: 'error',
        error,
        endTime: Date.now(),
      })
    })

    // New: Command capture listener
    const unsubscribeCommand = window.electronAPI.onCommand?.(({ taskId, command }) => {
      console.log('Command event:', taskId, command)
      updateTask(taskId, {
        command,
        startTime: Date.now(),
      })
    })

    // New: Log capture listener
    const unsubscribeLog = window.electronAPI.onLog?.(({ taskId, type, line }) => {
      // Get current tasks from store to avoid stale closure
      const currentTasks = useTaskStore.getState().tasks
      const task = currentTasks.find(t => t.id === taskId)
      if (task) {
        const logs = task.logs || { stdout: [], stderr: [] }
        if (type === 'stderr') {
          logs.stderr.push(line)
        } else {
          logs.stdout.push(line)
        }
        updateTask(taskId, { logs })
      }
    })

    return () => {
      unsubscribeProgress()
      unsubscribeComplete()
      unsubscribeError()
      unsubscribeCommand?.()
      unsubscribeLog?.()
    }
  }, [updateTask])  // Removed 'tasks' to prevent re-registration on every task update

  return (
    <BrowserRouter>
      <Layout>
        <Routes>
          <Route path="/" element={<Convert />} />
          <Route path="/audio" element={<Audio />} />
          <Route path="/edit" element={<Edit />} />
          <Route path="/watermark" element={<Watermark />} />
          <Route path="/subtitle" element={<Subtitle />} />
          <Route path="/tools" element={<Tools />} />
          <Route path="/stream" element={<Stream />} />
          <Route path="/settings" element={<Settings />} />
        </Routes>
      </Layout>
      <ToastContainer />
    </BrowserRouter>
  )
}

export default App
