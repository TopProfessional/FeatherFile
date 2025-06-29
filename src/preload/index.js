import { contextBridge, ipcRenderer } from 'electron'
import { electronAPI } from '@electron-toolkit/preload'
import path from 'path'
import { webUtils } from 'electron'

const api = {}

if (process.contextIsolated) {
  try {
    contextBridge.exposeInMainWorld('electron', electronAPI)
    contextBridge.exposeInMainWorld('api', api)

    contextBridge.exposeInMainWorld('electronAPI', {
      selectFiles: () => ipcRenderer.invoke('select-files'),
      selectDirectory: () => ipcRenderer.invoke('select-directory'),
      renameAndSave: (filePath, newName, downloadPath, dimensions) =>
        ipcRenderer.send('rename-and-save', filePath, newName, downloadPath, dimensions),
      onRenameReply: (callback) => ipcRenderer.on('rename-and-save-reply', callback),
      resizeAndSave: (filePath, downloadPath, dimensions) =>
        ipcRenderer.send('resize-and-save', filePath, downloadPath, dimensions),
      onResizeReply: (callback) => ipcRenderer.on('resize-and-save-reply', callback),
      getDownloadPath: () => ipcRenderer.invoke('get-download-path')
    });

    contextBridge.exposeInMainWorld('path', {
      basename: (name) => path.basename(name),
      extname: (name) => path.extname(name),
    });

    contextBridge.exposeInMainWorld('getPathFromFile', {
      showFilePath: (file) => webUtils.getPathForFile(file)
    });

  } catch (error) {
    console.error(error)
  }
} else {
  window.electron = electronAPI
  window.api = api
}