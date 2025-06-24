const { logger } = require("../logger");
const { generateRubricsService } = require("./rubrify");
logger.info(`process main tokenizer:`, process.env.VITE_OB_API_BASE);

const inProgressRequests = new Map();

async function getTokenCost(conversationId, userPrompt, llmResponse, llmService, llmModel) {
  if (!conversationId || !llmService || !llmModel) {
    throw new Error("Invalid input: Missing required fields for tokenization.");
  }

  const requestKey = `${conversationId}-${userPrompt}-${llmResponse}`;

  // Check if a similar request is already in progress
  if (inProgressRequests.has(requestKey)) {
    logger.warn(`Duplicate request detected for key: ${requestKey}. Waiting for existing request.`);
    return await inProgressRequests.get(requestKey); // Wait for the existing request to complete
  }

  const apiUrl = `${process.env.VITE_OB_API_BASE}/tokens/count-cost`;
  const payload = {
    conversation_id: conversationId,
    user_prompt: userPrompt || "",
    llm_response: llmResponse || "",
    llm_service: llmService,
    llm_model: llmModel,
  };

  logger.info(`payload for /tokens/count-cost`, JSON.stringify(payload));

  const promise = (async () => {
    try {
      const response = await fetch(apiUrl, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify(payload),
      });

      if (!response.ok) {
        logger.error("Tokenization API failed", {
          status: response.status,
          statusText: response.statusText,
          payload,
        });
        throw new Error(`HTTP error! status: ${response.status}`);
      }

      const data = await response.json();
      return data?.token_info;
    } catch (error) {
      logger.error("Error making API call for tokenization:", {
        error,
        payload,
      });
      throw error;
    } finally {
      inProgressRequests.delete(requestKey); // Clean up the map
    }
  })();

  inProgressRequests.set(requestKey, promise);
  return promise;
}

async function processOpenAiConversations(data, llmService, llmModel) {
  if (!data || !Array.isArray(data.conversations)) {
      throw new Error("Invalid data structure: 'conversations' must be an array.");
  }

  logger.info(`Received data:`, JSON.stringify(data, null, 2));

  // Preprocess: Create a map of conversation responses for faster lookups
  const assistantResponses = new Map();
  data.conversations.forEach((msg) => {
      if (msg.author_role === "assistant") {
          const key = `${msg.conversation_id}-${msg.message_id}`;
          assistantResponses.set(key, msg);
      }
  });

  // Process user conversations efficiently
  const results = await Promise.all(
      data.conversations
          .filter((msg) => msg.author_role === "user" && msg.content)
          .map(async (conversation) => {
              const userPrompt = JSON.stringify(conversation.content, null, 2);

              // Find corresponding assistant response using pre-indexed map
              const assistantResponse = [...assistantResponses.values()].find(
                  (msg) => msg.conversation_id === conversation.conversation_id &&
                      new Date(msg.timestamp) > new Date(conversation.timestamp)
              );

              if (!assistantResponse) {
                  logger.warn(`No assistant response found for conversation_id: ${conversation.conversation_id}`);
              }

              const llmResponse = JSON.stringify(assistantResponse?.content, null, 2) || "";

              try {
                  const userTokenData = await getTokenCost(
                      conversation.conversation_id,
                      userPrompt,
                      llmResponse,
                      llmService,
                      llmModel
                  );

                  const rubrixData = await generateRubricsService(
                      conversation.conversation_id,
                      userPrompt,
                      llmResponse,
                      llmService,
                      llmModel
                  );

                  console.log(`userTokenData tokenizer.js:`, JSON.stringify(userTokenData, null, 2));
                  console.log(`rubrixData tokenizer.js:`, JSON.stringify(rubrixData, null, 2));

                  const conversationResult = {
                      ...conversation,
                      token_info: userTokenData,
                      rubrix_data: rubrixData,
                  };

                  if (assistantResponse) {
                      console.log(`Assistant response:`, JSON.stringify(assistantResponse, null, 2));

                      const assistantTokenData = await getTokenCost(
                          assistantResponse.conversation_id,
                          userPrompt,
                          llmResponse,
                          llmService,
                          llmModel
                      );

                      const assistantRubrixData = await generateRubricsService(
                          assistantResponse.conversation_id,
                          userPrompt,
                          llmResponse,
                          llmService,
                          llmModel
                      );

                      console.log(`assistantTokenData tokenizer.js:`, JSON.stringify(assistantTokenData, null, 2));
                      console.log(`assistantRubrixData tokenizer.js:`, JSON.stringify(assistantRubrixData, null, 2));

                      return [
                          conversationResult,
                          {
                              ...assistantResponse,
                              token_info: assistantTokenData,
                              rubrix_data: assistantRubrixData.rubrix_data,
                          },
                      ];
                  } else {
                      return [conversationResult];
                  }
              } catch (error) {
                  logger.error("Error tokenizing conversation:", error);

                  return [
                      { ...conversation, token_info: null, rubrix_data: null },
                      ...(assistantResponse
                          ? [{ ...assistantResponse, token_info: null, rubrix_data: null }]
                          : []),
                  ];
              }
          })
  );

  // Flatten and remove duplicates
  const uniqueResults = results.flat().filter((item, index, self) =>
      index === self.findIndex(
          (t) =>
              t.conversation_id === item.conversation_id &&
              t.message_id === item.message_id &&
              t.author_role === item.author_role
      )
  );

  console.log(
      `Final conversation data from tokenizer.js:`,
      JSON.stringify({ ...data, conversations: uniqueResults }, null, 2)
  );

  return { ...data, conversations: uniqueResults };
}

  
    async function processClaudeConversations(data, llmService, llmModel) {
    if (!data || !Array.isArray(data.conversations)) {
      throw new Error("Invalid Claude data structure: 'conversations' must be an array.");
    }
  
    logger.info(`Received Claude data:`, data); // ✅ Log received data for debugging
  
    const results = [];
  
    for (let i = 0; i < data.conversations.length; i++) {
      const conversation = data.conversations[i];
  
      // Only process user messages and find the corresponding assistant response
      if (conversation.author_role === 'user' && conversation.content) {
        const assistantResponse = data.conversations.find(
          (msg) =>
            msg.author_role === 'assistant' &&
            msg.conversation_id === conversation.conversation_id &&
            msg.timestamp > conversation.timestamp // Ensure response is after the user message
        );
  
        const userPrompt = conversation.content;
        const llmResponse = assistantResponse?.content || '';
  
        try {
          // ✅ Tokenize user message
          const userTokenData = await getTokenCost(
            conversation.conversation_id,
            userPrompt,
            llmResponse,
            llmService,
            llmModel
          );
  
          // ✅ Generate rubrics for user message
          const userRubrixData = await generateRubricsService(
            conversation.conversation_id,
            userPrompt,
            llmResponse,
            llmService,
            llmModel
          );
  
          results.push({
            ...conversation,
            token_info: userTokenData, // Token info for user message
            rubrix_data: userRubrixData, // Rubrics data for user message
          });
  
          // ✅ Tokenize and generate rubrics for assistant response (if available)
          if (assistantResponse) {
            const assistantTokenData = await getTokenCost(
              assistantResponse.conversation_id,
              userPrompt,
              llmResponse,
              llmService,
              llmModel
            );
  
            const assistantRubrixData = await generateRubricsService(
              assistantResponse.conversation_id,
              userPrompt,
              llmResponse,
              llmService,
              llmModel
            );
  
            results.push({
              ...assistantResponse,
              token_info: assistantTokenData, // Token info for assistant response
              rubrix_data: assistantRubrixData, // Rubrics data for assistant response
            });
          }
        } catch (error) {
          logger.error('Error processing Claude message:', error);
          results.push({
            ...conversation,
            token_info: null,
            rubrix_data: null,
          });
  
          if (assistantResponse) {
            results.push({
              ...assistantResponse,
              token_info: null,
              rubrix_data: null,
            });
          }
        }
      }
    }
  
    // ✅ Remove duplicate conversations
    const uniqueResults = results.filter((item, index, self) =>
      index === self.findIndex(
        (t) =>
          t.conversation_id === item.conversation_id &&
          t.message_id === item.message_id &&
          t.author_role === item.author_role
      )
    );
  
    return { ...data, conversations: uniqueResults };
    }

    async function processGeminiConversation(normalizedData, platform, llmModel) {
      try {
        const { conversations } = normalizedData;
    
        if (!conversations || conversations.length === 0) {
          logger.warn('No conversations to process.');
          return normalizedData;
        }
    
        const results = [];
    
        for (let i = 0; i < conversations.length; i++) {
          const conversation = conversations[i];
          const { conversation_id, author_role, content } = conversation;
    
          let userPrompt = '';
          let llmResponse = '';
    
          // Identify user prompt and assistant response
          if (author_role === 'user') {
            userPrompt = content || '';
            const assistantResponse = conversations[i + 1];
            if (assistantResponse?.author_role === 'assistant') {
              llmResponse = assistantResponse.content || '';
            }
          } else if (author_role === 'assistant') {
            llmResponse = content || '';
            const userMessage = conversations[i - 1];
            if (userMessage?.author_role === 'user') {
              userPrompt = userMessage.content || '';
            }
          }
    
          if (userPrompt || llmResponse) {
            try {
              // Tokenize user message
              const userTokenData = await getTokenCost(
                conversation_id,
                userPrompt,
                llmResponse,
                platform,
                llmModel
              );
    
              results.push({
                ...conversation,
                token_info: userTokenData || null,
              });
    
              // Tokenize assistant response (if applicable)
              if (author_role === 'user' && llmResponse) {
                const assistantTokenData = await getTokenCost(
                  conversation_id,
                  '', // No user prompt for assistant-only tokenization
                  llmResponse,
                  platform,
                  llmModel
                );
    
                const assistantResponse = conversations[i + 1];
                if (assistantResponse?.author_role === 'assistant') {
                  results.push({
                    ...assistantResponse,
                    token_info: assistantTokenData || null,
                  });
                }
              }
            } catch (error) {
              logger.error(`Error tokenizing conversation ${conversation_id}:`, error);
              results.push({
                ...conversation,
                token_info: null, // Fallback if tokenization fails
              });
            }
          }
        }
    
        return { ...normalizedData, conversations: results };
      } catch (error) {
        logger.error('Error in processGeminiConversation:', error);
        return null;
      }
    }
    

  module.exports = { getTokenCost, processOpenAiConversations, processClaudeConversations, processGeminiConversation };