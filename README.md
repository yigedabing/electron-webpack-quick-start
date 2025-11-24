# Electron Webpack Quick Start

> A comprehensive Electron application template with full documentation, examples, and development guide.

## 📚 Documentation

This project includes extensive documentation for all components, APIs, and development practices:

- **[API Documentation](docs/API.md)** - Complete API reference for all public functions and components
- **[Main Process Documentation](docs/main-process.md)** - Detailed guide for main process development
- **[Renderer Process Documentation](docs/renderer-process.md)** - Comprehensive renderer process and UI documentation
- **[Usage Examples](docs/examples.md)** - Real-world code examples and complete application implementations
- **[Development Guide](docs/development-guide.md)** - Best practices, testing, debugging, and deployment guide

## 🚀 Features

Thanks to the power of `electron-webpack` this template comes packed with:

* 🔥 **Hot Module Replacement** - HMR for both `renderer` and `main` processes
* 🛠️ **Modern Development** - Use of [`webpack-dev-server`](https://github.com/webpack/webpack-dev-server) for development
* 📦 **Smart Bundling** - [`babel-preset-env`](https://github.com/babel/babel-preset-env) automatically configured based on your `electron` version
* 🏗️ **Production Ready** - [`electron-builder`](https://github.com/electron-userland/electron-builder) to package and build distributable applications
* 🎯 **Vue.js Integration** - Pre-configured Vue.js setup for modern UI development
* 🔒 **Security First** - Context isolation and secure IPC communication patterns
* 🧪 **Testing Ready** - Jest configuration for unit and integration testing

## 📋 Prerequisites

Before you begin, ensure you have the following installed:

- **Node.js** (v14 or higher)
- **Yarn** (strongly recommended) or npm
- **Git** for version control

## 🎯 Quick Start

### Installation

The use of the [yarn](https://yarnpkg.com/) package manager is **strongly** recommended over npm.

```bash
# Clone the repository
git clone https://github.com/electron-userland/electron-webpack-quick-start.git my-electron-app
cd my-electron-app

# Remove existing git history and initialize your own
rm -rf .git
git init

# Install dependencies
yarn install
```

### Development

```bash
# Run application in development mode with hot reload
yarn dev

# Run tests
yarn test

# Lint code
yarn lint

# Format code
yarn format
```

### Building & Distribution

```bash
# Compile source code and create webpack output
yarn compile

# Build distributables for current platform
yarn dist

# Build for specific platforms
yarn dist --mac --win --linux

# Create unpacked build for testing
yarn dist:dir
```

## 📁 Project Structure

```
electron-webpack-quick-start/
├── docs/                    # 📚 Comprehensive documentation
│   ├── API.md              # API reference
│   ├── main-process.md     # Main process guide
│   ├── renderer-process.md # Renderer process guide
│   ├── examples.md         # Code examples
│   └── development-guide.md # Development best practices
├── src/
│   ├── main/               # Main process code
│   │   └── index.js        # Application entry point
│   └── renderer/           # Renderer process code
│       └── index.js        # UI entry point
├── static/                 # Static assets
├── .gitignore
├── package.json
├── yarn.lock
└── README.md
```

## 🛠️ Available Scripts

| Script | Description |
|--------|-------------|
| `yarn dev` | Start app in development mode with hot reload |
| `yarn compile` | Compile source code for production |
| `yarn dist` | Build distributables for release |
| `yarn dist:dir` | Build unpacked directory for testing |
| `yarn test` | Run test suite |
| `yarn lint` | Lint code for errors |
| `yarn format` | Format code with Prettier |

## 🔧 Configuration

### Electron Builder

Configure your build in `electron-builder.yml`:

```yaml
appId: com.yourcompany.yourapp
productName: Your App Name
directories:
  output: dist
  buildResources: build
```

### Webpack

Customize webpack configuration in `webpack.config.js` for advanced bundling options.

## 🎨 Key Components

### Main Process

The main process (`src/main/index.js`) manages:
- Application lifecycle
- Window creation and management
- Native system interactions
- IPC communication with renderer

Example:
```javascript
import { app, BrowserWindow } from 'electron'

function createMainWindow() {
  const window = new BrowserWindow({
    width: 1200,
    height: 800,
    webPreferences: {
      nodeIntegration: true
    }
  })
  // ... window configuration
  return window
}
```

### Renderer Process

The renderer process (`src/renderer/index.js`) handles:
- User interface rendering
- Vue.js application
- User interactions
- Communication with main process

Example:
```javascript
new Vue({
  data: {
    versions: {
      electron: process.versions.electron,
      electronWebpack: require('electron-webpack/package.json').version
    }
  },
  methods: {
    open(url) {
      require('electron').shell.openExternal(url)
    }
  }
}).$mount('#app')
```

## 🧪 Testing

Run the test suite:

```bash
# Run all tests
yarn test

# Run tests in watch mode
yarn test:watch

# Generate coverage report
yarn test:coverage
```

## 🔒 Security

This template follows Electron security best practices:

- ✅ Context Isolation enabled by default
- ✅ Node Integration disabled in production
- ✅ Secure IPC communication patterns
- ✅ Content Security Policy headers
- ✅ Input validation and sanitization

See [Development Guide](docs/development-guide.md#security-guidelines) for detailed security practices.

## 📦 Building for Production

### Code Signing

For distributing your application, you'll need to code sign:

**macOS:**
```bash
export CSC_LINK="path/to/certificate.p12"
export CSC_KEY_PASSWORD="certificate-password"
yarn dist --mac
```

**Windows:**
```bash
# Set certificate in electron-builder.yml
win:
  certificateFile: ./certs/certificate.pfx
  certificatePassword: ${CERTIFICATE_PASSWORD}
```

### Auto Updates

The template supports auto-updates. Configure your update server:

```javascript
const { autoUpdater } = require('electron-updater')
autoUpdater.setFeedURL({
  provider: 'github',
  owner: 'your-github-username',
  repo: 'your-repo-name'
})
```

## 🤝 Contributing

Contributions are welcome! Please read our contributing guidelines before submitting PRs.

1. Fork the repository
2. Create your feature branch (`git checkout -b feature/amazing-feature`)
3. Commit your changes (`git commit -m 'Add amazing feature'`)
4. Push to the branch (`git push origin feature/amazing-feature`)
5. Open a Pull Request

## 📄 License

This project is licensed under the MIT License - see the [LICENSE](LICENSE) file for details.

## 🆘 Support

- 📖 [Documentation](docs/)
- 🐛 [Issue Tracker](https://github.com/electron-userland/electron-webpack-quick-start/issues)
- 💬 [Discussions](https://github.com/electron-userland/electron-webpack-quick-start/discussions)
- 📧 [Email Support](mailto:support@example.com)

## 🙏 Acknowledgments

- [electron-webpack](https://webpack.electron.build/) - For the amazing webpack integration
- [electron-builder](https://www.electron.build/) - For seamless packaging and distribution
- [Vue.js](https://vuejs.org/) - For the reactive UI framework
- [Electron](https://www.electronjs.org/) - For making cross-platform desktop apps possible

## 📚 Learn More

- [Electron Documentation](https://www.electronjs.org/docs)
- [electron-webpack Documentation](https://webpack.electron.build/)
- [Vue.js Documentation](https://vuejs.org/guide/)
- [Webpack Documentation](https://webpack.js.org/)

---

Built with ❤️ using Electron
