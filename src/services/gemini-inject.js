const inProgressRequests = new Map();


// Track processed conversation pairs and the last processed count
const processedPairs = new Set();
let lastProcessedCount = 0;
let hasFetchedOlderChats = false; // Ensure older chats are fetched only once per session
let isObserverSet = false; // Prevent duplicate observers
let currentChatIdentifier = ""; // Track the current chat session identifier

// Generate a unique hash for a conversation pair
function generatePairHash(question, answer) {
    const combinedContent = question + "|||||" + answer;
    return btoa(unescape(encodeURIComponent(combinedContent)));
}

// Wait for content stability to confirm rendering completion
async function waitForStableContent(element, stabilityDelay = 2000, timeout = 60000) {
    const startTime = Date.now();
    let lastContent = element.textContent.trim();
    let stableTime = Date.now();

    return new Promise((resolve, reject) => {
        const interval = setInterval(() => {
            const currentContent = element.textContent.trim();

            if (currentContent === lastContent) {
                if (Date.now() - stableTime >= stabilityDelay) {
                    clearInterval(interval);
                    resolve(currentContent); // Content is stable
                }
            } else {
                lastContent = currentContent;
                stableTime = Date.now(); // Reset stability timer
            }

            if (Date.now() - startTime > timeout) {
                clearInterval(interval);
                reject(new Error("Content rendering timed out"));
            }
        }, 500);
    });
}

// Fetch and normalize Gemini conversations
async function fetchGeminiConversations(fetchAll = false,llmService = "gemini", llmModel = "gemini-1.5-flash-002") {
    console.log(fetchAll ? "Fetching all Gemini conversations..." : "Fetching new Gemini conversations...");

    try {
        const conversationContainers = document.querySelectorAll(".conversation-container");
        if (!conversationContainers || conversationContainers.length === 0) {
            console.log("No conversations found.");
            return;
        }

        const conversations = [];
        const startIndex = fetchAll ? 0 : lastProcessedCount;
        const currentCount = conversationContainers.length;

        for (let i = startIndex; i < currentCount; i++) {
            const container = conversationContainers[i];
            const question = container.querySelector(".query-text")?.textContent.trim() || "";
            const answerElement = container.querySelector(".model-response-text");

            if (!answerElement) continue;

            try {
                const answer = await waitForStableContent(answerElement);

                const pairHash = generatePairHash(question, answer);
                if (!processedPairs.has(pairHash) && question) {
                    processedPairs.add(pairHash);
                    const timestamp = new Date().toISOString();
                    let url = new URL(window.location.href);
                    const conversationId = url.pathname.split('/').pop();

                    // Fetch tokenData and rubrixData in parallel
                    const [tokenData, rubrixData] = await Promise.all([
                        window.electronAPI.getTokenCost(
                            conversationId, question, answer, llmService, llmModel
                        ),
                        window.electronAPI.generateRubrics(
                            conversationId, question, answer, llmService, llmModel
                        ),
                    ]);

                    console.log(`[GEMINI] tokendata from inject:`, tokenData);
                    console.log(`[GEMINI] rubrixData from inject:`, rubrixData);

                    // Add user message
                    conversations.push({
                        conversation_id: conversationId,
                        message_id: `msg-${timestamp}-user`,
                        author_role: "user",
                        content: question,
                        timestamp,
                        metadata: {},
                        token_info: {
                            input_token: tokenData?.input_token || 0,
                            output_token: 0,
                            input_cost: tokenData?.input_cost || 0,
                            output_cost: 0,
                            total_cost: tokenData?.input_cost || 0,
                        },
                        rubrix_data: {
                            ...rubrixData
                        },
                        activity: rubrixData?.activity
                    });

                    // Add assistant message
                    conversations.push({
                        conversation_id: conversationId,
                        message_id: `msg-${timestamp}-assistant`,
                        author_role: "assistant",
                        content: answer,
                        timestamp,
                        metadata: {},
                        token_info: {
                            input_token: 0,
                            output_token: tokenData?.output_token || 0,
                            input_cost: 0,
                            output_cost: tokenData?.output_cost || 0,
                            total_cost: tokenData?.output_cost || 0,
                        },
                        rubrix_data: {
                            ...rubrixData
                        },
                        activity: rubrixData?.activity
                    });
                }
            } catch (error) {
                console.error("Error waiting for response to stabilize:", error);
            }
        }

        lastProcessedCount = currentCount;

        if (conversations.length > 0) {
            console.log(`conversations from gemini to send:`, conversations);
            await window.electronAPI.sendConversations(conversations, llmService, window.location.href);
        } else {
            console.log("No new conversations to save.");
        }
    } catch (error) {
        console.error("Error fetching Gemini conversations:", error);
    }
}

// Detect and handle new chat sessions
function detectNewChatSession() {
    const chatIdentifierElement = document.querySelector(".gemini-chat-session-id");
    const newChatIdentifier = chatIdentifierElement?.textContent?.trim() || "";

    if (newChatIdentifier && newChatIdentifier !== currentChatIdentifier) {
        console.log("New chat session detected!");
        currentChatIdentifier = newChatIdentifier;
        resetChatProcessing();
        hasFetchedOlderChats = false; // Reset fetching older chats
    }
}

// Reset chat processing flags and counters
function resetChatProcessing() {
    lastProcessedCount = 0;
    processedPairs.clear();
    hasFetchedOlderChats = false;
}

// Observe Gemini chat changes
function observeGeminiChat(targetNode) {
    if (isObserverSet) return;
    console.log("Setting up Gemini chat observer...");
    isObserverSet = true;

    const mutationDebounceInterval = 2000;
    let isProcessing = false;

    const observer = new MutationObserver((mutations) => {
        if (isProcessing) return;

        const hasRelevantMutation = mutations.some(mutation =>
            mutation.type === 'childList' &&
            Array.from(mutation.addedNodes).some(node =>
                node.nodeType === 1 &&
                (node.matches?.(".conversation-container") ||
                    node.querySelector?.(".conversation-container"))
            )
        );

        if (hasRelevantMutation) {
            isProcessing = true;

            setTimeout(() => {
                // Fetch new conversations normally
                fetchGeminiConversations(false);

                // Fetch older conversations only once after an input
                if (!hasFetchedOlderChats) {
                    console.log("Fetching older conversations after input...");
                    fetchGeminiConversations(true);
                    hasFetchedOlderChats = true;
                }

                isProcessing = false;
            }, mutationDebounceInterval);
        }
    });

    observer.observe(targetNode, { childList: true, subtree: true });

    // Detect new chat sessions continuously
    setInterval(detectNewChatSession, 1000);
}

// Find and observe Gemini chat container
function findGeminiChatContainer() {
    const targetNode = document.body;

    if (targetNode) {
        console.log("Gemini chat container found!");
        observeGeminiChat(targetNode);
    } else {
        console.log("Chat container not found, retrying...");
        setTimeout(findGeminiChatContainer, 1000);
    }
}

// Initialize the Gemini monitoring system
function initGeminiMonitor() {
    console.log("Initializing Gemini monitor...");
    findGeminiChatContainer();
}

// Start the monitoring system
initGeminiMonitor();
