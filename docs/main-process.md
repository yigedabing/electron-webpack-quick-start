# Main Process Documentation

## Overview

The main process in Electron runs the Node.js environment and manages the application lifecycle, native operating system interactions, and creates/manages renderer processes. This document provides detailed documentation for the main process implementation.

## Architecture

```
┌─────────────────────────────────────┐
│         Main Process                 │
│  (Node.js + Electron APIs)          │
│                                     │
│  ┌─────────────────────────────┐   │
│  │   App Lifecycle Manager     │   │
│  └─────────────────────────────┘   │
│                                     │
│  ┌─────────────────────────────┐   │
│  │   Window Manager            │   │
│  └─────────────────────────────┘   │
│                                     │
│  ┌─────────────────────────────┐   │
│  │   IPC Communication         │   │
│  └─────────────────────────────┘   │
└─────────────────────────────────────┘
           │
           │ Creates & Manages
           ▼
┌─────────────────────────────────────┐
│      Renderer Process(es)            │
│    (Chromium + Web APIs)            │
└─────────────────────────────────────┘
```

## Core Components

### 1. Application Entry Point

**File:** `src/main/index.js`

The main process entry point that initializes the Electron application.

```javascript
import { app, BrowserWindow } from 'electron';
```

### 2. Window Management

#### Main Window Creation

The `createMainWindow()` function is responsible for creating the application's primary window.

**Function Signature:**
```javascript
function createMainWindow(): BrowserWindow
```

**Detailed Implementation:**

```javascript
function createMainWindow() {
  // Window configuration
  const windowConfig = {
    width: 800,  // Default width
    height: 600, // Default height
    webPreferences: {
      nodeIntegration: true,    // Enable Node.js in renderer
      contextIsolation: false,  // Legacy mode
      webSecurity: true         // Enable web security
    }
  };

  // Create the browser window
  const window = new BrowserWindow(windowConfig);

  // Development vs Production URL loading
  if (isDevelopment) {
    // Development: Load from webpack dev server
    window.loadURL(`http://localhost:${process.env.ELECTRON_WEBPACK_WDS_PORT}`);
    
    // Auto-open DevTools
    window.webContents.openDevTools();
  } else {
    // Production: Load from bundled file
    window.loadURL(formatUrl({
      pathname: path.join(__dirname, 'index.html'),
      protocol: 'file',
      slashes: true
    }));
  }

  // Handle window closed event
  window.on('closed', () => {
    mainWindow = null;
  });

  return window;
}
```

### 3. Application Lifecycle

#### Initialization Phase

```javascript
app.whenReady().then(() => {
  // Application is fully initialized
  mainWindow = createMainWindow();
  
  // Additional initialization
  initializeApplicationMenu();
  registerGlobalShortcuts();
  setupAutoUpdater();
});
```

#### Platform-Specific Behaviors

**Windows/Linux Behavior:**
```javascript
app.on('window-all-closed', () => {
  // Quit when all windows are closed
  if (process.platform !== 'darwin') {
    app.quit();
  }
});
```

**macOS Behavior:**
```javascript
app.on('activate', () => {
  // Re-create window when dock icon is clicked
  if (mainWindow === null) {
    mainWindow = createMainWindow();
  }
});
```

## Advanced Features

### 1. Inter-Process Communication (IPC)

Enable communication between main and renderer processes:

```javascript
import { ipcMain } from 'electron';

// Listen for messages from renderer
ipcMain.on('request-data', (event, arg) => {
  console.log('Received:', arg);
  
  // Send response back
  event.reply('response-data', { 
    success: true, 
    data: 'Processed data' 
  });
});

// Handle async requests
ipcMain.handle('async-request', async (event, arg) => {
  const result = await processAsyncData(arg);
  return result;
});
```

### 2. Native Menu Integration

```javascript
import { Menu } from 'electron';

function createApplicationMenu() {
  const template = [
    {
      label: 'File',
      submenu: [
        {
          label: 'New Window',
          accelerator: 'CmdOrCtrl+N',
          click: () => {
            createMainWindow();
          }
        },
        { type: 'separator' },
        {
          label: 'Quit',
          accelerator: 'CmdOrCtrl+Q',
          click: () => {
            app.quit();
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
    },
    {
      label: 'View',
      submenu: [
        { role: 'reload' },
        { role: 'forceReload' },
        { role: 'toggleDevTools' },
        { type: 'separator' },
        { role: 'resetZoom' },
        { role: 'zoomIn' },
        { role: 'zoomOut' },
        { type: 'separator' },
        { role: 'togglefullscreen' }
      ]
    }
  ];

  const menu = Menu.buildFromTemplate(template);
  Menu.setApplicationMenu(menu);
}
```

### 3. System Tray Integration

```javascript
import { Tray, Menu } from 'electron';

let tray = null;

function createSystemTray() {
  tray = new Tray('path/to/icon.png');
  
  const contextMenu = Menu.buildFromTemplate([
    {
      label: 'Show App',
      click: () => {
        if (mainWindow === null) {
          mainWindow = createMainWindow();
        }
        mainWindow.show();
      }
    },
    {
      label: 'Quit',
      click: () => {
        app.quit();
      }
    }
  ]);
  
  tray.setToolTip('My Electron App');
  tray.setContextMenu(contextMenu);
  
  // Click to show/hide window
  tray.on('click', () => {
    if (mainWindow.isVisible()) {
      mainWindow.hide();
    } else {
      mainWindow.show();
    }
  });
}
```

### 4. Global Shortcuts

```javascript
import { globalShortcut } from 'electron';

function registerGlobalShortcuts() {
  // Register a 'CommandOrControl+X' shortcut listener
  globalShortcut.register('CommandOrControl+X', () => {
    console.log('CommandOrControl+X pressed');
  });
  
  // Check whether a shortcut is registered
  console.log(globalShortcut.isRegistered('CommandOrControl+X'));
}

// Don't forget to unregister shortcuts when app quits
app.on('will-quit', () => {
  globalShortcut.unregisterAll();
});
```

### 5. File System Operations

```javascript
import { dialog } from 'electron';
import fs from 'fs';
import path from 'path';

// Open file dialog
async function openFile() {
  const result = await dialog.showOpenDialog(mainWindow, {
    properties: ['openFile'],
    filters: [
      { name: 'Text Files', extensions: ['txt', 'md'] },
      { name: 'All Files', extensions: ['*'] }
    ]
  });
  
  if (!result.canceled) {
    const filePath = result.filePaths[0];
    const content = fs.readFileSync(filePath, 'utf-8');
    return content;
  }
}

// Save file dialog
async function saveFile(content) {
  const result = await dialog.showSaveDialog(mainWindow, {
    filters: [
      { name: 'Text Files', extensions: ['txt'] }
    ]
  });
  
  if (!result.canceled) {
    fs.writeFileSync(result.filePath, content);
  }
}
```

## State Management

### Application State

```javascript
// Global application state
const appState = {
  windows: [],
  isQuitting: false,
  settings: {
    theme: 'light',
    autoStart: false
  }
};

// State management functions
function updateSettings(newSettings) {
  appState.settings = { ...appState.settings, ...newSettings };
  saveSettingsToFile();
  broadcastToAllWindows('settings-updated', appState.settings);
}

function broadcastToAllWindows(channel, data) {
  appState.windows.forEach(window => {
    if (window && !window.isDestroyed()) {
      window.webContents.send(channel, data);
    }
  });
}
```

### Window State Persistence

```javascript
import { screen } from 'electron';

function createWindowWithState() {
  // Load previous window state
  const windowState = loadWindowState();
  
  // Get display bounds
  const displays = screen.getAllDisplays();
  const primaryDisplay = screen.getPrimaryDisplay();
  
  // Validate saved position is still valid
  let isPositionValid = false;
  if (windowState.x && windowState.y) {
    isPositionValid = displays.some(display => {
      return windowState.x >= display.bounds.x &&
             windowState.y >= display.bounds.y &&
             windowState.x < display.bounds.x + display.bounds.width &&
             windowState.y < display.bounds.y + display.bounds.height;
    });
  }
  
  const window = new BrowserWindow({
    x: isPositionValid ? windowState.x : undefined,
    y: isPositionValid ? windowState.y : undefined,
    width: windowState.width || 800,
    height: windowState.height || 600,
    show: false
  });
  
  // Save state on change
  window.on('moved', () => saveWindowState(window));
  window.on('resize', () => saveWindowState(window));
  
  return window;
}

function saveWindowState(window) {
  const bounds = window.getBounds();
  const state = {
    x: bounds.x,
    y: bounds.y,
    width: bounds.width,
    height: bounds.height,
    isMaximized: window.isMaximized(),
    isFullScreen: window.isFullScreen()
  };
  
  fs.writeFileSync('window-state.json', JSON.stringify(state));
}
```

## Error Handling

### Crash Reporter

```javascript
import { crashReporter } from 'electron';

// Initialize crash reporter
crashReporter.start({
  productName: 'YourAppName',
  companyName: 'YourCompany',
  submitURL: 'https://your-domain.com/crash-report',
  uploadToServer: true
});

// Handle render process crashes
app.on('render-process-gone', (event, webContents, details) => {
  console.error('Renderer process gone:', details);
  
  if (details.reason === 'crashed') {
    // Reload or recreate the window
    webContents.reload();
  }
});

// Handle main process errors
process.on('uncaughtException', (error) => {
  console.error('Uncaught Exception:', error);
  
  // Log error to file
  fs.appendFileSync('error.log', `${new Date().toISOString()}: ${error.stack}\n`);
  
  // Optionally show error dialog
  dialog.showErrorBox('Unexpected Error', error.message);
});
```

### Graceful Shutdown

```javascript
let isQuitting = false;

app.on('before-quit', (event) => {
  if (!isQuitting) {
    event.preventDefault();
    
    // Perform cleanup
    performCleanup().then(() => {
      isQuitting = true;
      app.quit();
    });
  }
});

async function performCleanup() {
  // Save application state
  await saveApplicationState();
  
  // Close database connections
  await closeDatabase();
  
  // Cleanup temporary files
  await cleanupTempFiles();
  
  // Unregister shortcuts
  globalShortcut.unregisterAll();
}
```

## Performance Optimization

### 1. Lazy Loading

```javascript
// Defer heavy module loading
let heavyModule = null;

function getHeavyModule() {
  if (!heavyModule) {
    heavyModule = require('heavy-module');
  }
  return heavyModule;
}
```

### 2. Background Processing

```javascript
import { Worker } from 'worker_threads';

function processInBackground(data) {
  return new Promise((resolve, reject) => {
    const worker = new Worker('./worker.js', {
      workerData: data
    });
    
    worker.on('message', resolve);
    worker.on('error', reject);
    worker.on('exit', (code) => {
      if (code !== 0) {
        reject(new Error(`Worker stopped with exit code ${code}`));
      }
    });
  });
}
```

### 3. Window Pooling

```javascript
class WindowPool {
  constructor(maxSize = 3) {
    this.pool = [];
    this.maxSize = maxSize;
  }
  
  acquire() {
    if (this.pool.length > 0) {
      return this.pool.pop();
    }
    return createMainWindow();
  }
  
  release(window) {
    if (this.pool.length < this.maxSize) {
      window.hide();
      window.webContents.loadURL('about:blank');
      this.pool.push(window);
    } else {
      window.destroy();
    }
  }
  
  clear() {
    this.pool.forEach(window => window.destroy());
    this.pool = [];
  }
}

const windowPool = new WindowPool();
```

## Security Best Practices

### 1. Context Isolation

```javascript
// Recommended security configuration
const secureWindow = new BrowserWindow({
  webPreferences: {
    contextIsolation: true,           // Isolate renderer context
    nodeIntegration: false,           // Disable Node.js in renderer
    webSecurity: true,                // Enable web security
    allowRunningInsecureContent: false,
    preload: path.join(__dirname, 'preload.js')
  }
});
```

### 2. Preload Script

```javascript
// preload.js
const { contextBridge, ipcRenderer } = require('electron');

// Expose protected methods
contextBridge.exposeInMainWorld('api', {
  // Safe IPC communication
  send: (channel, data) => {
    const validChannels = ['request-data', 'save-file'];
    if (validChannels.includes(channel)) {
      ipcRenderer.send(channel, data);
    }
  },
  
  receive: (channel, func) => {
    const validChannels = ['response-data', 'file-saved'];
    if (validChannels.includes(channel)) {
      ipcRenderer.on(channel, (event, ...args) => func(...args));
    }
  },
  
  // Safe file system access
  readFile: async (filePath) => {
    return await ipcRenderer.invoke('read-file', filePath);
  }
});
```

### 3. Input Validation

```javascript
// Validate IPC inputs
ipcMain.handle('read-file', async (event, filePath) => {
  // Validate file path
  if (!isValidPath(filePath)) {
    throw new Error('Invalid file path');
  }
  
  // Check file exists and is readable
  try {
    await fs.promises.access(filePath, fs.constants.R_OK);
    const content = await fs.promises.readFile(filePath, 'utf-8');
    return content;
  } catch (error) {
    throw new Error(`Cannot read file: ${error.message}`);
  }
});

function isValidPath(filePath) {
  // Prevent path traversal attacks
  const normalizedPath = path.normalize(filePath);
  const resolvedPath = path.resolve(filePath);
  
  // Check if path is within allowed directory
  const allowedDir = app.getPath('userData');
  return resolvedPath.startsWith(allowedDir);
}
```

## Testing

### Unit Tests

```javascript
// test/main/window-manager.test.js
const { createMainWindow } = require('../../src/main/index');
const { BrowserWindow } = require('electron');

jest.mock('electron', () => ({
  BrowserWindow: jest.fn(),
  app: {
    on: jest.fn(),
    whenReady: jest.fn()
  }
}));

describe('Window Manager', () => {
  test('creates window with correct configuration', () => {
    const mockWindow = {
      loadURL: jest.fn(),
      on: jest.fn(),
      webContents: {
        openDevTools: jest.fn(),
        on: jest.fn()
      }
    };
    
    BrowserWindow.mockImplementation(() => mockWindow);
    
    const window = createMainWindow();
    
    expect(BrowserWindow).toHaveBeenCalledWith({
      webPreferences: {
        nodeIntegration: true
      }
    });
    
    expect(window).toBe(mockWindow);
  });
});
```

### Integration Tests

```javascript
// test/integration/app-launch.test.js
const Application = require('spectron').Application;
const path = require('path');

describe('Application Launch', () => {
  let app;
  
  beforeEach(async () => {
    app = new Application({
      path: require('electron'),
      args: [path.join(__dirname, '../..')]
    });
    
    await app.start();
  });
  
  afterEach(async () => {
    if (app && app.isRunning()) {
      await app.stop();
    }
  });
  
  test('shows initial window', async () => {
    const windowCount = await app.client.getWindowCount();
    expect(windowCount).toBe(1);
  });
  
  test('window has correct title', async () => {
    const title = await app.client.getTitle();
    expect(title).toBe('Electron Webpack Quick Start');
  });
});
```

## Debugging

### Debug Configuration

```json
// .vscode/launch.json
{
  "version": "0.2.0",
  "configurations": [
    {
      "name": "Debug Main Process",
      "type": "node",
      "request": "launch",
      "cwd": "${workspaceRoot}",
      "runtimeExecutable": "${workspaceRoot}/node_modules/.bin/electron",
      "windows": {
        "runtimeExecutable": "${workspaceRoot}/node_modules/.bin/electron.cmd"
      },
      "args": ["."],
      "outputCapture": "std",
      "env": {
        "NODE_ENV": "development"
      }
    }
  ]
}
```

### Logging

```javascript
import winston from 'winston';

const logger = winston.createLogger({
  level: 'info',
  format: winston.format.json(),
  transports: [
    new winston.transports.File({ filename: 'error.log', level: 'error' }),
    new winston.transports.File({ filename: 'combined.log' })
  ]
});

if (isDevelopment) {
  logger.add(new winston.transports.Console({
    format: winston.format.simple()
  }));
}

// Use throughout application
logger.info('Application started');
logger.error('An error occurred', { error: errorObject });
```

## Resources

- [Electron Documentation](https://www.electronjs.org/docs)
- [electron-webpack Documentation](https://webpack.electron.build/)
- [Electron Security Best Practices](https://www.electronjs.org/docs/tutorial/security)
- [Node.js Documentation](https://nodejs.org/docs)