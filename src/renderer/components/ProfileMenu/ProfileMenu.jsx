import React, { useState, useEffect, useRef } from "react";
import { setUser } from "../../redux/slices/userSlice";
import { useDispatch } from "react-redux";
import { shutdown } from '@intercom/messenger-js-sdk';
import { fetchFromDb } from '../../../utils/ipcUtils';
import { ArrowUpRight, LogOut, RefreshCcwDot, SeparatorHorizontal } from 'lucide-react';
import { setView } from '../../../renderer/redux/slices/viewSlice';

function ProfileMenu({ profileMenuItems }) {
  const [_, forceUpdate] = useState(0);
  const [isOpen, setIsOpen] = useState(false);
  const [profilePic, setProfilePic] = useState('https://avatar.iran.liara.run/public/31'); // ✅ state-based pic
  const [downloadPercent, setDownloadPercent] = useState(null);
  const dispatch = useDispatch();
  const menuRef = useRef(null);

  const storedUser = JSON.parse(localStorage.getItem("clerkUserData") || "{}");

  useEffect(() => {
    if (storedUser?.user_id) {
      // 🚀 Immediately use image from storedUser if available
      const image = storedUser?.image_url || storedUser?.picture || "https://avatar.iran.liara.run/public/31";
      setProfilePic(image);
      localStorage.setItem("userImageClerk", image); // just in case

      const userData = {
        id: storedUser.user_id,
        name: storedUser.name,
        email: storedUser.email || "",
        profileImage: image,
      };

      console.log(`User from profile menu:`, userData);

      window.electronAPI.saveUser(userData);
      if (storedUser.user_id !== 'dev-user') {
        fetchFromDb(storedUser.user_id)
          .then(res => {
            console.log(`Response from fetchFromDb:`, res) 
            forceUpdate(n => n + 1); // 🔥 force re-render to pick up localStorage image
          })
          .catch(err => console.error(`Error from fetchFromDb:`, err));
      }
      dispatch(setUser(userData));
    } else {
      console.log("User is not loaded yet.");
    }
  }, [storedUser?.user_id]);

  const toggleMenu = () => setIsOpen((prev) => !prev);

  useEffect(() => {
    const handleClickOutside = (event) => {
      if (menuRef.current && !menuRef.current.contains(event.target)) {
        setIsOpen(false);
      }
    };

    const handleWebViewFocus = () => setIsOpen(false);

    document.addEventListener("mousedown", handleClickOutside);
    document.addEventListener("webview-focus", handleWebViewFocus);

    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
      document.removeEventListener("webview-focus", handleWebViewFocus);
    };
  }, []);

  useEffect(() => {
    if (window.electronAPI?.onUpdateProgress) {
      window.electronAPI.onUpdateProgress((percent) => {
        setDownloadPercent(percent.toFixed(1)); // Rounded to 1 decimal
      });
    }
  }, []);  

  const handleLogout = () => {
    shutdown();
    localStorage.removeItem("clerkSessionToken");
    localStorage.removeItem("clerkUserData");
    localStorage.removeItem("organization");
    localStorage.removeItem("userImageClerk");
    if (window.electronAPI?.auth?.logout) {
      window.electronAPI.auth.logout();
    }
    window.location.reload();
  };

  if (!storedUser?.user_id) return null;

  return (
    <div className="relative" ref={menuRef}>
      <button onClick={toggleMenu} className="flex items-center space-x-2 w-10 h-10 cursor-pointer no-drag">
        <img
          src={localStorage.getItem("userImageClerk") || "https://avatar.iran.liara.run/public/31"}
          alt="Profile"
          className="w-10 h-10 rounded-full object-cover"
        />
      </button>

      {isOpen && (
        <div className="absolute right-0 mt-2 bg-white dark:bg-zinc-800 shadow-lg rounded-md z-10 ring-1 ring-gray-200 dark:ring-zinc-700">
          <div className="p-4">
            <h4 className="font-semibold text-gray-900 dark:text-white">{storedUser.name}</h4>
            <p className="text-sm text-gray-500 dark:text-zinc-400">{storedUser.email}</p>
            </div>
          <ul>
            {profileMenuItems.map((item, index) => (
              <li
                key={index}
                className="flex items-center p-2 hover:bg-gray-100 dark:hover:bg-zinc-700 text-gray-700 dark:text-white cursor-pointer"
                onClick={() => {
                  setIsOpen(false);
                  dispatch(setView('default'));
                  item.onClick()
                }}
              >
                {item.icon}
                <span className="ml-2">{item.label}</span>
                {item.isExternal && <ArrowUpRight className="w-4 h-4 text-gray-500 dark:text-zinc-400" />}
              </li>
            ))}
          </ul>
          <li
            className="flex items-center p-2 hover:bg-gray-100 dark:hover:bg-zinc-700 text-gray-700 dark:text-white cursor-pointer"
            onClick={handleLogout}
          >
            <LogOut className="mr-2" />
            <span className="ml-2">Sign Out</span>
          </li>
          <hr />
          <li
            className="flex flex-col items-start p-2 hover:bg-gray-100 dark:hover:bg-zinc-700 text-gray-700 dark:text-white cursor-pointer"
            onClick={async () => {
              const result = await window.electronAPI.checkForUpdates();

              if (result.error) {
                alert("❌ Error checking for updates.");
                return;
              }

              if (result.updateAvailable) {
                alert(`🔔 Version ${result.version} is available!\n\nRelease Date: ${result.releaseDate}\n\nDownloading in background. The app will auto-install on restart.`);
              } else {
                alert("✅ You're on the latest version.");
              }
            }}
          >
            <div className="flex items-center">
              <RefreshCcwDot />
              <span className="ml-2">Check Updates</span>
            </div>

            {downloadPercent && (
              <span className="ml-6 mt-1 text-sm text-blue-500 dark:text-blue-400">
                Downloading update… {downloadPercent}%
              </span>
            )}
          </li>
        </div>
      )}
    </div>
  );
}

export default ProfileMenu;
