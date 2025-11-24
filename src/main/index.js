'use strict'

import { app, BrowserWindow } from 'electron'
import * as path from 'path'
import { format as formatUrl } from 'url'

/**
 * Flag indicating whether the application is running in development mode.
 * @type {boolean}
 * @constant
 */
const isDevelopment = process.env.NODE_ENV !== 'production'

/**
 * Global reference to mainWindow (necessary to prevent window from being garbage collected).
 * @type {BrowserWindow|null}
 */
let mainWindow

/**
 * Creates and configures the main application window.
 * 
 * @function createMainWindow
 * @returns {BrowserWindow} The created Electron BrowserWindow instance
 * 
 * @description
 * Creates a new BrowserWindow with the following features:
 * - Node.js integration enabled in the renderer process
 * - Automatically opens DevTools in development mode
 * - Loads from webpack-dev-server in development, or local file in production
 * - Sets up event handlers for window lifecycle management
 * - Handles DevTools focus behavior
 * 
 * @example
 * // Create a new main window
 * const window = createMainWindow();
 * 
 * @see {@link https://electronjs.org/docs/api/browser-window|BrowserWindow Documentation}
 */
function createMainWindow() {
  const window = new BrowserWindow({webPreferences: {nodeIntegration: true}})

  if (isDevelopment) {
    window.webContents.openDevTools()
  }

  if (isDevelopment) {
    window.loadURL(`http://localhost:${process.env.ELECTRON_WEBPACK_WDS_PORT}`)
  }
  else {
    window.loadURL(formatUrl({
      pathname: path.join(__dirname, 'index.html'),
      protocol: 'file',
      slashes: true
    }))
  }

  window.on('closed', () => {
    mainWindow = null
  })

  window.webContents.on('devtools-opened', () => {
    window.focus()
    setImmediate(() => {
      window.focus()
    })
  })

  return window
}

/**
 * Event handler: Quit application when all windows are closed.
 * 
 * @event window-all-closed
 * @description
 * Behavior varies by platform:
 * - macOS: Application stays running (standard macOS behavior)
 * - Windows/Linux: Application quits
 * 
 * @example
 * // Standard quit behavior
 * app.on('window-all-closed', () => {
 *   if (process.platform !== 'darwin') {
 *     app.quit()
 *   }
 * })
 */
app.on('window-all-closed', () => {
  // on macOS it is common for applications to stay open until the user explicitly quits
  if (process.platform !== 'darwin') {
    app.quit()
  }
})

/**
 * Event handler: Recreate window when application is activated (macOS specific).
 * 
 * @event activate
 * @platform darwin
 * @description
 * On macOS, clicking the dock icon when no windows are open should recreate a window.
 * This is standard macOS application behavior.
 * 
 * @example
 * app.on('activate', () => {
 *   if (mainWindow === null) {
 *     mainWindow = createMainWindow()
 *   }
 * })
 */
app.on('activate', () => {
  // on macOS it is common to re-create a window even after all windows have been closed
  if (mainWindow === null) {
    mainWindow = createMainWindow()
  }
})

/**
 * Event handler: Create main BrowserWindow when Electron is ready.
 * 
 * @event ready
 * @description
 * Called when Electron has finished initialization and is ready to create browser windows.
 * This is the entry point of the application.
 * 
 * @example
 * app.on('ready', () => {
 *   mainWindow = createMainWindow()
 * })
 */
app.on('ready', () => {
  mainWindow = createMainWindow()
})
