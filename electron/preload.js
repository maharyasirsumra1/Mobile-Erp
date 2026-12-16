// Electron Preload Script
// Provides a safe bridge between the renderer (Next.js) and main process

const { contextBridge, ipcRenderer } = require('electron')

contextBridge.exposeInMainWorld('electronAPI', {
  // Receive menu actions from Electron's application menu
  onMenuAction: (callback) => {
    ipcRenderer.on('menu-action', (_event, action) => callback(action))
  },
  // Send actions back to main process
  sendAction: (action) => ipcRenderer.send('renderer-action', action),
  // Native print / save-as-PDF (window.print showed a blank preview)
  printDocument: (opts) => ipcRenderer.invoke('print-document', opts),
  // App info
  isElectron: true,
  platform: process.platform,
  versions: {
    electron: process.versions.electron,
    chrome: process.versions.chrome,
    node: process.versions.node,
  },
})
