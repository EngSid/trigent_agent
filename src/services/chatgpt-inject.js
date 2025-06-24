// == ChatGPT Conversation Fetcher & Monitor (Single Final Log) ==
(function () {
    // Wait for the DOM to be ready.
    function onDocumentReady(callback) {
      if (
        document.readyState === "complete" ||
        document.readyState === "interactive"
      ) {
        callback();
      } else {
        document.addEventListener("DOMContentLoaded", callback);
      }
    }
  
    onDocumentReady(function () {
      // ----- Global Variables & Helpers -----
      const processedPairs = new Set(); // Ensures each conversation pair is processed only once.
      let lastProcessedLength = 0;
      let isObserverSet = false;
      let observer = null;
      let llmModel = "unknown";
      let fetchTimer = null; // Timer to debounce fetch calls.
  
      // Debounce helper: schedules a fetch after 2 seconds of inactivity.
      function scheduleFetch() {
        if (fetchTimer) clearTimeout(fetchTimer);
        fetchTimer = setTimeout(() => {
          fetchTimer = null;
          fetchChatGPTConversations(true);
        }, 2000);
      }
  
      // Generate a unique hash for a question/answer pair.
      function generatePairHash(question, answer) {
        const combinedContent = question + "|||||" + answer;
        return btoa(unescape(encodeURIComponent(combinedContent)));
      }
  
      // Wait until an element's text content is stable (i.e. finished rendering)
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
                resolve(currentContent);
              }
            } else {
              lastContent = currentContent;
              stableTime = Date.now();
            }
            if (Date.now() - startTime > timeout) {
              clearInterval(interval);
              reject(new Error("Content rendering timed out"));
            }
          }, 500);
        });
      }
  
      // ----- Main: Fetch Conversations -----
      async function fetchChatGPTConversations(fetchAll = true, llmService = "openai") {
        try {
          // Detect the model if possible.
          let Model = "unknown";
          const modelSelector = document.querySelector(
            '[data-testid="model-switcher-dropdown-button"]'
          );
          if (modelSelector) {
            Model = modelSelector.textContent.trim().toLowerCase();
            llmModel = "gpt-4o"; // Adjust if needed.
          }
  
          // Grab all message elements (assumes alternating user/assistant messages).
          const messages = document.querySelectorAll("article.w-full.text-token-text-primary");
          if (!messages || messages.length === 0) return;
  
          const conversations = [];
          const currentLength = messages.length;
  
          for (let i = 0; i < currentLength; i += 2) {
            let question = messages[i]?.textContent.trim();
            const answerElement = messages[i + 1];
            if (!answerElement) continue;
  
            try {
              // Wait until the answer has fully rendered.
              let answer = await waitForStableContent(answerElement);
              // Remove any unwanted prefixes.
              question = question.replace(/^You said:\s*/i, "").trim();
              answer = answer.replace(/^ChatGPT said:\s*/i, "").replace(/^ChatGPT\s*/i, "").trim();
              answer = answer.slice(0, -2);
  
              const pairHash = generatePairHash(question, answer);
              if (!processedPairs.has(pairHash) && question) {
                processedPairs.add(pairHash);
                const userTimestamp = new Date().toISOString();
                const assistantTimestamp = new Date(Date.now() + 1).toISOString();
                let url = new URL(window.location.href);
                console.log('urlllll fhere:', url);
                const conversationId = url.pathname.split('/').pop();
  
                // Optionally fetch extra data if your environment supports it.
                let tokenData = { input_token: 0, input_cost: 0 };
                let rubrixData = {};
                if (
                  window.electronAPI &&
                  window.electronAPI.getTokenCost &&
                  window.electronAPI.generateRubrics
                ) {
                  try {
                    [tokenData, rubrixData] = await Promise.all([
                      window.electronAPI.getTokenCost(
                        conversationId,
                        question,
                        answer,
                        llmService,
                        llmModel
                      ),
                      window.electronAPI.generateRubrics(
                        conversationId,
                        question,
                        answer,
                        llmService,
                        llmModel
                      ),
                    ]);
                  } catch (err) {
                    // Suppress token/rubrix errors.
                  }
                }

                console.log("The token cost", tokenData);
                console.log("The rubrix data", rubrixData);
  
                // Build the user (question) message.
                conversations.push({
                  // created_at: userTimestamp,
                  // platform: "ChatGPT",
                  conversation_id: conversationId,
                  message_id: `msg-${userTimestamp}-user`,
                  author_role: "user",
                  content: question,
                  timestamp: userTimestamp,
                  // model_name: Model,
                  metadata: {},
                  token_info: {
                    input_token: tokenData?.input_token || 0,
                    output_token: tokenData?.output_token || 0,
                    input_cost: tokenData?.input_cost || 0,
                    output_cost: tokenData?.output_cost || 0,
                    total_cost: (tokenData?.input_cost + tokenData?.output_cost) || 0,
                  },
                  rubrixData: {
                    ...rubrixData
                  }
                  // chat_url: window.location.href,
                  // agent_type: "desktop",
                });
  
                // Build the assistant (answer) message.
                conversations.push({
                  // created_at: assistantTimestamp,
                  // platform: "ChatGPT",
                  conversation_id: conversationId,
                  message_id: `msg-${assistantTimestamp}-assistant`,
                  author_role: "assistant",
                  content: answer,
                  timestamp: assistantTimestamp,
                  // model_name: Model,
                  metadata: {},
                  token_info: {
                    input_token: tokenData?.input_token || 0,
                    output_token: tokenData?.output_token || 0,
                    input_cost: tokenData?.input_cost || 0,
                    output_cost: tokenData?.output_cost || 0,
                    total_cost: (tokenData?.input_cost + tokenData?.output_cost) || 0,
                  },
                  rubrixData: {
                    ...rubrixData
                  }
                  // chat_url: window.location.href,
                  // agent_type: "desktop",
                });
              }
            } catch (error) {
              // Suppress intermediate errors.
              console.error('error inject chatgpt:', error);
            }
          }

          console.log('conversations after pusing:', JSON.stringify(conversations));
  
          lastProcessedLength = currentLength;
          // *** Final log: print the fetched conversations only once.
          if (conversations.length > 0) {
            console.log("Final fetched conversations:", conversations);
            if (window.electronAPI && window.electronAPI.processInjectedConversations) {
              try {
                await window.electronAPI.processInjectedConversations(
                  conversations,
                  "ChatGPT",
                  window.location.href
                );
                console.log('Successfully processed conversations through inject script');
              } catch (error) {
                console.error('Error processing conversations:', error);
              }
            } else {
              console.warn('processInjectedConversations not available in electronAPI');
            }
          }
        } catch (error) {
          // Suppress error logging.
        }
      }
  
      // ----- Observers (Using Debounce) -----
  
      // Monitor the chat history sidebar (for older conversations).
      function observeChatHistory() {
        const chatHistoryContainer = document.querySelector('nav[aria-label="Chat history"]');
        if (!chatHistoryContainer) {
          setTimeout(observeChatHistory, 1000);
          return;
        }
        const historyObserver = new MutationObserver(() => {
          // Rather than logging, simply schedule a fetch.
          scheduleFetch();
        });
        historyObserver.observe(chatHistoryContainer, { childList: true, subtree: true });
      }
  
      // Monitor live chat updates.
      function observeChat(targetNode) {
        if (isObserverSet) return; // Prevent duplicate observers.
        isObserverSet = true;
        observer = new MutationObserver((mutations) => {
          const hasRelevantMutation = mutations.some((mutation) =>
            mutation.type === "childList" &&
            Array.from(mutation.addedNodes).some(
              (node) =>
                node.nodeType === 1 &&
                node.matches &&
                node.matches("article.w-full.text-token-text-primary")
            )
          );
          if (hasRelevantMutation) {
            scheduleFetch();
          }
        });
        observer.observe(targetNode, { childList: true, subtree: true });
      }
  
      function stopObserving() {
        if (observer) {
          observer.disconnect();
          observer = null;
        }
        isObserverSet = false;
      }
  
      // Watch for session changes (e.g. when switching between chats)
      function monitorChatSessionChanges() {
        const parentContainer = document.querySelector("main.relative.h-full.w-full.flex-1.overflow-auto.transition-width");
        if (!parentContainer) {
          setTimeout(monitorChatSessionChanges, 1000);
          return;
        }
        const sessionObserver = new MutationObserver(() => {
          isObserverSet = false;
          lastProcessedLength = 0;
          findChatContainer();
        });
        sessionObserver.observe(parentContainer, { childList: true, subtree: true });
      }
  
      // Locate the main chat container.
      function findChatContainer() {
        const targetNodeNewChat = document.querySelector("main.relative.h-full.w-full.flex-1.overflow-auto.transition-width");
        const targetNodeCurrentChat = document.querySelector("div.react-scroll-to-bottom");
        if (targetNodeNewChat) {
          observeChat(targetNodeNewChat);
          // Trigger a fetch immediately when the container is found.
          scheduleFetch();
        } else if (targetNodeCurrentChat) {
          observeChat(targetNodeCurrentChat);
          // Trigger a fetch immediately when the container is found.
          scheduleFetch();
        } else {
          setTimeout(findChatContainer, 1000);
        }
      }
  
      // ----- Initialization -----
      function initChatMonitor() {
        monitorChatSessionChanges();
        observeChatHistory(); // Watch for older chats.
        findChatContainer();  // Watch the live chat area.
      }
  
      initChatMonitor();
    });
  })();
  