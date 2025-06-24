import React, { useState, useRef, useEffect, memo } from 'react';
import { Button } from "@/components/ui/button";
import serviceConfig from '../../../config/serviceConfig.json';
import WebViewManager from './WebViewManager';
import { useTabs } from "./TabContext";
import { useSelector } from 'react-redux';

const WebViewComponent = memo(({
    toolType,
    url, // URL of the LLM
    onGenerate,
    promptTemplate = "[Task] [Context] [Objective]",
    tabId,
    payload
}) => {
    const webviewRef = useRef(null);
    const { updateTabTitle } = useTabs();
    const [prompt, setPrompt] = useState('');
    const [loading, setLoading] = useState(false);
    const currentView = useSelector((state) => state.view.currentView);
    const { addTab } = useTabs();

    const partition = toolType === 'prompt-enhancer'
    ? 'persist:opnbook-session'
    : `persist:${toolType}-session`;

    // Save and restore session cookies for persistent login
    useEffect(() => {
        const webview = webviewRef.current;
        if (!webview) return;

        (async () => {
            try {
                const cookies = await window.electronAPI.saveWebViewCookies(partition);
                if (cookies.length > 0) {
                    await window.electronAPI.loadWebViewCookies(partition, cookies);
                    console.log(`✅ Restored session cookies for ${toolType}`);
                }
            } catch (err) {
                console.error(`❌ Failed to restore session cookies:`, err);
            }
        })();

        return () => {
            window.electronAPI.saveWebViewCookies(partition);
        };
    }, [toolType]);

    // Handle WebView initialization
    useEffect(() => {
        const webview = webviewRef.current;
        let handleDomReady = null;

        if (!webview) return;

        if (toolType !== 'ask-all-platforms') {
            const config = serviceConfig[toolType];

            webview.src = url || config.url;  // ✅ Ensure WebView is assigned correctly

            handleDomReady = async () => {
                const isPackaged = await window?.electronAPI?.getIsPackaged();
                    // if (!isPackaged) {
                    //     webview.openDevTools();
                    // }

                try {
                    const webContentsId = webview.getWebContentsId();
                    console.log(`🖥️ WebView ID: ${webContentsId}, Partition: ${partition}`);

                    // ✅ Force context menu script for ALL webviews
                            await webview.executeJavaScript(`
                                document.addEventListener('contextmenu', (event) => {
                                event.preventDefault();
                                const selectedText = window.getSelection().toString();
                                const target = event.target;
                                const linkUrl = target.href || target.closest('a')?.href;

                                window.electronAPI.sendContextMenu({
                                    text: selectedText || null,
                                    link: linkUrl || null,
                                    isEmptyArea: !selectedText && !linkUrl,
                                    pageUrl: window.location.href,
                                    x: event.clientX,
                                    y: event.clientY
                                });
                                });
                            `);
                            console.log(`✅ Context menu script injected for ${toolType}`);

                    if (!['chatgpt', 'claude', 'gemini', 'prompt-enhancer'].includes(toolType)) {
                        console.log(`⚠️ Skipping CDP setup for ${toolType}`);
                        return;
                    }

                    if (currentView === 'dashboard') {
                        console.log("📊 Dashboard view detected. Skipping script injection.");
                        webview.reloadIgnoringCache();
                        return;
                    }

                    if (toolType === 'chatgpt') {
                        window.electronAPI.attachCDP(webContentsId, toolType);

                        const injectScript = await window.electronAPI.getInjectScript(toolType);
                        if (injectScript) {
                            await webview.executeJavaScript(injectScript);
                            console.log(`✅ Injected script for ${toolType}`);
                        } else {
                            console.error(`⚠️ No inject script found for ${toolType}`);
                        }
                    }

                    if (toolType === 'claude') {
                        window.electronAPI.attachCDP(webContentsId, toolType);
                    }

                    if (toolType === 'gemini') {
                        const injectScript = await window.electronAPI.getInjectScript(toolType);
                        if (injectScript) {
                            await webview.executeJavaScript(injectScript);
                            console.log(`✅ Injected script for ${toolType}`);
                        } else {
                            console.error(`⚠️ No inject script found for ${toolType}`);
                        }
                    }
                    

                    // Add context menu event listener (with support for empty area clicks + coordinates)
                    webview.executeJavaScript(`
                        document.addEventListener('contextmenu', (event) => {
                          event.preventDefault();
                          const selectedText = window.getSelection().toString();
                          const target = event.target;
                          const linkUrl = target.href || target.closest('a')?.href;
                      
                          window.electronAPI.sendContextMenu({
                            text: selectedText || null,
                            link: linkUrl || null,
                            isEmptyArea: !selectedText && !linkUrl,
                            pageUrl: window.location.href,
                            x: event.clientX,
                            y: event.clientY
                          });
                        });
                      `);
                      


                } catch (error) {
                    console.error('❌ Failed to initialize WebView:', error);
                }
            };

            webview.addEventListener('dom-ready', handleDomReady);
            webview.addEventListener('did-start-loading', () => setLoading(true));
            webview.addEventListener('did-stop-loading', () => setLoading(false));
        }

        return () => {
            if (webview) {
                webview.removeEventListener('dom-ready', handleDomReady);
            }
        };
    }, [toolType, url, tabId]);

    useEffect(() => {
        const webview = webviewRef.current;
        if (!webview) return;

        if (toolType !== 'ask-all-platforms') {
            const handlePageTitleUpdated = () => {
                const title = webview.getTitle();
                console.log(`📝 WebView title updated: ${title}`);
                updateTabTitle(tabId, title);
            };

            const insertPromptScript = () => {
                const safePrompt = payload?.prompt;
                if (!safePrompt) return;

                console.log("✏️ Injecting prompt into WebView:", safePrompt);
                webview.executeJavaScript(`
                    (function insertPrompt() {
                        const textArea = document.querySelector('[contenteditable="true"] p');
                        if (textArea) {
                            textArea.innerText = '${safePrompt}';
                        } else {
                            console.warn("⚠️ Textarea not found, retrying...");
                            setTimeout(insertPrompt, 1000);
                        }
                    })();
                `);
            };

            const handleDidNavigate = async () => {
                console.log("🚀 Navigated to:", webview.getURL());
                insertPromptScript();
                // const isPackaged = await window?.electronAPI?.getIsPackaged();
                //     if (!isPackaged) {
                //         webview.openDevTools();
                //     }
            };

            const handleDidNavigateInPage = async () => {
                const webview = webviewRef.current;
                if (!webview) return;
                const isPackaged = await window?.electronAPI?.getIsPackaged();
                try {
                    const currentUrl = webview.getURL(); // Retrieve the current URL
                    const webContentsId = webview.getWebContentsId(); // Retrieve the WebContents ID
                    // if (!isPackaged) {
                    //     webview.openDevTools();
                    // }
                    
                    if(currentUrl && webContentsId) {
                        console.log("In-page navigation to:", currentUrl, webContentsId);
                        window.electronAPI.sendWebviewURL(webContentsId, currentUrl);
                    }
                } catch (error) {
                    console.error("Error fetching Webview URL:", error);
                }
            };

            webview.addEventListener('page-title-updated', handlePageTitleUpdated);
            webview.addEventListener('did-navigate', handleDidNavigate);
            webview.addEventListener('did-navigate-in-page', handleDidNavigateInPage);

            return () => {
                webview.removeEventListener('page-title-updated', handlePageTitleUpdated);
                webview.removeEventListener('did-navigate', handleDidNavigate);
                webview.removeEventListener('did-navigate-in-page', handleDidNavigateInPage);
            };
        }
    }, [toolType, url]);

    const handleGenerate = () => {
        if (onGenerate) {
            onGenerate(prompt);
        }
        setPrompt("");
    };

    return (
        <div className="flex-1 h-full min-h-0 overflow-hidden">
        {toolType !== "ask-all-platforms" ? (
            <div className="flex-1 h-full min-h-0 overflow-hidden">
                <WebViewManager webviewRef={webviewRef} toolType={toolType} url={url} />
            </div>
          ) : (
            <div className="flex-1 bg-[#F3F4F6] rounded-lg p-6 mb-6 flex flex-col">
              <h2 className="text-lg font-semibold text-[#6172F3] mb-4 text-center">
                Start your prompt freeform or choose a template:
              </h2>
              <div className="bg-[#EDE9FE] text-[#6172F3] p-3 rounded-lg mb-4 text-sm text-center">
                Prompt Template: {promptTemplate}
              </div>
              <textarea
                className="flex-1 h-24 p-2 border rounded-md mb-2"
                value={prompt}
                onChange={(e) => setPrompt(e.target.value)}
                placeholder="Type your prompt here..."
              />
              <Button className="w-full h-10" onClick={handleGenerate}>
                Generate
              </Button>
            </div>
          )}
        </div>
      );
      
});

export default WebViewComponent;
