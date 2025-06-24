const { logger } = require("../logger");

const urlMap = new Map(); // Shared singleton map

function getUrlForWebContentsId(webContentsId) {
    return urlMap.get(webContentsId) || null; // Retrieve URL for the given ID
}

function setUrlForWebContentsId(webContentsId, url) {
    if (webContentsId && url) {
        urlMap.set(webContentsId, url); // Store URL for the given ID
        logger.info(`Stored URL for WebContents ID ${webContentsId}: ${url}`);
    } else {
        console.error(`Invalid data to store in URL map:`, { webContentsId, url });
    }
}

function extractConversationId(url) {
    try {
        const parsedUrl = new URL(url);

        // Check if the URL hostname matches gemini.google.com
        if (parsedUrl.hostname === 'gemini.google.com') {
            // Extract the last part of the path
            const pathSegments = parsedUrl?.pathname?.split('/');
            const conversationId = pathSegments[pathSegments.length - 1];
            
            if (conversationId) {
                return conversationId;
            } else {
                throw new Error('Conversation ID not found in the URL');
            }
        } else {
            throw new Error('URL is not for gemini.google.com');
        }
    } catch (error) {
        console.error('Error:', error.message);
        return null;
    }
}


module.exports = { getUrlForWebContentsId, setUrlForWebContentsId, extractConversationId };
