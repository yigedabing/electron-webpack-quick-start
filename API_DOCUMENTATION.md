# API Documentation

## Table of Contents
- [Overview](#overview)
- [Main Process API](#main-process-api)
- [Renderer Process API](#renderer-process-api)
- [Build Scripts](#build-scripts)
- [Configuration](#configuration)
- [Usage Examples](#usage-examples)
- [Environment Variables](#environment-variables)

---

## Overview

This is an Electron application built with `electron-webpack`, providing a modern development environment with Hot Module Replacement (HMR) for both main and renderer processes. The application follows Electron's multi-process architecture:

- **Main Process**: Controls the application lifecycle and creates native windows
- **Renderer Process**: Handles the UI and runs in browser windows

---

## Main Process API

The main process manages the application lifecycle and window creation. Located at `src/main/index.js`.

### Functions

#### `createMainWindow()`

Creates and configures the main application window.

**Returns**: `BrowserWindow` - The created Electron BrowserWindow instance

**Description**: 
- Creates a new BrowserWindow with Node.js integration enabled
- In development mode, opens DevTools automatically and loads from webpack-dev-server
- In production mode, loads the compiled HTML file from the local filesystem
- Sets up event listeners for window closure and DevTools focus

**Example**:
```javascript
import { createMainWindow } from './src/main/index.js'

// Create a new main window
const window = createMainWindow()
```

**Window Configuration**:
```javascript
{
  webPreferences: {
    nodeIntegration: true  // Enables Node.js APIs in renderer
  }
}
```

**Event Handlers**:
- `'closed'`: Clears the mainWindow reference to allow garbage collection
- `'devtools-opened'`: Focuses the window when DevTools are opened

---

### Global Variables

#### `mainWindow`

**Type**: `BrowserWindow | null`

**Description**: Global reference to the main application window. Prevents the window from being garbage collected while the application is running.

**Example**:
```javascript
// Access the main window
if (mainWindow) {
  mainWindow.focus()
}
```

---

#### `isDevelopment`

**Type**: `boolean`

**Description**: Flag indicating whether the application is running in development mode. Set to `true` when `NODE_ENV !== 'production'`.

**Example**:
```javascript
if (isDevelopment) {
  // Development-specific code
  console.log('Running in development mode')
}
```

---

### Application Event Handlers

The main process registers several event handlers on the `app` object:

#### `app.on('ready', handler)`

**Description**: Creates the main window when Electron has finished initialization.

**Example**:
```javascript
app.on('ready', () => {
  mainWindow = createMainWindow()
})
```

---

#### `app.on('window-all-closed', handler)`

**Description**: Handles application quit behavior when all windows are closed.

**Platform Behavior**:
- **macOS**: Application stays running (standard macOS behavior)
- **Windows/Linux**: Application quits

**Example**:
```javascript
app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') {
    app.quit()
  }
})
```

---

#### `app.on('activate', handler)`

**Description**: Recreates the main window when the application is activated (macOS specific).

**Platform**: macOS only

**Behavior**: On macOS, clicking the dock icon when no windows are open should recreate a window.

**Example**:
```javascript
app.on('activate', () => {
  if (mainWindow === null) {
    mainWindow = createMainWindow()
  }
})
```

---

## Renderer Process API

The renderer process handles the application's user interface. Located at `src/renderer/index.js`.

### Initialization

The renderer process includes a welcome page setup with Vue.js.

#### `init()`

**Description**: Initializes the Vue.js application after the Vue library is loaded.

**Behavior**:
- Configures Vue to disable devtools and production tips
- Creates a Vue instance with version information
- Mounts the application to the `#app` element

**Vue Instance Properties**:

##### Data Properties

```javascript
{
  versions: {
    electron: string,      // Current Electron version
    electronWebpack: string // Current electron-webpack version
  }
}
```

**Example**:
```javascript
// Accessing version data in template
{{ versions.electron }}
{{ versions.electronWebpack }}
```

##### Methods

###### `open(url)`

Opens an external URL in the system's default browser.

**Parameters**:
- `url` (string): The URL to open

**Example**:
```javascript
// In Vue template
<button @click="open('https://example.com')">Open Link</button>

// In JavaScript
this.open('https://webpack.electron.build')
```

---

### Dynamic Styling

The renderer process dynamically loads Spectre.css for UI styling:

```javascript
const styles = document.createElement('style')
styles.innerText = `@import url(https://unpkg.com/spectre.css/dist/spectre.min.css);
.empty {
  display: flex;
  flex-direction: column;
  justify-content: center;
  height: 100vh;
  position: relative
}
.footer {
  bottom: 0;
  font-size: 13px;
  left: 50%;
  opacity: .9;
  position: absolute;
  transform: translateX(-50%);
  width: 100%
}`
```

---

## Build Scripts

### Available Commands

#### `yarn dev`

**Description**: Runs the application in development mode with HMR enabled.

**Usage**:
```bash
yarn dev
```

**Features**:
- Hot Module Replacement for both main and renderer processes
- Automatic restart on main process changes
- DevTools opened automatically
- Source maps enabled

**Environment**: Development

---

#### `yarn compile`

**Description**: Compiles the source code and creates webpack output.

**Usage**:
```bash
yarn compile
```

**Output**: Creates production-ready bundles in the `dist` directory

**Features**:
- Optimized production builds
- Code minification
- Tree shaking

**Environment**: Production

---

#### `yarn dist`

**Description**: Compiles source code and creates a distributable package using electron-builder.

**Usage**:
```bash
yarn dist
```

**Output**: Platform-specific installers/packages (e.g., `.exe`, `.dmg`, `.AppImage`)

**Process**:
1. Runs `yarn compile`
2. Packages with electron-builder
3. Creates installers for current platform

---

#### `yarn dist:dir`

**Description**: Creates an unpacked distributable without creating installers.

**Usage**:
```bash
yarn dist:dir
```

**Options**:
- `--dir`: Create unpacked directory instead of installer
- `-c.compression=store`: Disable compression for faster builds
- `-c.mac.identity=null`: Skip code signing on macOS

**Use Case**: Faster builds for testing distribution packages without creating full installers

---

## Configuration

### Package Configuration

The `package.json` file contains the project configuration:

```json
{
  "name": "electron-webpack-quick-start",
  "version": "0.0.0",
  "license": "MIT"
}
```

### Dependencies

#### Production Dependencies

- **source-map-support** (^0.5.16): Enables source map support for better error stack traces

#### Development Dependencies

- **electron** (8.2.0): The Electron framework
- **electron-builder** (^22.4.1): Packaging and building tool
- **electron-webpack** (^2.8.2): Webpack configuration for Electron
- **webpack** (~4.42.1): Module bundler

---

## Environment Variables

### `NODE_ENV`

**Type**: string

**Values**: `'development'` | `'production'`

**Description**: Determines the application's running mode.

**Usage**:
```javascript
const isDevelopment = process.env.NODE_ENV !== 'production'
```

**Effects**:
- Development: Enables DevTools, loads from webpack-dev-server
- Production: Loads compiled files, optimizes performance

---

### `ELECTRON_WEBPACK_WDS_PORT`

**Type**: number (string)

**Description**: Port number for the webpack-dev-server in development mode.

**Usage**:
```javascript
window.loadURL(`http://localhost:${process.env.ELECTRON_WEBPACK_WDS_PORT}`)
```

**Default**: Automatically set by electron-webpack (typically 9080)

---

## Usage Examples

### Basic Application Setup

#### Creating Your First Window

```javascript
import { app, BrowserWindow } from 'electron'

let mainWindow

function createMainWindow() {
  const window = new BrowserWindow({
    width: 800,
    height: 600,
    webPreferences: {
      nodeIntegration: true
    }
  })
  
  window.loadURL('http://localhost:9080')
  
  return window
}

app.on('ready', () => {
  mainWindow = createMainWindow()
})
```

---

### Modifying Window Properties

```javascript
function createMainWindow() {
  const window = new BrowserWindow({
    width: 1200,
    height: 800,
    minWidth: 800,
    minHeight: 600,
    webPreferences: {
      nodeIntegration: true,
      contextIsolation: false,
      enableRemoteModule: true
    },
    icon: path.join(__dirname, 'icon.png'),
    title: 'My Electron App'
  })
  
  return window
}
```

---

### Opening External Links in Renderer

```javascript
import { shell } from 'electron'

// Open URL in default browser
function openExternal(url) {
  shell.openExternal(url)
}

// Usage
document.getElementById('myButton').addEventListener('click', () => {
  openExternal('https://electronjs.org')
})
```

---

### Inter-Process Communication (IPC)

#### Main Process (Listener)

```javascript
import { ipcMain } from 'electron'

ipcMain.on('message-from-renderer', (event, arg) => {
  console.log('Received:', arg)
  
  // Send response back to renderer
  event.reply('message-from-main', 'Hello from main process')
})
```

#### Renderer Process (Sender)

```javascript
import { ipcRenderer } from 'electron'

// Send message to main process
ipcRenderer.send('message-from-renderer', 'Hello from renderer')

// Listen for response
ipcRenderer.on('message-from-main', (event, arg) => {
  console.log('Received:', arg)
})
```

---

### File Dialog Example

#### Main Process

```javascript
import { dialog } from 'electron'
import { readFile } from 'fs/promises'

ipcMain.handle('open-file', async () => {
  const result = await dialog.showOpenDialog(mainWindow, {
    properties: ['openFile'],
    filters: [
      { name: 'Text Files', extensions: ['txt', 'md'] },
      { name: 'All Files', extensions: ['*'] }
    ]
  })
  
  if (!result.canceled) {
    const content = await readFile(result.filePaths[0], 'utf-8')
    return { path: result.filePaths[0], content }
  }
  
  return null
})
```

#### Renderer Process

```javascript
import { ipcRenderer } from 'electron'

async function openFile() {
  const file = await ipcRenderer.invoke('open-file')
  
  if (file) {
    console.log('File path:', file.path)
    console.log('File content:', file.content)
  }
}
```

---

### Menu Configuration Example

```javascript
import { Menu } from 'electron'

function createMenu() {
  const template = [
    {
      label: 'File',
      submenu: [
        {
          label: 'Open',
          accelerator: 'CmdOrCtrl+O',
          click: () => {
            // Open file logic
          }
        },
        {
          label: 'Save',
          accelerator: 'CmdOrCtrl+S',
          click: () => {
            // Save file logic
          }
        },
        { type: 'separator' },
        {
          label: 'Quit',
          accelerator: 'CmdOrCtrl+Q',
          click: () => {
            app.quit()
          }
        }
      ]
    },
    {
      label: 'Edit',
      submenu: [
        { role: 'undo' },
        { role: 'redo' },
        { type: 'separator' },
        { role: 'cut' },
        { role: 'copy' },
        { role: 'paste' }
      ]
    }
  ]
  
  const menu = Menu.buildFromTemplate(template)
  Menu.setApplicationMenu(menu)
}

app.on('ready', () => {
  createMenu()
  mainWindow = createMainWindow()
})
```

---

### System Tray Example

```javascript
import { Tray, Menu } from 'electron'
import * as path from 'path'

let tray = null

function createTray() {
  tray = new Tray(path.join(__dirname, 'tray-icon.png'))
  
  const contextMenu = Menu.buildFromTemplate([
    {
      label: 'Show App',
      click: () => {
        mainWindow.show()
      }
    },
    {
      label: 'Quit',
      click: () => {
        app.quit()
      }
    }
  ])
  
  tray.setToolTip('My Electron App')
  tray.setContextMenu(contextMenu)
}

app.on('ready', () => {
  mainWindow = createMainWindow()
  createTray()
})
```

---

### Handling Multiple Windows

```javascript
let mainWindow = null
let secondaryWindow = null

function createSecondaryWindow() {
  secondaryWindow = new BrowserWindow({
    width: 600,
    height: 400,
    parent: mainWindow,
    modal: false,
    webPreferences: {
      nodeIntegration: true
    }
  })
  
  secondaryWindow.loadURL('http://localhost:9080/#secondary')
  
  secondaryWindow.on('closed', () => {
    secondaryWindow = null
  })
  
  return secondaryWindow
}

// Create secondary window from main window
ipcMain.on('open-secondary-window', () => {
  if (!secondaryWindow) {
    createSecondaryWindow()
  } else {
    secondaryWindow.focus()
  }
})
```

---

### Custom Protocol Handler

```javascript
import { protocol } from 'electron'

app.on('ready', () => {
  protocol.registerFileProtocol('myapp', (request, callback) => {
    const url = request.url.substr(8)  // Remove 'myapp://'
    callback({ path: path.normalize(`${__dirname}/${url}`) })
  })
  
  mainWindow = createMainWindow()
})

// Usage in renderer
// <img src="myapp://assets/image.png">
```

---

### Auto-Updater Example

```javascript
import { autoUpdater } from 'electron-updater'

function setupAutoUpdater() {
  autoUpdater.checkForUpdatesAndNotify()
  
  autoUpdater.on('update-available', (info) => {
    console.log('Update available:', info.version)
  })
  
  autoUpdater.on('update-downloaded', (info) => {
    console.log('Update downloaded:', info.version)
    
    // Prompt user to restart
    dialog.showMessageBox({
      type: 'info',
      title: 'Update Ready',
      message: 'A new version has been downloaded. Restart now?',
      buttons: ['Restart', 'Later']
    }).then((result) => {
      if (result.response === 0) {
        autoUpdater.quitAndInstall()
      }
    })
  })
}

app.on('ready', () => {
  mainWindow = createMainWindow()
  
  if (!isDevelopment) {
    setupAutoUpdater()
  }
})
```

---

## Advanced Topics

### Context Isolation and Security

For better security, consider enabling context isolation:

```javascript
const window = new BrowserWindow({
  webPreferences: {
    nodeIntegration: false,
    contextIsolation: true,
    preload: path.join(__dirname, 'preload.js')
  }
})
```

**Preload Script** (`preload.js`):
```javascript
const { contextBridge, ipcRenderer } = require('electron')

contextBridge.exposeInMainWorld('electronAPI', {
  send: (channel, data) => {
    ipcRenderer.send(channel, data)
  },
  receive: (channel, func) => {
    ipcRenderer.on(channel, (event, ...args) => func(...args))
  }
})
```

---

### Development Tools

#### Accessing DevTools

```javascript
// Open DevTools
mainWindow.webContents.openDevTools()

// Open DevTools in detached mode
mainWindow.webContents.openDevTools({ mode: 'detach' })

// Close DevTools
mainWindow.webContents.closeDevTools()
```

---

### Performance Optimization

#### Lazy Loading Windows

```javascript
// Create window but don't show immediately
const window = new BrowserWindow({
  show: false,
  webPreferences: { nodeIntegration: true }
})

// Show when ready
window.once('ready-to-show', () => {
  window.show()
})

window.loadURL('http://localhost:9080')
```

---

## Troubleshooting

### Common Issues

#### Issue: White screen on startup

**Solution**: Ensure the webpack-dev-server is running and the port is correct.

```javascript
// Check ELECTRON_WEBPACK_WDS_PORT
console.log('Port:', process.env.ELECTRON_WEBPACK_WDS_PORT)
```

---

#### Issue: Node modules not found in renderer

**Solution**: Verify nodeIntegration is enabled:

```javascript
webPreferences: {
  nodeIntegration: true
}
```

---

#### Issue: DevTools not opening

**Solution**: Ensure you're in development mode:

```javascript
if (isDevelopment) {
  window.webContents.openDevTools()
}
```

---

## Additional Resources

- [Electron Documentation](https://electronjs.org/docs)
- [electron-webpack Documentation](https://webpack.electron.build/)
- [electron-builder Documentation](https://www.electron.build/)
- [Webpack Documentation](https://webpack.js.org/)

---

## Version Information

- **Electron**: 8.2.0
- **electron-webpack**: ^2.8.2
- **electron-builder**: ^22.4.1
- **Webpack**: ~4.42.1

---

## License

MIT
