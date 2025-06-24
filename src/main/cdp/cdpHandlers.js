const { logger } = require('../logger');
const { preparePayload } = require('../utils/helper');
const { sendToBackend } = require('../utils/dbUtils');
const { processOpenAiConversations, processClaudeConversations } = require('../utils/tokenizer');
const { getUrlForWebContentsId } = require('../utils/urlHelper');
const { parseResponse, filterConversations, parseClaudeResponse, filterClaudeConversations } = require('./cdpUtils');
const { normalizeOpenAiConversation, normalizeClaudeConversation } = require('./normalization');
const aiServices =  require("../../config/aiServices.json");

logger.info(`service service::`,  aiServices);

// Handles fetching response body from the CDP debugger
const processedRequestIds = new Set(); // Track processed request IDs
let selectedService = null;
async function fetchResponseBody(view, requestId, service, retryCount = 3) {
  try {
    // Check if requestId is already processed
    if (processedRequestIds.has(requestId)) {
      logger.info(`Request ID ${requestId} already processed.`);
      return;
    }

    // Mark the requestId as processed
    processedRequestIds.add(requestId);

    const webContentsId = view.getWebContentsId ? view.getWebContentsId() : view.id;
    const currentUrl = getUrlForWebContentsId(webContentsId); // Retrieve the URL here
    logger.info("Retrieved URL for WebContents ID:", currentUrl);

    const { body } = await view.debugger.sendCommand('Network.getResponseBody', { requestId });
    if (body) {
      selectedService = aiServices.services.find(s => s.name === service);
      logger.info(`selected service:`, JSON.stringify(selectedService));
      if (!selectedService) {
        logger.warn(`Unknown service: ${service}`);
        return;
      }

      switch (selectedService?.name) {
        case 'chatgpt':
          const parsedResponse = parseResponse(body); // Parse the raw response layer 1
          if (parsedResponse) {
            try {
              const normalizedData = normalizeOpenAiConversation(parsedResponse, "openai");
              const filteredOpenAiConvos = filterConversations(normalizedData);
              const {platform, model} = filteredOpenAiConvos;
            // Tokenize the filtered conversations
              const tokenizedConversations = await processOpenAiConversations(
                filteredOpenAiConvos,
                platform,
                model
              );

            logger.info(`Tokenized Conversations ${selectedService?.label}:`, JSON.stringify(tokenizedConversations, null, 2));
            // Prepare payload using the helper
            const payload = await preparePayload(selectedService?.label, tokenizedConversations?.conversations, currentUrl);
            logger.info(`payload to send ${selectedService?.label}:`, JSON.stringify(payload, null, 2));
            let response = await sendToBackend(payload);
            logger.info(`[cdpHandlers.js] response from backend ${selectedService?.label}:`, response);
            } catch (error) {
              logger.error("Error processing and storing conversations:", error);
            }
          }
        break;
        case 'claude':
          // console.log(`claude case 123::`, body);
         /*  if(body?.chat_messages) {
            console.log(`claude convos`, JSON.stringify(body));
          } */
          const parsedClaudeResponse = parseClaudeResponse(body);
          if (parsedClaudeResponse) {
            const normalizedClaudeData = normalizeClaudeConversation(parsedClaudeResponse);
            const filteredClaudeConvos = filterClaudeConversations(normalizedClaudeData);
            const {platform, model} = filteredClaudeConvos;

            const tokenizedClaudeConvos = await processClaudeConversations(
              filteredClaudeConvos,
              platform,
              model
            );
            logger.info(`Tokenized Conversations ${selectedService?.label}:`, JSON.stringify(tokenizedClaudeConvos, null, 2));
            // Prepare payload using the helper
            const payload = await preparePayload(selectedService?.label, tokenizedClaudeConvos?.conversations, currentUrl);
            logger.info(`payload to send ${selectedService?.label}:`, JSON.stringify(payload, null, 2));
            let response = await sendToBackend(payload);
            logger.info(`${selectedService?.label} sendToBackend response:`, response);
          }
        break;

        case 'gemini':
          logger.info(`for gemini will go to the inject script`);
        break;
      
        default:
          break;
      }
    } else if (retryCount > 0) {
      setTimeout(() => fetchResponseBody(view, requestId, service, retryCount - 1), 500);
    } else {
      logger.error('Failed to get response body after retries.');
    }
  } catch (error) {
    logger.error('Error fetching response body:', error);
  }
}

module.exports = { 
  fetchResponseBody, 
  // loadUserData,
  // getOrLoadUserId
};