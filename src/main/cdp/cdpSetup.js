const { logger } = require('../logger');
const { fetchResponseBody } = require('./cdpHandlers');
const { handleRequest } = require('./cdpHandlers');
const { initResponseBuffer, addDataToBuffer, clearBuffer } = require('./cdpUtils');

//handle webContents for webview
function attachCDPToWebContents(webContents, service) {
  try {
    if (!webContents.debugger.isAttached()) {
    webContents.debugger.attach('1.3');
    logger.info(`Debugger attached successfully to WebContents for service: ${service}.`);
    } else {
      logger.info(`Debugger already attached to WebContents for service: ${service}.`);
    }

    webContents.debugger.sendCommand('Network.enable', {
      maxTotalBufferSize: 99999999,
      maxResourceBufferSize: 99999999
    });

    const responseBuffer = initResponseBuffer();

    webContents.debugger.on('message', async (event, method, params) => {
      handleCDPMessages(method, params, responseBuffer, webContents, service);
    });

    webContents.debugger.on('detach', async (event, reason) => {
      logger.info('Debugger detached due to : ', reason);
    });


  } catch (err) {
    logger.error(`Error attaching debugger to WebContents for service ${service}:`, err);
  }
}

// Helper function to handle CDP messages
function handleCDPMessages(method, params, responseBuffer, target, service) {
  let contentType = '';
  if (method === 'Network.responseReceived') {
    const { requestId, response } = params;

    // Ensure contentType and response.url are defined
    contentType = response.headers?.['content-type'] || response.headers?.['Content-Type'] || '';
    const responseUrl = response.url || '';

    // Only process conversation endpoint for specific service
    if (
      contentType.includes('application/json') &&
      (/\/backend-api\/conversations?/.test(responseUrl) // This will match both singular and plural for chatgpt
        || /chat_conversations/.test(responseUrl)
      ) // Matches chat_conversations for claude
    ) {
      // console.log(`Intercepted conversation response URL: ${responseUrl}`);
      responseBuffer[requestId] = ''; // Initialize buffer for this request
    }
  }

  if (method === 'Network.dataReceived' && responseBuffer[params.requestId] !== undefined) {
    addDataToBuffer(responseBuffer, params); // Append data to buffer
  }

  if (method === 'Network.loadingFinished' && responseBuffer[params.requestId] !== undefined) {
    fetchResponseBody(target, params.requestId, service); // Handle the final response
    clearBuffer(responseBuffer, params.requestId); // Clear buffer for this request
  }

  if (method === 'Network.requestWillBeSent') {
    const { url, request } = params;
    if (['batchexecute', 'chatgpt', 'claude'].some(keyword => url?.includes(keyword))) {
      handleRequest(request.postData);  // Handle the request
    }
  }
}


module.exports = { attachCDPToWebContents };
