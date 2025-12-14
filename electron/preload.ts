import { contextBridge, ipcRenderer } from 'electron'

contextBridge.exposeInMainWorld('electronAPI', {
  // Dialog
  openFile: (options?: any) => ipcRenderer.invoke('dialog:openFile', options),
  saveFile: (options?: any) => ipcRenderer.invoke('dialog:saveFile', options),

  // FFmpeg operations
  getMediaInfo: (filePath: string) => ipcRenderer.invoke('ffmpeg:getInfo', filePath),
  convert: (options: any) => ipcRenderer.invoke('ffmpeg:convert', options),
  extractAudio: (options: any) => ipcRenderer.invoke('ffmpeg:extractAudio', options),
  trim: (options: any) => ipcRenderer.invoke('ffmpeg:trim', options),
  merge: (options: any) => ipcRenderer.invoke('ffmpeg:merge', options),
  downloadStream: (options: any) => ipcRenderer.invoke('ffmpeg:downloadStream', options),
  screenshot: (options: any) => ipcRenderer.invoke('ffmpeg:screenshot', options),
  createGif: (options: any) => ipcRenderer.invoke('ffmpeg:createGif', options),
  addTextWatermark: (options: any) => ipcRenderer.invoke('ffmpeg:addTextWatermark', options),
  addImageWatermark: (options: any) => ipcRenderer.invoke('ffmpeg:addImageWatermark', options),
  cancelTask: (taskId: string) => ipcRenderer.invoke('ffmpeg:cancel', taskId),

  // FFmpeg events - return unsubscribe functions to prevent memory leaks
  onProgress: (callback: (data: { taskId: string; progress: number }) => void) => {
    const handler = (_: any, data: any) => callback(data)
    ipcRenderer.on('ffmpeg:progress', handler)
    return () => ipcRenderer.removeListener('ffmpeg:progress', handler)
  },
  onComplete: (callback: (data: { taskId: string }) => void) => {
    const handler = (_: any, data: any) => callback(data)
    ipcRenderer.on('ffmpeg:complete', handler)
    return () => ipcRenderer.removeListener('ffmpeg:complete', handler)
  },
  onError: (callback: (data: { taskId: string; error: string }) => void) => {
    const handler = (_: any, data: any) => callback(data)
    ipcRenderer.on('ffmpeg:error', handler)
    return () => ipcRenderer.removeListener('ffmpeg:error', handler)
  },

  // Window controls
  minimize: () => ipcRenderer.send('window:minimize'),
  maximize: () => ipcRenderer.send('window:maximize'),
  close: () => ipcRenderer.send('window:close'),
})
