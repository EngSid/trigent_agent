const path = require('path');
const fs = require('fs');
const crypto = require('crypto');
const { ipcMain, session: electronSess, shell, nativeTheme, app } = require('electron');
const { getServiceDetails } = require('./utils/cspManager');
const { attachCDPToWebContents } = require('./cdp/cdpSetup');
const { webContents } = require('electron');
const { mergeCsp, BASE_CSP } = require('./utils/cspUtils');
const Store = require('./Store');
const { sendToBackend } = require('./utils/dbUtils');
const { setUrlForWebContentsId, getUrlForWebContentsId } = require('./utils/urlHelper');
const { normalizeScrapedConversation } = require('./cdp/normalization');
const { loadUserData, getOrLoadUserId } = require('./cdp/cdpHandlers');
const { trackEvent } = require('@aptabase/electron/main');
const { getTokenCost, processOpenAiConversations } = require('./utils/tokenizer');
const { generateRubricsService } = require('./utils/rubrify');
const { logger } = require('./logger');
const { preparePayload, mapOs, getUserAgent } = require('./utils/helper');
const { initiateOAuthLogin, fetchUserData } = require('./auth');
require("dotenv").config;
const UserAgent = require("user-agents");
const aiServices =  require("../config/aiServices.json");
const { platform } = require('os');

let ipcInitialized = false;

// Function to generate HMAC for Intercom
const generateHMAC = (key, data) => {
  return crypto.createHmac('sha256', key).update(data).digest('hex');
};

const platformUA = mapOs(platform());

let userAgent = new UserAgent({ deviceCategory: 'desktop', platform: platformUA });
userAgent = userAgent?.data?.userAgent;
// console.log(`user agent 123:`, userAgent);

function setupSessionForWebView(partition) {
  if (!partition || !partition.startsWith("persist:")) {
    logger.error(`❌ Invalid WebView partition received: ${partition}`);
    return;
  }

  logger.info(`Setting up session for WebView partition: ${partition}`);
  const webviewSession = electronSess.fromPartition(partition, { cache: true });

  if (!webviewSession) {
    logger.error(`❌ No session found for partition: ${partition}`);
    return;
  }

  if (webviewSession) {
    logger.info(`Configuring WebView session: ${partition}`);
    webviewSession.webRequest.onBeforeSendHeaders((details, callback) => {
      // logger.info(`user agent 456:`, userAgent);
      // details.requestHeaders['User-Agent'] = 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/134.0.0.0 Safari/537.36';
      details.requestHeaders['User-Agent'] = getUserAgent();
      // details.requestHeaders['User-Agent'] = userAgent;
      // getUserAgent();
        // 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Safari/537.36';
      // details.requestHeaders['Origin'] = 'http://localhost:5173';
      callback({ cancel: false, requestHeaders: details.requestHeaders });
    });
  } else {
    logger.error(`No WebView session found for partition: ${partition}`);
  }
}


function setupIPCHandlers(mainWindow, HEADER_HEIGHT) {
  if (ipcInitialized) {
    logger.info('User re-activating the app. Main IPC is already initialized.');
    return;
  }

    if (!mainWindow || mainWindow.isDestroyed()) {
      logger.error('setupIPCHandlers: mainWindow is destroyed or not available.');
      return;
    }

    
    const session = mainWindow?.webContents?.session; // main windows app session

    if (!session) {
        logger.error('setupIPCHandlers: Session is undefined.');
        return;
    }

    if (session) {
      // Clear existing listeners to avoid duplication
      session.webRequest.onBeforeSendHeaders(null);
    
      session.webRequest.onBeforeSendHeaders((details, callback) => {
        if (!mainWindow || mainWindow.isDestroyed()) {
          logger.error('mainWindow destroyed while modifying headers.');
          return callback({ cancel: true });
        }
        // set user agent from app's perspective
        // details.requestHeaders['User-Agent'] = logger.info(`userAgent from lib:`, userAgent.toString());
        details.requestHeaders['User-Agent'] = userAgent; // might want to NOT use it for app level, but lets see
        /** was the below commented 2 lines working fine?? */
          // 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Safari/537.36';
        // details.requestHeaders['Origin'] = 'http://localhost:5173'; // Replace with your web app URL
        callback({ cancel: false, requestHeaders: details.requestHeaders });
      });

       // Modify permissions dynamically
       session.setPermissionRequestHandler((webContents, permission, callback) => {
        return callback(true); // Automatically allow all permissions for development
      });

     // Modify response headers to handle CSP and CORS issues for services like Claude
     session?.defaultSession?.webRequest?.onHeadersReceived((details, callback) => {
      const responseHeaders = Object.assign({}, details.responseHeaders);

      const mergedCsp = mergeCsp(csp);
      const existingCSP = responseHeaders['content-security-policy'] || responseHeaders['Content-Security-Policy'];
      
      let modifiedCSP;

      if (existingCSP && existingCSP.length > 0) {
        // Safely access the first CSP header and modify it
        modifiedCSP = existingCSP[0]
          .replace("img-src 'self'", "img-src * data: https://lh3.googleusercontent.com https://www.gstatic.com https://www.google.com")
          .replace("font-src 'self'", "font-src * data: https://ssl.gstatic.com https://fonts.gstatic.com")
          .replace("script-src 'self'", "script-src * 'unsafe-inline' 'unsafe-eval' https://www.googletagmanager.com https://www.gstatic.com https://apis.google.com https://www.google.com https://ssl.gstatic.com");
      } else {
        // Set a default CSP if none exists
        modifiedCSP = "default-src * 'unsafe-inline' 'unsafe-eval' 'self' https://gemini.google.com https://ssl.gstatic.com https://www.google.com https://apis.google.com";
      }

      const finalCSP = csp ? csp : modifiedCSP;

      responseHeaders['Content-Security-Policy'] = [finalCSP];
    
      // Add necessary CORS headers dynamically
      if (!responseHeaders['Access-Control-Allow-Origin']) {
        responseHeaders['Access-Control-Allow-Origin'] = ['*'];
        responseHeaders['Access-Control-Allow-Methods'] = ['GET, POST, PUT, DELETE, OPTIONS'];
        responseHeaders['Access-Control-Allow-Headers'] = ['Origin, X-Requested-With, Content-Type, Accept'];
      } 
    
      // callback({ responseHeaders });
      callback({
        responseHeaders: {
          ...details.responseHeaders,
          'Content-Security-Policy': [csp], // Retain specific CSP for each service if provided
          'X-Frame-Options': ['ALLOWALL'], // Ensure services can be embedded
        },
      });
    // }
    });
  }

    ipcInitialized = true;

    // Handle specific service requests from React for Secondary BrowserView
    ipcMain.on('load-service', (event, service) => {
      logger.info(`Listener for load-service for ${service} from IPC`);
      if (!mainWindow || mainWindow.isDestroyed()) {
        logger.error('mainWindow destroyed while handling load-service.');
        return;
    }
      
      const { url, csp } = getServiceDetails(service);
      logger.info(`Resolved URL: ${url}, CSP: ${csp}`);
    });

  ipcMain.on('attach-cdp', async (event, { webContentsId, service }) => {
    // console.log(`Received request to attach CDP to WebContents ID: ${webContentsId} for service: ${service}`);
    try {
      const targetWebContents = webContents.fromId(webContentsId);
      if (!targetWebContents) {
        logger.error(`No WebContents found with ID: ${webContentsId}`);
        return;
      }
  
      // Attach CDP using the appropriate function based on the source
      attachCDPToWebContents(targetWebContents, service);
      logger.info(`CDP attached to WebContents ID: ${webContentsId} for service: ${service}`);
    } catch (error) {
      logger.error(`Failed to attach CDP to WebContents ID ${webContentsId}:`, error);
    }
  });

  ipcMain.on('save-clerk-user', async (event, user) => {
    logger.info('Received save-clerk-user IPC event with user data:', typeof user);
    try {
      const existingUser = await Store.get('user');
      if (!existingUser) {
        // if user doesn't exist, save the user is electron Store
        await Store.set('user', user);
        logger.info('User data saved to Electron-store:', user);
      } else {
        logger.info(`user already in Electron-store; skipping saving...`);
      }
    } catch (error) {
      logger.error('Error saving user data to Electron-store:', error);
    }
  });

  ipcMain.on('delete-clerk-user', async () => {
    try {
      logger.info('Received delete-clerk-user IPC event.');
      await Store.delete('user'); // Call delete function from store.js
      logger.info('User data removed from Electron-store.');
    } catch (error) {
      logger.error('Error deleting user data from Electron-store:', error);
    }
  });  

  ipcMain.on('save-current_org_id', async (_event, active_org_id) => {
    logger.info(`received current org id`, active_org_id);
    try {
      const currentOrg = await Store.get('current_org');
      if(!currentOrg) {
        await Store.set('current_org', active_org_id);
      } else {
        logger.warn(`org id already in the Electron-store, skip saving org details`);
      }
    } catch (error) {
      logger.error(`error saving org data to electron store`);
    }
  });

  ipcMain.handle('get-current-org-id', async() => {
    try {
      const currentOrgId = await Store.get('current_org');
      logger.info(`retrieved org data from electron store`, currentOrgId);
      return currentOrgId;
    } catch (err) {
      logger.error(`error retrieving org data:`,err);
    }
  });

  ipcMain.handle('get-clerk-user', async () => {
    try {
      const userData = await Store.get('user');
      logger.info('Retrieved user data from Electron-store:', JSON.stringify(userData));
      return userData;
    } catch (error) {
      logger.error('Error retrieving user data from Electron-store:', error);
      return null;
    }
  });

  ipcMain.handle('fetch-conversation-history', async (_event, userId) => {
    // const history = await fetchConversationHistory(userId); use fetch thing here
    // console.log(`process env 45678::: ${process.env.VITE_OB_API_BASE}/agents/conversations?userId=${encodeURIComponent(userId)}`);
    try {
      // Use the fetch API to make a GET request
      const response = await fetch(
        `${process.env.VITE_OB_API_BASE}/agents/conversations?userId=${encodeURIComponent(userId)}`,
        {
          method: 'GET',
          headers: {
          'Content-Type': 'application/json',
          },
        }
      );
  
      // Check if the response is successful
      if (!response.ok) {
        throw new Error(`HTTP error! Status: ${response.status}`);
      }
  
      // Parse the JSON response
      const history = await response.json();
      // all conversations are being fetched, despite stored in electron store; increasing latency
      // need to fetch only latest based on the timestamp
      // something like timestamp > what is stored_in_cache
      console.log(`${history.length} conversations fetched for history module`);
      // Return the data to the renderer process
      return history;
    } catch (error) {
      console.error('Error fetching conversation history:', error.message);
      return { error: 'Failed to fetch conversation history' };
    }
  });

  // Listener to handle incoming URL updates
    ipcMain.on('send-webview-url', (event,  { webContentsId, currentUrl } ) => {
      if (webContentsId && currentUrl) {
        setUrlForWebContentsId(webContentsId, currentUrl);
        logger.info(`Updated URL for WebContents ID ${webContentsId}:`, currentUrl);
      } else {
        logger.error(`Invalid data received for send-webview-url:`,  webContentsId, currentUrl);
      }
    });

    ipcMain.handle('get-inject-script', async (_event, service) => {
      try {
        if (service === 'dashboard') {
          logger.info("User visiting dashboard in agent, No inject script required for dashboards.");
          return null;
        }
        // Use __dirname correctly to point to the root of the out folder
        if(['chatgpt', 'claude', 'gemini'].includes(service)) {
          const scriptPath = path.join(__dirname, '../services', `${service}-inject.js`);
          const scriptContent = fs.readFileSync(scriptPath, 'utf8');
          return scriptContent;
        }
      } catch (err) {
        logger.error(`Error reading inject script for ${service}:`, err);
        return null;
      }
    });

    ipcMain.handle('get-user-from-db', async (_event, userId) => {
      try {
        if(userId) {
          const response = await fetch(
            `${process.env.VITE_OB_API_BASE}/user/get-user/${userId}`,
            {
              method: "GET",
              headers: {
                "Content-Type": "application/json",
                "Accept": "application/json",
              },
            }
          );

          const userDetails = await response.json();
          logger.info(`response from get-user-from-db:`, JSON.stringify(userDetails));
          return userDetails;
        }
      } catch (error) {
        logger.error(`Error fetching user details from db for ${userId}:`, error.message);
      }
    });

    ipcMain.on('update-user-with-db', async (_event, clerkUserId, dbDetails) => {
      try {
        let existingUser = await Store.get('user');
        logger.info(`existing userrrr:`, JSON.stringify(existingUser));
    
        if (!existingUser || existingUser.id !== clerkUserId) {
          logger.warn(`User not found in Electron Store. Clerk user must be saved first.`);
          return;
        }
    
        // Merge Clerk user data with DB user details
        const updatedUser = {
          ...existingUser,
          db: {
            ...dbDetails  // Store DB details inside "db" key
          }
        };
    
        // Save to Electron Store
        Store.set('user', updatedUser);
    
        logger.info('Updated user data in Electron Store:', JSON.stringify(updatedUser));
        
      } catch (error) {
        logger.error('Error updating user with DB data:', error);
      }
    });

    ipcMain.handle('get-user-org-from-db', async (_event, primaryKeyUserId) => {
      try {
        if (!primaryKeyUserId) {
          logger.error(`Missing primary key user ID for fetching organization details.`);
          return { error: "User ID is required" };
        }
    
        const response = await fetch(
          `${process.env.VITE_OB_API_BASE}/organizations/get-user-organization/${primaryKeyUserId}`,
          {
            method: "GET",
            headers: {
              "Content-Type": "application/json",
              "Accept": "application/json",
            },
          }
        );
    
        const userOrgDetails = await response.json();
        logger.info(`response from get-user-org-from-db:`, JSON.stringify(userOrgDetails));
        return userOrgDetails;
      } catch (error) {
        logger.error(`Error fetching user organization details for ${primaryKeyUserId}:`, error.message);
      }
    });
    

    /**
     * APTABASE tracker pipeline for renderer
     */
    ipcMain.on("track-event", (_event, data) => {
      trackEvent(data.eventName, data.properties);
    });

    // Handle external links sent from the webview
    ipcMain.on('open-external-link', (event, url) => {
      logger.info('Opening external link:', url);
      shell.openExternal(url); // Open the URL in the system's default browser
    });


      // Handle IPC event to setup a session for a webview
  ipcMain.on('setup-webview-session', (event, partition) => {
    setupSessionForWebView(partition);
  });
   

  ipcMain.handle("save-webview-cookies", async (_event, partition) => {
    try {
      const ses = electronSess.fromPartition(partition);
      return await ses.cookies.get({});
      console.log(`💾 Saved ${cookies.length} cookies for partition: ${partition}`);
      return cookies;
    } catch (error) {
      console.error("❌ Failed to get cookies:", error);
      return [];
    }
  });
  
  ipcMain.handle("load-webview-cookies", async (_event, partition, cookies) => {
    try {
      const ses = electronSess.fromPartition(partition);
      for (const cookie of cookies) {
        if (!cookie.url) {
            // Construct a URL from domain if missing (necessary for `cookies.set`)
            cookie.url = `https://${cookie.domain.replace(/^\./, '')}`; 
        }

        // ⚠️ Fix: Ensure `Secure` and `SameSite=None` for `__Secure-` or `__Host-` cookies
        if (cookie.name.startsWith("__Secure-") || cookie.name.startsWith("__Host-")) {
          console.log(`🔐 Fixing cookie attributes for: ${cookie.name}`);
          cookie.secure = true; // __Secure- and __Host- cookies must be Secure
          cookie.sameSite = "no_restriction"; // SameSite=None
      }

        await ses.cookies.set(cookie);
    }
    console.log(`✅ Restored ${cookies.length} cookies for partition: ${partition}`);
    } catch (error) {
      console.error("❌ Failed to load cookies:", error);
    }
  });

  ipcMain.handle('get-token-cost', async (_event, { conversationId, userPrompt, llmResponse, llmService, llmModel }) => {
      logger.info(`calculating token cost for ${llmService} via ipc...`);
    return await getTokenCost(conversationId, userPrompt, llmResponse, llmService, llmModel);
  });

  ipcMain.handle('generate-rubrics', async (_event, { conversationId, userPrompt, llmResponse, llmService, llmModel }) => {;
    logger.info(`classifying rubrix for ${llmService} via ipc...`);
    return await generateRubricsService(conversationId, userPrompt, llmResponse, llmService, llmModel);
  });

  ipcMain.on('store-conversations', async (_event, { conversations, platform, chatUrl }) => {
    logger.info(`storing convos for ${platform} via ipc...`);
    logger.info(`saving these:`, conversations, platform);
    // const userId = await getOrLoadUserId();
    const preparedPayload = await preparePayload(platform, conversations, chatUrl);
    // console.log(`prepared payload:`, preparedPayload);
    const backendRes = await sendToBackend(preparedPayload);
      /* if(backendRes.success) {
        console.log(`${backendRes.message}`)
      } */
    console.log(`[ipcHandlers.js] backend response from store-conversations:`, backendRes);
    // await storeConversation({ conversations }, platform, userId, chatUrl);
  });

  ipcMain.handle('perform-search', async (_event, { searchValue, userId }) => {
  logger.info(`will call backend search api for search term: ${searchValue}, for user id ${userId}`);
  trackEvent('perform-search', {
    searchValue,
    userId,
    status: 'begin'
  });
  try {
    const response = await fetch(
      `${process.env.VITE_OB_API_BASE}/search/search-conversations?query=${searchValue}&userid=${userId}`,
      {
        method: "GET",
        headers: {
          "Content-Type": "application/json",
          "Accept": "application/json",
        },
      }
    );

    if (!response.ok) {
      logger.error(`server error occured during search ->`, response.status, response.statusText);
      return {
        status: response.status,
        message: "server error occured during search"
      }
    }
    
    const data = await response.json();
    logger.info(`perform-search data:`, data?.uniqueRecords);
    trackEvent('perform-search', {
      searchValue,
      userId,
      status: 'done'
    });
    
    return {
      status: 200,
      searchResults: data.uniqueRecords
    };
    
    // setSearchResults(data.uniqueRecords); // Use the `uniqueRecords` key from the response
    // setIsModalOpen(true); // Open the modal to display results
  } catch (err) {
    return err;
    // setError(err.message);
  }
  });

  ipcMain.on("start-oauth", () => {
    initiateOAuthLogin();
  });

  ipcMain.handle("fetch-user-data", async () => {
    return fetchUserData();
  });

  // Handle HMAC generation for Intercom
  ipcMain.handle('generate-hmac', async (_event, userId) => {
    try {
      if (!userId) {
        logger.error('Missing userId for HMAC generation');
        return '';
      }
      
      const secret = process.env.VITE_INTERCOM_HMAC_SECRET;
      if (!secret) {
        logger.error('Missing INTERCOM_HMAC_SECRET environment variable');
        return '';
      }
      
      logger.info(`Generating HMAC for user: ${userId}`);
      const hmac = generateHMAC(secret, userId);
      return hmac;
    } catch (error) {
      logger.error('Error generating HMAC:', error);
      return '';
    }
  });

  ipcMain.on('logout', async () => {
    try {
      // Clear all keys from the store
      await Store.clear();
  
      logger.info('✅ Electron Store cleared successfully on logout');
    } catch (error) {
      logger.error('❌ Failed to clear Electron Store on logout:', error);
    }
  });

  ipcMain.handle('get-dark-mode', () => {
    
    return nativeTheme.shouldUseDarkColors;
  });
  
  ipcMain.handle("get-is-packaged", () => {
    return app.isPackaged;
  });
}

  // Handle conversations from inject script
  ipcMain.handle('process-injected-conversations', async (_event, conversations, service, currentUrl) => {
    try {
      // Process through tokenizer first
      const tokenizedConversations = await processOpenAiConversations(
        { conversations },
        'openai',
        'gpt-4'
      );

      // Map each conversation to match the database schema
      const structuredConversations = tokenizedConversations.conversations.map(conv => ({
        // created_at: conv.created_at,
        // conversations: conv.content,  // This is the actual conversation text that should go in the conversations column
        // platform: 'ChatGPT',
        conversation_id: conv.conversation_id,
        message_id: conv.message_id,
        author_role: conv.author_role,
        content: conv.content,
        timestamp: new Date(conv.timestamp).toISOString(),
        metadata: conv.metadata || {},
        token_info: {
          input_token: conv.token_info?.input_token || 0,
          output_token: conv.token_info?.output_token || 0,
          input_cost: conv.token_info?.input_cost || 0,
          output_cost: conv.token_info?.output_cost || 0,
          total_cost: (conv.token_info?.input_cost || 0) + (conv.token_info?.output_cost || 0),
        },
        // user_id: conv.user_id || null,
        // duration: conv.duration || 0,
        // chat_url: conv.chat_url,
        // department: conv.department || null,
        session_id: conv.session_id || null,
        activity: conv.rubrix_data?.activity || null,
        // agent_type: 'desktop',
        
        rubrix_data: conv.rubrix_data || null,
        // org_id: conv.org_id || null,
        content_embeddings: conv.content_embeddings || null,
        // total_comp: conv.total_comp || 0,
        // roi: conv.roi || 0,
        // team_name: conv.team_name || null,
        // efficiency: conv.efficiency || 0
      }));

      // Use preparePayload to add context
      const payload = await preparePayload('ChatGPT', structuredConversations, currentUrl);
      logger.info(`Prepared payload:`, JSON.stringify(payload));

      const response = await sendToBackend(payload);
      logger.info(`Backend response from ipcHandlers.js:`, response);

      return response;
    } catch (error) {
      logger.error('Error processing injected conversations:', error);
      throw error;
    }
  });

module.exports = { setupIPCHandlers, setupSessionForWebView };