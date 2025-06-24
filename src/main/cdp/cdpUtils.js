const { logger } = require("../logger");

function initResponseBuffer() {
  return {};
}

function addDataToBuffer(responseBuffer, params) {
  if (!responseBuffer[params.requestId]) {
    responseBuffer[params.requestId] = ''; // Ensure initialization
  }
  responseBuffer[params.requestId] += params.data; // Append data
  logger.info(`Data chunk received for requestId ${params.requestId}`);
}

function clearBuffer(responseBuffer, requestId) {
  if (responseBuffer[requestId]) {
    delete responseBuffer[requestId]; // Ensure cleanup
  }
}

  // Validates if the parsed object represents a valid conversation
function isValidConversation(parsed) {
  return (
    typeof parsed === 'object' &&
    parsed !== null &&
    parsed.default_model_slug && // Ensure the model slug is present
    parsed.mapping && // Ensure the mapping is present
    typeof parsed.mapping === 'object'
  );
}

// Checks if the parsed response is non-conversational (e.g., success messages, status updates)
function isNonConversational(parsed) {
  return (
    typeof parsed === 'object' &&
    parsed !== null &&
    ('memories' in parsed || 'memory_max_tokens' in parsed)
  );
}
  
  // Parses the response JSON body for chatgpt
  function parseResponse(body) {
    try {
      let cleanedBody = body.trim();
  
      // Handle specific prefixes (e.g., '0:') that may appear in the body
      if (cleanedBody.startsWith('0:')) {
        cleanedBody = cleanedBody.substring(2);
      }
  
      // Remove extraneous brackets or trailing commas
      cleanedBody = cleanedBody.replace(/^\[|]$/g, '').replace(/,\s*]$/, ']');
  
      // Check if the cleaned body starts with a JSON structure
      if (cleanedBody.startsWith('{') || cleanedBody.startsWith('[')) {
        const parsed = JSON.parse(cleanedBody);
  
        // Validate the parsed response structure
        if (isValidConversation(parsed)) {
          return parsed; // Valid conversation object
        } else if (isNonConversational(parsed)) {
          logger.warn('Filtered non-conversational response:');
          return null; // Filter out non-conversation-related responses
        } else {
          // console.warn('Unexpected JSON structure, skipping:', parsed);
          return null;
        }
      } else {
        logger.warn('Non-JSON response body, skipping parsing');
        return null;
      }
    } catch (error) {
      logger.error('Error parsing response body:', error);
      return null;
    }
  }

  /**
 * Filters conversations to exclude those with empty content.
 *
 * @param {Object} data - The data object containing the conversations array.
 * @returns {Object} - A new object with filtered conversations.
 */
  function filterConversations(data) {
    if (!data || !Array.isArray(data.conversations)) {
      throw new Error("Invalid data structure: 'conversations' must be an array.");
    }
  
    // Filter conversations with non-empty content
    const filteredConversations = data.conversations.filter(
      (conversation) => conversation.content && conversation.content.trim() !== ""
    );
  
    return {
      ...data,
      conversations: filteredConversations,
    };
  }




  // for claude

  function isValidClaudeConversation(parsed) {
    // console.log(`is valid claude convo:`, parsed);
    return (
      typeof parsed === 'object' &&
      parsed !== null &&
      Array.isArray(parsed?.chat_messages) && // Ensure chat_messages array is present
      parsed.chat_messages.every((msg) => typeof msg === 'object') // Validate each message
    );
  }

  function parseClaudeResponse(body) {
    console.log(`parse claude repsonse 123:`, body, typeof body);
    try {
      // let cleanedBody = body.trim();
  
      // Attempt to parse JSON
      const parsed = JSON.parse(body);
      console.log(`parsed parse clause resp:`, parsed);
  
      // Validate if the parsed object matches Claude's structure
      if (isValidClaudeConversation(parsed)) {
        return parsed;
      } else {
        logger.warn('This was not a conversation per se');
        return null;
      }
    } catch (error) {
      logger.error('Error parsing Claude response:', error);
      return null;
    }
  }
  

  function filterClaudeConversations(normalizedData) {
    return {
      ...normalizedData,
      conversations: normalizedData.conversations.filter(
        (msg) => msg.content && ['user', 'assistant'].includes(msg.author_role)
      ),
    };
  }
  
  
  
  
  module.exports = { initResponseBuffer, addDataToBuffer, clearBuffer, parseResponse, filterConversations, parseClaudeResponse, filterClaudeConversations };  