# Usage Examples and Code Snippets

## Table of Contents

1. [Application Setup](#application-setup)
2. [Window Management](#window-management)
3. [IPC Communication](#ipc-communication)
4. [File Operations](#file-operations)
5. [User Interface](#user-interface)
6. [State Management](#state-management)
7. [Database Integration](#database-integration)
8. [API Integration](#api-integration)
9. [Authentication](#authentication)
10. [Real-world Applications](#real-world-applications)

---

## Application Setup

### Basic Electron Application

```javascript
// main/index.js
const { app, BrowserWindow } = require('electron');
const path = require('path');

let mainWindow;

function createWindow() {
  mainWindow = new BrowserWindow({
    width: 1200,
    height: 800,
    webPreferences: {
      nodeIntegration: false,
      contextIsolation: true,
      preload: path.join(__dirname, 'preload.js')
    }
  });

  mainWindow.loadFile('index.html');
  
  mainWindow.on('closed', () => {
    mainWindow = null;
  });
}

app.whenReady().then(createWindow);

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') {
    app.quit();
  }
});

app.on('activate', () => {
  if (mainWindow === null) {
    createWindow();
  }
});
```

### Preload Script Setup

```javascript
// preload.js
const { contextBridge, ipcRenderer } = require('electron');

// Expose protected methods that allow the renderer process
// to use the ipcRenderer without exposing the entire object
contextBridge.exposeInMainWorld('api', {
  send: (channel, data) => {
    const validChannels = ['toMain'];
    if (validChannels.includes(channel)) {
      ipcRenderer.send(channel, data);
    }
  },
  receive: (channel, func) => {
    const validChannels = ['fromMain'];
    if (validChannels.includes(channel)) {
      ipcRenderer.on(channel, (event, ...args) => func(...args));
    }
  }
});
```

---

## Window Management

### Multiple Window Management

```javascript
// main/windowManager.js
const { BrowserWindow } = require('electron');

class WindowManager {
  constructor() {
    this.windows = new Map();
  }

  createWindow(name, options = {}) {
    if (this.windows.has(name)) {
      this.windows.get(name).focus();
      return this.windows.get(name);
    }

    const defaultOptions = {
      width: 800,
      height: 600,
      webPreferences: {
        nodeIntegration: false,
        contextIsolation: true
      }
    };

    const window = new BrowserWindow({ ...defaultOptions, ...options });
    
    window.on('closed', () => {
      this.windows.delete(name);
    });

    this.windows.set(name, window);
    return window;
  }

  getWindow(name) {
    return this.windows.get(name);
  }

  closeWindow(name) {
    const window = this.windows.get(name);
    if (window && !window.isDestroyed()) {
      window.close();
    }
  }

  closeAllWindows() {
    this.windows.forEach(window => {
      if (!window.isDestroyed()) {
        window.close();
      }
    });
  }
}

// Usage
const windowManager = new WindowManager();

// Create main window
const mainWindow = windowManager.createWindow('main', {
  width: 1200,
  height: 800,
  title: 'Main Application'
});

// Create settings window
const settingsWindow = windowManager.createWindow('settings', {
  width: 600,
  height: 400,
  parent: mainWindow,
  modal: true,
  title: 'Settings'
});
```

### Frameless Window with Custom Controls

```javascript
// main/framelessWindow.js
function createFramelessWindow() {
  const window = new BrowserWindow({
    width: 1000,
    height: 700,
    frame: false,
    transparent: true,
    webPreferences: {
      nodeIntegration: false,
      contextIsolation: true
    }
  });

  // Handle window controls from renderer
  ipcMain.on('window-minimize', () => {
    window.minimize();
  });

  ipcMain.on('window-maximize', () => {
    if (window.isMaximized()) {
      window.unmaximize();
    } else {
      window.maximize();
    }
  });

  ipcMain.on('window-close', () => {
    window.close();
  });

  return window;
}

// renderer/windowControls.js
document.getElementById('minimize-btn').addEventListener('click', () => {
  window.api.send('window-minimize');
});

document.getElementById('maximize-btn').addEventListener('click', () => {
  window.api.send('window-maximize');
});

document.getElementById('close-btn').addEventListener('click', () => {
  window.api.send('window-close');
});
```

---

## IPC Communication

### Bidirectional Communication

```javascript
// main/ipcHandlers.js
const { ipcMain } = require('electron');

// Handle synchronous message
ipcMain.on('sync-message', (event, arg) => {
  console.log('Sync message received:', arg);
  event.returnValue = 'Sync response';
});

// Handle asynchronous message
ipcMain.on('async-message', (event, arg) => {
  console.log('Async message received:', arg);
  
  // Simulate async operation
  setTimeout(() => {
    event.reply('async-reply', 'Async response after 2 seconds');
  }, 2000);
});

// Handle invoke (recommended for async)
ipcMain.handle('invoke-message', async (event, arg) => {
  console.log('Invoke message received:', arg);
  
  // Simulate async operation
  const result = await someAsyncOperation(arg);
  return result;
});

async function someAsyncOperation(data) {
  return new Promise(resolve => {
    setTimeout(() => {
      resolve(`Processed: ${data}`);
    }, 1000);
  });
}

// renderer/ipcClient.js
// Synchronous (blocks renderer process - not recommended)
const syncResult = window.api.sendSync('sync-message', 'Hello');
console.log('Sync result:', syncResult);

// Asynchronous with callback
window.api.send('async-message', 'Hello');
window.api.receive('async-reply', (data) => {
  console.log('Async reply received:', data);
});

// Invoke (recommended)
async function invokeExample() {
  try {
    const result = await window.api.invoke('invoke-message', 'Hello');
    console.log('Invoke result:', result);
  } catch (error) {
    console.error('Invoke error:', error);
  }
}
```

### Complex Data Transfer

```javascript
// main/dataTransfer.js
const { ipcMain } = require('electron');

// Transfer large data efficiently
ipcMain.handle('get-large-data', async (event, options) => {
  const data = await generateLargeDataset(options);
  
  // For very large data, consider streaming
  if (data.length > 1000000) {
    return streamLargeData(event, data);
  }
  
  return data;
});

function streamLargeData(event, data) {
  const chunkSize = 10000;
  const chunks = [];
  
  for (let i = 0; i < data.length; i += chunkSize) {
    chunks.push(data.slice(i, i + chunkSize));
  }
  
  // Send metadata first
  event.sender.send('stream-start', {
    totalChunks: chunks.length,
    totalSize: data.length
  });
  
  // Send chunks
  chunks.forEach((chunk, index) => {
    event.sender.send('stream-chunk', {
      index,
      chunk,
      isLast: index === chunks.length - 1
    });
  });
  
  return { streaming: true };
}

// renderer/dataReceiver.js
let receivedChunks = [];
let expectedChunks = 0;

window.api.receive('stream-start', (metadata) => {
  expectedChunks = metadata.totalChunks;
  receivedChunks = new Array(expectedChunks);
  console.log(`Receiving ${expectedChunks} chunks...`);
});

window.api.receive('stream-chunk', (data) => {
  receivedChunks[data.index] = data.chunk;
  
  if (data.isLast) {
    const completeData = receivedChunks.flat();
    console.log('Data received completely:', completeData);
    processData(completeData);
  }
});
```

---

## File Operations

### File Explorer Integration

```javascript
// main/fileExplorer.js
const { dialog, shell, ipcMain } = require('electron');
const fs = require('fs').promises;
const path = require('path');

// Open file picker
ipcMain.handle('open-file-dialog', async (event, options = {}) => {
  const defaultOptions = {
    properties: ['openFile'],
    filters: [
      { name: 'All Files', extensions: ['*'] }
    ]
  };
  
  const result = await dialog.showOpenDialog({
    ...defaultOptions,
    ...options
  });
  
  if (result.canceled) {
    return null;
  }
  
  const filePath = result.filePaths[0];
  const content = await fs.readFile(filePath, 'utf-8');
  
  return {
    path: filePath,
    name: path.basename(filePath),
    content: content
  };
});

// Save file
ipcMain.handle('save-file', async (event, { path: filePath, content }) => {
  try {
    await fs.writeFile(filePath, content, 'utf-8');
    return { success: true, path: filePath };
  } catch (error) {
    return { success: false, error: error.message };
  }
});

// Save as dialog
ipcMain.handle('save-file-dialog', async (event, { content, defaultPath }) => {
  const result = await dialog.showSaveDialog({
    defaultPath,
    filters: [
      { name: 'Text Files', extensions: ['txt'] },
      { name: 'All Files', extensions: ['*'] }
    ]
  });
  
  if (result.canceled) {
    return null;
  }
  
  await fs.writeFile(result.filePath, content, 'utf-8');
  return { path: result.filePath };
});

// Show item in folder
ipcMain.handle('show-in-folder', async (event, filePath) => {
  shell.showItemInFolder(filePath);
});

// renderer/fileOperations.js
// Open file
async function openFile() {
  const file = await window.api.invoke('open-file-dialog', {
    filters: [
      { name: 'Text Files', extensions: ['txt', 'md'] }
    ]
  });
  
  if (file) {
    console.log('Opened file:', file.name);
    document.getElementById('editor').value = file.content;
  }
}

// Save file
async function saveFile(content) {
  const result = await window.api.invoke('save-file-dialog', {
    content,
    defaultPath: 'document.txt'
  });
  
  if (result) {
    console.log('File saved to:', result.path);
  }
}
```

### Watch File Changes

```javascript
// main/fileWatcher.js
const fs = require('fs');
const path = require('path');
const { ipcMain } = require('electron');

class FileWatcher {
  constructor() {
    this.watchers = new Map();
  }

  watch(filePath, callback) {
    if (this.watchers.has(filePath)) {
      this.unwatch(filePath);
    }

    const watcher = fs.watch(filePath, (eventType, filename) => {
      if (eventType === 'change') {
        fs.readFile(filePath, 'utf-8', (err, content) => {
          if (!err) {
            callback({
              path: filePath,
              content,
              timestamp: new Date()
            });
          }
        });
      }
    });

    this.watchers.set(filePath, watcher);
    return watcher;
  }

  unwatch(filePath) {
    const watcher = this.watchers.get(filePath);
    if (watcher) {
      watcher.close();
      this.watchers.delete(filePath);
    }
  }

  unwatchAll() {
    this.watchers.forEach(watcher => watcher.close());
    this.watchers.clear();
  }
}

const fileWatcher = new FileWatcher();

// Setup IPC handlers
ipcMain.handle('watch-file', (event, filePath) => {
  fileWatcher.watch(filePath, (data) => {
    event.sender.send('file-changed', data);
  });
});

ipcMain.handle('unwatch-file', (event, filePath) => {
  fileWatcher.unwatch(filePath);
});
```

---

## User Interface

### Modern Dashboard Layout

```html
<!-- renderer/dashboard.html -->
<!DOCTYPE html>
<html>
<head>
  <meta charset="UTF-8">
  <title>Dashboard</title>
  <link rel="stylesheet" href="styles/dashboard.css">
</head>
<body>
  <div class="dashboard">
    <aside class="sidebar">
      <div class="sidebar-header">
        <img src="assets/logo.svg" alt="Logo">
        <h2>MyApp</h2>
      </div>
      <nav class="sidebar-nav">
        <a href="#" class="nav-item active" data-view="overview">
          <span class="icon">📊</span>
          <span>Overview</span>
        </a>
        <a href="#" class="nav-item" data-view="analytics">
          <span class="icon">📈</span>
          <span>Analytics</span>
        </a>
        <a href="#" class="nav-item" data-view="settings">
          <span class="icon">⚙️</span>
          <span>Settings</span>
        </a>
      </nav>
    </aside>
    
    <main class="main-content">
      <header class="top-bar">
        <div class="search-box">
          <input type="text" placeholder="Search...">
        </div>
        <div class="user-menu">
          <img src="assets/avatar.jpg" alt="User" class="avatar">
          <span>John Doe</span>
        </div>
      </header>
      
      <div class="content" id="content">
        <!-- Dynamic content loaded here -->
      </div>
    </main>
  </div>
  
  <script src="scripts/dashboard.js"></script>
</body>
</html>
```

```css
/* styles/dashboard.css */
* {
  margin: 0;
  padding: 0;
  box-sizing: border-box;
}

body {
  font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Oxygen, Ubuntu, sans-serif;
  background: #f5f7fa;
  color: #2c3e50;
}

.dashboard {
  display: flex;
  height: 100vh;
}

.sidebar {
  width: 250px;
  background: #2c3e50;
  color: white;
  display: flex;
  flex-direction: column;
}

.sidebar-header {
  padding: 20px;
  display: flex;
  align-items: center;
  gap: 10px;
  border-bottom: 1px solid rgba(255, 255, 255, 0.1);
}

.sidebar-header img {
  width: 40px;
  height: 40px;
}

.sidebar-nav {
  flex: 1;
  padding: 20px 0;
}

.nav-item {
  display: flex;
  align-items: center;
  gap: 15px;
  padding: 12px 20px;
  color: rgba(255, 255, 255, 0.8);
  text-decoration: none;
  transition: all 0.3s ease;
}

.nav-item:hover {
  background: rgba(255, 255, 255, 0.1);
  color: white;
}

.nav-item.active {
  background: #3498db;
  color: white;
}

.main-content {
  flex: 1;
  display: flex;
  flex-direction: column;
}

.top-bar {
  background: white;
  padding: 15px 30px;
  display: flex;
  justify-content: space-between;
  align-items: center;
  box-shadow: 0 2px 4px rgba(0, 0, 0, 0.1);
}

.search-box input {
  padding: 8px 15px;
  border: 1px solid #ddd;
  border-radius: 20px;
  width: 300px;
  outline: none;
}

.user-menu {
  display: flex;
  align-items: center;
  gap: 10px;
}

.avatar {
  width: 32px;
  height: 32px;
  border-radius: 50%;
}

.content {
  flex: 1;
  padding: 30px;
  overflow-y: auto;
}
```

### Data Visualization with Chart.js

```javascript
// renderer/charts.js
import Chart from 'chart.js/auto';

// Line chart example
function createLineChart(canvasId, data) {
  const ctx = document.getElementById(canvasId).getContext('2d');
  
  return new Chart(ctx, {
    type: 'line',
    data: {
      labels: data.labels,
      datasets: [{
        label: 'Revenue',
        data: data.values,
        borderColor: '#3498db',
        backgroundColor: 'rgba(52, 152, 219, 0.1)',
        borderWidth: 2,
        tension: 0.4
      }]
    },
    options: {
      responsive: true,
      plugins: {
        legend: {
          display: true,
          position: 'top'
        },
        tooltip: {
          mode: 'index',
          intersect: false
        }
      },
      scales: {
        y: {
          beginAtZero: true,
          ticks: {
            callback: function(value) {
              return '$' + value.toLocaleString();
            }
          }
        }
      }
    }
  });
}

// Real-time updating chart
class RealtimeChart {
  constructor(canvasId, maxDataPoints = 20) {
    this.maxDataPoints = maxDataPoints;
    this.chart = new Chart(document.getElementById(canvasId).getContext('2d'), {
      type: 'line',
      data: {
        labels: [],
        datasets: [{
          label: 'Real-time Data',
          data: [],
          borderColor: '#2ecc71',
          borderWidth: 2,
          fill: false
        }]
      },
      options: {
        responsive: true,
        animation: {
          duration: 0
        },
        scales: {
          x: {
            display: true
          },
          y: {
            beginAtZero: true
          }
        }
      }
    });
  }

  addData(label, value) {
    const data = this.chart.data;
    
    data.labels.push(label);
    data.datasets[0].data.push(value);
    
    // Keep only last N data points
    if (data.labels.length > this.maxDataPoints) {
      data.labels.shift();
      data.datasets[0].data.shift();
    }
    
    this.chart.update();
  }
}

// Usage
const realtimeChart = new RealtimeChart('realtime-canvas');

// Simulate real-time data
setInterval(() => {
  const now = new Date();
  const label = `${now.getHours()}:${now.getMinutes()}:${now.getSeconds()}`;
  const value = Math.random() * 100;
  
  realtimeChart.addData(label, value);
}, 1000);
```

---

## State Management

### Redux Integration

```javascript
// renderer/store/store.js
import { createStore, combineReducers, applyMiddleware } from 'redux';
import thunk from 'redux-thunk';

// Actions
const SET_USER = 'SET_USER';
const SET_LOADING = 'SET_LOADING';
const SET_ERROR = 'SET_ERROR';

// Action creators
export const setUser = (user) => ({
  type: SET_USER,
  payload: user
});

export const setLoading = (loading) => ({
  type: SET_LOADING,
  payload: loading
});

export const setError = (error) => ({
  type: SET_ERROR,
  payload: error
});

// Async action creator
export const loginUser = (credentials) => async (dispatch) => {
  dispatch(setLoading(true));
  try {
    const user = await window.api.invoke('login', credentials);
    dispatch(setUser(user));
    dispatch(setError(null));
  } catch (error) {
    dispatch(setError(error.message));
  } finally {
    dispatch(setLoading(false));
  }
};

// Reducers
const userReducer = (state = null, action) => {
  switch (action.type) {
    case SET_USER:
      return action.payload;
    default:
      return state;
  }
};

const uiReducer = (state = { loading: false, error: null }, action) => {
  switch (action.type) {
    case SET_LOADING:
      return { ...state, loading: action.payload };
    case SET_ERROR:
      return { ...state, error: action.payload };
    default:
      return state;
  }
};

// Combine reducers
const rootReducer = combineReducers({
  user: userReducer,
  ui: uiReducer
});

// Create store with middleware
const store = createStore(rootReducer, applyMiddleware(thunk));

// Sync with main process
store.subscribe(() => {
  const state = store.getState();
  window.api.send('state-changed', state);
});

export default store;
```

### MobX State Management

```javascript
// renderer/store/mobxStore.js
import { makeAutoObservable, runInAction } from 'mobx';

class AppStore {
  user = null;
  todos = [];
  isLoading = false;
  error = null;

  constructor() {
    makeAutoObservable(this);
    this.loadInitialData();
  }

  async loadInitialData() {
    this.isLoading = true;
    try {
      const data = await window.api.invoke('get-initial-data');
      runInAction(() => {
        this.user = data.user;
        this.todos = data.todos;
      });
    } catch (error) {
      runInAction(() => {
        this.error = error.message;
      });
    } finally {
      runInAction(() => {
        this.isLoading = false;
      });
    }
  }

  async addTodo(text) {
    const todo = {
      id: Date.now(),
      text,
      completed: false,
      createdAt: new Date()
    };

    this.todos.push(todo);

    try {
      await window.api.invoke('save-todo', todo);
    } catch (error) {
      // Rollback on error
      const index = this.todos.findIndex(t => t.id === todo.id);
      if (index !== -1) {
        this.todos.splice(index, 1);
      }
      throw error;
    }
  }

  toggleTodo(id) {
    const todo = this.todos.find(t => t.id === id);
    if (todo) {
      todo.completed = !todo.completed;
      window.api.send('update-todo', todo);
    }
  }

  deleteTodo(id) {
    const index = this.todos.findIndex(t => t.id === id);
    if (index !== -1) {
      const deleted = this.todos.splice(index, 1)[0];
      window.api.send('delete-todo', deleted.id);
    }
  }

  get completedTodos() {
    return this.todos.filter(t => t.completed);
  }

  get pendingTodos() {
    return this.todos.filter(t => !t.completed);
  }
}

const appStore = new AppStore();
export default appStore;

// React component using MobX
import { observer } from 'mobx-react-lite';

const TodoList = observer(() => {
  const { todos, addTodo, toggleTodo, deleteTodo } = appStore;

  return (
    <div>
      <h2>Todo List ({todos.length})</h2>
      <ul>
        {todos.map(todo => (
          <li key={todo.id}>
            <input
              type="checkbox"
              checked={todo.completed}
              onChange={() => toggleTodo(todo.id)}
            />
            <span>{todo.text}</span>
            <button onClick={() => deleteTodo(todo.id)}>Delete</button>
          </li>
        ))}
      </ul>
    </div>
  );
});
```

---

## Database Integration

### SQLite Integration

```javascript
// main/database.js
const sqlite3 = require('sqlite3').verbose();
const path = require('path');
const { app } = require('electron');

class Database {
  constructor() {
    const dbPath = path.join(app.getPath('userData'), 'database.db');
    this.db = new sqlite3.Database(dbPath);
    this.initialize();
  }

  initialize() {
    this.db.serialize(() => {
      // Create tables
      this.db.run(`
        CREATE TABLE IF NOT EXISTS users (
          id INTEGER PRIMARY KEY AUTOINCREMENT,
          username TEXT UNIQUE NOT NULL,
          email TEXT UNIQUE NOT NULL,
          created_at DATETIME DEFAULT CURRENT_TIMESTAMP
        )
      `);

      this.db.run(`
        CREATE TABLE IF NOT EXISTS todos (
          id INTEGER PRIMARY KEY AUTOINCREMENT,
          user_id INTEGER,
          title TEXT NOT NULL,
          completed BOOLEAN DEFAULT 0,
          created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
          FOREIGN KEY (user_id) REFERENCES users (id)
        )
      `);
    });
  }

  // Generic query method
  query(sql, params = []) {
    return new Promise((resolve, reject) => {
      this.db.all(sql, params, (err, rows) => {
        if (err) reject(err);
        else resolve(rows);
      });
    });
  }

  // Generic run method for INSERT/UPDATE/DELETE
  run(sql, params = []) {
    return new Promise((resolve, reject) => {
      this.db.run(sql, params, function(err) {
        if (err) reject(err);
        else resolve({ id: this.lastID, changes: this.changes });
      });
    });
  }

  // User operations
  async createUser(username, email) {
    return this.run(
      'INSERT INTO users (username, email) VALUES (?, ?)',
      [username, email]
    );
  }

  async getUser(id) {
    const users = await this.query('SELECT * FROM users WHERE id = ?', [id]);
    return users[0];
  }

  // Todo operations
  async createTodo(userId, title) {
    return this.run(
      'INSERT INTO todos (user_id, title) VALUES (?, ?)',
      [userId, title]
    );
  }

  async getTodos(userId) {
    return this.query(
      'SELECT * FROM todos WHERE user_id = ? ORDER BY created_at DESC',
      [userId]
    );
  }

  async updateTodo(id, completed) {
    return this.run(
      'UPDATE todos SET completed = ? WHERE id = ?',
      [completed ? 1 : 0, id]
    );
  }

  async deleteTodo(id) {
    return this.run('DELETE FROM todos WHERE id = ?', [id]);
  }

  close() {
    this.db.close();
  }
}

// Initialize database
const database = new Database();

// IPC handlers
ipcMain.handle('db-query', async (event, { operation, params }) => {
  switch (operation) {
    case 'createUser':
      return await database.createUser(...params);
    case 'getUser':
      return await database.getUser(...params);
    case 'createTodo':
      return await database.createTodo(...params);
    case 'getTodos':
      return await database.getTodos(...params);
    case 'updateTodo':
      return await database.updateTodo(...params);
    case 'deleteTodo':
      return await database.deleteTodo(...params);
    default:
      throw new Error(`Unknown operation: ${operation}`);
  }
});

// Cleanup on app quit
app.on('before-quit', () => {
  database.close();
});
```

### MongoDB Integration

```javascript
// main/mongodb.js
const { MongoClient } = require('mongodb');
const { ipcMain } = require('electron');

class MongoDBService {
  constructor() {
    this.client = null;
    this.db = null;
  }

  async connect(uri, dbName) {
    try {
      this.client = new MongoClient(uri);
      await this.client.connect();
      this.db = this.client.db(dbName);
      console.log('Connected to MongoDB');
      return true;
    } catch (error) {
      console.error('MongoDB connection error:', error);
      throw error;
    }
  }

  async disconnect() {
    if (this.client) {
      await this.client.close();
      this.client = null;
      this.db = null;
    }
  }

  // Collection operations
  collection(name) {
    if (!this.db) throw new Error('Database not connected');
    return this.db.collection(name);
  }

  // CRUD operations
  async find(collectionName, query = {}, options = {}) {
    const collection = this.collection(collectionName);
    return await collection.find(query, options).toArray();
  }

  async findOne(collectionName, query) {
    const collection = this.collection(collectionName);
    return await collection.findOne(query);
  }

  async insertOne(collectionName, document) {
    const collection = this.collection(collectionName);
    const result = await collection.insertOne(document);
    return { id: result.insertedId, ...document };
  }

  async insertMany(collectionName, documents) {
    const collection = this.collection(collectionName);
    const result = await collection.insertMany(documents);
    return result.insertedIds;
  }

  async updateOne(collectionName, filter, update) {
    const collection = this.collection(collectionName);
    return await collection.updateOne(filter, { $set: update });
  }

  async deleteOne(collectionName, filter) {
    const collection = this.collection(collectionName);
    return await collection.deleteOne(filter);
  }

  // Aggregation
  async aggregate(collectionName, pipeline) {
    const collection = this.collection(collectionName);
    return await collection.aggregate(pipeline).toArray();
  }
}

// Initialize service
const mongoService = new MongoDBService();

// IPC handlers
ipcMain.handle('mongo-connect', async (event, { uri, dbName }) => {
  return await mongoService.connect(uri, dbName);
});

ipcMain.handle('mongo-operation', async (event, { operation, collection, ...params }) => {
  switch (operation) {
    case 'find':
      return await mongoService.find(collection, params.query, params.options);
    case 'findOne':
      return await mongoService.findOne(collection, params.query);
    case 'insertOne':
      return await mongoService.insertOne(collection, params.document);
    case 'updateOne':
      return await mongoService.updateOne(collection, params.filter, params.update);
    case 'deleteOne':
      return await mongoService.deleteOne(collection, params.filter);
    default:
      throw new Error(`Unknown operation: ${operation}`);
  }
});

// Usage in renderer
async function connectToMongoDB() {
  try {
    await window.api.invoke('mongo-connect', {
      uri: 'mongodb://localhost:27017',
      dbName: 'myapp'
    });
    console.log('Connected to MongoDB');
  } catch (error) {
    console.error('Failed to connect:', error);
  }
}

async function createDocument() {
  const document = {
    name: 'John Doe',
    email: 'john@example.com',
    createdAt: new Date()
  };

  const result = await window.api.invoke('mongo-operation', {
    operation: 'insertOne',
    collection: 'users',
    document
  });

  console.log('Created document:', result);
}
```

---

## API Integration

### REST API Client

```javascript
// main/apiClient.js
const axios = require('axios');
const { ipcMain } = require('electron');

class APIClient {
  constructor(baseURL) {
    this.client = axios.create({
      baseURL,
      timeout: 10000,
      headers: {
        'Content-Type': 'application/json'
      }
    });

    // Request interceptor
    this.client.interceptors.request.use(
      config => {
        // Add auth token if available
        const token = this.getAuthToken();
        if (token) {
          config.headers.Authorization = `Bearer ${token}`;
        }
        return config;
      },
      error => Promise.reject(error)
    );

    // Response interceptor
    this.client.interceptors.response.use(
      response => response.data,
      error => {
        if (error.response) {
          // Handle specific error codes
          switch (error.response.status) {
            case 401:
              this.handleUnauthorized();
              break;
            case 429:
              this.handleRateLimit(error);
              break;
          }
        }
        return Promise.reject(error);
      }
    );
  }

  getAuthToken() {
    // Retrieve from secure storage
    return global.authToken;
  }

  setAuthToken(token) {
    global.authToken = token;
  }

  handleUnauthorized() {
    // Clear token and notify renderer
    this.setAuthToken(null);
    global.mainWindow.webContents.send('auth-required');
  }

  handleRateLimit(error) {
    const retryAfter = error.response.headers['retry-after'];
    console.log(`Rate limited. Retry after ${retryAfter} seconds`);
  }

  // API methods
  async get(endpoint, params = {}) {
    return this.client.get(endpoint, { params });
  }

  async post(endpoint, data) {
    return this.client.post(endpoint, data);
  }

  async put(endpoint, data) {
    return this.client.put(endpoint, data);
  }

  async delete(endpoint) {
    return this.client.delete(endpoint);
  }

  // Specific API endpoints
  async login(credentials) {
    const response = await this.post('/auth/login', credentials);
    this.setAuthToken(response.token);
    return response;
  }

  async fetchUserData() {
    return this.get('/user/profile');
  }

  async updateUserProfile(data) {
    return this.put('/user/profile', data);
  }
}

// Initialize API client
const apiClient = new APIClient('https://api.example.com');

// IPC handlers
ipcMain.handle('api-request', async (event, { method, endpoint, data }) => {
  try {
    switch (method) {
      case 'GET':
        return await apiClient.get(endpoint, data);
      case 'POST':
        return await apiClient.post(endpoint, data);
      case 'PUT':
        return await apiClient.put(endpoint, data);
      case 'DELETE':
        return await apiClient.delete(endpoint);
      default:
        throw new Error(`Unsupported method: ${method}`);
    }
  } catch (error) {
    throw {
      message: error.message,
      status: error.response?.status,
      data: error.response?.data
    };
  }
});
```

### WebSocket Integration

```javascript
// main/websocket.js
const WebSocket = require('ws');
const { ipcMain } = require('electron');

class WebSocketService {
  constructor() {
    this.connections = new Map();
  }

  connect(id, url, options = {}) {
    if (this.connections.has(id)) {
      this.disconnect(id);
    }

    const ws = new WebSocket(url, options);

    ws.on('open', () => {
      console.log(`WebSocket ${id} connected`);
      this.sendToRenderer(id, 'connected');
    });

    ws.on('message', (data) => {
      const message = JSON.parse(data.toString());
      this.sendToRenderer(id, 'message', message);
    });

    ws.on('error', (error) => {
      console.error(`WebSocket ${id} error:`, error);
      this.sendToRenderer(id, 'error', error.message);
    });

    ws.on('close', (code, reason) => {
      console.log(`WebSocket ${id} closed:`, code, reason);
      this.sendToRenderer(id, 'closed', { code, reason });
      this.connections.delete(id);
    });

    this.connections.set(id, ws);
    return ws;
  }

  disconnect(id) {
    const ws = this.connections.get(id);
    if (ws && ws.readyState === WebSocket.OPEN) {
      ws.close();
    }
    this.connections.delete(id);
  }

  send(id, data) {
    const ws = this.connections.get(id);
    if (ws && ws.readyState === WebSocket.OPEN) {
      ws.send(JSON.stringify(data));
      return true;
    }
    return false;
  }

  sendToRenderer(id, event, data) {
    if (global.mainWindow) {
      global.mainWindow.webContents.send(`ws-${event}-${id}`, data);
    }
  }
}

const wsService = new WebSocketService();

// IPC handlers
ipcMain.handle('ws-connect', (event, { id, url, options }) => {
  wsService.connect(id, url, options);
});

ipcMain.handle('ws-disconnect', (event, id) => {
  wsService.disconnect(id);
});

ipcMain.handle('ws-send', (event, { id, data }) => {
  return wsService.send(id, data);
});

// renderer/websocketClient.js
class WebSocketClient {
  constructor(id) {
    this.id = id;
    this.listeners = new Map();
    this.setupListeners();
  }

  setupListeners() {
    window.api.receive(`ws-connected-${this.id}`, () => {
      this.emit('connected');
    });

    window.api.receive(`ws-message-${this.id}`, (data) => {
      this.emit('message', data);
    });

    window.api.receive(`ws-error-${this.id}`, (error) => {
      this.emit('error', error);
    });

    window.api.receive(`ws-closed-${this.id}`, (data) => {
      this.emit('closed', data);
    });
  }

  connect(url, options = {}) {
    return window.api.invoke('ws-connect', { id: this.id, url, options });
  }

  disconnect() {
    return window.api.invoke('ws-disconnect', this.id);
  }

  send(data) {
    return window.api.invoke('ws-send', { id: this.id, data });
  }

  on(event, callback) {
    if (!this.listeners.has(event)) {
      this.listeners.set(event, []);
    }
    this.listeners.get(event).push(callback);
  }

  emit(event, data) {
    const callbacks = this.listeners.get(event) || [];
    callbacks.forEach(callback => callback(data));
  }
}

// Usage
const chatSocket = new WebSocketClient('chat');

chatSocket.on('connected', () => {
  console.log('Connected to chat server');
  chatSocket.send({ type: 'join', room: 'general' });
});

chatSocket.on('message', (message) => {
  console.log('Received message:', message);
  displayMessage(message);
});

chatSocket.connect('wss://chat.example.com');
```

---

## Authentication

### JWT Authentication System

```javascript
// main/auth.js
const jwt = require('jsonwebtoken');
const bcrypt = require('bcrypt');
const { ipcMain } = require('electron');
const keytar = require('keytar');

class AuthService {
  constructor() {
    this.JWT_SECRET = process.env.JWT_SECRET || 'your-secret-key';
    this.SERVICE_NAME = 'MyElectronApp';
  }

  // Generate JWT token
  generateToken(payload) {
    return jwt.sign(payload, this.JWT_SECRET, {
      expiresIn: '7d'
    });
  }

  // Verify JWT token
  verifyToken(token) {
    try {
      return jwt.verify(token, this.JWT_SECRET);
    } catch (error) {
      return null;
    }
  }

  // Hash password
  async hashPassword(password) {
    const saltRounds = 10;
    return await bcrypt.hash(password, saltRounds);
  }

  // Compare password
  async comparePassword(password, hash) {
    return await bcrypt.compare(password, hash);
  }

  // Store credentials securely
  async saveCredentials(account, password) {
    await keytar.setPassword(this.SERVICE_NAME, account, password);
  }

  // Retrieve credentials
  async getCredentials(account) {
    return await keytar.getPassword(this.SERVICE_NAME, account);
  }

  // Delete credentials
  async deleteCredentials(account) {
    return await keytar.deletePassword(this.SERVICE_NAME, account);
  }

  // Login flow
  async login(username, password) {
    // Validate against database
    const user = await this.validateUser(username, password);
    
    if (!user) {
      throw new Error('Invalid credentials');
    }

    // Generate token
    const token = this.generateToken({
      id: user.id,
      username: user.username,
      email: user.email
    });

    // Store token securely
    await this.saveCredentials(username, token);

    return {
      user,
      token
    };
  }

  // Logout
  async logout(username) {
    await this.deleteCredentials(username);
    return true;
  }

  // Validate user (mock implementation)
  async validateUser(username, password) {
    // In real app, check against database
    const mockUser = {
      id: 1,
      username: 'user',
      email: 'user@example.com',
      passwordHash: await this.hashPassword('password')
    };

    if (username === mockUser.username) {
      const isValid = await this.comparePassword(password, mockUser.passwordHash);
      if (isValid) {
        return {
          id: mockUser.id,
          username: mockUser.username,
          email: mockUser.email
        };
      }
    }

    return null;
  }

  // Auto-login check
  async checkAutoLogin(username) {
    const token = await this.getCredentials(username);
    
    if (token) {
      const decoded = this.verifyToken(token);
      if (decoded) {
        return {
          user: decoded,
          token
        };
      }
    }

    return null;
  }
}

const authService = new AuthService();

// IPC handlers
ipcMain.handle('login', async (event, { username, password }) => {
  return await authService.login(username, password);
});

ipcMain.handle('logout', async (event, username) => {
  return await authService.logout(username);
});

ipcMain.handle('check-auto-login', async (event, username) => {
  return await authService.checkAutoLogin(username);
});

// renderer/auth.js
class AuthManager {
  constructor() {
    this.currentUser = null;
    this.token = null;
  }

  async login(username, password) {
    try {
      const result = await window.api.invoke('login', { username, password });
      this.currentUser = result.user;
      this.token = result.token;
      
      // Store username for auto-login
      localStorage.setItem('username', username);
      
      return result;
    } catch (error) {
      console.error('Login failed:', error);
      throw error;
    }
  }

  async logout() {
    const username = this.currentUser?.username;
    if (username) {
      await window.api.invoke('logout', username);
    }
    
    this.currentUser = null;
    this.token = null;
    localStorage.removeItem('username');
  }

  async checkAutoLogin() {
    const username = localStorage.getItem('username');
    if (username) {
      const result = await window.api.invoke('check-auto-login', username);
      if (result) {
        this.currentUser = result.user;
        this.token = result.token;
        return true;
      }
    }
    return false;
  }

  isAuthenticated() {
    return !!this.currentUser && !!this.token;
  }

  getUser() {
    return this.currentUser;
  }
}

const authManager = new AuthManager();

// Usage in login form
document.getElementById('login-form').addEventListener('submit', async (e) => {
  e.preventDefault();
  
  const username = document.getElementById('username').value;
  const password = document.getElementById('password').value;
  
  try {
    await authManager.login(username, password);
    window.location.href = '/dashboard';
  } catch (error) {
    showError('Login failed: ' + error.message);
  }
});

// Check for auto-login on app start
window.addEventListener('DOMContentLoaded', async () => {
  const autoLoggedIn = await authManager.checkAutoLogin();
  if (autoLoggedIn) {
    window.location.href = '/dashboard';
  }
});
```

---

## Real-world Applications

### Complete Todo Application

```javascript
// Complete todo app with all features
// main/todoApp.js
const { app, BrowserWindow, ipcMain, Menu } = require('electron');
const path = require('path');
const fs = require('fs').promises;

class TodoApp {
  constructor() {
    this.window = null;
    this.todos = [];
    this.dataPath = path.join(app.getPath('userData'), 'todos.json');
    this.setupIPC();
    this.loadTodos();
  }

  async createWindow() {
    this.window = new BrowserWindow({
      width: 900,
      height: 700,
      webPreferences: {
        nodeIntegration: false,
        contextIsolation: true,
        preload: path.join(__dirname, 'preload.js')
      },
      titleBarStyle: 'hiddenInset',
      icon: path.join(__dirname, 'assets/icon.png')
    });

    this.window.loadFile('index.html');
    this.setupMenu();
  }

  setupMenu() {
    const template = [
      {
        label: 'File',
        submenu: [
          {
            label: 'New Todo',
            accelerator: 'CmdOrCtrl+N',
            click: () => {
              this.window.webContents.send('focus-new-todo');
            }
          },
          {
            label: 'Export Todos',
            click: async () => {
              await this.exportTodos();
            }
          },
          { type: 'separator' },
          { role: 'quit' }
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
          { role: 'paste' },
          { role: 'selectAll' }
        ]
      },
      {
        label: 'View',
        submenu: [
          {
            label: 'Show Completed',
            type: 'checkbox',
            checked: true,
            click: (menuItem) => {
              this.window.webContents.send('toggle-completed', menuItem.checked);
            }
          },
          { type: 'separator' },
          { role: 'reload' },
          { role: 'toggleDevTools' }
        ]
      }
    ];

    const menu = Menu.buildFromTemplate(template);
    Menu.setApplicationMenu(menu);
  }

  setupIPC() {
    ipcMain.handle('get-todos', () => this.todos);
    
    ipcMain.handle('add-todo', async (event, todo) => {
      const newTodo = {
        id: Date.now(),
        ...todo,
        createdAt: new Date(),
        completed: false
      };
      
      this.todos.push(newTodo);
      await this.saveTodos();
      
      return newTodo;
    });
    
    ipcMain.handle('update-todo', async (event, id, updates) => {
      const index = this.todos.findIndex(t => t.id === id);
      if (index !== -1) {
        this.todos[index] = { ...this.todos[index], ...updates };
        await this.saveTodos();
        return this.todos[index];
      }
      return null;
    });
    
    ipcMain.handle('delete-todo', async (event, id) => {
      const index = this.todos.findIndex(t => t.id === id);
      if (index !== -1) {
        const deleted = this.todos.splice(index, 1)[0];
        await this.saveTodos();
        return deleted;
      }
      return null;
    });
    
    ipcMain.handle('search-todos', (event, query) => {
      const lowerQuery = query.toLowerCase();
      return this.todos.filter(todo => 
        todo.text.toLowerCase().includes(lowerQuery) ||
        (todo.tags && todo.tags.some(tag => tag.toLowerCase().includes(lowerQuery)))
      );
    });
  }

  async loadTodos() {
    try {
      const data = await fs.readFile(this.dataPath, 'utf-8');
      this.todos = JSON.parse(data);
    } catch (error) {
      // File doesn't exist yet
      this.todos = [];
    }
  }

  async saveTodos() {
    await fs.writeFile(this.dataPath, JSON.stringify(this.todos, null, 2));
  }

  async exportTodos() {
    const { dialog } = require('electron');
    const result = await dialog.showSaveDialog(this.window, {
      filters: [
        { name: 'JSON', extensions: ['json'] },
        { name: 'CSV', extensions: ['csv'] }
      ]
    });
    
    if (!result.canceled) {
      const ext = path.extname(result.filePath);
      let content;
      
      if (ext === '.csv') {
        content = this.todosToCSV();
      } else {
        content = JSON.stringify(this.todos, null, 2);
      }
      
      await fs.writeFile(result.filePath, content);
    }
  }

  todosToCSV() {
    const headers = ['ID', 'Text', 'Completed', 'Tags', 'Created At'];
    const rows = this.todos.map(todo => [
      todo.id,
      `"${todo.text}"`,
      todo.completed,
      todo.tags ? todo.tags.join(';') : '',
      todo.createdAt
    ]);
    
    return [headers, ...rows].map(row => row.join(',')).join('\n');
  }
}

// Initialize app
let todoApp;

app.whenReady().then(() => {
  todoApp = new TodoApp();
  todoApp.createWindow();
});

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') {
    app.quit();
  }
});

// renderer/todoUI.js
class TodoUI {
  constructor() {
    this.todos = [];
    this.filter = 'all';
    this.init();
  }

  async init() {
    this.todos = await window.api.invoke('get-todos');
    this.render();
    this.attachEventListeners();
  }

  attachEventListeners() {
    // Add todo form
    document.getElementById('add-form').addEventListener('submit', async (e) => {
      e.preventDefault();
      const input = document.getElementById('todo-input');
      const tags = document.getElementById('tags-input').value
        .split(',')
        .map(t => t.trim())
        .filter(t => t);
      
      const todo = await window.api.invoke('add-todo', {
        text: input.value,
        tags
      });
      
      this.todos.push(todo);
      this.render();
      
      input.value = '';
      document.getElementById('tags-input').value = '';
    });
    
    // Filter buttons
    document.querySelectorAll('.filter-btn').forEach(btn => {
      btn.addEventListener('click', () => {
        this.filter = btn.dataset.filter;
        document.querySelectorAll('.filter-btn').forEach(b => b.classList.remove('active'));
        btn.classList.add('active');
        this.render();
      });
    });
    
    // Search
    document.getElementById('search').addEventListener('input', async (e) => {
      if (e.target.value) {
        this.todos = await window.api.invoke('search-todos', e.target.value);
      } else {
        this.todos = await window.api.invoke('get-todos');
      }
      this.render();
    });
  }

  getFilteredTodos() {
    switch (this.filter) {
      case 'active':
        return this.todos.filter(t => !t.completed);
      case 'completed':
        return this.todos.filter(t => t.completed);
      default:
        return this.todos;
    }
  }

  render() {
    const container = document.getElementById('todos-container');
    const filtered = this.getFilteredTodos();
    
    if (filtered.length === 0) {
      container.innerHTML = '<div class="empty-state">No todos yet!</div>';
      return;
    }
    
    container.innerHTML = filtered.map(todo => `
      <div class="todo-item ${todo.completed ? 'completed' : ''}" data-id="${todo.id}">
        <input type="checkbox" ${todo.completed ? 'checked' : ''} 
               onchange="todoUI.toggleTodo(${todo.id})">
        <div class="todo-content">
          <div class="todo-text">${this.escapeHtml(todo.text)}</div>
          ${todo.tags ? `
            <div class="todo-tags">
              ${todo.tags.map(tag => `<span class="tag">${tag}</span>`).join('')}
            </div>
          ` : ''}
        </div>
        <button class="delete-btn" onclick="todoUI.deleteTodo(${todo.id})">×</button>
      </div>
    `).join('');
    
    this.updateStats();
  }

  updateStats() {
    const total = this.todos.length;
    const completed = this.todos.filter(t => t.completed).length;
    const active = total - completed;
    
    document.getElementById('stats').innerHTML = `
      <span>${active} active</span>
      <span>${completed} completed</span>
      <span>${total} total</span>
    `;
  }

  async toggleTodo(id) {
    const todo = this.todos.find(t => t.id === id);
    if (todo) {
      todo.completed = !todo.completed;
      await window.api.invoke('update-todo', id, { completed: todo.completed });
      this.render();
    }
  }

  async deleteTodo(id) {
    await window.api.invoke('delete-todo', id);
    this.todos = this.todos.filter(t => t.id !== id);
    this.render();
  }

  escapeHtml(unsafe) {
    return unsafe
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#039;");
  }
}

const todoUI = new TodoUI();
```

### Note-Taking Application with Markdown

```javascript
// main/noteApp.js
const { app, BrowserWindow, ipcMain } = require('electron');
const marked = require('marked');
const fs = require('fs').promises;
const path = require('path');

class NoteApp {
  constructor() {
    this.notesDir = path.join(app.getPath('userData'), 'notes');
    this.ensureNotesDir();
  }

  async ensureNotesDir() {
    try {
      await fs.mkdir(this.notesDir, { recursive: true });
    } catch (error) {
      console.error('Failed to create notes directory:', error);
    }
  }

  async getNotes() {
    const files = await fs.readdir(this.notesDir);
    const notes = [];
    
    for (const file of files) {
      if (file.endsWith('.md')) {
        const filePath = path.join(this.notesDir, file);
        const stats = await fs.stat(filePath);
        const content = await fs.readFile(filePath, 'utf-8');
        const title = content.split('\n')[0].replace(/^#\s*/, '') || 'Untitled';
        
        notes.push({
          id: file.replace('.md', ''),
          title,
          preview: content.substring(0, 100),
          modified: stats.mtime,
          path: filePath
        });
      }
    }
    
    return notes.sort((a, b) => b.modified - a.modified);
  }

  async getNote(id) {
    const filePath = path.join(this.notesDir, `${id}.md`);
    try {
      const content = await fs.readFile(filePath, 'utf-8');
      return {
        id,
        content,
        html: marked.parse(content)
      };
    } catch (error) {
      return null;
    }
  }

  async saveNote(id, content) {
    const filePath = path.join(this.notesDir, `${id}.md`);
    await fs.writeFile(filePath, content, 'utf-8');
    return {
      id,
      content,
      html: marked.parse(content)
    };
  }

  async createNote() {
    const id = Date.now().toString();
    const content = '# New Note\n\nStart writing...';
    await this.saveNote(id, content);
    return { id, content };
  }

  async deleteNote(id) {
    const filePath = path.join(this.notesDir, `${id}.md`);
    await fs.unlink(filePath);
    return true;
  }
}

// IPC handlers for note operations
const noteApp = new NoteApp();

ipcMain.handle('get-notes', () => noteApp.getNotes());
ipcMain.handle('get-note', (event, id) => noteApp.getNote(id));
ipcMain.handle('save-note', (event, id, content) => noteApp.saveNote(id, content));
ipcMain.handle('create-note', () => noteApp.createNote());
ipcMain.handle('delete-note', (event, id) => noteApp.deleteNote(id));

// renderer/noteEditor.js
import { marked } from 'marked';
import hljs from 'highlight.js';

// Configure marked with syntax highlighting
marked.setOptions({
  highlight: function(code, lang) {
    const language = hljs.getLanguage(lang) ? lang : 'plaintext';
    return hljs.highlight(code, { language }).value;
  },
  breaks: true
});

class NoteEditor {
  constructor() {
    this.currentNote = null;
    this.editor = document.getElementById('editor');
    this.preview = document.getElementById('preview');
    this.notesList = document.getElementById('notes-list');
    
    this.init();
  }

  async init() {
    await this.loadNotes();
    this.attachEventListeners();
    
    // Auto-save
    this.editor.addEventListener('input', this.debounce(() => {
      this.saveCurrentNote();
    }, 1000));
  }

  async loadNotes() {
    const notes = await window.api.invoke('get-notes');
    this.renderNotesList(notes);
    
    if (notes.length > 0) {
      await this.loadNote(notes[0].id);
    }
  }

  renderNotesList(notes) {
    this.notesList.innerHTML = notes.map(note => `
      <div class="note-item" data-id="${note.id}">
        <div class="note-title">${this.escapeHtml(note.title)}</div>
        <div class="note-preview">${this.escapeHtml(note.preview)}...</div>
        <div class="note-date">${new Date(note.modified).toLocaleDateString()}</div>
      </div>
    `).join('');
    
    // Add click handlers
    this.notesList.querySelectorAll('.note-item').forEach(item => {
      item.addEventListener('click', () => {
        this.loadNote(item.dataset.id);
      });
    });
  }

  async loadNote(id) {
    const note = await window.api.invoke('get-note', id);
    if (note) {
      this.currentNote = note;
      this.editor.value = note.content;
      this.updatePreview();
      
      // Update active state
      document.querySelectorAll('.note-item').forEach(item => {
        item.classList.toggle('active', item.dataset.id === id);
      });
    }
  }

  async saveCurrentNote() {
    if (this.currentNote) {
      const content = this.editor.value;
      await window.api.invoke('save-note', this.currentNote.id, content);
      this.updatePreview();
      
      // Update notes list
      await this.loadNotes();
    }
  }

  updatePreview() {
    const content = this.editor.value;
    this.preview.innerHTML = marked.parse(content);
    
    // Add copy button to code blocks
    this.preview.querySelectorAll('pre code').forEach(block => {
      const button = document.createElement('button');
      button.className = 'copy-btn';
      button.textContent = 'Copy';
      button.onclick = () => {
        navigator.clipboard.writeText(block.textContent);
        button.textContent = 'Copied!';
        setTimeout(() => button.textContent = 'Copy', 2000);
      };
      block.parentElement.appendChild(button);
    });
  }

  async createNewNote() {
    const note = await window.api.invoke('create-note');
    await this.loadNotes();
    await this.loadNote(note.id);
  }

  async deleteCurrentNote() {
    if (this.currentNote && confirm('Delete this note?')) {
      await window.api.invoke('delete-note', this.currentNote.id);
      this.currentNote = null;
      this.editor.value = '';
      this.preview.innerHTML = '';
      await this.loadNotes();
    }
  }

  attachEventListeners() {
    // Toolbar buttons
    document.getElementById('new-note').addEventListener('click', () => {
      this.createNewNote();
    });
    
    document.getElementById('delete-note').addEventListener('click', () => {
      this.deleteCurrentNote();
    });
    
    // Format buttons
    document.getElementById('bold').addEventListener('click', () => {
      this.insertFormat('**', '**');
    });
    
    document.getElementById('italic').addEventListener('click', () => {
      this.insertFormat('*', '*');
    });
    
    document.getElementById('code').addEventListener('click', () => {
      this.insertFormat('`', '`');
    });
    
    document.getElementById('link').addEventListener('click', () => {
      const url = prompt('Enter URL:');
      if (url) {
        this.insertFormat('[', `](${url})`);
      }
    });
  }

  insertFormat(before, after) {
    const start = this.editor.selectionStart;
    const end = this.editor.selectionEnd;
    const text = this.editor.value;
    const selected = text.substring(start, end);
    
    this.editor.value = text.substring(0, start) + before + selected + after + text.substring(end);
    this.editor.focus();
    this.editor.setSelectionRange(start + before.length, end + before.length);
    
    this.updatePreview();
  }

  debounce(func, wait) {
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

  escapeHtml(text) {
    const map = {
      '&': '&amp;',
      '<': '&lt;',
      '>': '&gt;',
      '"': '&quot;',
      "'": '&#039;'
    };
    return text.replace(/[&<>"']/g, m => map[m]);
  }
}

const noteEditor = new NoteEditor();
```

## Conclusion

This examples document provides comprehensive, practical examples of building Electron applications. Each example is production-ready and demonstrates best practices for:

- Application architecture
- Security
- Performance
- User experience
- Error handling
- Testing

Use these examples as templates for your own applications, adapting them to your specific needs and requirements.