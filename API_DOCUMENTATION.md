# API Documentation

Comprehensive documentation for all public APIs, functions, and components in the electron-webpack-quick-start project.

## Table of Contents

- [Main Process APIs](#main-process-apis)
- [Renderer Process APIs](#renderer-process-apis)
- [Package Scripts](#package-scripts)
- [Project Structure](#project-structure)
- [Usage Examples](#usage-examples)

---

## Main Process APIs

The main process runs in Node.js and manages the application lifecycle. All APIs are located in `src/main/index.js`.

### Functions

#### `createMainWindow()`

Creates and configures the main browser window for the Electron application.

**Returns:** `BrowserWindow` - The created browser window instance

**Description:**
- Creates a new `BrowserWindow` with Node.js integration enabled
- Automatically opens DevTools in development mode
- Loads the application URL (development server or production file)
- Sets up event handlers for window lifecycle
- Returns a reference to the created window

**Configuration:**
- `webPreferences.nodeIntegration`: `true` - Enables Node.js integration in the renderer process
- DevTools are automatically opened in development mode
- Window automatically focuses when DevTools are opened

**Event Handlers:**
- `closed`: Sets `mainWindow` to `null` when the window is closed
- `devtools-opened`: Focuses the window when DevTools are opened

**Example:**
```javascript
import { createMainWindow } from './src/main/index.js'

// Create a new window
const window = createMainWindow()

// The window is automatically configured and ready to use
```

**Usage Notes:**
- The function handles both development and production environments
- In development: loads from webpack-dev-server (`http://localhost:${ELECTRON_WEBPACK_WDS_PORT}`)
- In production: loads from the compiled HTML file (`file://` protocol)

---

### Application Lifecycle Events

The main process sets up several event handlers for managing the application lifecycle:

#### `app.on('window-all-closed')`

Handles the event when all windows are closed.

**Behavior:**
- On macOS: Application stays running (standard macOS behavior)
- On other platforms: Application quits automatically

**Example:**
```javascript
// This is automatically set up in the main process
// On Windows/Linux: app quits when all windows are closed
// On macOS: app stays running until explicitly quit
```

#### `app.on('activate')`

Handles the macOS dock icon click event.

**Behavior:**
- Recreates the main window if it was closed
- Only recreates if `mainWindow` is `null`

**Example:**
```javascript
// On macOS, clicking the dock icon will recreate the window
// if it was previously closed
```

#### `app.on('ready')`

Handles the event when Electron is ready to create browser windows.

**Behavior:**
- Creates the main window when the application is ready
- This is the entry point for window creation

**Example:**
```javascript
// The main window is created automatically when Electron is ready
```

---

## Renderer Process APIs

The renderer process runs in the browser context and handles the UI. APIs are located in `src/renderer/index.js`.

### Vue.js Application

The renderer process initializes a Vue.js application that displays a welcome page.

#### Application Instance

**Component:** Vue Application
**Mount Point:** `#app`
**Configuration:**
- `devtools`: `false` - Disables Vue DevTools
- `productionTip`: `false` - Disables production tips

#### Data Properties

##### `versions`

An object containing version information for the application.

**Type:** `Object`
**Properties:**
- `versions.electron`: `string` - Electron version (from `process.versions.electron`)
- `versions.electronWebpack`: `string` - electron-webpack version (from package.json)

**Example:**
```javascript
// Access versions in the Vue template
{{ versions.electron }}
{{ versions.electronWebpack }}
```

#### Methods

##### `open(url)`

Opens an external URL in the default system browser.

**Parameters:**
- `url` (string, required): The URL to open externally

**Returns:** `void`

**Description:**
Uses Electron's `shell.openExternal()` API to open URLs in the user's default browser. This is useful for opening documentation links, external websites, etc.

**Example:**
```javascript
// In Vue template
<button @click="open('https://webpack.electron.build')">
  Open Documentation
</button>

// Programmatically
this.open('https://electron.atom.io/docs/')
```

**Usage Notes:**
- Only works for external URLs (http/https)
- Opens in the system's default browser, not in the Electron window
- Requires `electron` module to be available in the renderer process

---

### Renderer Process Components

#### Welcome Page Component

A Vue component that displays a welcome message and version information.

**Template Structure:**
- Empty state container with centered content
- Title: "Welcome to your new project!"
- Subtitle with instructions
- Action buttons for documentation links
- Breadcrumb showing versions
- Footer with removal instructions

**Styling:**
- Uses Spectre.css framework (loaded from CDN)
- Responsive design with flexbox layout
- Empty state styling for centered content

**Example Usage:**
```html
<!-- The component is automatically mounted to #app -->
<div id="app"></div>
```

**Customization:**
To remove or customize the welcome page, edit `src/renderer/index.js` and modify the Vue component template and logic.

---

## Package Scripts

All scripts are defined in `package.json` and can be run using `yarn` or `npm`.

### `dev`

Runs the application in development mode with hot module replacement (HMR).

**Command:** `yarn dev` or `npm run dev`

**Description:**
- Starts webpack-dev-server for development
- Enables HMR for both renderer and main processes
- Automatically opens DevTools
- Watches for file changes and reloads automatically

**Example:**
```bash
yarn dev
```

**Output:**
- Development server starts on a configured port
- Electron window opens with DevTools enabled
- Changes to source files trigger automatic reloads

---

### `compile`

Compiles the source code and creates webpack output.

**Command:** `yarn compile` or `npm run compile`

**Description:**
- Compiles all source files using webpack
- Processes both main and renderer processes
- Outputs compiled files to the build directory
- Does not start the application

**Example:**
```bash
yarn compile
```

**Use Cases:**
- Pre-compiling before distribution
- Testing the build process
- Creating production-ready assets

---

### `dist`

Compiles the source code and creates a distributable application.

**Command:** `yarn dist` or `npm run dist`

**Description:**
- Runs `yarn compile` first
- Uses electron-builder to package the application
- Creates platform-specific distributables (installers, DMG, etc.)
- Outputs to the `dist` directory

**Example:**
```bash
yarn dist
```

**Output:**
- Platform-specific installer files
- Ready-to-distribute application packages

**Platform Support:**
- Windows: `.exe` installer
- macOS: `.dmg` or `.pkg`
- Linux: `.AppImage`, `.deb`, `.rpm`, etc.

---

### `dist:dir`

Creates an unpacked build directory without creating installers.

**Command:** `yarn dist:dir` or `npm run dist:dir`

**Description:**
- Compiles and packages the application
- Creates an unpacked directory structure
- Useful for testing or manual distribution
- Disables compression and code signing (for faster builds)

**Example:**
```bash
yarn dist:dir
```

**Flags:**
- `--dir`: Creates directory instead of installer
- `-c.compression=store`: Disables compression
- `-c.mac.identity=null`: Disables code signing on macOS

**Use Cases:**
- Testing the packaged application
- Manual distribution
- Faster build times during development

---

## Project Structure

```
electron-webpack-quick-start/
├── src/
│   ├── main/
│   │   └── index.js          # Main process entry point
│   └── renderer/
│       └── index.js          # Renderer process entry point
├── package.json              # Project configuration and scripts
├── yarn.lock                 # Dependency lock file
├── README.md                 # Project overview
└── API_DOCUMENTATION.md      # This file
```

### Directory Descriptions

#### `src/main/`
Contains the main process code that runs in Node.js. This is where you manage windows, handle system events, and interact with the operating system.

#### `src/renderer/`
Contains the renderer process code that runs in the browser context. This is where you build your UI using HTML, CSS, and JavaScript.

---

## Usage Examples

### Example 1: Creating a Custom Window

Modify `src/main/index.js` to create a custom window:

```javascript
function createMainWindow() {
  const window = new BrowserWindow({
    width: 1200,
    height: 800,
    webPreferences: {
      nodeIntegration: true,
      contextIsolation: false
    }
  })

  // Your custom configuration...
  
  return window
}
```

### Example 2: Adding IPC Communication

**Main Process (`src/main/index.js`):**
```javascript
import { app, BrowserWindow, ipcMain } from 'electron'

// Handle IPC messages from renderer
ipcMain.on('get-app-version', (event) => {
  event.reply('app-version', app.getVersion())
})
```

**Renderer Process (`src/renderer/index.js`):**
```javascript
const { ipcRenderer } = require('electron')

// Send message to main process
ipcRenderer.send('get-app-version')

// Listen for reply
ipcRenderer.on('app-version', (event, version) => {
  console.log('App version:', version)
})
```

### Example 3: Customizing the Welcome Page

Replace the Vue component in `src/renderer/index.js`:

```javascript
function init() {
  Vue.config.devtools = false
  Vue.config.productionTip = false
  
  new Vue({
    data: {
      message: 'Hello from Electron!'
    },
    template: `
      <div>
        <h1>{{ message }}</h1>
        <p>Your custom content here</p>
      </div>
    `
  }).$mount('#app')
}
```

### Example 4: Adding a Menu Bar

**Main Process (`src/main/index.js`):**
```javascript
import { app, BrowserWindow, Menu } from 'electron'

function createMenu() {
  const template = [
    {
      label: 'File',
      submenu: [
        {
          label: 'Quit',
          accelerator: 'CmdOrCtrl+Q',
          click: () => app.quit()
        }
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

### Example 5: Handling Window Events

```javascript
function createMainWindow() {
  const window = new BrowserWindow({
    webPreferences: { nodeIntegration: true }
  })

  // Handle window resize
  window.on('resize', () => {
    console.log('Window resized:', window.getSize())
  })

  // Handle window move
  window.on('move', () => {
    console.log('Window moved:', window.getPosition())
  })

  // Handle focus
  window.on('focus', () => {
    console.log('Window focused')
  })

  return window
}
```

### Example 6: Loading Custom HTML

```javascript
function createMainWindow() {
  const window = new BrowserWindow({
    webPreferences: { nodeIntegration: true }
  })

  if (isDevelopment) {
    window.loadURL(`http://localhost:${process.env.ELECTRON_WEBPACK_WDS_PORT}`)
  } else {
    window.loadFile('path/to/your/index.html')
  }

  return window
}
```

---

## Environment Variables

### `NODE_ENV`

Determines if the application is running in development or production mode.

- **Development:** `NODE_ENV !== 'production'`
- **Production:** `NODE_ENV === 'production'`

**Usage:**
```javascript
const isDevelopment = process.env.NODE_ENV !== 'production'
```

### `ELECTRON_WEBPACK_WDS_PORT`

Port number for the webpack-dev-server in development mode.

**Usage:**
```javascript
window.loadURL(`http://localhost:${process.env.ELECTRON_WEBPACK_WDS_PORT}`)
```

---

## Dependencies

### Runtime Dependencies

- **source-map-support** (`^0.5.16`): Provides source map support for better error stack traces

### Development Dependencies

- **electron** (`8.2.0`): Electron framework for building desktop applications
- **electron-builder** (`^22.4.1`): Packaging and distribution tool
- **electron-webpack** (`^2.8.2`): Webpack configuration for Electron applications
- **webpack** (`~4.42.1`): Module bundler

---

## Best Practices

1. **Window Management**: Always keep a reference to windows to prevent garbage collection
2. **Node Integration**: Be cautious with `nodeIntegration: true` - consider using `contextIsolation` and `preload` scripts for better security
3. **Development vs Production**: Use environment variables to differentiate behavior
4. **IPC Communication**: Use IPC for secure communication between main and renderer processes
5. **Error Handling**: Implement proper error handling for window creation and lifecycle events

---

## Troubleshooting

### DevTools Not Opening

If DevTools don't open automatically:
- Check that `isDevelopment` is `true`
- Verify `NODE_ENV` is not set to `'production'`

### Window Not Loading

If the window doesn't load content:
- Check that the development server is running (for dev mode)
- Verify the HTML file exists (for production mode)
- Check the console for errors

### HMR Not Working

If hot module replacement isn't working:
- Ensure you're running `yarn dev` (not `yarn compile`)
- Check that webpack-dev-server is running
- Verify file changes are being detected

---

## Additional Resources

- [Electron Documentation](https://www.electronjs.org/docs)
- [electron-webpack Documentation](https://webpack.electron.build/)
- [Vue.js Documentation](https://vuejs.org/)
- [Webpack Documentation](https://webpack.js.org/)

---

## License

MIT
