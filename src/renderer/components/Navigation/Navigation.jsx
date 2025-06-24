import React, { useState } from "react";
import SearchBar from "../SearchBar/SearchBar";
import Notification from "../NotificationBell/NotificationBell";
import ProfileMenu from "../ProfileMenu/ProfileMenu";
import Dropdown from "../../../components/ui/Dropdown";
import { useTabs } from "../WebView/TabContext";
import { useDispatch, useSelector } from 'react-redux';
import { setView, setDashboardUrl } from '../../redux/slices/viewSlice';
import { LayoutDashboard } from 'lucide-react';
import serviceConfig from '../../../config/serviceConfig.json';
import OpnbookLogo from '../../../assets/opnbook-logo-transparent.png';
import ChatDropdown from "../../../components/ui/ChatDropdown";

function Navigation({
  dashboardMenuItems,
  profileMenuItems,
}) {
  
  const [dashboardType, setDashboardType] = useState("");
  const [isModalOpen, setIsModalOpen] = useState(false);
  
  const { addTab } = useTabs();
  const dispatch = useDispatch();
  const user = useSelector((state) => state.user);
  let url = null;

  // ✅ Store Organization ID (if available)
  const currentOrgId = localStorage.getItem("currentOrgId");
  if (currentOrgId) {
    window.electronAPI.saveCurrentOrgId(currentOrgId);
  }

  const handleDashboardClick = () => {
    const jwt = localStorage.getItem("clerkSessionToken");
    if (!jwt) {
      console.error("JWT token is null or undefined");
      return;
    }
    let parsedToken = JSON.parse(jwt);
    if(parsedToken?.id_token) {
       url = `${import.meta.env.VITE_DASHBOARD_URL}?token=${encodeURIComponent(parsedToken?.id_token)}&agent=desktop`;
    }
    console.log(`Dashboard URL:`, url);
    dispatch(setDashboardUrl(url));
    dispatch(setView('dashboard'));
  };

  const handleToolChange = (selectedTool) => {
    console.log("Selected Tool nav:", selectedTool);
    window.electronAPI.aptabase.trackEvent("llm_selected_from_navigation", { selectedTool });

    const [tool, model] = selectedTool?.split(":");
    const config = serviceConfig[tool];
    
    if (config && config.url) {
      const url = model ? `${config.url}?model=${model}` : config.url;
      addTab(tool, url);
      window.logger.info(`Opened ${tool} with model ${model || "default"} in a new tab`);
    } else {
      window.logger.error(`URL not found for tool: ${tool}`);
    }
  
    window.electronAPI.sendServiceRequest(selectedTool);
  };

  return (
    <nav className="fixed top-0 left-0 z-20 flex items-center w-full justify-between pl-[88px] pr-6 bg-white/80 dark:bg-zinc-900 backdrop-blur-md drag transition-opacity duration-200">
    {/* 🪟 Traffic light padding */}
    <div className="absolute top-0 left-0 h-full w-[80px] z-20 flex items-center pointer-events-none">
      <span className="sr-only">Traffic Light Spacer</span>
    </div>
    
    <div className="flex items-center space-x-8 bg-transparent px-4 py-2 no-drag">
      <a href="/">
        <img src={OpnbookLogo} alt="Opnbook Logo" width={103} height={40} />
      </a>
      <ChatDropdown />
      <button
        className="no-drag inline-flex items-center justify-center gap-x-1.5 rounded-md bg-white dark:bg-zinc-700 px-3 py-2 text-sm font-semibold text-gray-700 dark:text-white shadow-sm ring-1 ring-inset ring-gray-200 dark:ring-white hover:bg-gray-50 dark:hover:bg-zinc-600 
        active:bg-gray-100 active:shadow-inner cursor-pointer transition-colors duration-150"
        onClick={handleDashboardClick}
      >
        <LayoutDashboard size={20} strokeWidth={1} />
        Dashboard
      </button>

    </div>
  
    <div className="flex items-center gap-[10px] flex-grow no-drag">
      <SearchBar />
      <ProfileMenu profileMenuItems={profileMenuItems} />
    </div>
  </nav>
  
  );
}

export default Navigation;
