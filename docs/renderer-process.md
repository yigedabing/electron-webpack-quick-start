# Renderer Process Documentation

## Overview

The renderer process in Electron runs web pages and handles the user interface. Each renderer process is isolated and runs in a Chromium environment with access to web APIs and optionally Node.js APIs.

## Architecture

```
┌───────────────────────────────────────┐
│          Main Process                  │
│                                       │
│   ┌─────────────────────────────┐    │
│   │    BrowserWindow Instance   │    │
│   └─────────────────────────────┘    │
└───────────────────────────────────────┘
                │
                │ Creates
                ▼
┌───────────────────────────────────────┐
│         Renderer Process               │
│                                       │
│   ┌─────────────────────────────┐    │
│   │      Web Page Context       │    │
│   │   (HTML, CSS, JavaScript)   │    │
│   └─────────────────────────────┘    │
│                                       │
│   ┌─────────────────────────────┐    │
│   │        Vue.js App           │    │
│   └─────────────────────────────┘    │
│                                       │
│   ┌─────────────────────────────┐    │
│   │     Node.js APIs (if enabled)│    │
│   └─────────────────────────────┘    │
└───────────────────────────────────────┘
```

## Current Implementation

### Entry Point

**File:** `src/renderer/index.js`

The current renderer implementation creates a Vue.js welcome page:

```javascript
// Vue.js application initialization
new Vue({
  data: {
    versions: {
      electron: process.versions.electron,
      electronWebpack: require('electron-webpack/package.json').version
    }
  },
  methods: {
    open(url) {
      require('electron').shell.openExternal(url);
    }
  },
  template: `<!-- Vue template -->`
}).$mount('#app');
```

## Core Components

### 1. Vue.js Integration

#### Data Properties

```javascript
data: {
  // Application version information
  versions: {
    electron: process.versions.electron,          // Electron version
    electronWebpack: electronWebpackVersion       // electron-webpack version
  },
  
  // Application state
  appState: {
    isLoading: false,
    currentView: 'main',
    user: null
  },
  
  // UI state
  uiState: {
    sidebarVisible: true,
    theme: 'light',
    notifications: []
  }
}
```

#### Methods

```javascript
methods: {
  // Open external URLs
  open(url) {
    require('electron').shell.openExternal(url);
  },
  
  // IPC communication with main process
  sendToMain(channel, data) {
    const { ipcRenderer } = require('electron');
    ipcRenderer.send(channel, data);
  },
  
  // Handle main process responses
  handleMainResponse(channel, callback) {
    const { ipcRenderer } = require('electron');
    ipcRenderer.on(channel, (event, data) => {
      callback(data);
    });
  }
}
```

### 2. Component Structure

#### Main Application Component

```javascript
// components/App.vue
export default {
  name: 'App',
  data() {
    return {
      isReady: false,
      config: null
    };
  },
  
  async created() {
    // Initialize application
    await this.initialize();
  },
  
  methods: {
    async initialize() {
      try {
        // Load configuration
        this.config = await this.loadConfig();
        
        // Setup IPC listeners
        this.setupIPCListeners();
        
        // Mark as ready
        this.isReady = true;
      } catch (error) {
        console.error('Initialization failed:', error);
        this.$emit('error', error);
      }
    },
    
    setupIPCListeners() {
      const { ipcRenderer } = require('electron');
      
      // Listen for updates from main process
      ipcRenderer.on('config-updated', (event, config) => {
        this.config = config;
      });
      
      ipcRenderer.on('notification', (event, notification) => {
        this.showNotification(notification);
      });
    },
    
    async loadConfig() {
      const { ipcRenderer } = require('electron');
      return await ipcRenderer.invoke('get-config');
    },
    
    showNotification(notification) {
      // Display notification to user
      this.$notify({
        title: notification.title,
        message: notification.message,
        type: notification.type || 'info'
      });
    }
  },
  
  template: `
    <div id="app" v-if="isReady">
      <header-component />
      <sidebar-component v-if="uiState.sidebarVisible" />
      <main-content />
      <footer-component />
    </div>
    <loading-screen v-else />
  `
}
```

### 3. Inter-Process Communication (IPC)

#### Sending Messages to Main Process

```javascript
// renderer/services/ipc.js
const { ipcRenderer } = require('electron');

class IPCService {
  // Send message and wait for response
  async request(channel, data) {
    return new Promise((resolve, reject) => {
      // Create unique request ID
      const requestId = Date.now() + Math.random();
      
      // Setup one-time listener for response
      ipcRenderer.once(`${channel}-response-${requestId}`, (event, response) => {
        if (response.error) {
          reject(new Error(response.error));
        } else {
          resolve(response.data);
        }
      });
      
      // Send request with ID
      ipcRenderer.send(channel, { requestId, data });
      
      // Timeout after 30 seconds
      setTimeout(() => {
        reject(new Error('Request timeout'));
      }, 30000);
    });
  }
  
  // Send message without expecting response
  send(channel, data) {
    ipcRenderer.send(channel, data);
  }
  
  // Listen for messages from main process
  on(channel, callback) {
    ipcRenderer.on(channel, (event, data) => callback(data));
  }
  
  // Remove listener
  removeListener(channel, callback) {
    ipcRenderer.removeListener(channel, callback);
  }
  
  // Invoke main process handler and get result
  async invoke(channel, ...args) {
    return await ipcRenderer.invoke(channel, ...args);
  }
}

export default new IPCService();
```

#### Usage Example

```javascript
import ipc from './services/ipc';

// Request data from main process
async function loadUserData() {
  try {
    const userData = await ipc.invoke('get-user-data');
    return userData;
  } catch (error) {
    console.error('Failed to load user data:', error);
    throw error;
  }
}

// Send notification to main process
function notifyMainProcess(message) {
  ipc.send('notification', {
    type: 'info',
    message: message
  });
}

// Listen for updates
ipc.on('data-updated', (data) => {
  console.log('Data updated:', data);
  updateUI(data);
});
```

### 4. Window and Navigation

#### Window Controls

```javascript
// renderer/services/window.js
const { remote } = require('electron');

class WindowService {
  get currentWindow() {
    return remote.getCurrentWindow();
  }
  
  minimize() {
    this.currentWindow.minimize();
  }
  
  maximize() {
    if (this.currentWindow.isMaximized()) {
      this.currentWindow.unmaximize();
    } else {
      this.currentWindow.maximize();
    }
  }
  
  close() {
    this.currentWindow.close();
  }
  
  setFullScreen(flag) {
    this.currentWindow.setFullScreen(flag);
  }
  
  isFullScreen() {
    return this.currentWindow.isFullScreen();
  }
  
  reload() {
    this.currentWindow.reload();
  }
  
  openDevTools() {
    this.currentWindow.webContents.openDevTools();
  }
}

export default new WindowService();
```

#### Navigation Service

```javascript
// renderer/services/navigation.js
class NavigationService {
  constructor() {
    this.history = [];
    this.currentIndex = -1;
  }
  
  navigate(route) {
    // Add to history
    this.history = this.history.slice(0, this.currentIndex + 1);
    this.history.push(route);
    this.currentIndex++;
    
    // Navigate
    this.loadRoute(route);
  }
  
  back() {
    if (this.canGoBack()) {
      this.currentIndex--;
      this.loadRoute(this.history[this.currentIndex]);
    }
  }
  
  forward() {
    if (this.canGoForward()) {
      this.currentIndex++;
      this.loadRoute(this.history[this.currentIndex]);
    }
  }
  
  canGoBack() {
    return this.currentIndex > 0;
  }
  
  canGoForward() {
    return this.currentIndex < this.history.length - 1;
  }
  
  loadRoute(route) {
    // Implement route loading logic
    window.dispatchEvent(new CustomEvent('route-changed', { detail: route }));
  }
}

export default new NavigationService();
```

### 5. File System Access

```javascript
// renderer/services/filesystem.js
const { remote } = require('electron');
const fs = require('fs').promises;
const path = require('path');

class FileSystemService {
  async readFile(filePath) {
    try {
      const content = await fs.readFile(filePath, 'utf-8');
      return content;
    } catch (error) {
      console.error('Failed to read file:', error);
      throw error;
    }
  }
  
  async writeFile(filePath, content) {
    try {
      await fs.writeFile(filePath, content, 'utf-8');
      return true;
    } catch (error) {
      console.error('Failed to write file:', error);
      throw error;
    }
  }
  
  async selectFile(options = {}) {
    const result = await remote.dialog.showOpenDialog({
      properties: ['openFile'],
      filters: options.filters || [
        { name: 'All Files', extensions: ['*'] }
      ]
    });
    
    if (!result.canceled && result.filePaths.length > 0) {
      return result.filePaths[0];
    }
    return null;
  }
  
  async selectDirectory() {
    const result = await remote.dialog.showOpenDialog({
      properties: ['openDirectory']
    });
    
    if (!result.canceled && result.filePaths.length > 0) {
      return result.filePaths[0];
    }
    return null;
  }
  
  async saveFileDialog(defaultPath, filters) {
    const result = await remote.dialog.showSaveDialog({
      defaultPath,
      filters
    });
    
    if (!result.canceled) {
      return result.filePath;
    }
    return null;
  }
}

export default new FileSystemService();
```

## UI Components

### 1. Custom Window Frame

```html
<!-- components/WindowFrame.vue -->
<template>
  <div class="window-frame">
    <div class="window-controls">
      <button @click="minimize" class="control-btn minimize">
        <span>−</span>
      </button>
      <button @click="maximize" class="control-btn maximize">
        <span>□</span>
      </button>
      <button @click="close" class="control-btn close">
        <span>×</span>
      </button>
    </div>
    <div class="window-title">
      {{ title }}
    </div>
    <div class="window-menu">
      <slot name="menu"></slot>
    </div>
  </div>
</template>

<script>
import windowService from '../services/window';

export default {
  name: 'WindowFrame',
  props: {
    title: {
      type: String,
      default: 'Electron App'
    }
  },
  methods: {
    minimize() {
      windowService.minimize();
    },
    maximize() {
      windowService.maximize();
    },
    close() {
      windowService.close();
    }
  }
}
</script>

<style>
.window-frame {
  display: flex;
  align-items: center;
  height: 32px;
  background: #2c3e50;
  -webkit-app-region: drag;
}

.window-controls {
  display: flex;
  -webkit-app-region: no-drag;
}

.control-btn {
  width: 46px;
  height: 32px;
  border: none;
  background: transparent;
  color: white;
  cursor: pointer;
}

.control-btn:hover {
  background: rgba(255, 255, 255, 0.1);
}

.control-btn.close:hover {
  background: #e74c3c;
}

.window-title {
  flex: 1;
  text-align: center;
  color: white;
  font-size: 14px;
}
</style>
```

### 2. Notification System

```javascript
// components/NotificationSystem.vue
export default {
  name: 'NotificationSystem',
  data() {
    return {
      notifications: []
    };
  },
  
  created() {
    // Listen for notifications
    this.$root.$on('notify', this.addNotification);
  },
  
  methods: {
    addNotification(notification) {
      const id = Date.now();
      
      this.notifications.push({
        id,
        ...notification,
        timestamp: new Date()
      });
      
      // Auto-remove after timeout
      if (notification.timeout !== 0) {
        setTimeout(() => {
          this.removeNotification(id);
        }, notification.timeout || 5000);
      }
    },
    
    removeNotification(id) {
      const index = this.notifications.findIndex(n => n.id === id);
      if (index !== -1) {
        this.notifications.splice(index, 1);
      }
    }
  },
  
  template: `
    <div class="notification-container">
      <transition-group name="notification" tag="div">
        <div 
          v-for="notification in notifications"
          :key="notification.id"
          :class="['notification', notification.type]"
          @click="removeNotification(notification.id)"
        >
          <div class="notification-title">{{ notification.title }}</div>
          <div class="notification-message">{{ notification.message }}</div>
        </div>
      </transition-group>
    </div>
  `
}
```

## State Management with Vuex

### Store Configuration

```javascript
// store/index.js
import Vue from 'vue';
import Vuex from 'vuex';
import ipc from '../services/ipc';

Vue.use(Vuex);

export default new Vuex.Store({
  state: {
    user: null,
    settings: {
      theme: 'light',
      language: 'en',
      autoSave: true
    },
    isLoading: false,
    error: null
  },
  
  mutations: {
    SET_USER(state, user) {
      state.user = user;
    },
    
    SET_SETTINGS(state, settings) {
      state.settings = { ...state.settings, ...settings };
    },
    
    SET_LOADING(state, isLoading) {
      state.isLoading = isLoading;
    },
    
    SET_ERROR(state, error) {
      state.error = error;
    }
  },
  
  actions: {
    async loadUser({ commit }) {
      commit('SET_LOADING', true);
      try {
        const user = await ipc.invoke('get-user');
        commit('SET_USER', user);
      } catch (error) {
        commit('SET_ERROR', error.message);
      } finally {
        commit('SET_LOADING', false);
      }
    },
    
    async updateSettings({ commit, state }, newSettings) {
      commit('SET_SETTINGS', newSettings);
      
      // Persist to main process
      await ipc.invoke('save-settings', state.settings);
    }
  },
  
  getters: {
    isAuthenticated: state => !!state.user,
    isDarkTheme: state => state.settings.theme === 'dark',
    currentLanguage: state => state.settings.language
  }
});
```

## Styling and Themes

### Theme System

```javascript
// renderer/themes/index.js
const themes = {
  light: {
    primary: '#3498db',
    secondary: '#2ecc71',
    background: '#ffffff',
    surface: '#f5f5f5',
    text: '#2c3e50',
    textSecondary: '#7f8c8d'
  },
  
  dark: {
    primary: '#3498db',
    secondary: '#2ecc71',
    background: '#1a1a1a',
    surface: '#2c2c2c',
    text: '#ecf0f1',
    textSecondary: '#bdc3c7'
  }
};

export function applyTheme(themeName) {
  const theme = themes[themeName] || themes.light;
  const root = document.documentElement;
  
  Object.entries(theme).forEach(([key, value]) => {
    root.style.setProperty(`--color-${key}`, value);
  });
  
  // Save theme preference
  localStorage.setItem('theme', themeName);
}

export function loadTheme() {
  const savedTheme = localStorage.getItem('theme') || 'light';
  applyTheme(savedTheme);
  return savedTheme;
}
```

### CSS Variables

```css
/* styles/variables.css */
:root {
  /* Colors - dynamically set by theme */
  --color-primary: #3498db;
  --color-secondary: #2ecc71;
  --color-background: #ffffff;
  --color-surface: #f5f5f5;
  --color-text: #2c3e50;
  --color-text-secondary: #7f8c8d;
  
  /* Spacing */
  --spacing-xs: 4px;
  --spacing-sm: 8px;
  --spacing-md: 16px;
  --spacing-lg: 24px;
  --spacing-xl: 32px;
  
  /* Typography */
  --font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Oxygen, Ubuntu, Cantarell, 'Open Sans', 'Helvetica Neue', sans-serif;
  --font-size-xs: 12px;
  --font-size-sm: 14px;
  --font-size-md: 16px;
  --font-size-lg: 18px;
  --font-size-xl: 24px;
  
  /* Borders */
  --border-radius: 4px;
  --border-color: rgba(0, 0, 0, 0.1);
  
  /* Shadows */
  --shadow-sm: 0 1px 3px rgba(0, 0, 0, 0.12);
  --shadow-md: 0 4px 6px rgba(0, 0, 0, 0.16);
  --shadow-lg: 0 10px 20px rgba(0, 0, 0, 0.19);
  
  /* Transitions */
  --transition-fast: 150ms ease-in-out;
  --transition-normal: 300ms ease-in-out;
  --transition-slow: 500ms ease-in-out;
}

/* Dark theme overrides */
[data-theme="dark"] {
  --border-color: rgba(255, 255, 255, 0.1);
  --shadow-sm: 0 1px 3px rgba(0, 0, 0, 0.24);
  --shadow-md: 0 4px 6px rgba(0, 0, 0, 0.32);
  --shadow-lg: 0 10px 20px rgba(0, 0, 0, 0.38);
}
```

## Performance Optimization

### 1. Virtual Scrolling

```javascript
// components/VirtualList.vue
export default {
  name: 'VirtualList',
  props: {
    items: Array,
    itemHeight: Number,
    buffer: {
      type: Number,
      default: 5
    }
  },
  
  data() {
    return {
      scrollTop: 0,
      containerHeight: 0
    };
  },
  
  computed: {
    visibleRange() {
      const start = Math.floor(this.scrollTop / this.itemHeight);
      const end = Math.ceil((this.scrollTop + this.containerHeight) / this.itemHeight);
      
      return {
        start: Math.max(0, start - this.buffer),
        end: Math.min(this.items.length, end + this.buffer)
      };
    },
    
    visibleItems() {
      return this.items.slice(this.visibleRange.start, this.visibleRange.end);
    },
    
    spacerHeight() {
      return this.visibleRange.start * this.itemHeight;
    },
    
    totalHeight() {
      return this.items.length * this.itemHeight;
    }
  },
  
  methods: {
    handleScroll(event) {
      this.scrollTop = event.target.scrollTop;
    },
    
    updateContainerHeight() {
      this.containerHeight = this.$refs.container.clientHeight;
    }
  },
  
  mounted() {
    this.updateContainerHeight();
    window.addEventListener('resize', this.updateContainerHeight);
  },
  
  beforeDestroy() {
    window.removeEventListener('resize', this.updateContainerHeight);
  }
}
```

### 2. Lazy Loading

```javascript
// components/LazyComponent.vue
export default {
  name: 'LazyComponent',
  props: {
    component: String
  },
  
  data() {
    return {
      loadedComponent: null
    };
  },
  
  created() {
    // Use IntersectionObserver for lazy loading
    this.$nextTick(() => {
      const observer = new IntersectionObserver(
        entries => {
          if (entries[0].isIntersecting) {
            this.loadComponent();
            observer.disconnect();
          }
        },
        { threshold: 0.1 }
      );
      
      observer.observe(this.$el);
    });
  },
  
  methods: {
    async loadComponent() {
      const module = await import(`../components/${this.component}.vue`);
      this.loadedComponent = module.default;
    }
  },
  
  template: `
    <div>
      <component v-if="loadedComponent" :is="loadedComponent" />
      <div v-else class="placeholder">Loading...</div>
    </div>
  `
}
```

### 3. Debouncing and Throttling

```javascript
// utils/performance.js
export function debounce(func, wait) {
  let timeout;
  return function executedFunction(...args) {
    const later = () => {
      clearTimeout(timeout);
      func(...args);
    };
    clearTimeout(timeout);
    timeout = setTimeout(later, wait);
  };
}

export function throttle(func, limit) {
  let inThrottle;
  return function(...args) {
    if (!inThrottle) {
      func.apply(this, args);
      inThrottle = true;
      setTimeout(() => inThrottle = false, limit);
    }
  };
}

// Usage
import { debounce, throttle } from './utils/performance';

export default {
  methods: {
    // Debounce search input
    handleSearch: debounce(function(query) {
      this.performSearch(query);
    }, 500),
    
    // Throttle scroll events
    handleScroll: throttle(function(event) {
      this.updateScrollPosition(event.target.scrollTop);
    }, 100)
  }
}
```

## Security

### 1. Content Security Policy

```javascript
// Set CSP meta tag
document.head.insertAdjacentHTML('afterbegin', `
  <meta http-equiv="Content-Security-Policy" content="
    default-src 'self';
    script-src 'self' 'unsafe-inline';
    style-src 'self' 'unsafe-inline';
    img-src 'self' data: https:;
    font-src 'self' data:;
    connect-src 'self' https://api.example.com;
  ">
`);
```

### 2. Input Sanitization

```javascript
// utils/sanitize.js
import DOMPurify from 'dompurify';

export function sanitizeHTML(dirty) {
  return DOMPurify.sanitize(dirty, {
    ALLOWED_TAGS: ['b', 'i', 'em', 'strong', 'a', 'p', 'br'],
    ALLOWED_ATTR: ['href', 'title', 'target']
  });
}

export function escapeHTML(unsafe) {
  return unsafe
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#039;');
}

// Usage in component
export default {
  methods: {
    displayUserContent(content) {
      return sanitizeHTML(content);
    }
  }
}
```

### 3. Secure IPC Communication

```javascript
// Whitelist allowed IPC channels
const ALLOWED_CHANNELS = [
  'get-user-data',
  'save-settings',
  'open-file',
  'save-file'
];

// Validate IPC messages
function validateIPCMessage(channel, data) {
  if (!ALLOWED_CHANNELS.includes(channel)) {
    throw new Error(`Unauthorized IPC channel: ${channel}`);
  }
  
  // Additional validation based on channel
  switch (channel) {
    case 'save-file':
      if (!data.path || !data.content) {
        throw new Error('Invalid save-file data');
      }
      break;
    // Add more validation as needed
  }
  
  return true;
}

// Secure IPC wrapper
export function secureIPC(channel, data) {
  try {
    validateIPCMessage(channel, data);
    return ipcRenderer.invoke(channel, data);
  } catch (error) {
    console.error('IPC validation failed:', error);
    throw error;
  }
}
```

## Testing

### Unit Tests

```javascript
// test/renderer/components/App.test.js
import { mount } from '@vue/test-utils';
import App from '../../../src/renderer/components/App.vue';

describe('App Component', () => {
  test('initializes correctly', async () => {
    const wrapper = mount(App);
    
    // Wait for initialization
    await wrapper.vm.$nextTick();
    
    expect(wrapper.vm.isReady).toBe(true);
    expect(wrapper.find('#app').exists()).toBe(true);
  });
  
  test('handles IPC messages', () => {
    const wrapper = mount(App);
    const mockData = { test: 'data' };
    
    // Simulate IPC message
    wrapper.vm.handleMainResponse('test-channel', mockData);
    
    expect(wrapper.emitted('data-received')).toBeTruthy();
    expect(wrapper.emitted('data-received')[0][0]).toEqual(mockData);
  });
});
```

### Integration Tests

```javascript
// test/renderer/integration/ipc.test.js
import IPCService from '../../../src/renderer/services/ipc';

// Mock Electron IPC
jest.mock('electron', () => ({
  ipcRenderer: {
    send: jest.fn(),
    on: jest.fn(),
    once: jest.fn(),
    invoke: jest.fn()
  }
}));

describe('IPC Service', () => {
  test('sends messages correctly', () => {
    const { ipcRenderer } = require('electron');
    const testData = { message: 'test' };
    
    IPCService.send('test-channel', testData);
    
    expect(ipcRenderer.send).toHaveBeenCalledWith('test-channel', testData);
  });
  
  test('invokes main process handlers', async () => {
    const { ipcRenderer } = require('electron');
    const mockResponse = { success: true };
    
    ipcRenderer.invoke.mockResolvedValue(mockResponse);
    
    const result = await IPCService.invoke('test-handler');
    
    expect(result).toEqual(mockResponse);
  });
});
```

## Debugging

### DevTools Extensions

```javascript
// Install Vue DevTools
if (isDevelopment) {
  const { default: installExtension, VUEJS_DEVTOOLS } = require('electron-devtools-installer');
  
  app.whenReady().then(() => {
    installExtension(VUEJS_DEVTOOLS)
      .then((name) => console.log(`Added Extension: ${name}`))
      .catch((err) => console.log('An error occurred: ', err));
  });
}
```

### Console Helpers

```javascript
// renderer/debug.js
window.debug = {
  // Log IPC messages
  logIPC: true,
  
  // Get current state
  getState() {
    return window.app.$store.state;
  },
  
  // Trigger actions
  dispatch(action, payload) {
    return window.app.$store.dispatch(action, payload);
  },
  
  // Send IPC message
  sendIPC(channel, data) {
    const { ipcRenderer } = require('electron');
    ipcRenderer.send(channel, data);
  },
  
  // Reload with cache clear
  hardReload() {
    const { webFrame } = require('electron');
    webFrame.clearCache();
    window.location.reload();
  }
};
```

## Resources

- [Vue.js Documentation](https://vuejs.org/v2/guide/)
- [Electron Renderer Process](https://www.electronjs.org/docs/tutorial/quick-start#renderer-process)
- [Electron IPC Communication](https://www.electronjs.org/docs/api/ipc-renderer)
- [Web APIs Reference](https://developer.mozilla.org/en-US/docs/Web/API)