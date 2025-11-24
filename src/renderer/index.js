/**
 * @fileoverview Initial welcome page for the Electron application.
 * This file dynamically loads Vue.js and Spectre.css to create a welcome screen.
 * Delete this file or replace its contents to customize your application.
 * 
 * @module renderer/index
 * @requires electron
 * @requires vue
 * @requires electron-webpack
 */

'use strict';

/**
 * Creates and injects CSS styles for the welcome page.
 * Includes Spectre.css framework and custom styles for layout.
 * 
 * @type {HTMLStyleElement}
 * @const
 */
const styles = document.createElement('style');
styles.innerText = `@import url(https://unpkg.com/spectre.css/dist/spectre.min.css);.empty{display:flex;flex-direction:column;justify-content:center;height:100vh;position:relative}.footer{bottom:0;font-size:13px;left:50%;opacity:.9;position:absolute;transform:translateX(-50%);width:100%}`;

/**
 * Creates and loads the Vue.js library script.
 * The init function is called once Vue.js is loaded.
 * 
 * @type {HTMLScriptElement}
 * @const
 */
const vueScript = document.createElement('script');
vueScript.setAttribute('type', 'text/javascript');
vueScript.setAttribute('src', 'https://unpkg.com/vue');
vueScript.onload = init;

// Inject scripts and styles into the document
document.head.appendChild(vueScript);
document.head.appendChild(styles);

/**
 * Initializes the Vue.js application once the Vue library is loaded.
 * 
 * @function init
 * @description
 * Creates a Vue instance with:
 * - Version information for Electron and electron-webpack
 * - Method to open external links in system browser
 * - Welcome page template with documentation links
 * 
 * @example
 * // Vue instance data structure
 * {
 *   versions: {
 *     electron: '8.2.0',
 *     electronWebpack: '2.8.2'
 *   }
 * }
 * 
 * @example
 * // Opening external links
 * this.open('https://electronjs.org')
 */
function init() {
  Vue.config.devtools = false;
  Vue.config.productionTip = false;
  
  new Vue({
    /**
     * Vue component data.
     * @typedef {Object} VueData
     * @property {Object} versions - Version information
     * @property {string} versions.electron - Current Electron version
     * @property {string} versions.electronWebpack - Current electron-webpack version
     */
    data: {
      versions: {
        electron: process.versions.electron,
        electronWebpack: require('electron-webpack/package.json').version
      }
    },
    
    methods: {
      /**
       * Opens a URL in the system's default browser.
       * 
       * @method open
       * @param {string} url - The URL to open
       * @returns {void}
       * 
       * @example
       * // In Vue template
       * <button @click="open('https://example.com')">Open Link</button>
       * 
       * @example
       * // In Vue methods
       * this.open('https://electronjs.org/docs')
       */
      open(url) {
        require('electron').shell.openExternal(url)
      }
    },
    
    /**
     * Vue component template.
     * Displays a welcome page with links to documentation and version information.
     * 
     * @type {string}
     */
    template: `<div><div class=empty><p class="empty-title h5">Welcome to your new project!<p class=empty-subtitle>Get qwdqwd now and take advantage of the great documentation at hand.<div class=empty-action><button @click="open('https://webpack.electron.build')"class="btn btn-primary">Documentation</button> <button @click="open('https://electron.atom.io/docs/')"class="btn btn-primary">Electron</button><br><ul class=breadcrumb><li class=breadcrumb-item>electron-webpack v{{ versions.electronWebpack }}</li><li class=breadcrumb-item>electron v{{ versions.electron }}</li></ul></div><p class=footer>This intitial landing page can be easily removed from <code>src/renderer/index.js</code>.</p></div></div>`
  }).$mount('#app')
}
