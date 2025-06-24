import { ChevronDown, BotMessageSquare, MessageCircle } from 'lucide-react';
import React, { useState, useRef, useEffect } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { setView } from '../../renderer/redux/slices/viewSlice';
import serviceConfig from "../../config/serviceConfig.json";
import aiServices from "../../config/aiServices.json"; 
import { useTabs } from '../../renderer/components/WebView/TabContext';
import { fetchHistoryFromStore, getToolTypeFromUrl } from '../../utils/historyUtils';
import PromptEnhancer from '../../assets/prompt-enhancer.png';
import { Button, Icon } from '@opnbook/opnbook-common';

const chatPlatforms = [
  { name: 'chatgpt', label: 'ChatGPT', icon: 'chatgpt' },
  { name: 'claude', label: 'Claude', icon: 'claude' },
  { name: 'gemini', label: 'Gemini', icon: 'gemini' },
];

const ChatDropdown = () => {
  const { addTab } = useTabs();
  const dispatch = useDispatch();
  const currentView = useSelector((state) => state.view.currentView);

  const [isMenuVisible, setMenuVisible] = useState(false);
  const dropdownRef = useRef(null);
  const [historyItems, setHistoryItems] = useState([]);

  useEffect(() => {
    const fetchLatestHistory = async () => {
      try {
        const dbUserId = await window.electronAPI.getUser().then(user => user?.db?.id);
        if (dbUserId) {
          const allHistory = await fetchHistoryFromStore(dbUserId);
          setHistoryItems(allHistory.slice(-3));
        }
      } catch (error) {
        console.error("Error fetching latest history items:", error);
      }
    };

    isMenuVisible && fetchLatestHistory();
  }, [isMenuVisible]);

  useEffect(() => {
    historyItems.length > 0 && console.log(`hisotry items::`, historyItems.length);
  }),[historyItems];

  // Toggle main dropdown
  const toggleDropdown = () => setMenuVisible((prev) => !prev);

  // Handle selection and close menu
  const handleNewTab = (service) => {
    const config = serviceConfig[service];
    if (config?.url) {
      console.log("Selected Tool nav:", service);
      window.electronAPI.aptabase.trackEvent("llm_selected_from_navigation", { service });
      addTab(service, config.url);
      window.logger.info(`Opened ${service} with model default in a new tab`);
    } else {
      window.logger.error(`URL not found for service: ${service}`);
    }
    setMenuVisible(false);
  };

  // Close dropdown when clicking outside
  useEffect(() => {
    const handleClickOutside = (event) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target)) {
        setMenuVisible(false);
      }
    };

    const handleWebViewFocus = () => setMenuVisible(false);

    document.addEventListener('mousedown', handleClickOutside);
    document.addEventListener('webview-focus', handleWebViewFocus);

    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      document.removeEventListener('webview-focus', handleWebViewFocus);
    };
  }, []);

  const handleLinkClick = (historyItem) => {
    const { chatTitle, chat_url } = historyItem;
    if (chat_url) {
      // addTab(chatTitle || "Chat History", chat_url);
      const toolType = getToolTypeFromUrl(chat_url);
      addTab(toolType || chatTitle || "Chat History", chat_url);
      setMenuVisible(false); // ✅ closes the menu
    } else {
      console.error("URL missing for this history item");
    }
  };

  return (
    <div className="drag relative inline-block text-left" ref={dropdownRef}>
      <div className="no-drag flex items-center gap-0.5 rounded-md shadow-sm ring-1 ring-inset ring-gray-200 bg-white dark:bg-zinc-700">
  <button
    type="button"
    className="inline-flex items-center justify-center gap-x-1.5 rounded-l-md px-3 py-2 text-sm font-semibold text-gray-700 dark:text-white hover:bg-gray-50 dark:hover:bg-zinc-600 cursor-pointer"
    onClick={() => dispatch(setView('default'))}
    style={{ borderRight: '1px solid #e5e7eb' }}
  >
    <BotMessageSquare className="h-4 w-4 text-gray-600 dark:text-gray-300 cursor-pointer" />
    Chats
  </button>
  <button
    type="button"
    className="flex items-center justify-center px-3 py-2 rounded-r-md text-gray-700 dark:text-white text-sm font-medium cursor-pointer hover:bg-gray-50 dark:hover:bg-zinc-600"
    onClick={(e) => {
      e.stopPropagation();
      toggleDropdown();
    }}
  >
    <ChevronDown className="h-4 w-4 text-gray-600 dark:text-gray-300" />
  </button>
</div>

      {isMenuVisible && (
          <div className="absolute left-0 md:left-auto z-10 mt-3 w-80 origin-top-right rounded-md bg-white dark:bg-zinc-800 shadow-lg ring-1 ring-gray-200 dark:ring-zinc-700 focus:outline-none px-4 transform transition ease-out duration-100">
          <div className="py-2">
          <div className="py-2 text-xs font-medium text-gray-500 dark:text-zinc-400 border-b border-gray-300 dark:border-zinc-700 bg-white dark:bg-zinc-800">Recent Chats</div>
            {historyItems.length > 0 && (
              <div className="flex flex-col space-y-1">
                {historyItems.map((item, index) => (
                  <Button
                  key={index}
                  color="buttonLink"
                  className="flex items-center !justify-start px-0 text-sm text-gray-700 dark:text-white hover:bg-gray-100 dark:hover:bg-zinc-700 py-1 rounded"
                  onClick={() => {
                    dispatch(setView('default'));
                    handleLinkClick(item);
                  }}
                  >
                    <MessageCircle className="h-4 w-4 mr-2 text-gray-600" />
                    <span className="truncate max-w-[180px] md:max-w-[240px] text-ellipsis overflow-hidden cursor-pointer">
                      {item.chatTitle}
                    </span>
                    </Button>
                  ))}
                  </div>
                )}
              <div className={`mt-2 pt-2 ${historyItems.length > 0 ? "border-t border-gray-300" : ""}`}>
              <div className="text-xs font-medium text-gray-500 dark:text-zinc-400 mb-2">
                  Start a New Chat
                </div>
              <div className="flex gap-3 mb-2">
                {aiServices?.services?.map(({ name, label, icon }) => (
                  <Button
                    key={name}
                    className="flex-1 flex flex-col items-center justify-center rounded-md border h-full border-gray-300 dark:border-zinc-600 w-1/4 px-4 py-3 shadow-sm hover:bg-gray-100 dark:hover:bg-zinc-700 transition cursor-pointer bg-white dark:bg-zinc-800"
                    onClick={() => {
                      dispatch(setView('default'));
                      handleNewTab(name);
                    }
                  }
                  >
                    <Icon name={icon} size="sm" className="text-gray-800 dark:text-white dark:bg-zinc-800 dark:hover:bg-zinc:700 hover:bg-gray-100" />
                    <span className="text-sm font-medium text-gray-800 dark:text-white">{label}</span>
                  </Button>
                ))}
              </div>
              <Button
                    className="w-full flex justify-center items-center py-2 rounded-lg border border-gray-300 dark:border-zinc-600 shadow-sm hover:bg-gray-100 dark:hover:bg-zinc-700 bg-white dark:bg-zinc-800 text-gray-800 dark:text-white transition cursor-pointer"
                    onClick={() => {
                      dispatch(setView('default'));
                      const jwt = localStorage.getItem("clerkSessionToken");
                      if (!jwt) {
                        console.error("JWT token is null or undefined");
                        return;
                      }

                      let parsedToken = JSON.parse(jwt);
                      if (parsedToken?.id_token) {
                        const url = `${import.meta.env.VITE_DASHBOARD_URL}/prompt-enhancer?token=${encodeURIComponent(parsedToken?.id_token)}&agent=desktop`;
                        addTab("prompt-enhancer", url);
                        window.logger.info("Opened prompt-enhancer with token in new tab");
                      }
                      setMenuVisible(false);
                    }}
                  >
                    <img src={PromptEnhancer} alt="Prompt Enhancer" 
                      className="w-4 h-4 mr-1 mb-1 invert-0 dark:invert"
                    />
                    <span className="text-sm font-medium text-gray-800 dark:text-white">Prompt Assistant</span>
                  </Button>

            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default ChatDropdown;
