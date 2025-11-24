## API Reference

This document describes every public entry point exposed by the quick-start project so you can confidently extend or integrate it. The codebase is split into a **main process** (`src/main/index.js`) that controls Electron and a **renderer process** (`src/renderer/index.js`) that boots a Vue-powered welcome screen.

---

### Main Process (`src/main/index.js`)

#### `isDevelopment: boolean`
Derived from `process.env.NODE_ENV !== 'production'`. When `true`, the BrowserWindow opens DevTools and loads the webpack dev server URL. Set `NODE_ENV=production` when building distributables to force file:// loading.

#### `createMainWindow(): BrowserWindow`
Creates and configures the single top-level window.

- **Returns**: The initialized `BrowserWindow` instance that is also stored in the module-scoped `mainWindow` variable.
- **Side effects**:
  - Registers a `closed` listener that clears `mainWindow` to avoid holding stale references.
  - In development, opens Chromium DevTools and loads the webpack dev server (`http://localhost:$ELECTRON_WEBPACK_WDS_PORT`).
  - In production, resolves to `index.html` in the compiled bundle via `file://`.
  - Keeps DevTools focused by re-focusing the window whenever the tools are opened.

**Usage example – customize window options**
```js
function createMainWindow() {
  const window = new BrowserWindow({
    frame: false,
    width: 1200,
    height: 800,
    webPreferences: {
      preload: path.join(__dirname, 'preload.js'),
      nodeIntegration: false
    }
  })

  // keep the existing development/production loading logic here
}
```
> Adjust `BrowserWindow` options inside `createMainWindow` (frame, security flags, preload scripts, etc.) before running the rest of the bootstrapping logic.

#### `app.on('ready', handler)`
Bootstraps the UI by assigning `mainWindow = createMainWindow()`. Add your own startup tasks (IPC setup, menus, protocol handlers) before or after the call if needed.

#### `app.on('window-all-closed', handler)`
Quits the app on Windows/Linux when every window closes. On macOS (`process.platform === 'darwin'`), it keeps the app alive so the dock icon can re-open a window later. Override this handler to keep background services alive on other platforms.

#### `app.on('activate', handler)`
Recreates the main window when the dock icon is clicked and no windows are open—a macOS idiom. If you support multiple windows, create the appropriate one here based on your UI state.

---

### Renderer Process (`src/renderer/index.js`)

#### Inline bootstrap (`init`)
Once Vue is loaded from the CDN, the `init()` function disables Vue devtools/production tips and instantiates the root component with:

- **Data**
  - `versions`: surfaces runtime versions for `electron` and `electron-webpack`.
- **Methods**
  - `open(url: string): void` &mdash; delegates to `require('electron').shell.openExternal(url)` so links open in the user’s default browser.

#### Root component template
Rendered via the inline `template` string. It uses Spectre.css for layout and exposes:
- A hero message guiding users to documentation
- Two primary buttons that call `open` with Electron and electron-webpack documentation URLs
- Version breadcrumbs showing the current toolchain

**Usage example – add a new action button**
```js
methods: {
  open (url) {
    require('electron').shell.openExternal(url)
  },
  openIssueTracker () {
    this.open('https://github.com/your/repo/issues')
  }
},
template: `
  <div class="empty-action">
    <button @click="openIssueTracker" class="btn">Issue Tracker</button>
    <!-- existing buttons -->
  </div>
`
```

#### Replacing the welcome view
Remove or replace the inline Vue instance once you are ready to render your actual app:
1. Install your preferred framework (React, Vue CLI, Svelte, etc.).
2. Update `src/renderer/index.js` to import your app bundle instead of injecting the CDN script.
3. Mount your root component onto `#app`, reusing the `open` helper if you still need external links.

---

### Working With the APIs

- **Focus handling**: `createMainWindow` ensures DevTools does not steal focus. If you remove DevTools in production, you can delete the `window.webContents.on('devtools-opened', ...)` listener.
- **Multiple windows**: Extract the shared load logic into a helper that both `createMainWindow` and future window factories can call. Remember to track each window so it does not get garbage-collected.
- **IPC and preload scripts**: Extend `createMainWindow` by adding `webPreferences.preload` to expose secure renderer APIs.
- **External links**: Use the existing `open` method pattern to keep OS-level context when launching URLs.

With these building blocks documented, you can confidently iterate on both the main and renderer processes while preserving the intended development/production behavior.
