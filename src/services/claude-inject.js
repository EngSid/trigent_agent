// const inProgressRequests = new Map();

// // Track processed message pairs and the last processed count
// const processedPairs = new Set();
// let lastProcessedLength = 0;
// let hasFetchedOlderChats = false;
// let isObserverSet = false;
// let currentChatIdentifier = ""; // Track the current chat session identifier

// // Generate a unique hash for a message pair
// function generatePairHash(question, answer) {
//     const combinedContent = question + "|||||" + answer;
//     return btoa(unescape(encodeURIComponent(combinedContent)));
// }

// // Clean user input (removes up to 2 initial characters and "Edit" at the end)
// function cleanUserInput(input) {
//     return input
//         .replace(/^[A-Z]{1,2}\s+(?=\S)/i, '') // Remove initials only if followed by space and non-space character
//         .replace(/\s*Edit$/, "") // Remove "Edit" from the end
//         .trim(); // Remove extra spaces
// }

// // Clean assistant response (removes CopyRetry)
// function cleanAssistantResponse(response) {
//     return response.replace(/CopyRetry\s*/g, "").trim();
// }

// // Wait for content stability to confirm rendering completion
// async function waitForStableContent(element, stabilityDelay = 2000, timeout = 60000) {
//     const startTime = Date.now();
//     let lastContent = element.textContent.trim();
//     let stableTime = Date.now();

//     return new Promise((resolve, reject) => {
//         const interval = setInterval(() => {
//             const currentContent = element.textContent.trim();

//             if (currentContent === lastContent) {
//                 if (Date.now() - stableTime >= stabilityDelay) {
//                     clearInterval(interval);
//                     resolve(currentContent); // Content is stable
//                 }
//             } else {
//                 lastContent = currentContent;
//                 stableTime = Date.now(); // Reset stability timer
//             }

//             if (Date.now() - startTime > timeout) {
//                 clearInterval(interval);
//                 reject(new Error("Content rendering timed out"));
//             }
//         }, 500); // Check every 500ms
//     });
// }

//     async function fetchClaudeConversations(fetchAll = false, llmService = "anthropic", llmModel = "claude-3-sonnet-20240229") {
//         console.log(fetchAll ? "Fetching all Claude conversations..." : "Fetching new Claude conversations...");
//         try {
//             const messages = document.querySelectorAll("div[data-test-render-count]");
//             if (!messages || messages.length === 0) {
//                 console.log("No conversations found.");
//                 return;
//             }
    
//             const conversations = [];
//             const startIndex = fetchAll ? 0 : lastProcessedLength;
//             const currentLength = messages.length;
    
//             for (let i = startIndex; i < currentLength; i += 2) {
//                 let question = messages[i]?.textContent.trim();
//                 let answerElement = messages[i + 1];
//                 if (!answerElement) continue;
    
//                 try {
//                     const answer = await waitForStableContent(answerElement);
    
//                     // Clean the input and output
//                     question = cleanUserInput(question);
//                     const cleanedAnswer = cleanAssistantResponse(answer);

//                     if(cleanedAnswer === "")  return;
    
//                     const pairHash = generatePairHash(question, cleanedAnswer);
//                     if (!processedPairs.has(pairHash) && question) {
//                         processedPairs.add(pairHash);
//                         const timestamp = new Date().toISOString();
//                         const conversationId = `conv-${timestamp}`;
    
//                         // Fetch tokenData and rubrixData in parallel
//                         const [tokenData, rubrixData] = await Promise.all([
//                             window.electronAPI.getTokenCost(
//                                 conversationId, question, cleanedAnswer, llmService, llmModel
//                             ),
//                             window.electronAPI.generateRubrics(
//                                 conversationId, question, cleanedAnswer, llmService, llmModel
//                             ),
//                         ]);
    
//                         console.log(`tokendata from inject:`, tokenData);
//                         console.log(`rubrixData from inject:`, rubrixData);
    
//                         // Add user message
//                         conversations.push({
//                             platform: llmService,
//                             conversation_id: conversationId,
//                             message_id: `msg-${timestamp}-user`,
//                             author_role: "user",
//                             content: question,
//                             timestamp,
//                             metadata: {},
//                             token_info: {
//                                 input_token: tokenData?.input_token || 0,
//                                 output_token: 0,
//                                 input_cost: tokenData?.input_cost || 0,
//                                 output_cost: 0,
//                                 total_cost: tokenData?.input_cost || 0,
//                             },
//                             rubrix_data: rubrixData,
//                             chat_url: window.location.href,
//                             agent_type: "desktop",
//                         });
    
//                         // Add assistant message
//                         conversations.push({
//                             platform: llmService,
//                             conversation_id: conversationId,
//                             message_id: `msg-${timestamp}-assistant`,
//                             author_role: "assistant",
//                             content: cleanedAnswer,
//                             timestamp,
//                             metadata: {},
//                             token_info: {
//                                 input_token: 0,
//                                 output_token: tokenData?.output_token || 0,
//                                 input_cost: 0,
//                                 output_cost: tokenData?.output_cost || 0,
//                                 total_cost: tokenData?.output_cost || 0,
//                             },
//                             rubrix_data: rubrixData,
//                             chat_url: window.location.href,
//                             agent_type: "desktop",
//                         });
//                     }
//                 } catch (error) {
//                     console.error("Error processing Claude conversation:", error);
//                 }
//             }
    
//             lastProcessedLength = currentLength;

//             // console.log(`conversations check:`, conversations);
//             // return;
    
//             if (conversations.length > 0) {
//                 // Send conversations to backend via IPC
//                 console.log(`Final conversations to send:`, conversations); // Debugging to verify structure
//                 await window.electronAPI.sendConversations(conversations, llmService, window.location.href);
//             } else {
//                 console.log("No new conversations to save.");
//             }
//         } catch (error) {
//             console.error("Error fetching conversations:", error);
//         }
//     }
    

// // Detect and handle new chat sessions
// function detectNewChatSession() {
//     const chatIdentifierElement = document.querySelector(".claude-chat-session-id");
//     const newChatIdentifier = chatIdentifierElement?.textContent?.trim() || "";

//     if (newChatIdentifier && newChatIdentifier !== currentChatIdentifier) {
//         console.log("New chat session detected!");
//         currentChatIdentifier = newChatIdentifier;
//         resetChatProcessing();
//         fetchClaudeConversations(true); // Fetch older conversations only once
//         hasFetchedOlderChats = true; // Ensure older conversations are not re-fetched
//     }
// }

// // Reset chat processing flags and counters
// function resetChatProcessing() {
//     lastProcessedLength = 0;
//     processedPairs.clear();
//     hasFetchedOlderChats = false;
// }

// // Observe Claude chat changes
// function observeClaudeChat(targetNode) {
//     if (isObserverSet) return;
//     console.log("Setting up Claude chat observer...");
//     isObserverSet = true;

//     const mutationDebounceInterval = 2000;
//     let isProcessing = false;

//     const observer = new MutationObserver((mutations) => {
//         if (isProcessing) return;

//         const hasRelevantMutation = mutations.some(mutation =>
//             mutation.type === "childList" &&
//             Array.from(mutation.addedNodes).some(node =>
//                 node.nodeType === 1 &&
//                 (node.matches?.("div[data-test-render-count]") ||
//                     node.querySelector?.("div[data-test-render-count]"))
//             )
//         );

//         if (hasRelevantMutation) {
//             isProcessing = true;

//             setTimeout(() => {
//                 fetchClaudeConversations(false); // Fetch new messages

//                 if (!hasFetchedOlderChats) {
//                     console.log("Fetching older conversations after input...");
//                     fetchClaudeConversations(true);
//                     hasFetchedOlderChats = true;
//                 }

//                 isProcessing = false;
//             }, mutationDebounceInterval);
//         }
//     });

//     observer.observe(targetNode, { childList: true, subtree: true });
// }

// // Find and observe Claude chat container
// function findClaudeChatContainer() {
//     const targetNode = document.body;

//     if (targetNode) {
//         console.log("Claude chat container found!");
//         observeClaudeChat(targetNode);
//     } else {
//         console.log("Chat container not found, retrying...");
//         setTimeout(findClaudeChatContainer, 1000);
//     }
// }

// // Initialize the Claude monitoring system
// function initClaudeMonitor() {
//     console.log("Initializing Claude monitor...");
//     findClaudeChatContainer();
// }

// // Start the monitoring system
// initClaudeMonitor();
