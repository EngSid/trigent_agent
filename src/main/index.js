const express = require('express');
const path = require('path');
const http = require('http');
const os = require('node:os');
// const url = require('url');
// const fs = require('fs');
const { initialize, trackEvent } = require('@aptabase/electron/main');
const { app, BrowserWindow, ipcMain, nativeImage, Tray, Menu, protocol, net, clipboard, shell, nativeTheme, dialog } = require('electron');
const { setupIPCHandlers, setupSessionForWebView } = require('./ipcHandlers');
const { initReduxIPC } = require('./reduxIpcHandlers');
const { logger } = require('./logger');
const { exchangeAuthCodeForToken, fetchUserData } = require('./auth');
const Store = require('./Store');
require("dotenv").config();
const serviceConfig = require('../config/serviceConfig.json');
const { autoUpdater } = require('electron-updater');

protocol.registerSchemesAsPrivileged([
  {
    scheme: 'opnbook-app',
    privileges: {
      secure: true,
      standard: true,
      supportFetchAPI: true,
      bypassCSP: true,
    },
  },
]);


let mainWindow;
let serverInstance;
const HEADER_HEIGHT = 180; // Set your header height here; doing this to measure the embedded browserview for proper view
const SERVER_PORT = 8989;
let newWindow;
const darkBackgroundColor = 'black';
const lightBackgroundColor = 'white';

// Prevent multiple instances of the app
if (!app.requestSingleInstanceLock()) {
  app.quit();
  process.exit(0); // Ensure the process exits
}

// Ensure CORS is bypassed for all services to fix potential issues across AI services
app.commandLine.appendSwitch('disable-features', 'OutOfBlinkCors');
app.commandLine.appendSwitch('remote-debugging-port', '9222');
app.commandLine.appendSwitch('force_high_performance_gpu');
app.commandLine.appendSwitch('inspect', '9229');

if (process.defaultApp) {
  if (process.argv.length >= 2) {
    app.setAsDefaultProtocolClient('opnbook-app', process.execPath, [path.resolve(process.argv[1])])
  }
} else {
  app.setAsDefaultProtocolClient('opnbook-app')
}

app.on('second-instance', (event, commandLine, workingDirectory) => {
  if (mainWindow) {
    if (mainWindow.isMinimized()) mainWindow.restore();
    if (!mainWindow.isVisible()) mainWindow.show();
    mainWindow.focus();
    // if(os.platform() === 'win32') {
       // the commandLine is array of strings in which last element is deep link url
    // dialog.showErrorBox('Welcome Back', `You arrived from: ${commandLine.pop()}`);
    const url = commandLine.find(arg => arg.startsWith('opnbook-app://'));
      if (url) {
        handleCustomProtocol(url);
      }
    // }
  }
});

const handleCustomProtocol = async (url) => {
  logger.info(`Received custom protocol call: ${url}`);

  const decodedUrl = decodeURIComponent(url);
  logger.info(`✅ Decoded OAuth Redirect URL: ${decodedUrl}`);

  const match = decodedUrl.match(/^opnbook-app:\/\/([^?]+)/);
  const pathname = match ? match[1] : "";
  logger.info(`🧐 Extracted Pathname: ${pathname}`);

  if (pathname.includes("auth-callback")) { 
      const urlParams = new URLSearchParams(decodedUrl.split("?")[1]);
      const authCode = urlParams.get("code");
      const returnedState = urlParams.get("state");
      const storedState = await Store.get("oauth_state");

      logger.info(`✅ OAuth Code: ${authCode}`);
      logger.info(`✅ Returned State: ${returnedState}`);
      logger.info(`✅ Stored State: ${storedState}`);

      if (!returnedState || returnedState !== storedState) {
          logger.error("❌ Invalid or missing state parameter! CSRF protection triggered.");
          return;
      }

      logger.info("✅ OAuth State Verified!");

      if (!authCode) {
        logger.error("❌ Auth Code Missing!");
        return;
      }

      // ✅ Exchange auth code for token
      const token = await exchangeAuthCodeForToken(authCode);
      const userData = await fetchUserData();
      
      if (token && userData) {
        mainWindow.webContents.send("auth-complete", { token, userData });
      } else {
        logger.error("❌ Failed to fetch token or user data.");
      }
      // Ensure the main window is visible after login
    if (mainWindow) {
      mainWindow.show();
      mainWindow.focus();
    }
  } else {
      logger.error(`❌ Unexpected Pathname: ${pathname}`);
  }
};


// Process the URL if app was launched with a protocol
const startupUrl = process.argv.find(arg => arg.startsWith('opnbook-app://'));
if (startupUrl) {
  handleCustomProtocol(startupUrl);
}


const isPortAvailable = (port) => {
  return new Promise((resolve) => {
    const server = http.createServer();
    server.listen(port, () => {
      server.close(() => resolve(true)); // Port is free
    }).on('error', () => resolve(false)); // Port is in use
  });
};

async function startExpressServer() {
  if (serverInstance) {
    logger.info(`✅ Server already running on port ${SERVER_PORT}`);
    return serverInstance;
  }

  const portAvailable = await isPortAvailable(SERVER_PORT);
  if (!portAvailable) {
    logger.warn(`⚠️ Port ${SERVER_PORT} is already in use. Skipping server startup.`);
    return;
  }

  return new Promise((resolve, reject) => {
    const appExpress = express();
    const buildPath = path.join(__dirname, '../../out/renderer');

    appExpress.use(express.static(buildPath));

    const server = http.createServer(appExpress);

    server.listen(SERVER_PORT, (err) => {
      if (err) {
        logger.error(`❌ Failed to start server on port ${SERVER_PORT}:`, err);
        reject(err);
      } else {
        logger.info(`✅ Express server started at http://localhost:${SERVER_PORT}`);
        serverInstance = server;
        resolve(server);
      }
    });

    server.on('close', () => {
      logger.info('✅ Express server closed.');
      serverInstance = null;
    });
  });
}


const RESOURCES_PATH = app.isPackaged 
? path.join(process.resourcesPath, 'assets') 
: path.join(__dirname, '../../assets');

const getAssetPath = (...paths) => {
  return path.join(RESOURCES_PATH, ...paths);
};

function setupTray(iconPath) {
  const trayIcon = nativeImage.createFromPath(iconPath);
  const tray = new Tray(trayIcon.resize({ width: 16, height: 16, quality: 'best' }));

  const contextMenu = Menu.buildFromTemplate([
    {
      label: 'Show Opnbook',
      click: () => {
        if (mainWindow && !mainWindow.isDestroyed()) {
          logger.info('Restoring the main window...');
          trackEvent('restoring_main_window');
          mainWindow.show();
          mainWindow.focus(); // Bring the window to the front
        } else {
          logger.info('Main window is not available. Creating a new one.');
          createWindow();
        }
      },
    },
    { label: 'Quit', click: () => {
      app.isQuitting = true; // Flag to indicate app is quitting
      app.quit()
    }},
  ]);

  tray.setToolTip('Opnbook Agent');
  tray.setContextMenu(contextMenu);
}


async function createWindow() {
  if (mainWindow && !mainWindow.isDestroyed()) {
    logger.info('Main window already exists. Showing existing window.');
    mainWindow.show();
    return;
  }


  mainWindow = new BrowserWindow({
    width: 1200,
    height: 800,
    icon: getAssetPath('icon.png'),
    
    // 👇 Conditionally set frame: true for Windows only
    frame: process.platform === 'win32',

   // 👇 Use titleBarStyle and overlay only on macOS
    ...(process.platform === 'darwin' && {
      titleBarStyle: 'hidden',
      titleBarOverlay: {
        color: nativeTheme.shouldUseDarkColors ? '#1e1e1e' : '#ffffff',
        symbolColor: nativeTheme.shouldUseDarkColors ? '#cccccc' : '#000000',
        height: 32,
      },
    }),
    webPreferences: {
      spellcheck: true,
      nodeIntegration: true,
      contextIsolation: true,
      webSecurity: true,
      allowRunningInsecureContent: true,
      sandbox: true,
      enableRemoteModule: true,
      preload: path.join(__dirname, '../preload/preload.js'),
      devTools: !app.isPackaged,
      webviewTag: true,
      partition: 'persist:opnbook-session',
      backgroundColor: nativeTheme.shouldUseDarkColors
      ? darkBackgroundColor
      : lightBackgroundColor
    },
  });

  // 🛠 Wrap this entire block with a platform check
  if (process.platform === 'darwin' && mainWindow.setTitleBarOverlay) {
    const isDark = nativeTheme.shouldUseDarkColors;
    mainWindow.setTitleBarOverlay({
      color: isDark ? '#1e1e1e' : '#ffffff',
      symbolColor: isDark ? '#cccccc' : '#000000',
      height: 32
    });
  }


  /* nativeTheme.on('updated', () => {
    const isDark = nativeTheme.shouldUseDarkColors;
  
    mainWindow.setBackgroundColor(isDark ? darkBackgroundColor : lightBackgroundColor);
    if (mainWindow.setTitleBarOverlay) {
      mainWindow.setTitleBarOverlay({
        color: isDark ? '#1e1e1e' : '#ffffff',
        symbolColor: isDark ? '#cccccc' : '#000000',
        height: 32
      });
    }
  }); */

  nativeTheme.on('updated', () => {
    const isDark = nativeTheme.shouldUseDarkColors;
    BrowserWindow.getAllWindows().forEach((win) => {
      win.webContents.send('native-theme-updated', isDark);
    });
  });
  

  // Initial connectivity check
  if (!net.online) {
    mainWindow.loadFile(path.join(__dirname, '../renderer/offline.html'));
    return;
  }

  
  // Load the React UI URL directly into the `mainWindow`
  if (process.env.NODE_ENV === 'development') {
    logger.info(`Development mode 5463527`);
    mainWindow.loadURL('http://localhost:5175');
    //mainWindow.webContents.openDevTools();
  } else {
  logger.info('Production mode');
  // mainWindow.loadFile(path.join(__dirname, '../../out/renderer/index.html'));
  try {
    serverInstance = await startExpressServer();
    mainWindow.loadURL(`http://localhost:${SERVER_PORT}`);
    //mainWindow.webContents.openDevTools();
  } catch (error) {
    logger.error('Failed to start Express server', new Error('Cannot render UI'));
  }

  }
  // mainWindow.setWindowButtonPosition({ x: 12, y: 20 });
  //mainWindow.webContents.openDevTools();

  initReduxIPC();
  setupIPCHandlers(mainWindow, HEADER_HEIGHT);
  if (process.env.NODE_ENV === 'development') {
    //mainWindow.webContents.openDevTools();
    
    const reactDevToolsPath = path.join(
      os.homedir(),
      '/Library/Application Support/Google/Chrome/Default/Extensions/fmkadmapgofadopljbjfkapdkoienihi/6.0.1_0'
    )
    
    const reduxDevToolsPath = path.join(
      os.homedir(),
      '/Library/Application Support/Google/Chrome/Default/Extensions/lmhkpmbekcpmknklioeibfkpmmfibljd/3.2.7_0'
    )
    logger.info(`react Devtools path:`, reactDevToolsPath);
    logger.info(`redux devtools path:`, reduxDevToolsPath);
  
  // Manually load React DevTools and Redux DevTools
  mainWindow.webContents.session.loadExtension(reactDevToolsPath)
  .then(() => logger.info('React DevTools installed'))
  .catch(err => logger.error('Error loading React DevTools:', err));

  mainWindow.webContents.session.loadExtension(reduxDevToolsPath)
  .then(() => logger.info('Redux DevTools installed'))
  .catch(err => logger.error('Error loading Redux DevTools:', err));
  }

  mainWindow.on('focus', () => {
    mainWindow.webContents.send('window-focused');
  });
  
  mainWindow.on('blur', () => {
    mainWindow.webContents.send('window-blurred');
  });
  
  mainWindow.webContents.on('will-attach-webview', (e, webPreferences) => {
    const partition = webPreferences.partition || "persist:default-session";
    setupSessionForWebView(partition);
    webPreferences.preload = path.join(__dirname, '../preload/preload.js')
  })

  setupTray(getAssetPath('icon.png'));


  ipcMain.on('show-context-menu', (event, data) => {
    const menuTemplate = [
      ...(data.text
        ? [
            { label: 'Copy Selected Text', click: () => clipboard.writeText(data.text) },
            { label: 'Search Google for “' + data.text + '”', click: () => shell.openExternal(`https://www.google.com/search?q=${encodeURIComponent(data.text)}`) },
            {
              label: 'Share',
              submenu: [
                {
                  label: 'WhatsApp',
                  click: () => {
                    const message = encodeURIComponent(`Sharing: "${data.text}"`);
                    shell.openExternal(`https://wa.me/?text=${message}`);
                  }
                },
                {
                  label: 'Slack',
                  click: () => {
                    const message = encodeURIComponent(`Sharing: "${data.text}"`);
                    shell.openExternal(`https://slack.com/intl/en-in/launchpad?message=${message}`);
                  }
                }
              ]
            }
          ]
        : []),
  
      ...(data.link
        ? [
            { type: 'separator' },
            { label: 'Open Link in Browser', click: () => shell.openExternal(data.link) },
            { label: 'Copy Link', click: () => clipboard.writeText(data.link) },
          ]
        : []),
  
      ...(data.isEmptyArea
        ? [
            { type: 'separator' },
            { label: 'Back', enabled: event.sender.canGoBack(), click: () => event.sender.goBack() },
            { label: 'Forward', enabled: event.sender.canGoForward(), click: () => event.sender.goForward() },
            { label: 'Reload', click: () => event.sender.reload() },
            { label: 'Save As...', click: () => event.sender.downloadURL(event.sender.getURL()) },
            // { label: 'Print...', click: () => event.sender.print() },
            {
              label: 'Create QR Code for This Page',
              click: () => {
                const pageUrl = event.sender.getURL();
                const qrUrl = `https://api.qrserver.com/v1/create-qr-code/?data=${encodeURIComponent(pageUrl)}&size=200x200`;
                shell.openExternal(qrUrl);
              }
            }
          ]
        : []),
    ];
  
    const menu = Menu.buildFromTemplate(menuTemplate);
    menu.popup({ window: BrowserWindow.fromWebContents(event.sender) });
  });
  

   // Hide window instead of destroying it on close
   mainWindow.on('close', (event) => {
    if (!app.isQuitting) {
      event.preventDefault(); // Prevent the default "close" behavior
      logger.info('Main window is being hidden.');
      mainWindow.hide(); // Hide the window instead of closing it
    }
  });

  mainWindow.on('closed', () => {
    logger.info('Main window has been destroyed.');
    mainWindow = null; // Ensure we don't keep a stale reference
  });
  
}

app.commandLine.appendSwitch("ignore-certificate-errors", "true");
app.commandLine.appendSwitch("disable-features", "StrictMixedContentChecking,OutOfBlinkCors");
app.commandLine.appendSwitch("allow-insecure-localhost", "true");

autoUpdater.autoDownload = true;
autoUpdater.autoInstallOnAppQuit = true;

autoUpdater.on('update-downloaded', () => {
  logger.info('✅ Update downloaded. Showing restart prompt...');

  if (mainWindow && !mainWindow.isDestroyed()) {
    dialog.showMessageBox(mainWindow, {
      type: 'info',
      buttons: ['Restart Now', 'Later'],
      defaultId: 0,
      cancelId: 1,
      title: 'Update Ready',
      message: 'A new version of Opnbook has been downloaded.',
      detail: 'Restart the app now to apply the update.',
    }).then(result => {
      if (result.response === 0) {
        logger.info('🚀 User accepted restart. Setting quit flag...');
        app.isQuitting = true;
        autoUpdater.quitAndInstall(false, true);
      } else {
        logger.info('😴 User chose to restart later.');
      }
    });
  }
});

autoUpdater.on('error', (error) => {
  logger.error('❌ Error in auto-updater:', error);
});

autoUpdater.on('checking-for-update', () => {
  logger.info('🔍 [AutoUpdater] Checking for updates...');
}
);

autoUpdater.on('update-available', (info) => {
  logger.info('✅ Update available:', info);
}
);

autoUpdater.on('update-not-available', (info) => {
  logger.info('❌ No updates available:', info);
}
);

autoUpdater.on('download-progress', (progressObj) => {
  const log_message = `Download speed: ${progressObj.bytesPerSecond} - Downloaded ${progressObj.percent}%`;
  logger.info(log_message);

  if (mainWindow && mainWindow.webContents) {
    mainWindow.webContents.send('update-download-progress', progressObj.percent);
  }
});

ipcMain.handle('check-for-updates', async () => {
  try {
    const result = await autoUpdater.checkForUpdates();
    logger.info(`results from check-for-updates:`, result);

    if (result && result.updateInfo.version !== app.getVersion()) {
      return {
        updateAvailable: true,
        version: result.updateInfo.version,
        releaseDate: result.updateInfo.releaseDate,
        downloadUrl: result.updateInfo.files[0].url
      };
    }

    return { updateAvailable: false };
  } catch (err) {
    logger.error('[Updater] Error checking for updates:', err);
    return { updateAvailable: false, error: true };
  }
});


initialize("A-US-0560846368");
app.whenReady().then(async () => {
  if (process.platform === 'darwin') {
    const dockIcon = nativeImage.createFromPath(getAssetPath('icon.png'));
    app.dock.setIcon(dockIcon);
  }

  await createWindow();
  autoUpdater.checkForUpdates(); // 🔄 Auto check on app start
});


/* app.on('ready', async () => {
  if (process.platform === 'darwin') {
    const dockIcon = nativeImage.createFromPath(getAssetPath('icon.png'));
    app.dock.setIcon(dockIcon);
  }
  await createWindow();
}); */


app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') app.quit();
});

app.on('activate', () => {
  const allWindows = BrowserWindow.getAllWindows();
  
  if (allWindows.length > 0) {
    // Restore and focus the first window if it's minimized or hidden
    const mainWindow = allWindows[0];
    if (mainWindow.isMinimized()) mainWindow.restore();
    mainWindow.show();
    mainWindow.focus();
  } else {
    // Create a new window if none are open
    createWindow();
  }
});


app.on('before-quit', () => {
  logger.info('🛑 App is quitting...');
  app.isQuitting = true; // Set flag to indicate the app is quitting
  if (serverInstance) {
    serverInstance.close(() => {
      logger.info('✅ Express server stopped.');
    });
  }
});

ipcMain.on('webview-data', (event, data) => {
  logger.info('Data from webview:', data);
  // Implement any backend logic here
    const config = serviceConfig[data?.llmName];
    if (config && config.url) {
      const focusedWindow = BrowserWindow.getFocusedWindow();
      if (focusedWindow) {
        focusedWindow.webContents.send('inject-prompt-event', {
          service: data.llmName,
          url: config.url,
          enhancedPrompt: data?.prompt
        });
      }
    } else {
      console.error(`URL not found for service: ${service}`);
    }
});


ipcMain.on("execute-script", (event, prompt) => {
    const win = BrowserWindow.getAllWindows()[0];
    if (!win) {
        console.error("No focused window found.");
        return;
    }

    const webContents = win.webContents;

    webContents.on("did-navigate", () => {
        console.log("WebView navigated, injecting script...");

        webContents.executeJavaScript(`
            (function insertPrompt() {
                const textArea = document.querySelector('#prompt-textarea p');
                if (textArea) {
                    console.log("Textarea found:", textArea);
                    textArea.innerText = ${JSON.stringify(prompt)};
                } else {
                    console.warn("Textarea not found, retrying...");
                    setTimeout(insertPrompt, 1000);
                }
            })();
        `);
    });
});

  
app.on("open-url", async (event, url) => {
  event.preventDefault();
  handleCustomProtocol(url);
});




  // Listen for online/offline events
  ipcMain.on('check-connectivity', (event) => {
    event.sender.send('network-status', net.online);
  });