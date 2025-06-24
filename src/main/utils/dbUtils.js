const { logger } = require('../logger');
require('dotenv').config();

// Helper to send payload to the backend
async function sendToBackend(payload) {
  try {
    const response = await fetch(
      `${process.env.VITE_OB_API_BASE}/agents/conversation`, {
        method:"POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify(payload),
      }
    );

    // Check for non-2xx responses
    if (!response.ok) {
      throw new Error(`HTTP error! status: ${response.status}`);
    }
    const parsedResponse = await response.json();
    // console.log("Parsed Response:", parsedResponse);
    return parsedResponse;
  } catch (error) {
    logger.error("Error sending payload to backend:", error);
    return error;
  }
}

  module.exports = { 
    sendToBackend
  };