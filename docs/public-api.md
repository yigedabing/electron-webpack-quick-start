# Public API & Component Reference

This guide documents the entry points that ship with the template so you can safely extend them for your own application. Every function and component listed here is part of the default bootstrap code and can be edited directly.

- [`src/main/index.js`](#main-process-srcmainindexjs) exposes the Electron lifecycle hooks and the `createMainWindow()` factory.
- [`src/renderer/index.js`](#renderer-process-srcrendererindexjs) bootstraps the default Vue-based landing view.

Each section below includes behavioral notes, configuration hints, and short snippets that demonstrate common modifications.

---

## Main Process (`src/main/index.js`)

### `createMainWindow()`
Creates and configures the single `BrowserWindow` that the app uses.

| Signature | `function createMainWindow(): BrowserWindow` |
| --- | --- |
| Side effects | Assigns the result to the `mainWindow` module variable, wires devtools focus handling, and loads renderer content based on `NODE_ENV`. |

**Behavior**
- Always enables `nodeIntegration` inside the renderer to keep parity with the template.
- Opens DevTools automatically while `NODE_ENV !== 'production'`.
- Loads either the dev server URL (`http://localhost:${ELECTRON_WEBPACK_WDS_PORT}`) or the packaged `index.html`.
- Re-focuses the app whenever DevTools is opened to avoid Electron’s known focus bug.

**Usage example – customize the BrowserWindow**
```javascript
import { BrowserWindow } from 'electron'

function createMainWindow() {
  const window = new BrowserWindow({
    width: 1280,
    height: 800,
    titleBarStyle: 'hiddenInset',
    webPreferences: {
      nodeIntegration: true,
      contextIsolation: false
    }
  })
  // ...rest of the stock logic
  return window
}
```
> Tip: keep the existing dev/prod loading branches so `electron-webpack`’s dev server continues to work.

### App lifecycle hooks

| Event | Default handler | When to customize |
| --- | --- | --- |
| `app.on('ready', handler)` | Instantiates the primary window. | Add background tasks (IPC handlers, protocol registration) before showing UI. |
| `app.on('window-all-closed', handler)` | Calls `app.quit()` on every platform except macOS. | Override to keep background services running even after all windows close. |
| `app.on('activate', handler)` | Recreates the window when the dock icon is clicked on macOS. | Extend to rehydrate user sessions or to conditionally create multiple windows. |

**Usage example – delaying window creation**
```javascript
app.on('ready', async () => {
  await initializeStore()
  mainWindow = createMainWindow()
})
```

### `window.webContents` listeners
The default template listens for `devtools-opened` and immediately refocuses the Electron window. You can use the same pattern for any webContents event:

```javascript
window.webContents.on('did-finish-load', () => {
  window.webContents.send('bootstrap-data', payload)
})
```

---

## Renderer Process (`src/renderer/index.js`)

### `init()`
Loads after the CDN-hosted Vue runtime finishes downloading. Responsible for configuring Vue and mounting the single-page welcome component.

| Signature | `function init(): void` |
| --- | --- |
| Side effects | Disables Vue devtools/production tips and mounts the root instance on `#app`. |

**Usage example – enabling Vue devtools in dev mode**
```javascript
function init() {
  Vue.config.devtools = process.env.NODE_ENV !== 'production'
  Vue.config.productionTip = false
  new Vue(/* ... */).$mount('#app')
}
```

### Root Vue instance

| Option | Description |
| --- | --- |
| `data.versions` | Exposes Electron and `electron-webpack` versions so they can be rendered in the template or logged. |
| `methods.open(url)` | Thin wrapper around `require('electron').shell.openExternal(url)` for launching docs links. |
| `template` | Renders the Spectre.css-styled welcome message. Replace this blob with your own component tree once you start building the UI. |

**Usage example – extending the root component**
```javascript
new Vue({
  data: {
    versions,
    projectName: 'Acme Dashboard'
  },
  methods: {
    open,
    reportIssue() {
      this.open('https://github.com/acme/dashboard/issues/new')
    }
  },
  template: `
    <div>
      <h1>{{ projectName }}</h1>
      <button @click="reportIssue">Report a bug</button>
    </div>
  `
}).$mount('#app')
```

### Spectre.css + asset injection
The renderer dynamically creates a `<style>` tag pointing at the Spectre.css CDN and inserts the Vue script tag. If you prefer local assets:

```javascript
import 'spectre.css/dist/spectre.min.css'
import Vue from 'vue'
```

This lets webpack bundle everything, which keeps offline builds self-contained.

---

## Environment & Build Inputs

| Variable | Who sets it | Purpose |
| --- | --- | --- |
| `NODE_ENV` | `electron-webpack` scripts | Controls dev/prod toggles (DevTools, remote URL). |
| `ELECTRON_WEBPACK_WDS_PORT` | `electron-webpack dev server` | Injected into the dev server URL `http://localhost:${port}`. |

**Scripts**
- `yarn dev` – runs both processes with hot reload (sets the env vars above).
- `yarn compile` – builds webpack bundles without packaging.
- `yarn dist` / `yarn dist:dir` – compiles and produces installers via `electron-builder`.

Keep these commands in mind when testing any API change described in this document.

---

## Putting It All Together

To add a feature end-to-end:
1. Update `createMainWindow()` or the lifecycle handlers to expose IPC endpoints or configure windows.
2. Modify `init()` or replace the root Vue instance with your framework of choice.
3. Run `yarn dev` so both processes reload automatically while you exercise the examples shown above.

Because every function here lives in plain files, no additional export or import ceremony is required—edit the files directly and restart the process if needed.
