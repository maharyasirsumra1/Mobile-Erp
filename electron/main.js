const { app, BrowserWindow, Menu, shell, dialog, ipcMain, session } = require('electron')
const path = require('path')
const { spawn } = require('child_process')
const net = require('net')

let mainWindow = null
let nextProcess = null
const isDev = process.env.NODE_ENV !== 'production' && !app.isPackaged
const PORT = 3000
// Next is bound to IPv4 below; using "localhost" can resolve to ::1 first
// on Windows and make the readiness check fail while Next is already ready.
const URL = `http://127.0.0.1:${PORT}`

let serverIsReady = false
let serverReportedReady = false
let processExitedPrematurely = false
let serverLogs = ''
let userDbPath = ''
let activeServerPath = ''

// A desktop installation is commonly shared by staff. Do not carry a signed-in
// browser session from one launch to the next; the user must identify
// themselves whenever the app opens. This applies to both the installed app
// and Electron development runs, and only removes the auth cookie.
// It never removes the local database or application settings.
async function clearLaunchSession() {
  try {
    await Promise.all([
      session.defaultSession.cookies.remove(URL, 'mserp_session'),
      session.defaultSession.cookies.remove(URL, 'mserp_idtoken'),
      session.defaultSession.cookies.remove(URL, 'mserp_refresh'),
      // Remove the cookie used by installers from before we moved to IPv4.
      session.defaultSession.cookies.remove(`http://localhost:${PORT}`, 'mserp_session'),
    ])
  } catch (err) {
    console.warn('[electron] Could not clear the previous sign-in session:', err)
  }
}

function getDatabasePath() {
  const userDataPath = app.getPath('userData')
  const dbDir = path.join(userDataPath, 'db')
  if (!require('fs').existsSync(dbDir)) {
    require('fs').mkdirSync(dbDir, { recursive: true })
  }
  const destDb = path.join(dbDir, 'custom.db')

  if (!require('fs').existsSync(destDb)) {
    const templateDb = isDev
      ? path.join(__dirname, '..', 'prisma', 'db', 'custom.db')
      : path.join(process.resourcesPath, 'db', 'custom.db')

    if (require('fs').existsSync(templateDb)) {
      try {
        require('fs').copyFileSync(templateDb, destDb)
        console.log('[electron] Copied template DB from', templateDb, 'to', destDb)
      } catch (err) {
        console.error('[electron] Failed to copy template DB:', err)
      }
    } else {
      console.warn('[electron] Template DB not found at:', templateDb)
    }
  }

  return destDb
}

// ─── Start Next.js server ────────────────────────────────────────────────────
function startNextServer() {
  userDbPath = getDatabasePath()

  if (isDev) {
    // Dev mode: Next.js already started by concurrently — don't spawn again
    console.log('[electron] Dev mode — using existing Next.js on port', PORT)
    return
  }

  // Production: spawn the standalone server
  let standaloneDir = ''
  let serverPath = ''

  if (app.isPackaged) {
    // The Next standalone server must remain outside app.asar. Its traced
    // node_modules are resolved relative to server.js and cannot be loaded
    // from an incomplete app.asar.unpacked copy.
    standaloneDir = path.join(process.resourcesPath, 'next-standalone')
    serverPath = path.join(standaloneDir, 'server.js')
  } else {
    const projectRoot = path.resolve(__dirname, '..')
    standaloneDir = path.join(projectRoot, '.next', 'standalone')
    serverPath = path.join(standaloneDir, 'server.js')
  }

  activeServerPath = serverPath
  const logFile = path.join(app.getPath('userData'), 'server.log')

  function appendLog(data) {
    const str = String(data)
    serverLogs += str
    if (serverLogs.length > 10000) {
      serverLogs = serverLogs.slice(-10000)
    }
    try {
      require('fs').appendFileSync(logFile, str, { flag: 'a' })
    } catch (_) {}
  }

  // Log paths for debugging
  console.log('[electron] standaloneDir:', standaloneDir)
  console.log('[electron] serverPath:', serverPath)
  console.log('[electron] userDbPath:', userDbPath)

  if (!require('fs').existsSync(serverPath)) {
    dialog.showErrorBox('Startup Error', `server.js not found at:\n${serverPath}\n\nPlease reinstall the application.`)
    app.quit()
    return
  }

  const normalizedDbPath = userDbPath.replace(/\\/g, '/')
  const dbUrl = `file:${normalizedDbPath}`

  nextProcess = spawn(process.execPath, [serverPath], {
    cwd: standaloneDir,
    env: {
      ...process.env,
      ELECTRON_RUN_AS_NODE: '1',
      NODE_OPTIONS: '--max-old-space-size=512',
      PORT: String(PORT),
      HOST: '127.0.0.1',
      HOSTNAME: '127.0.0.1',
      NODE_ENV: 'production',
      DATABASE_URL: dbUrl,
      NEXTAUTH_SECRET: process.env.NEXTAUTH_SECRET || 'mobile-shop-erp-secret-key',
      NEXTAUTH_URL: URL,
    },
    stdio: 'pipe',
  })

  if (nextProcess.stdout) {
    nextProcess.stdout.on('data', (d) => {
      const output = String(d)
      console.log('[next]', output.trim())
      // Next only prints this after its HTTP server has bound the port. This
      // avoids treating a failure in the app's / route as a server failure.
      if (/\bReady in \d+ms\b/.test(output)) serverReportedReady = true
      appendLog(d)
    })
  }
  if (nextProcess.stderr) {
    nextProcess.stderr.on('data', (d) => {
      console.error('[next]', String(d).trim())
      appendLog(d)
    })
  }

  nextProcess.on('error', (err) => {
    console.error('Next process spawn error:', err)
    appendLog(`Spawn Error: ${err.message}\n`)
    dialog.showErrorBox('Server Error', `Failed to start server:\n${err.message}`)
    app.quit()
  })

  nextProcess.on('exit', (code, signal) => {
    console.log(`[next] process exited with code ${code} signal ${signal}`)
    appendLog(`\n[Process Exit] code: ${code}, signal: ${signal}\n`)
    processExitedPrematurely = true

    if (!serverIsReady) {
      const recentLogs = serverLogs.slice(-1200).trim()
      dialog.showErrorBox(
        'Server Process Exit',
        `Mobile Shop ERP server process exited unexpectedly (code ${code}).\n\n` +
        `Recent Output:\n${recentLogs || '(No error output recorded)'}\n\n` +
        `Log file: ${logFile}`
      )
      app.quit()
    }
  })
}

// ─── Wait for server to be ready ─────────────────────────────────────────────
function waitForServer(onReady, maxRetries = 240) {
  let tries = 0
  let completed = false
  const logFile = path.join(app.getPath('userData'), 'server.log')

  const ready = () => {
    if (completed) return
    completed = true
    serverIsReady = true
    onReady()
  }

  const check = () => {
    if (completed || processExitedPrematurely) return

    // Do not request `/` here. That route can fail independently (for
    // example, because of an application/database error) even though the
    // server is correctly listening and can show its own useful error page.
    if (serverReportedReady) {
      ready()
      return
    }

    let probeFinished = false
    const retryProbe = () => {
      if (probeFinished) return
      probeFinished = true
      socket.destroy()
      retry()
    }
    const socket = net.createConnection({ host: '127.0.0.1', port: PORT })
    socket.once('connect', () => {
      probeFinished = true
      socket.end()
      ready()
    })
    socket.once('error', retryProbe)
    socket.setTimeout(1000, retryProbe)
  }

  const retry = () => {
    if (completed || processExitedPrematurely) return
    tries++
    if (tries >= maxRetries) {
      const serverExists = require('fs').existsSync(activeServerPath)
      const dbExists = require('fs').existsSync(userDbPath)
      const recentLogs = serverLogs.slice(-1200).trim()

      dialog.showErrorBox(
        'Startup Failed',
        `Mobile Shop ERP server did not start after ${Math.round(maxRetries * 0.25)} seconds.\n\n` +
        `Diagnostics:\n` +
        `• App path: ${app.getAppPath()}\n` +
        `• server.js exists: ${serverExists}\n` +
        `• DB path: ${userDbPath}\n` +
        `• DB exists: ${dbExists}\n\n` +
        `Recent Logs:\n${recentLogs || '(No log output)'}\n\n` +
        `Log file: ${logFile}`
      )
      app.quit()
      return
    }
    setTimeout(check, 250)
  }

  check()
}

// ─── Loading window (shown immediately while server starts) ──────────────────
function createLoadingWindow() {
  const win = new BrowserWindow({
    width: 400,
    height: 300,
    frame: false,
    resizable: false,
    center: true,
    backgroundColor: '#0f172a',
    icon: path.join(__dirname, 'icon.png'),
    webPreferences: { nodeIntegration: false, contextIsolation: true },
  })

  win.loadURL('data:text/html;charset=utf-8,' + encodeURIComponent(`
    <!DOCTYPE html>
    <html>
    <head>
      <meta charset="utf-8">
      <style>
        * { margin: 0; padding: 0; box-sizing: border-box; }
        body {
          background: #0f172a;
          color: white;
          font-family: -apple-system, 'Segoe UI', sans-serif;
          display: flex;
          flex-direction: column;
          align-items: center;
          justify-content: center;
          height: 100vh;
          gap: 20px;
        }
        .logo {
          width: 72px;
          height: 72px;
          background: linear-gradient(135deg, #10b981, #0d9488);
          border-radius: 18px;
          display: flex;
          align-items: center;
          justify-content: center;
          box-shadow: 0 0 30px rgba(16,185,129,0.3);
        }
        .logo svg { width: 36px; height: 36px; }
        h1 { font-size: 22px; font-weight: 700; color: white; }
        p { font-size: 13px; color: #64748b; }
        .spinner {
          width: 32px; height: 32px;
          border: 3px solid #1e293b;
          border-top-color: #10b981;
          border-radius: 50%;
          animation: spin 0.8s linear infinite;
        }
        @keyframes spin { to { transform: rotate(360deg); } }
      </style>
    </head>
    <body>
      <div class="logo">
        <svg viewBox="0 0 24 24" fill="none" stroke="white" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round">
          <rect x="5" y="2" width="14" height="20" rx="2.5"/>
          <line x1="12" y1="18" x2="12.01" y2="18"/>
        </svg>
      </div>
      <h1>Mobile Shop ERP</h1>
      <p>Starting application...</p>
      <div class="spinner"></div>
    </body>
    </html>
  `))

  return win
}

// ─── Main window ─────────────────────────────────────────────────────────────
function createMainWindow() {
  mainWindow = new BrowserWindow({
    width: 1440,
    height: 900,
    minWidth: 1024,
    minHeight: 700,
    title: 'Mobile Shop ERP',
    backgroundColor: '#0f172a',
    icon: path.join(__dirname, 'icon.png'),
    show: false, // show after content loads
    webPreferences: {
      preload: path.join(__dirname, 'preload.js'),
      contextIsolation: true,
      nodeIntegration: false,
    },
  })

  mainWindow.loadURL(URL)

  mainWindow.webContents.once('did-finish-load', () => {
    mainWindow.show()
    mainWindow.focus()
  })

  // Fallback: show after 5s even if load event doesn't fire
  setTimeout(() => {
    if (mainWindow && !mainWindow.isVisible()) mainWindow.show()
  }, 5000)

  mainWindow.webContents.setWindowOpenHandler(({ url }) => {
    if (url.startsWith('http')) { shell.openExternal(url); return { action: 'deny' } }
    return { action: 'allow' }
  })

  const template = [
    {
      label: 'File',
      submenu: [
        { label: 'Backup Now', accelerator: 'CmdOrCtrl+B', click: () => mainWindow?.webContents.send('menu-action', 'backup') },
        { type: 'separator' },
        { role: 'quit' },
      ],
    },
    {
      label: 'Edit',
      submenu: [
        { role: 'undo' }, { role: 'redo' }, { type: 'separator' },
        { role: 'cut' }, { role: 'copy' }, { role: 'paste' }, { role: 'selectall' },
      ],
    },
    {
      label: 'View',
      submenu: [
        { role: 'reload' }, { role: 'forceReload' }, { role: 'toggleDevTools' },
        { type: 'separator' },
        { role: 'resetZoom' }, { role: 'zoomIn' }, { role: 'zoomOut' },
        { type: 'separator' }, { role: 'togglefullscreen' },
      ],
    },
    {
      label: 'Help',
      submenu: [
        {
          label: 'About Mobile Shop ERP',
          click: () => dialog.showMessageBox(mainWindow, {
            type: 'info',
            title: 'About',
            message: 'Mobile Shop ERP',
            detail: 'Version 7.0.0\nComplete Business Management System\n\nOffline Desktop Edition\nAll data stored locally.',
            icon: path.join(__dirname, 'icon.png'),
          }),
        },
        { label: 'Open Data Folder', click: () => shell.openPath(app.getPath('userData')) },
      ],
    },
  ]
  Menu.setApplicationMenu(Menu.buildFromTemplate(template))
  mainWindow.on('closed', () => { mainWindow = null })
}

// ─── App lifecycle ────────────────────────────────────────────────────────────
const gotLock = app.requestSingleInstanceLock()
if (!gotLock) {
  app.quit()
} else {
  app.on('second-instance', () => {
    if (mainWindow) {
      if (mainWindow.isMinimized()) mainWindow.restore()
      mainWindow.focus()
    }
  })

  app.whenReady().then(async () => {
    await clearLaunchSession()

    if (isDev) {
      // In dev mode, wait-on already confirmed server is up — open directly
      startNextServer()
      createMainWindow()
      mainWindow.webContents.once('did-finish-load', () => mainWindow.show())
      setTimeout(() => { if (mainWindow && !mainWindow.isVisible()) mainWindow.show() }, 3000)
    } else {
      // Production: show loading screen, start server, wait for it
      const loadingWin = createLoadingWindow()
      startNextServer()
      waitForServer(() => {
        createMainWindow()
        mainWindow.webContents.once('did-finish-load', () => {
          setTimeout(() => { if (loadingWin && !loadingWin.isDestroyed()) loadingWin.close() }, 500)
        })
        setTimeout(() => { if (loadingWin && !loadingWin.isDestroyed()) loadingWin.close() }, 8000)
      })
    }

    app.on('activate', () => {
      if (BrowserWindow.getAllWindows().length === 0) createMainWindow()
    })
  })
}

app.on('window-all-closed', () => {
  if (nextProcess) { nextProcess.kill(); nextProcess = null }
  if (process.platform !== 'darwin') app.quit()
})

app.on('before-quit', () => {
  if (nextProcess) { nextProcess.kill(); nextProcess = null }
})

ipcMain.on('renderer-action', (event, action) => {
  console.log('Renderer action:', action)
})
