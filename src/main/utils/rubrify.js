const { logger } = require("../logger");

logger.info(`process main:`, process.env.VITE_OB_API_BASE);

// Function to handle the new generateRubrics API
async function generateRubricsService(conversationId, userPrompt, llmResponse, llmService, llmModel) {
    const apiUrl = `${process.env.VITE_OB_API_BASE}/tokens/generate-rubix`;
    const payload = {
      conversation_id: conversationId,
      user_prompt: userPrompt || "",
      llm_response: llmResponse || "",
      llm_service: llmService,
      llm_model: llmModel,
    };
  
    try {
      const response = await fetch(apiUrl, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify(payload),
      });
  
      if (!response.ok) {
        logger.error("Rubrics API failed", {
          status: response.status,
          statusText: response.statusText,
          payload,
        });
        throw new Error(`HTTP error! status: ${response.status}`);
      }
  
      const data = await response.json();
      return data.rubrixData || [];
    } catch (error) {
      logger.error("Error making API call for rubrics generation:", {
        error,
        payload,
      });
      throw error;
    }
  }

  module.exports = { generateRubricsService };