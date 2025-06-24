/**
 * @TODO Refactor Preload Script
 * 
 * 1. Modularize the preload script by separating different functionalities (e.g., `ipc`, `auth`, `services`, etc.) into individual files.
 * 2. Expose each functionality directly under its own namespace (e.g., `window.ipc.*`, `window.auth.*`, `window.services.*`).
 * 3. Replace the current `window.electronAPI` with distinct namespaces to simplify method calls and avoid grouping everything under a single object.
 * 4. Maintain clean code practices, ensure modularity, and avoid breaking existing functionality.
 * 5. Update documentation and examples in the codebase to reflect these changes.
 * 
 * Estimated Effort: Medium
 */

const { ipcRenderer, contextBridge, nativeTheme } = require('electron');

window.electronAPI = {
  sendData: (data) => ipcRenderer.send('data-captured', data)
};

contextBridge.exposeInMainWorld('electronAPI', 
  {
  on: (channel, listener) => {
    ipcRenderer.on(channel, listener);
  },
  getIsPackaged: () => ipcRenderer.invoke("get-is-packaged"),
  startOAuth: () => ipcRenderer.send("start-oauth"),
  // onAuthComplete: (callback) => ipcRenderer.on('auth-complete', (_, token) => callback(token)),
  onAuthComplete: (callback) => ipcRenderer.on('auth-complete', (_, authData) => callback(authData)),
  sendServiceRequest: (service) => ipcRenderer.send('load-service', service),
  // processInjectedConversations used in only chatgpt-inject file, but why ?
  processInjectedConversations: (conversations, service, currentUrl) => 
    ipcRenderer.invoke('process-injected-conversations', conversations, service, currentUrl),
  // NOTE: sendConversations is for inject scripts
  sendConversations: (conversations, platform, chatUrl) => ipcRenderer.send('store-conversations', { conversations, platform, chatUrl }),
  getTokenCost: (conversationId, userPrompt, llmResponse, llmService, llmModel) =>
    ipcRenderer.invoke('get-token-cost', { conversationId, userPrompt, llmResponse, llmService, llmModel }),
  generateRubrics: (conversationId, userPrompt, llmResponse, llmService, llmModel) =>
    ipcRenderer.invoke('generate-rubrics', { conversationId, userPrompt, llmResponse, llmService, llmModel }),
  /** @TODO Cleanup
   *  getWebviewPreloadPath: () => ipcRenderer.invoke('get-webview-preload-path'), 
   * */
  openNewWindow: (url) => ipcRenderer.send('open-new-window', url),
  getInjectScript: (service) => ipcRenderer.invoke('get-inject-script', service),
  attachCDP: (webContentsId, service) => ipcRenderer.send('attach-cdp', { webContentsId, service }),
  saveUser: (user) => ipcRenderer.send('save-clerk-user', user),
  // this is fetching user details from pg db
  getUserDetailsFromDB: (clerkUserId) => ipcRenderer.invoke('get-user-from-db', clerkUserId),
  updateUserWithDb: (userId, dbDetails) => {
    console.log(`user id and db things:`, userId, dbDetails);
    // update-user-with-db naming is confusing. what does it mean?? here we are updating user data in electron store which should be in redux also
    ipcRenderer.send('update-user-with-db', userId, dbDetails) 
  },
  // fetches user_organizations relation details
  getUserOrgDetailsFromDB: (primaryKeyUserId) => ipcRenderer.invoke('get-user-org-from-db', primaryKeyUserId),
  getUser: () => ipcRenderer.invoke('get-clerk-user'),
  deleteUser: () => ipcRenderer.send('delete-clerk-user'),
  saveCurrentOrgId: (active_org_id) => ipcRenderer.send('save-current_org_id', active_org_id),
  getCurrentOrgId: () => ipcRenderer.invoke('get-current-org-id'),
  fetchConversationHistory: (userId) => ipcRenderer.invoke('fetch-conversation-history', userId),
  sendWebviewURL: (webContentsId, currentUrl) => ipcRenderer.send('send-webview-url', { webContentsId, currentUrl}),
  openExternalLink: (url) => ipcRenderer.send('open-external-link', url),
  checkConnectivity: () => ipcRenderer.send('check-connectivity'),
  onNetworkStatus: (callback) => ipcRenderer.on('network-status', (event, status) => callback(status)),
  setupWebViewSession: (partition) => {
    console.log(`Requesting setup for WebView session with partition: ${partition}`);
    ipcRenderer.send('setup-webview-session', partition);
  },
  /** 
   * 🌟 WebView Session Cookies 
   * - Saves & restores cookies to keep users logged in across tabs.
   */
  saveWebViewCookies: (partition) => {
    console.log(`💾 Saving cookies for partition: ${partition}`);
    return ipcRenderer.invoke('save-webview-cookies', partition);
  },

  loadWebViewCookies: (partition, cookies) => {
    console.log(`🔄 Restoring cookies for partition: ${partition}`);
    return ipcRenderer.invoke('load-webview-cookies', partition, cookies);
  },
  performSearch: (searchValue, userId) => {
    console.log(`sent signal for performing search`);
    return ipcRenderer.invoke('perform-search', {searchValue, userId})
  },
  sendContextMenu: (data) => ipcRenderer.send('show-context-menu', data),

  checkForUpdates: () => ipcRenderer.invoke('check-for-updates'),
  
  onUpdateProgress: (callback) => {
    ipcRenderer.on('update-download-progress', (_, percent) => callback(percent));
  },


  aptabase: {
    trackEvent: (eventName, properties) =>
      ipcRenderer.send("track-event", { eventName, properties }),
  },
  
  // Generate HMAC for Intercom
  generateHMAC: (userId) => ipcRenderer.invoke('generate-hmac', userId),

  // redux IPCs
  ipc: {
    send: async (channel, data) => {
      console.log(`IPC Send - Channel: ${channel}, Data:`, data);
      const validChannels = ['setStoreValue', 'getStoreValue'];
      if (validChannels.includes(channel)) {
        return ipcRenderer.invoke(channel, data);
      }
    },
  },

  auth: {
    login: () => {
      console.log(`login trigger...`);
      ipcRenderer.send('login')
    },
    logout: () => {
      console.log(`logout trigger...`);
      ipcRenderer.send('logout');
    }
  },
  openPromptTab: (message) => {
    console.log(`sending message from webview:`, message);
    ipcRenderer.send("webview-data", message)
  },
  receive: (channel, callback) => ipcRenderer.on(channel, (event, ...args) => callback(event, ...args)),
});


contextBridge.exposeInMainWorld('logger', {
  info: (message) => ipcRenderer.send('log-info', message),
  error: (message) => ipcRenderer.send('log-error', message),
  warn: (message) => ipcRenderer.send('log-warn', message),
});

contextBridge.exposeInMainWorld('electronTheme', {
  getShouldUseDarkColors: () => ipcRenderer.invoke('get-dark-mode'),
  onThemeChange: (callback) => {
    ipcRenderer.on('native-theme-updated', (_, isDark) => callback(isDark));
  }
});