export async function fetchHistoryFromStore(dbUserId) {
  if (!dbUserId) return [];
  try {
    const { state: cachedHistory } = await window.electronAPI.ipc.send('getStoreValue', `chatHistory_${dbUserId}`);
    return cachedHistory || [];
  } catch (error) {
    console.error("Failed to fetch from store:", error);
    return [];
  }
}

export async function syncHistoryFromAPI(dbUserId) {
  if (!dbUserId) return [];
  try {
    const fetchedHistory = await window.electronAPI.fetchConversationHistory(dbUserId);
    if (fetchedHistory.error) {
      throw new Error(fetchedHistory.error);
    }
    await window.electronAPI.ipc.send('setStoreValue', { key: `chatHistory_${dbUserId}`, state: fetchedHistory });
    return fetchedHistory;
  } catch (error) {
    console.error("Failed to sync from API:", error);
    throw error;
  }
}

export function getToolTypeFromUrl(url) {
  try {
    const urlObj = new URL(url);
    console.log('Parsing URL:', urlObj);
    if (urlObj.hostname.includes('chatgpt.com')) {
      console.log('Detected chatgpt.com hostname');
      return 'chatgpt';
    } else if (urlObj.hostname.includes('gemini')) {
      console.log('Detected gemini.com hostname');
      return 'gemini';
    } else if (urlObj.hostname.includes('claude.ai')) {
      console.log('Detected claude.com hostname');
      return 'claude';
    }
  } catch (error) {
    console.error('Invalid URL:', url);
  }
  console.log('Unknown tool type determined');
  return 'unknown';
};