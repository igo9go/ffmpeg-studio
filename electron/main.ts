import { app, BrowserWindow, ipcMain, dialog, protocol } from 'electron'
import path from 'path'
import fs from 'fs'
import { FFmpegWrapper } from './ffmpeg/wrapper'

const isDev = process.env.NODE_ENV !== 'production'
let mainWindow: BrowserWindow | null = null
const ffmpeg = new FFmpegWrapper()

// Register custom protocol as privileged before app is ready
protocol.registerSchemesAsPrivileged([
  {
    scheme: 'media',
    privileges: {
      bypassCSP: true,
      supportFetchAPI: true,
      standard: true,
      secure: true,
    }
  }
])

function createWindow() {
  mainWindow = new BrowserWindow({
    width: 1200,
    height: 800,
    minWidth: 900,
    minHeight: 600,
    frame: false,
    titleBarStyle: 'hiddenInset',
    backgroundColor: '#1a1a2e',
    webPreferences: {
      preload: path.join(__dirname, 'preload.cjs'),
      nodeIntegration: false,
      contextIsolation: true,
    },
  })

  if (isDev) {
    mainWindow.loadURL('http://localhost:5173')
    mainWindow.webContents.openDevTools()
  } else {
    mainWindow.loadFile(path.join(__dirname, '../dist/index.html'))
  }

  mainWindow.on('closed', () => {
    mainWindow = null
  })
}

// Register custom protocol and create window when app is ready
app.whenReady().then(() => {
  // Register custom protocol for loading local media files
  protocol.registerFileProtocol('media', (request, callback) => {
    const url = request.url.replace('media://', '')
    try {
      return callback(decodeURIComponent(url))
    } catch (error) {
      console.error('Failed to load media file:', error)
    }
  })

  createWindow()
})

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') {
    app.quit()
  }
})

app.on('activate', () => {
  if (mainWindow === null) {
    createWindow()
  }
})

// IPC Handlers
ipcMain.handle('dialog:openFile', async (_, options) => {
  const result = await dialog.showOpenDialog(mainWindow!, {
    properties: ['openFile', 'multiSelections'],
    filters: options?.filters || [
      { name: 'Media Files', extensions: ['mp4', 'mkv', 'avi', 'mov', 'webm', 'mp3', 'wav', 'aac', 'flac'] },
      { name: 'All Files', extensions: ['*'] },
    ],
  })
  return result.filePaths
})

ipcMain.handle('dialog:saveFile', async (_, options) => {
  const result = await dialog.showSaveDialog(mainWindow!, {
    filters: options?.filters || [
      { name: 'Video Files', extensions: ['mp4', 'mkv', 'avi', 'mov', 'webm'] },
    ],
    defaultPath: options?.defaultPath,
  })
  return result.filePath
})

ipcMain.handle('ffmpeg:getInfo', async (_, filePath: string) => {
  return ffmpeg.getMediaInfo(filePath)
})

ipcMain.handle('ffmpeg:convert', async (event, options) => {
  const taskId = Date.now().toString()

  ffmpeg.convert(options, (progress) => {
    mainWindow?.webContents.send('ffmpeg:progress', { taskId, progress })
  }, taskId)
  .then(() => {
    mainWindow?.webContents.send('ffmpeg:complete', { taskId })
  })
  .catch((error) => {
    mainWindow?.webContents.send('ffmpeg:error', { taskId, error: error.message })
  })

  return taskId
})

ipcMain.handle('ffmpeg:extractAudio', async (event, options) => {
  const taskId = Date.now().toString()

  ffmpeg.extractAudio(options, (progress) => {
    mainWindow?.webContents.send('ffmpeg:progress', { taskId, progress })
  }, taskId)
  .then(() => {
    mainWindow?.webContents.send('ffmpeg:complete', { taskId })
  })
  .catch((error) => {
    mainWindow?.webContents.send('ffmpeg:error', { taskId, error: error.message })
  })

  return taskId
})

ipcMain.handle('ffmpeg:trim', async (event, options) => {
  const taskId = Date.now().toString()

  ffmpeg.trim(options, (progress) => {
    mainWindow?.webContents.send('ffmpeg:progress', { taskId, progress })
  }, taskId)
  .then(() => {
    mainWindow?.webContents.send('ffmpeg:complete', { taskId })
  })
  .catch((error) => {
    mainWindow?.webContents.send('ffmpeg:error', { taskId, error: error.message })
  })

  return taskId
})

ipcMain.handle('ffmpeg:merge', async (event, options) => {
  const taskId = Date.now().toString()

  ffmpeg.merge(options, (progress) => {
    mainWindow?.webContents.send('ffmpeg:progress', { taskId, progress })
  }, taskId)
  .then(() => {
    mainWindow?.webContents.send('ffmpeg:complete', { taskId })
  })
  .catch((error) => {
    mainWindow?.webContents.send('ffmpeg:error', { taskId, error: error.message })
  })

  return taskId
})

ipcMain.handle('ffmpeg:downloadStream', async (event, options) => {
  const taskId = Date.now().toString()

  ffmpeg.downloadStream(options, (progress) => {
    mainWindow?.webContents.send('ffmpeg:progress', { taskId, progress })
  }, taskId)
  .then(() => {
    mainWindow?.webContents.send('ffmpeg:complete', { taskId })
  })
  .catch((error) => {
    mainWindow?.webContents.send('ffmpeg:error', { taskId, error: error.message })
  })

  return taskId
})

ipcMain.handle('ffmpeg:screenshot', async (_, options) => {
  try {
    await ffmpeg.screenshot(options)
    return { success: true }
  } catch (error: any) {
    return { success: false, error: error.message }
  }
})

ipcMain.handle('ffmpeg:createGif', async (event, options) => {
  const taskId = Date.now().toString()

  ffmpeg.createGif(options, (progress) => {
    mainWindow?.webContents.send('ffmpeg:progress', { taskId, progress })
  }, taskId)
  .then(() => {
    mainWindow?.webContents.send('ffmpeg:complete', { taskId })
  })
  .catch((error) => {
    mainWindow?.webContents.send('ffmpeg:error', { taskId, error: error.message })
  })

  return taskId
})

ipcMain.handle('ffmpeg:addTextWatermark', async (event, options) => {
  const taskId = Date.now().toString()

  ffmpeg.addTextWatermark(options, (progress) => {
    mainWindow?.webContents.send('ffmpeg:progress', { taskId, progress })
  }, taskId)
  .then(() => {
    mainWindow?.webContents.send('ffmpeg:complete', { taskId })
  })
  .catch((error) => {
    mainWindow?.webContents.send('ffmpeg:error', { taskId, error: error.message })
  })

  return taskId
})

ipcMain.handle('ffmpeg:addImageWatermark', async (event, options) => {
  const taskId = Date.now().toString()

  ffmpeg.addImageWatermark(options, (progress) => {
    mainWindow?.webContents.send('ffmpeg:progress', { taskId, progress })
  }, taskId)
  .then(() => {
    mainWindow?.webContents.send('ffmpeg:complete', { taskId })
  })
  .catch((error) => {
    mainWindow?.webContents.send('ffmpeg:error', { taskId, error: error.message })
  })

  return taskId
})

ipcMain.handle('ffmpeg:cancel', async (_, taskId: string) => {
  ffmpeg.cancel(taskId)
})

// Window controls
ipcMain.on('window:minimize', () => mainWindow?.minimize())
ipcMain.on('window:maximize', () => {
  if (mainWindow?.isMaximized()) {
    mainWindow.unmaximize()
  } else {
    mainWindow?.maximize()
  }
})
ipcMain.on('window:close', () => mainWindow?.close())
