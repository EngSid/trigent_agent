import React, { useEffect } from 'react';
import useWindowsDimensions from '../../../hooks/useWindowsDimensions';

const getPartition = (toolType) => {
  switch (toolType) {
    case 'chatgpt':
      console.log('Returning chatgpt partition');
      return 'persist:chatgpt-session';
    case 'gemini':
      console.log('Returning gemini partition');
      return 'persist:gemini-session';
    case 'claude':
      console.log('Returning claude partition');
      return 'persist:claude-session';
    case 'prompt-enhancer':
    case 'dashboard':
      console.log('Returning opnbook session for prompt-enhancer');
      return 'persist:opnbook-session';
    default:
      console.warn(`Unknown toolType: ${toolType}. Using default partition.`);
      return 'persist:default-session';
  }
};



const WebViewManager = ({
  webviewRef,
  toolType, // Added to dynamically assign partition
  url, // ✅ Add this line
  width = '100%',
  height,
  nodeintegration = 'false',
  webpreferences = 'contextIsolation=true nativeWindowOpen=true disablewebsecurity=true',
  allowpopups = 'true',
  sandbox = 'true',
}) => {
  const windowDimensions = useWindowsDimensions();
  const dynamicHeight = toolType === 'dashboard' ? '100vh' : '90vh';
  // const dynamicHeight = '90vh';
  // const partition = getPartition(toolType, webviewRef.current?.src);
  const partition = getPartition(toolType);

  useEffect(() => {
    const webview = webviewRef.current;
    if(!webview) return;

    if (webview) {
      // Dynamically set the partition for the webview
      const partition = getPartition(toolType);

      if (!partition) {
        console.warn(`⚠️ WebView partition is undefined for toolType: ${toolType}`);
        return; // Stop execution if partition is invalid
      }

      // Notify the main process to setup the session for this partition
      window.electronAPI.setupWebViewSession(partition);


      const handleFocus = () => {
        const customEvent = new CustomEvent('webview-focus');
        document.dispatchEvent(customEvent);
      };

      webview.addEventListener('focus', handleFocus);

      // Cleanup on unmount
      return () => {
        webview.removeEventListener('focus', handleFocus);
      };
    }
  }, [webviewRef, toolType]);

  return (
    <webview
      id="webview-container"
      ref={webviewRef}
      src={url}
      partition={partition}
      style={{
        width,
        height: dynamicHeight,
        border: 'none',
      }}
      nodeintegration={nodeintegration}
      webpreferences={webpreferences}
      allowpopups={allowpopups}
      sandbox={sandbox}
    ></webview>
  );
};

export default WebViewManager;
