import { BrowserRouter, Routes, Route } from 'react-router-dom'
import Layout from './components/Layout/Layout'
import ToastContainer from './components/ToastContainer'
import Convert from './pages/Convert'
import Audio from './pages/Audio'
import Edit from './pages/Edit'
import Stream from './pages/Stream'
import Watermark from './pages/Watermark'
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
      })
    })

    const unsubscribeError = window.electronAPI.onError(({ taskId, error }) => {
      console.log('Error event:', taskId, error)
      updateTask(taskId, {
        status: 'error',
        error,
      })
    })

    return () => {
      unsubscribeProgress()
      unsubscribeComplete()
      unsubscribeError()
    }
  }, [updateTask])

  return (
    <BrowserRouter>
      <Layout>
        <Routes>
          <Route path="/" element={<Convert />} />
          <Route path="/audio" element={<Audio />} />
          <Route path="/edit" element={<Edit />} />
          <Route path="/watermark" element={<Watermark />} />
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
