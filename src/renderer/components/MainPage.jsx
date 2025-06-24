import React, { useState, useEffect } from "react";
import Navigation from "./Navigation/Navigation";
import {
  User, Settings, History, ArrowLeftToLine
} from "lucide-react";

import Tabs from "../components/WebView/Tabs";
import WebViewComponent from "./WebView/WebViewComponent";
import StaticDashboard from "../../components/StaticDashboard";
import { setUser } from '../redux/slices/userSlice';
import { useDispatch, useSelector } from "react-redux";
import ChatHistory from "./History/ChatHistory";

import { dashboardMenuItems } from "../../menu/appwide-menu";
import { setView } from "../redux/slices/viewSlice";
import Intercom from '@intercom/messenger-js-sdk';
import { useTabs } from "./WebView/TabContext";

function OpnbookMain() {
  const dispatch = useDispatch();
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);
  const currentView = useSelector((state) => state.view.currentView);
  const dashboardUrl = useSelector((state) => state.view.dashboardUrl);
  const { addTab } = useTabs();

  // Load user from localStorage
  const storedUser = JSON.parse(localStorage.getItem("clerkUserData") || "{}");
  const organization = JSON.parse(localStorage.getItem("organization") || "{}");

  // Initialize Intercom
  useEffect(() => {
    if (storedUser?.user_id) {
      // Get the HMAC hash from the main process
      window.electronAPI.generateHMAC(storedUser.user_id.toString())
        .then(userHash => {
          Intercom({
            app_id: import.meta.env.VITE_INTERCOM_APP_ID,
            user_id: storedUser.user_id,
            name: `${storedUser.given_name} ${storedUser.family_name}`,
            email: storedUser.email,
            created_at: storedUser.createdAt,
            user_hash: userHash,
            company: {
              company_id: organization?.org_id,
              custom_attributes: {
                company_clerk_id: organization?.org_clerk_id,
              },
              name: organization.org_name,
              }
          });
          console.log('Intercom initialized with secure HMAC');
        })
        .catch(err => {
          console.error('Failed to generate HMAC for Intercom:', err);
        });
    }
  }, [storedUser?.user_id]);

  const profileMenuItems = [
    /* { icon: <User className="mr-2" />, label: "View Profile", onClick: () => {
      
      console.log(`View Profile Clicked ${import.meta.env.VITE_WEB_URL}/ui/dashboard/user-profile`)
      window.electronAPI.openExternalLink(`${import.meta.env.VITE_WEB_URL}/ui/dashboard/user-profile`);
    },
    isExternal: true, // Flag for showing the external link icon
  }, */
    { icon: <Settings className="mr-2" />, label: "Settings", onClick: () => {
      const jwt = localStorage.getItem("clerkSessionToken");
      if (!jwt) {
        console.error("JWT token is null or undefined");
        return;
      }
      let parsedToken = JSON.parse(jwt);
      // if(parsedToken?.id_token) {
        console.log(`Settings Clicked ${import.meta.env.VITE_WEB_URL}/ui/dashboard/user-setting`);
        const settingsUrl = `${import.meta.env.VITE_WEB_URL}/ui/dashboard/user-setting?token=${encodeURIComponent(parsedToken?.id_token)}&agent=desktop`;
        addTab("prompt-enhancer", settingsUrl); // Open in a new tab inside the app
      // }
    },
    isExternal: false, // Flag for showing the external link icon
   }
  ];

  useEffect(() => {
    if (isSidebarOpen && storedUser?.user_id) {
      const loadChatHistory = async () => {
        try {
          const userId = storedUser.user_id; 
          if (!userId) return;
          const { state: cachedHistory } = await window.electronAPI.ipc.send('getStoreValue', `chatHistory_${userId}`);
          if (cachedHistory) {
            console.log('Loaded chat history from cache:', cachedHistory);
          }
        } catch {
          console.log("Error fetching chat history");
        }
      };
      loadChatHistory();
    }
  }, [isSidebarOpen, storedUser?.user_id]);

  useEffect(() => {
    window.electronTheme.getShouldUseDarkColors().then((isDark) => {
      document.documentElement.classList.toggle('dark', isDark);
    });
  
    window.electronTheme.onThemeChange((isDark) => {
      document.documentElement.classList.toggle('dark', isDark);
    });
  
    if (storedUser?.user_id) {
      dispatch(setUser(storedUser)); 
      window.electronAPI.aptabase.trackEvent("user_logged_in", { user: storedUser });
      window.electronAPI.aptabase.trackEvent("user_redirected_to_home_screen");
    }

    // Load ChatGPT by default after login
    window.electronAPI.sendServiceRequest("chatgpt");
  }, [storedUser?.user_id]);

  useEffect(() => {
    window.electronAPI?.on?.('window-blurred', () => {
      document.body.classList.add("window-blurred");
    });
  
    window.electronAPI?.on?.('window-focused', () => {
      document.body.classList.remove("window-blurred");
    });
  }, []);
  

  const toggleSidebar = () => setIsSidebarOpen(!isSidebarOpen);
  const handleBackButtonClick = () => dispatch(setView('default'));

  return (
    <div className="flex flex-col h-screen pt-[56px] bg-white dark:bg-zinc-900 overflow-hidden">
      <Navigation 
        dashboardMenuItems={dashboardMenuItems}
        profileMenuItems={profileMenuItems}
      />
      <hr className="border-t border-gray-300" />
      <div className="flex-1 relative">
        <div className="flex flex-1 overflow-hidden">
        {currentView === 'default' && (
          <aside
            className={`relative transition-all duration-300 ease-in-out bg-gray-50 dark:bg-zinc-900 flex flex-col ${
            isSidebarOpen ? "w-64 border-r border-gray-300" : "w-0"
            }`}
          >
          <button onClick={toggleSidebar} className="absolute top-1/2 transform -translate-y-1/2 left-full p-1 bg-blue-600 text-white rounded-r-lg shadow-md z-10">
            {isSidebarOpen ? <ArrowLeftToLine size={25} strokeWidth={2} /> : <History size={25} strokeWidth={2} />}
          </button>
            {isSidebarOpen && storedUser?.user_id && (
              <div className="flex-1 overflow-hidden transition-opacity duration-300 opacity-100">
                <ChatHistory userId={storedUser?.user_id} />
              </div>
            )}
        </aside>
      )}

      <main className="flex-1 flex flex-col overflow-hidden min-h-0">
      {currentView === 'dashboard' ? (
        <StaticDashboard />
      ) : (
        <Tabs />
      )}
      </main>
        </div>
      </div>
    </div>
  );
}

export default OpnbookMain;
