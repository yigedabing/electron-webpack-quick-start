# Development Guide

## Table of Contents

1. [Getting Started](#getting-started)
2. [Development Environment Setup](#development-environment-setup)
3. [Project Structure](#project-structure)
4. [Development Workflow](#development-workflow)
5. [Building and Packaging](#building-and-packaging)
6. [Testing Strategy](#testing-strategy)
7. [Debugging Techniques](#debugging-techniques)
8. [Performance Optimization](#performance-optimization)
9. [Security Guidelines](#security-guidelines)
10. [Deployment](#deployment)
11. [Troubleshooting](#troubleshooting)
12. [Best Practices](#best-practices)

---

## Getting Started

### Prerequisites

Before starting development, ensure you have the following installed:

- **Node.js** (v14 or higher)
- **Yarn** (recommended) or npm
- **Git** for version control
- **Visual Studio Code** (recommended IDE)
- **Chrome DevTools** (comes with Electron)

### Initial Setup

1. **Clone the Repository**
```bash
git clone https://github.com/electron-userland/electron-webpack-quick-start.git my-electron-app
cd my-electron-app
rm -rf .git  # Remove existing git history
git init     # Initialize your own repository
```

2. **Install Dependencies**
```bash
# Using Yarn (recommended)
yarn install

# Or using npm
npm install
```

3. **Run the Application**
```bash
# Development mode with hot reload
yarn dev

# Or using npm
npm run dev
```

---

## Development Environment Setup

### IDE Configuration

#### Visual Studio Code

1. **Install Extensions**
```json
// .vscode/extensions.json
{
  "recommendations": [
    "dbaeumer.vscode-eslint",
    "esbenp.prettier-vscode",
    "vuefile.vscode-vue",
    "octref.vetur",
    "ms-vscode.vscode-typescript-tslint-plugin",
    "christian-kohler.path-intellisense"
  ]
}
```

2. **Workspace Settings**
```json
// .vscode/settings.json
{
  "editor.formatOnSave": true,
  "editor.codeActionsOnSave": {
    "source.fixAll.eslint": true
  },
  "eslint.validate": [
    "javascript",
    "javascriptreact",
    "vue",
    "typescript",
    "typescriptreact"
  ],
  "prettier.singleQuote": true,
  "prettier.semi": false,
  "prettier.trailingComma": "none"
}
```

3. **Debug Configuration**
```json
// .vscode/launch.json
{
  "version": "0.2.0",
  "configurations": [
    {
      "name": "Debug Main Process",
      "type": "node",
      "request": "launch",
      "cwd": "${workspaceFolder}",
      "runtimeExecutable": "${workspaceFolder}/node_modules/.bin/electron",
      "windows": {
        "runtimeExecutable": "${workspaceFolder}/node_modules/.bin/electron.cmd"
      },
      "args": ["."],
      "outputCapture": "std"
    },
    {
      "name": "Debug Renderer Process",
      "type": "chrome",
      "request": "launch",
      "runtimeExecutable": "${workspaceFolder}/node_modules/.bin/electron",
      "windows": {
        "runtimeExecutable": "${workspaceFolder}/node_modules/.bin/electron.cmd"
      },
      "runtimeArgs": [
        "${workspaceFolder}",
        "--remote-debugging-port=9222"
      ],
      "webRoot": "${workspaceFolder}"
    }
  ]
}
```

### ESLint Configuration

```javascript
// .eslintrc.js
module.exports = {
  root: true,
  env: {
    browser: true,
    node: true,
    es2020: true
  },
  extends: [
    'eslint:recommended',
    'plugin:vue/essential'
  ],
  parserOptions: {
    ecmaVersion: 2020,
    sourceType: 'module'
  },
  rules: {
    'no-console': process.env.NODE_ENV === 'production' ? 'warn' : 'off',
    'no-debugger': process.env.NODE_ENV === 'production' ? 'warn' : 'off',
    'vue/multi-word-component-names': 'off',
    'indent': ['error', 2],
    'quotes': ['error', 'single'],
    'semi': ['error', 'always']
  }
};
```

### Prettier Configuration

```json
// .prettierrc.json
{
  "singleQuote": true,
  "trailingComma": "none",
  "tabWidth": 2,
  "semi": true,
  "printWidth": 100,
  "bracketSpacing": true,
  "arrowParens": "avoid",
  "endOfLine": "lf"
}
```

---

## Project Structure

### Recommended Directory Structure

```
my-electron-app/
├── .vscode/                 # VS Code configuration
├── build/                   # Build resources (icons, etc.)
├── dist/                    # Built application (generated)
├── docs/                    # Documentation
├── scripts/                 # Build and utility scripts
├── src/
│   ├── main/               # Main process code
│   │   ├── index.js        # Main entry point
│   │   ├── ipc/            # IPC handlers
│   │   ├── menu/           # Menu definitions
│   │   ├── windows/        # Window management
│   │   └── services/       # Business logic
│   ├── renderer/           # Renderer process code
│   │   ├── index.js        # Renderer entry point
│   │   ├── components/     # UI components
│   │   ├── views/          # Application views
│   │   ├── services/       # Frontend services
│   │   ├── store/          # State management
│   │   ├── styles/         # CSS/SCSS files
│   │   └── assets/         # Images, fonts, etc.
│   ├── common/             # Shared code
│   │   ├── constants.js
│   │   └── utils.js
│   └── preload/            # Preload scripts
│       └── index.js
├── static/                  # Static assets
├── test/                    # Test files
├── .env                     # Environment variables
├── .gitignore
├── electron-builder.yml     # Build configuration
├── package.json
└── README.md
```

### Module Organization

```javascript
// src/main/services/database.js
class DatabaseService {
  constructor() {
    this.connection = null;
  }

  async connect() {
    // Implementation
  }

  async query(sql, params) {
    // Implementation
  }
}

module.exports = new DatabaseService();

// src/main/ipc/database-handlers.js
const { ipcMain } = require('electron');
const databaseService = require('../services/database');

function registerDatabaseHandlers() {
  ipcMain.handle('db:query', async (event, { sql, params }) => {
    return await databaseService.query(sql, params);
  });
}

module.exports = { registerDatabaseHandlers };

// src/main/index.js
const { registerDatabaseHandlers } = require('./ipc/database-handlers');

app.whenReady().then(() => {
  registerDatabaseHandlers();
  createMainWindow();
});
```

---

## Development Workflow

### Git Workflow

1. **Branch Strategy**
```bash
# Create feature branch
git checkout -b feature/new-feature

# Create bugfix branch
git checkout -b bugfix/fix-issue

# Create release branch
git checkout -b release/v1.0.0
```

2. **Commit Convention**
```bash
# Format: <type>(<scope>): <subject>

# Examples:
git commit -m "feat(renderer): add dark mode toggle"
git commit -m "fix(main): resolve memory leak in window manager"
git commit -m "docs(readme): update installation instructions"
git commit -m "chore(deps): upgrade electron to v20.0.0"

# Types:
# - feat: New feature
# - fix: Bug fix
# - docs: Documentation
# - style: Code style
# - refactor: Code refactoring
# - test: Tests
# - chore: Maintenance
```

### Development Scripts

```json
// package.json
{
  "scripts": {
    "dev": "electron-webpack dev",
    "compile": "electron-webpack",
    "dist": "yarn compile && electron-builder",
    "dist:dir": "yarn dist --dir -c.compression=store -c.mac.identity=null",
    "test": "jest",
    "test:watch": "jest --watch",
    "test:coverage": "jest --coverage",
    "lint": "eslint src --ext .js,.vue",
    "lint:fix": "eslint src --ext .js,.vue --fix",
    "format": "prettier --write \"src/**/*.{js,vue,json,css}\"",
    "clean": "rimraf dist",
    "rebuild": "electron-rebuild -f -w native-module"
  }
}
```

### Hot Module Replacement

```javascript
// src/renderer/index.js
if (module.hot) {
  module.hot.accept('./App.vue', () => {
    // Handle hot update
    const NewApp = require('./App.vue').default;
    app.$options.render = NewApp.render;
    app.$forceUpdate();
  });
}
```

---

## Building and Packaging

### Electron Builder Configuration

```yaml
# electron-builder.yml
appId: com.yourcompany.yourapp
productName: Your App Name
directories:
  output: dist
  buildResources: build

files:
  - "**/*"
  - "!**/*.ts"
  - "!*.code-workspace"
  - "!LICENSE.md"
  - "!package-lock.json"
  - "!yarn.lock"
  - "!src/**/*.spec.js"
  - "!test/**"
  - "!docs/**"

asarUnpack:
  - "**/*.node"
  - "**/node_modules/sharp/**"

win:
  icon: build/icon.ico
  target:
    - target: nsis
      arch:
        - x64
        - ia32
    - target: portable
  publisherName: Your Company

nsis:
  oneClick: false
  perMachine: true
  allowElevation: true
  allowToChangeInstallationDirectory: true
  createDesktopShortcut: true
  createStartMenuShortcut: true
  shortcutName: ${productName}

mac:
  icon: build/icon.icns
  category: public.app-category.productivity
  hardenedRuntime: true
  gatekeeperAssess: false
  entitlements: build/entitlements.mac.plist
  entitlementsInherit: build/entitlements.mac.plist
  target:
    - dmg
    - zip

dmg:
  contents:
    - x: 130
      y: 220
    - x: 410
      y: 220
      type: link
      path: /Applications

linux:
  icon: build/icons
  target:
    - AppImage
    - deb
    - rpm
  category: Office
  desktop:
    Name: Your App
    Comment: Your app description
    Categories: Office

appImage:
  artifactName: ${name}-${version}-${arch}.${ext}
```

### Build Scripts

```bash
#!/bin/bash
# scripts/build.sh

# Clean previous builds
rm -rf dist/

# Install dependencies
yarn install --frozen-lockfile

# Run tests
yarn test

# Build for all platforms
yarn compile

# Package for current platform
yarn dist

# Package for specific platforms
yarn dist --mac --win --linux

# Sign macOS app
export CSC_LINK="path/to/certificate.p12"
export CSC_KEY_PASSWORD="password"
yarn dist --mac
```

### Code Signing

#### Windows Code Signing

```javascript
// electron-builder.yml
win:
  certificateFile: ./certs/certificate.pfx
  certificatePassword: ${CERTIFICATE_PASSWORD}
  signingHashAlgorithms:
    - sha256
  rfc3161TimeStampServer: http://timestamp.digicert.com
```

#### macOS Code Signing

```bash
# Setup for macOS signing
export APPLE_ID="your-apple-id@example.com"
export APPLE_ID_PASSWORD="app-specific-password"
export CSC_LINK="path/to/Developer ID Application.p12"
export CSC_KEY_PASSWORD="certificate-password"

# Build and sign
yarn dist --mac
```

---

## Testing Strategy

### Unit Testing with Jest

```javascript
// test/unit/main/window-manager.test.js
const { createMainWindow } = require('../../../src/main/windows/main');
const { BrowserWindow } = require('electron');

jest.mock('electron', () => ({
  BrowserWindow: jest.fn(),
  app: {
    getPath: jest.fn(() => '/mock/path'),
    whenReady: jest.fn(() => Promise.resolve())
  }
}));

describe('Window Manager', () => {
  let mockWindow;

  beforeEach(() => {
    mockWindow = {
      loadFile: jest.fn(),
      loadURL: jest.fn(),
      on: jest.fn(),
      webContents: {
        openDevTools: jest.fn(),
        on: jest.fn()
      }
    };
    BrowserWindow.mockImplementation(() => mockWindow);
  });

  test('creates window with correct options', () => {
    createMainWindow();
    
    expect(BrowserWindow).toHaveBeenCalledWith(
      expect.objectContaining({
        width: expect.any(Number),
        height: expect.any(Number),
        webPreferences: expect.objectContaining({
          nodeIntegration: expect.any(Boolean)
        })
      })
    );
  });

  test('loads correct URL in development', () => {
    process.env.NODE_ENV = 'development';
    process.env.ELECTRON_WEBPACK_WDS_PORT = '9080';
    
    createMainWindow();
    
    expect(mockWindow.loadURL).toHaveBeenCalledWith('http://localhost:9080');
  });
});
```

### Integration Testing with Spectron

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
    const count = await app.client.getWindowCount();
    expect(count).toBe(1);
  });

  test('window has correct title', async () => {
    const title = await app.client.getTitle();
    expect(title).toBe('Electron Webpack Quick Start');
  });

  test('devtools are closed in production', async () => {
    const devToolsOpened = await app.browserWindow.isDevToolsOpened();
    expect(devToolsOpened).toBe(false);
  });
});
```

### E2E Testing with Playwright

```javascript
// test/e2e/user-flow.test.js
const { _electron: electron } = require('playwright');
const path = require('path');

describe('E2E User Flow', () => {
  let app;
  let page;

  beforeAll(async () => {
    app = await electron.launch({
      args: [path.join(__dirname, '../..')]
    });
    page = await app.firstWindow();
  });

  afterAll(async () => {
    await app.close();
  });

  test('user can create and complete a todo', async () => {
    // Create todo
    await page.fill('#todo-input', 'Test todo item');
    await page.click('#add-button');
    
    // Verify todo appears
    const todo = await page.textContent('.todo-item:first-child');
    expect(todo).toContain('Test todo item');
    
    // Complete todo
    await page.click('.todo-item:first-child input[type="checkbox"]');
    
    // Verify todo is marked complete
    const isComplete = await page.isChecked('.todo-item:first-child input[type="checkbox"]');
    expect(isComplete).toBe(true);
  });
});
```

### Test Configuration

```javascript
// jest.config.js
module.exports = {
  testEnvironment: 'node',
  transform: {
    '^.+\\.jsx?$': 'babel-jest',
    '^.+\\.vue$': '@vue/vue-jest'
  },
  moduleNameMapper: {
    '^@/(.*)$': '<rootDir>/src/$1',
    '\\.(css|less|scss|sass)$': 'identity-obj-proxy'
  },
  moduleFileExtensions: ['js', 'jsx', 'json', 'vue'],
  testMatch: [
    '**/test/**/*.test.js',
    '**/src/**/*.spec.js'
  ],
  collectCoverageFrom: [
    'src/**/*.js',
    '!src/main/index.js',
    '!**/node_modules/**'
  ],
  coverageThreshold: {
    global: {
      branches: 70,
      functions: 70,
      lines: 70,
      statements: 70
    }
  }
};
```

---

## Debugging Techniques

### Main Process Debugging

```javascript
// Enable debugging output
process.env.DEBUG = 'electron:*';

// Add debug statements
const debug = require('debug')('app:main');

debug('Starting application');
debug('Config loaded: %O', config);

// Launch with inspect flag
// package.json
{
  "scripts": {
    "debug": "electron --inspect=5858 .",
    "debug-brk": "electron --inspect-brk=5858 ."
  }
}
```

### Renderer Process Debugging

```javascript
// Open DevTools programmatically
mainWindow.webContents.openDevTools({ mode: 'detach' });

// Log to main process console
const { remote } = require('electron');
remote.getGlobal('console').log('Message from renderer');

// Use conditional debugging
if (process.env.NODE_ENV === 'development') {
  window.debug = {
    store: store,
    router: router,
    clearCache: () => {
      window.localStorage.clear();
      window.sessionStorage.clear();
    }
  };
}
```

### Performance Profiling

```javascript
// Main process profiling
const { performance } = require('perf_hooks');

const startTime = performance.now();
// ... operation ...
const endTime = performance.now();
console.log(`Operation took ${endTime - startTime} milliseconds`);

// Renderer process profiling
console.time('render');
renderComponent();
console.timeEnd('render');

// Memory profiling
if (process.env.NODE_ENV === 'development') {
  setInterval(() => {
    const usage = process.memoryUsage();
    console.log(`Memory: ${Math.round(usage.heapUsed / 1024 / 1024)} MB`);
  }, 5000);
}
```

### Error Tracking

```javascript
// Global error handler
process.on('uncaughtException', (error) => {
  console.error('Uncaught Exception:', error);
  // Send to error tracking service
  errorTracker.captureException(error);
});

// Renderer process errors
window.addEventListener('error', (event) => {
  console.error('Renderer Error:', event.error);
  // Send to main process
  ipcRenderer.send('renderer-error', {
    message: event.error.message,
    stack: event.error.stack
  });
});

// Promise rejection handling
process.on('unhandledRejection', (reason, promise) => {
  console.error('Unhandled Rejection:', reason);
});
```

---

## Performance Optimization

### Startup Optimization

```javascript
// Lazy load modules
let heavyModule;
function getHeavyModule() {
  if (!heavyModule) {
    heavyModule = require('heavy-module');
  }
  return heavyModule;
}

// Defer non-critical operations
app.whenReady().then(() => {
  createMainWindow();
  
  // Defer non-critical initialization
  setTimeout(() => {
    initializeAnalytics();
    checkForUpdates();
    loadPlugins();
  }, 1000);
});

// Optimize window creation
const windowOptions = {
  show: false, // Don't show until ready
  backgroundColor: '#fff',
  webPreferences: {
    preload: path.join(__dirname, 'preload.js'),
    nodeIntegration: false
  }
};

const window = new BrowserWindow(windowOptions);

window.once('ready-to-show', () => {
  window.show();
});
```

### Memory Management

```javascript
// Prevent memory leaks
class WindowManager {
  constructor() {
    this.windows = new Map();
  }

  createWindow(id, options) {
    const window = new BrowserWindow(options);
    
    // Clean up on close
    window.on('closed', () => {
      this.windows.delete(id);
      // Clear references
      window = null;
    });
    
    this.windows.set(id, window);
    return window;
  }

  destroyAllWindows() {
    this.windows.forEach(window => {
      if (!window.isDestroyed()) {
        window.destroy();
      }
    });
    this.windows.clear();
  }
}

// Optimize image loading
const sharp = require('sharp');

async function optimizeImage(inputPath, outputPath) {
  await sharp(inputPath)
    .resize(800, 600, { fit: 'inside' })
    .jpeg({ quality: 80 })
    .toFile(outputPath);
}
```

### Bundle Size Optimization

```javascript
// webpack.config.js
module.exports = {
  optimization: {
    splitChunks: {
      chunks: 'all',
      cacheGroups: {
        vendor: {
          test: /[\\/]node_modules[\\/]/,
          name: 'vendors',
          priority: 10
        },
        common: {
          minChunks: 2,
          priority: 5,
          reuseExistingChunk: true
        }
      }
    },
    minimize: true,
    usedExports: true
  },
  
  externals: {
    // Don't bundle these modules
    'electron': 'commonjs electron',
    'fs': 'commonjs fs',
    'path': 'commonjs path'
  }
};

// Dynamic imports for code splitting
const loadView = (viewName) => {
  return import(`./views/${viewName}.vue`)
    .then(module => module.default);
};
```

---

## Security Guidelines

### Security Checklist

```javascript
// ✅ DO: Enable context isolation
const window = new BrowserWindow({
  webPreferences: {
    contextIsolation: true,
    nodeIntegration: false,
    webSecurity: true,
    allowRunningInsecureContent: false,
    preload: path.join(__dirname, 'preload.js')
  }
});

// ✅ DO: Validate IPC inputs
ipcMain.handle('read-file', async (event, filePath) => {
  // Validate path
  const safePath = path.normalize(filePath);
  const resolvedPath = path.resolve(safePath);
  
  // Ensure path is within allowed directory
  const allowedDir = app.getPath('userData');
  if (!resolvedPath.startsWith(allowedDir)) {
    throw new Error('Access denied');
  }
  
  return fs.readFileSync(resolvedPath, 'utf-8');
});

// ✅ DO: Use CSP headers
window.webContents.session.webRequest.onHeadersReceived((details, callback) => {
  callback({
    responseHeaders: {
      ...details.responseHeaders,
      'Content-Security-Policy': [
        "default-src 'self'",
        "script-src 'self'",
        "style-src 'self' 'unsafe-inline'"
      ].join('; ')
    }
  });
});

// ❌ DON'T: Use nodeIntegration with remote content
// ❌ DON'T: Disable webSecurity
// ❌ DON'T: Use eval() or new Function()
// ❌ DON'T: Load remote content over HTTP
```

### Secure Storage

```javascript
// Use keytar for sensitive data
const keytar = require('keytar');

class SecureStorage {
  constructor() {
    this.service = 'MyElectronApp';
  }

  async setSecureValue(key, value) {
    await keytar.setPassword(this.service, key, value);
  }

  async getSecureValue(key) {
    return await keytar.getPassword(this.service, key);
  }

  async deleteSecureValue(key) {
    await keytar.deletePassword(this.service, key);
  }
}

// Encrypt local storage
const crypto = require('crypto');

class EncryptedStorage {
  constructor(secretKey) {
    this.algorithm = 'aes-256-gcm';
    this.secretKey = secretKey;
  }

  encrypt(text) {
    const iv = crypto.randomBytes(16);
    const cipher = crypto.createCipheriv(this.algorithm, this.secretKey, iv);
    
    let encrypted = cipher.update(text, 'utf8', 'hex');
    encrypted += cipher.final('hex');
    
    const authTag = cipher.getAuthTag();
    
    return iv.toString('hex') + ':' + authTag.toString('hex') + ':' + encrypted;
  }

  decrypt(encryptedData) {
    const parts = encryptedData.split(':');
    const iv = Buffer.from(parts[0], 'hex');
    const authTag = Buffer.from(parts[1], 'hex');
    const encrypted = parts[2];
    
    const decipher = crypto.createDecipheriv(this.algorithm, this.secretKey, iv);
    decipher.setAuthTag(authTag);
    
    let decrypted = decipher.update(encrypted, 'hex', 'utf8');
    decrypted += decipher.final('utf8');
    
    return decrypted;
  }
}
```

---

## Deployment

### Auto-Update Setup

```javascript
// main/updater.js
const { autoUpdater } = require('electron-updater');
const { dialog } = require('electron');

class AppUpdater {
  constructor() {
    autoUpdater.autoDownload = false;
    autoUpdater.logger = require('electron-log');
    
    this.setupEventListeners();
  }

  setupEventListeners() {
    autoUpdater.on('update-available', (info) => {
      dialog.showMessageBox({
        type: 'info',
        title: 'Update Available',
        message: `Version ${info.version} is available. Download now?`,
        buttons: ['Yes', 'No']
      }).then(result => {
        if (result.response === 0) {
          autoUpdater.downloadUpdate();
        }
      });
    });

    autoUpdater.on('download-progress', (progress) => {
      const message = `Downloaded ${Math.round(progress.percent)}%`;
      console.log(message);
      // Send progress to renderer
      this.sendToRenderer('download-progress', progress);
    });

    autoUpdater.on('update-downloaded', () => {
      dialog.showMessageBox({
        type: 'info',
        title: 'Update Ready',
        message: 'Update downloaded. Restart now?',
        buttons: ['Restart', 'Later']
      }).then(result => {
        if (result.response === 0) {
          autoUpdater.quitAndInstall();
        }
      });
    });

    autoUpdater.on('error', (error) => {
      console.error('Update error:', error);
    });
  }

  checkForUpdates() {
    autoUpdater.checkForUpdatesAndNotify();
  }

  sendToRenderer(channel, data) {
    if (global.mainWindow) {
      global.mainWindow.webContents.send(channel, data);
    }
  }
}

// Initialize updater
const appUpdater = new AppUpdater();

// Check for updates on startup
app.whenReady().then(() => {
  // Check after a delay to not slow down startup
  setTimeout(() => {
    appUpdater.checkForUpdates();
  }, 3000);
});
```

### CI/CD with GitHub Actions

```yaml
# .github/workflows/build.yml
name: Build and Release

on:
  push:
    tags:
      - 'v*'

jobs:
  build:
    strategy:
      matrix:
        os: [windows-latest, macos-latest, ubuntu-latest]
        
    runs-on: ${{ matrix.os }}
    
    steps:
      - uses: actions/checkout@v2
      
      - name: Setup Node.js
        uses: actions/setup-node@v2
        with:
          node-version: '16'
          
      - name: Install dependencies
        run: yarn install --frozen-lockfile
        
      - name: Run tests
        run: yarn test
        
      - name: Build application
        run: yarn dist
        env:
          GH_TOKEN: ${{ secrets.GITHUB_TOKEN }}
          
      - name: Upload artifacts
        uses: actions/upload-artifact@v2
        with:
          name: ${{ matrix.os }}-build
          path: dist/*
          
  release:
    needs: build
    runs-on: ubuntu-latest
    
    steps:
      - uses: actions/checkout@v2
      
      - name: Download artifacts
        uses: actions/download-artifact@v2
        
      - name: Create Release
        uses: softprops/action-gh-release@v1
        with:
          files: |
            windows-latest-build/*
            macos-latest-build/*
            ubuntu-latest-build/*
          token: ${{ secrets.GITHUB_TOKEN }}
```

### Distribution Channels

```javascript
// Configure auto-updater for different channels
const { app } = require('electron');

// Determine update channel
const channel = app.isPackaged 
  ? (app.getVersion().includes('beta') ? 'beta' : 'stable')
  : 'dev';

autoUpdater.channel = channel;
autoUpdater.allowPrerelease = channel !== 'stable';

// Different update servers for channels
const updateServers = {
  stable: 'https://releases.yourapp.com/stable',
  beta: 'https://releases.yourapp.com/beta',
  dev: 'https://releases.yourapp.com/dev'
};

autoUpdater.setFeedURL({
  provider: 'generic',
  url: updateServers[channel]
});
```

---

## Troubleshooting

### Common Issues and Solutions

#### Issue: Application won't start
```bash
# Clear electron cache
rm -rf ~/.electron

# Rebuild native modules
npm rebuild
# or
yarn install --force

# Check for port conflicts
lsof -i :9080  # Default dev server port
```

#### Issue: White screen on startup
```javascript
// Add error handling
window.webContents.on('did-fail-load', (event, errorCode, errorDescription) => {
  console.error('Failed to load:', errorDescription);
  // Load error page
  window.loadFile('error.html');
});

// Check console for errors
window.webContents.openDevTools();
```

#### Issue: Native module errors
```bash
# Rebuild for correct Electron version
npx electron-rebuild

# For specific module
npm rebuild sqlite3 --runtime=electron --target=13.1.7 --dist-url=https://electronjs.org/headers
```

#### Issue: Code signing fails
```bash
# macOS: Check certificate
security find-identity -v -p codesigning

# Windows: Check certificate
certutil -dump certificate.pfx
```

### Debug Logging

```javascript
// Enable verbose logging
const log = require('electron-log');

log.transports.file.level = 'debug';
log.transports.console.level = 'debug';

// Log locations
// macOS: ~/Library/Logs/{app name}/main.log
// Windows: %USERPROFILE%\AppData\Roaming\{app name}\logs\main.log
// Linux: ~/.config/{app name}/logs/main.log

// Add context to logs
log.info('Application started', {
  version: app.getVersion(),
  platform: process.platform,
  arch: process.arch,
  electron: process.versions.electron,
  node: process.versions.node
});
```

---

## Best Practices

### Code Organization

```javascript
// ✅ DO: Separate concerns
// main/services/userService.js
class UserService {
  async getUser(id) { /* ... */ }
  async updateUser(id, data) { /* ... */ }
}

// main/ipc/userHandlers.js
const userService = require('../services/userService');

function registerUserHandlers() {
  ipcMain.handle('get-user', (e, id) => userService.getUser(id));
  ipcMain.handle('update-user', (e, id, data) => userService.updateUser(id, data));
}

// ❌ DON'T: Mix concerns
// main/index.js
ipcMain.handle('get-user', async (event, id) => {
  // Don't put business logic in main file
  const db = new Database();
  const user = await db.query('SELECT * FROM users WHERE id = ?', [id]);
  return user;
});
```

### Error Handling

```javascript
// ✅ DO: Comprehensive error handling
class APIService {
  async request(endpoint, options) {
    try {
      const response = await fetch(endpoint, options);
      
      if (!response.ok) {
        throw new APIError(
          `API request failed: ${response.statusText}`,
          response.status,
          await response.text()
        );
      }
      
      return await response.json();
    } catch (error) {
      if (error instanceof APIError) {
        throw error;
      }
      
      // Network or parsing error
      throw new NetworkError(
        `Network request failed: ${error.message}`,
        error
      );
    }
  }
}

// Custom error classes
class APIError extends Error {
  constructor(message, statusCode, responseBody) {
    super(message);
    this.name = 'APIError';
    this.statusCode = statusCode;
    this.responseBody = responseBody;
  }
}
```

### Resource Management

```javascript
// ✅ DO: Clean up resources
class ResourceManager {
  constructor() {
    this.resources = new Set();
  }

  addResource(resource) {
    this.resources.add(resource);
    
    // Auto-cleanup on window close
    if (resource.window) {
      resource.window.on('closed', () => {
        this.removeResource(resource);
      });
    }
  }

  removeResource(resource) {
    if (resource.cleanup) {
      resource.cleanup();
    }
    this.resources.delete(resource);
  }

  cleanup() {
    this.resources.forEach(resource => {
      this.removeResource(resource);
    });
  }
}

// Use in app lifecycle
app.on('before-quit', () => {
  resourceManager.cleanup();
});
```

### Performance Monitoring

```javascript
// Monitor and optimize performance
class PerformanceMonitor {
  constructor() {
    this.metrics = new Map();
  }

  startTimer(label) {
    this.metrics.set(label, performance.now());
  }

  endTimer(label) {
    const start = this.metrics.get(label);
    if (start) {
      const duration = performance.now() - start;
      console.log(`${label}: ${duration.toFixed(2)}ms`);
      this.metrics.delete(label);
      
      // Alert if too slow
      if (duration > 1000) {
        console.warn(`${label} took longer than expected: ${duration.toFixed(2)}ms`);
      }
      
      return duration;
    }
  }

  measure(label, fn) {
    this.startTimer(label);
    const result = fn();
    
    if (result instanceof Promise) {
      return result.finally(() => this.endTimer(label));
    }
    
    this.endTimer(label);
    return result;
  }
}

const monitor = new PerformanceMonitor();

// Usage
monitor.measure('window-creation', () => {
  return createMainWindow();
});
```

---

## Conclusion

This development guide provides a comprehensive foundation for building professional Electron applications. Follow these guidelines to ensure your application is:

- **Performant**: Optimized startup, memory management, and rendering
- **Secure**: Following security best practices and guidelines
- **Maintainable**: Well-organized, tested, and documented
- **User-friendly**: Smooth experience with proper error handling and feedback

Continue to refer to this guide as you develop your application, and update it with your own learnings and best practices.