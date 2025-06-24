const { approximateTokenCount, processGeminiConversation } = require("../utils/tokenizer");
const { extractConversationId } = require("../utils/urlHelper");

function normalizeOpenAiConversation(rawData, platform) {
  try {
    const title = rawData.title || "Untitled Conversation";
    const model = rawData.default_model_slug;
    const conversations = rawData.mapping
      ? Object.entries(rawData.mapping)
          .map(([messageId, messageData]) => {
            // Skip entries without a message or content
            if (!messageData.message || !messageData.message.content) return null;

            const content = messageData.message.content.parts?.join(" ") || "";
            const role = messageData.message.author?.role || null;
            const createTime = messageData.message.create_time;

            // Return normalized conversation object
            return {
              title,
              conversation_id: rawData.conversation_id || null,
              message_id: messageId || null,
              author_role: role,
              content,
              timestamp: createTime
                ? new Date(createTime * 1000).toISOString()
                : null,
              metadata: messageData.message?.metadata || {},
            };
          })
          .filter(Boolean) // Remove null entries
      : [];

    return {
      conversations,
      platform,
      model
    };
  } catch (error) {
    console.error("Error normalizing conversation data:", error);
    return null;
  }
}

function normalizeClaudeConversation(parsed, platform = 'anthropic') {
  console.log(`claude noramilzer:`, parsed);
  const { chat_messages, uuid: conversation_id, name: title } = parsed;

  const normalizedConversations = chat_messages.map((msg) => ({
    conversation_id,
    message_id: msg.uuid,
    title: title ? title : 'Untitled Conversation',
    author_role: msg.sender === 'human' ? 'user' : 'assistant',
    content: msg.content.map((c) => c.text).join(''), // Combine content array into a single string
    timestamp: msg.created_at,
    metadata: {
      ...msg.metadata,
      truncated: msg.truncated || false,
    },
  }));

  return { conversations: normalizedConversations, platform, model: 'claude-3-sonnet-20240229' };
}

  async function normalizeScrapedConversation(scrapedData, platform, chatUrl) {
    try {
      if (!scrapedData || scrapedData.length === 0) {
        console.warn(`No scraped data available for platform: ${platform}`);
        return null;
      }
  
      let conversationId = null;
      const title = scrapedData[0]?.question || "Untitled Conversation";
      if (platform === "gemini") {
        conversationId = extractConversationId(chatUrl);
      }
  
      // Map scraped data to the normalized schema
      const conversations = scrapedData.flatMap((message, index) => {
        const timestamp = new Date().toISOString();
        return [
          {
            title,
            conversation_id: conversationId,
            message_id: `${platform}-${timestamp}-${index}-question`,
            author_role: "user",
            content: message.question,
            timestamp,
            metadata: {},
          },
          {
            title,
            conversation_id: conversationId,
            message_id: `${platform}-${timestamp}-${index}-answer`,
            author_role: "assistant",
            content: message.answer,
            timestamp,
            metadata: {},
          },
        ];
      });
  
      return { conversations, platform };
    } catch (error) {
      console.error("Error in normalizeScrapedConversation:", error);
      return null;
    }
  }
  
  



module.exports = { normalizeOpenAiConversation, normalizeClaudeConversation, normalizeScrapedConversation };