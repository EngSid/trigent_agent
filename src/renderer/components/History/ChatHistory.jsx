import React, { useState, useEffect } from "react";
import { RefreshCw } from "lucide-react";
import { useTabs } from "../WebView/TabContext";
import { fetchHistoryFromStore, getToolTypeFromUrl, syncHistoryFromAPI } from '../../../utils/historyUtils';
import { currentDateISOString, getCurrentDate } from '../../../lib/dateHelper';

const ChatHistory = ({ userId }) => {
  const [history, setHistory] = useState([]);
  const [loading, setLoading] = useState(true);     // For initial load
  const [syncing, setSyncing] = useState(false);    // For manual sync button
  const [error, setError] = useState(null);
  const [dbUserId, setDbUserId] = useState(null);
  const { addTab } = useTabs();

  useEffect(() => {
    if (!userId) return;
    const fetchDbUserId = async () => {
      try {
        const currentUser = await window.electronAPI.getUser();
        if (currentUser?.db?.id) {
          setDbUserId(currentUser.db.id);
        }
      } catch (error) {
        console.error("Error fetching DB User ID:", error);
      }
    };
    fetchDbUserId();
  }, []);

  const loadFromStore = async () => {
    setLoading(true);
    try {
      const localHistory = await fetchHistoryFromStore(dbUserId);
      setHistory(localHistory);
    } catch (e) {
      setError("Failed to load history from store");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (dbUserId) loadFromStore();
  }, [dbUserId]);

  const handleSync = async () => {
    setSyncing(true);
    try {
      const latestHistory = await syncHistoryFromAPI(dbUserId);
      setHistory(latestHistory);
      window.electronAPI.aptabase.trackEvent('history_sync started', {at: currentDateISOString });
    } catch (e) {
      setError("Failed to sync history from API");
    } finally {
      setSyncing(false);
    }
  };

  const handleLinkClick = (historyItem) => {
    const { chatTitle, chat_url } = historyItem;
    if (chat_url) {
      // addTab(chatTitle || "Chat History", chat_url);
      const toolType = getToolTypeFromUrl(chat_url);
      addTab(toolType || chatTitle || "Chat History", chat_url);
    }
  };

  return (
    <div className="p-4 h-screen overflow-y-auto bg-white dark:bg-zinc-900 text-gray-900 dark:text-gray-100 transition-colors duration-200 ease-in-out">
      <div className="flex justify-between items-center mb-4">
        <h2 className="text-lg font-semibold">Chat History</h2>
        <button 
          className="text-blue-500 hover:text-blue-700 dark:text-blue-400 dark:hover:text-blue-300 disabled:opacity-50"
          onClick={handleSync}
          title="Sync History Now"
          disabled={syncing}
        >
          {/* <RefreshCw color="#7379F1" className={`w-4 h-4 ${syncing ? "animate-spin-slow" : ""}`} /> */}
          <RefreshCw className={`w-4 h-4 text-primary-500 ${syncing ? "animate-spin-slow" : ""}`} />
        </button>
      </div>

      {loading && <div className="text-gray-500 dark:text-gray-400">Loading chat history...</div>}
      {error && <div className="text-red-500">{error}</div>}
      {!loading && history.length === 0 && (
        <div className="text-gray-600 dark:text-gray-400">No History</div>
      )}

      <ul className="space-y-2">
        {history?.map((item) => (
          <li 
            key={item?.id}
            className="text-sm cursor-pointer text-gray-700 dark:text-gray-200 hover:text-blue-500 dark:hover:text-blue-400"
            onClick={() => handleLinkClick(item)}
          >
            {item?.chatTitle}
          </li>
        ))}
      </ul>
    </div>
  );
};

export default ChatHistory;