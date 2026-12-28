const { contextBridge, ipcRenderer } = require('electron')

function subscribe(channel, callback) {
  const listener = (_, value) => callback(value)
  ipcRenderer.on(channel, listener)
  return () => ipcRenderer.removeListener(channel, listener)
}

contextBridge.exposeInMainWorld('desktop', {
  mac: process.platform === 'darwin',
  toggleFullscreen: () => ipcRenderer.send('toggle-fullscreen'),
  onFullscreen: (callback) => subscribe('screen-state', callback),
  onZoom: (callback) => subscribe('code-zoom', callback),
})
