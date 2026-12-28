const { app, BrowserWindow, Menu, ipcMain } = require('electron')
const path = require('node:path')

app.setName('Practicano')
const mac = process.platform === 'darwin'

function openWindow() {
  const window = new BrowserWindow({
    width: 1360,
    height: 900,
    minWidth: 840,
    minHeight: 580,
    backgroundColor: '#f7f8fc',
    ...(mac && {
      titleBarStyle: 'hidden',
      trafficLightPosition: { x: 20, y: 25 },
      fullscreen: true,
    }),
    webPreferences: {
      sandbox: true,
      contextIsolation: true,
      nodeIntegration: false,
      preload: path.join(__dirname, 'preload.cjs'),
    },
  })
  window.webContents.setWindowOpenHandler(() => ({ action: 'deny' }))
  window.webContents.on('will-navigate', (event) => event.preventDefault())
  const syncScreen = () => window.webContents.send('screen-state', window.isFullScreen())
  window.on('enter-full-screen', syncScreen)
  window.on('leave-full-screen', syncScreen)
  window.webContents.on('did-finish-load', syncScreen)
  window.loadFile(path.join(__dirname, '../dist/index.html'))
}

ipcMain.on('toggle-fullscreen', (event) => {
  const window = BrowserWindow.fromWebContents(event.sender)
  if (window) window.setFullScreen(!window.isFullScreen())
})

function zoomItem(label, accelerator, step) {
  return {
    label,
    accelerator,
    click: (_, window) => window?.webContents.send('code-zoom', step),
  }
}

app.whenReady().then(() => {
  if (mac) {
    Menu.setApplicationMenu(
      Menu.buildFromTemplate([
        { role: 'appMenu' },
        { role: 'editMenu' },
        {
          label: 'View',
          submenu: [
            zoomItem('Actual Code Size', 'Command+0', 0),
            zoomItem('Zoom In', 'Command+Plus', 1),
            zoomItem('Zoom Out', 'Command+-', -1),
            { type: 'separator' },
            { role: 'togglefullscreen' },
          ],
        },
        { role: 'windowMenu' },
      ]),
    )
  }
  openWindow()
  app.on('activate', () => {
    if (!BrowserWindow.getAllWindows().length) openWindow()
  })
})
app.on('window-all-closed', () => {
  if (!mac) app.quit()
})
