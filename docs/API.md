# API Documentation

## Overview

This document provides comprehensive API documentation for the Electron Webpack Quick Start application. The application is built using Electron and webpack, providing a cross-platform desktop application framework.

## Table of Contents

1. [Main Process APIs](#main-process-apis)
2. [Renderer Process APIs](#renderer-process-apis)
3. [Application Configuration](#application-configuration)
4. [Build Scripts](#build-scripts)
5. [Environment Variables](#environment-variables)

---

## Main Process APIs

The main process manages the application lifecycle and browser windows.

### Functions

#### `createMainWindow()`

Creates and configures the main application window.

**Returns:** `BrowserWindow` - The created browser window instance

**Description:**
Creates the main application window with specific configurations, handles development/production mode differences, and sets up event listeners.

**Example:**
```javascript
import { createMainWindow } from './src/main/index.js';

// Create a new window instance
const window = createMainWindow();

// The window will automatically:
// - Open DevTools in development mode
// - Load the appropriate URL (dev server or static file)
// - Handle window close events
```

**Configuration Options:**
- `webPreferences.nodeIntegration`: Enabled (true) - Allows Node.js APIs in the renderer process
- Development mode: Opens DevTools automatically
- Production mode: Loads from compiled HTML file

---

## Application Lifecycle Events

### `app.on('window-all-closed')`

Handles the event when all application windows are closed.

**Behavior:**
- **Windows/Linux**: Quits the application
- **macOS**: Keeps the application running (standard macOS behavior)

**Example:**
```javascript
// Override default behavior
app.on('window-all-closed', () => {
  // Force quit on all platforms
  app.quit();
});
```

### `app.on('activate')`

Handles macOS-specific application activation (clicking dock icon).

**Behavior:**
- Creates a new main window if none exists
- Common pattern for macOS applications

**Example:**
```javascript
app.on('activate', () => {
  if (BrowserWindow.getAllWindows().length === 0) {
    createMainWindow();
  }
});
```

### `app.on('ready')`

Fired when Electron has finished initialization.

**Behavior:**
- Creates the initial main window
- Safe point to create browser windows

**Example:**
```javascript
app.on('ready', async () => {
  // Perform initialization tasks
  await initializeDatabase();
  
  // Create main window
  mainWindow = createMainWindow();
});
```

---

## Window Events

### `window.on('closed')`

Fired when a window is closed.

**Purpose:**
- Cleanup window references to prevent memory leaks
- Dereference the window object for garbage collection

**Example:**
```javascript
window.on('closed', () => {
  // Clear the window reference
  mainWindow = null;
});
```

### `window.webContents.on('devtools-opened')`

Fired when DevTools are opened.

**Behavior:**
- Focuses the window
- Ensures DevTools doesn't steal focus from the main window

**Example:**
```javascript
window.webContents.on('devtools-opened', () => {
  window.focus();
  setImmediate(() => {
    window.focus();
  });
});
```

---

## Global Variables

### `mainWindow`

**Type:** `BrowserWindow | null`

**Description:**
Global reference to the main application window. Prevents the window from being garbage collected.

**Usage:**
```javascript
// Check if window exists
if (mainWindow === null) {
  mainWindow = createMainWindow();
}

// Send message to renderer
mainWindow.webContents.send('message', data);
```

### `isDevelopment`

**Type:** `boolean`

**Description:**
Indicates whether the application is running in development mode.

**Calculation:**
```javascript
const isDevelopment = process.env.NODE_ENV !== 'production'
```

**Usage:**
```javascript
if (isDevelopment) {
  // Development-specific code
  window.webContents.openDevTools();
} else {
  // Production-specific code
  window.removeMenu();
}
```

---

## Renderer Process APIs

### Vue Instance Configuration

The renderer process initializes a Vue.js application with the following configuration:

**Data Properties:**
- `versions.electron`: Current Electron version
- `versions.electronWebpack`: Current electron-webpack version

**Methods:**
- `open(url)`: Opens an external URL in the default browser

**Example:**
```javascript
// Access from Vue component
this.open('https://example.com');

// Display version information
console.log(this.versions.electron);
```

---

## Build Scripts

### `yarn dev`

Runs the application in development mode with hot module replacement.

**Command:** `electron-webpack dev`

**Features:**
- Hot Module Replacement (HMR) for both main and renderer processes
- Automatic recompilation on file changes
- DevTools auto-open
- Source maps for debugging

### `yarn compile`

Compiles the source code and creates webpack output.

**Command:** `electron-webpack`

**Output:**
- Bundled JavaScript files
- Optimized production builds
- Minified code

### `yarn dist`

Creates a distributable application package.

**Command:** `yarn compile && electron-builder`

**Output:**
- Platform-specific installers (.exe, .dmg, .AppImage)
- Auto-updatable packages
- Code signing ready

### `yarn dist:dir`

Creates an unpacked build for testing.

**Command:** `yarn dist --dir -c.compression=store -c.mac.identity=null`

**Use Cases:**
- Quick testing without full packaging
- Debugging packaged application issues
- CI/CD pipeline testing

---

## Environment Variables

### `NODE_ENV`

**Type:** `string`

**Values:** `'development' | 'production'`

**Description:**
Determines the application's running mode.

**Usage:**
```javascript
if (process.env.NODE_ENV === 'production') {
  // Production configuration
}
```

### `ELECTRON_WEBPACK_WDS_PORT`

**Type:** `number`

**Description:**
Port number for the webpack dev server in development mode.

**Default:** Automatically assigned

**Usage:**
```javascript
const devServerUrl = `http://localhost:${process.env.ELECTRON_WEBPACK_WDS_PORT}`;
```

---

## Error Handling

### Window Creation Errors

```javascript
function createMainWindow() {
  try {
    const window = new BrowserWindow({
      webPreferences: {
        nodeIntegration: true,
        contextIsolation: false
      }
    });
    
    // Window creation logic
    
    return window;
  } catch (error) {
    console.error('Failed to create window:', error);
    app.quit();
  }
}
```

### Resource Loading Errors

```javascript
window.webContents.on('did-fail-load', (event, errorCode, errorDescription) => {
  console.error(`Failed to load: ${errorDescription} (${errorCode})`);
  
  // Retry or show error page
  window.loadFile('error.html');
});
```

---

## Security Considerations

### Node Integration

**Current Setting:** Enabled (`nodeIntegration: true`)

**Security Implications:**
- Allows full Node.js API access in renderer
- Potential security risk if loading untrusted content

**Recommended for Production:**
```javascript
const window = new BrowserWindow({
  webPreferences: {
    nodeIntegration: false,
    contextIsolation: true,
    preload: path.join(__dirname, 'preload.js')
  }
});
```

### Content Security Policy

**Recommendation:** Implement CSP headers for production builds

```javascript
window.webContents.session.webRequest.onHeadersReceived((details, callback) => {
  callback({
    responseHeaders: {
      ...details.responseHeaders,
      'Content-Security-Policy': ["default-src 'self'"]
    }
  });
});
```

---

## Performance Optimization

### Lazy Loading

```javascript
// Load heavy modules only when needed
let heavyModule;

function useHeavyFeature() {
  if (!heavyModule) {
    heavyModule = require('heavy-module');
  }
  return heavyModule.process();
}
```

### Window Pooling

```javascript
const windowPool = [];

function getWindow() {
  return windowPool.pop() || createMainWindow();
}

function releaseWindow(window) {
  window.hide();
  windowPool.push(window);
}
```

---

## Testing

### Unit Testing Main Process

```javascript
// test/main.test.js
const { createMainWindow } = require('../src/main/index');

describe('Main Process', () => {
  test('creates window with correct configuration', () => {
    const window = createMainWindow();
    expect(window.webPreferences.nodeIntegration).toBe(true);
  });
});
```

### Integration Testing

```javascript
// test/integration.test.js
const { Application } = require('spectron');

describe('Application launch', () => {
  let app;

  beforeEach(async () => {
    app = new Application({
      path: require('electron'),
      args: ['.']
    });
    await app.start();
  });

  afterEach(async () => {
    if (app && app.isRunning()) {
      await app.stop();
    }
  });

  test('shows initial window', async () => {
    const count = await app.client.getWindowCount();
    expect(count).toBe(1);
  });
});
```

---

## Migration Guide

### From electron-webpack v2 to v3

1. Update dependencies:
```json
{
  "devDependencies": {
    "electron-webpack": "^3.0.0",
    "webpack": "^5.0.0"
  }
}
```

2. Update webpack configuration if custom:
```javascript
// webpack.config.js
module.exports = {
  // v3 configuration
  optimization: {
    splitChunks: {
      chunks: 'all'
    }
  }
};
```

---

## Troubleshooting

### Common Issues

**Issue:** DevTools not opening in development
**Solution:**
```javascript
// Force open DevTools
mainWindow.webContents.openDevTools({ mode: 'detach' });
```

**Issue:** Application not quitting properly
**Solution:**
```javascript
app.on('before-quit', () => {
  // Clean up resources
  mainWindow.removeAllListeners('close');
  mainWindow.close();
});
```

**Issue:** Memory leaks with multiple windows
**Solution:**
```javascript
// Always dereference closed windows
windows.forEach(window => {
  window.on('closed', () => {
    windows = windows.filter(w => w !== window);
  });
});
```