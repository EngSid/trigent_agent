import React, { useState, useEffect, useRef } from "react";
import { Bell } from "lucide-react";

function Notification() {
  const [isOpen, setIsOpen] = useState(false);
  const notificationRef = useRef(null);

  const notifications = [
    { id: 1, message: "New message from John", time: "2 mins ago" },
    { id: 2, message: "Your task has been updated", time: "10 mins ago" },
    { id: 3, message: "New comment on your post", time: "1 hour ago" },
  ];

  useEffect(() => {
    const handleClickOutside = (event) => {
      if (notificationRef.current && !notificationRef.current.contains(event.target)) {
        setIsOpen(false);
      }
    };

    const handleEscKey = (event) => {
      if (event.key === 'Escape') {
        setIsOpen(false);
      }
    };

    document.addEventListener("mousedown", handleClickOutside);
    document.addEventListener("keydown", handleEscKey);
    
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
      document.removeEventListener("keydown", handleEscKey);
    };
  }, []);

  const toggleNotifications = () => {
    setIsOpen(!isOpen);
  };

  return (
    <div className="relative" ref={notificationRef}>
      <button 
        onClick={toggleNotifications} 
        className="relative p-m"
        aria-label="Notifications"
        aria-expanded={isOpen}
        aria-haspopup="true"
      >
        <Bell className="text-slate-700" />
        {notifications.length > 0 && (
          <span className="absolute top-none right-none bg-error-500 text-basic-white text-xs rounded-full px-xs">
            {notifications.length}
          </span>
        )}
      </button>

      {isOpen && (
        <div 
          className="absolute right-none mt-m bg-basic-white shadow-lg rounded-md w-[280px]"
          role="dialog"
          aria-label="Notifications popup"
        >
          <div className="p-m border-b border-slate-200">
            <h3 className="text-m font-semibold text-slate-900">Notifications</h3>
          </div>
          
          {notifications.length > 0 ? (
            <ul className="max-h-[320px] overflow-y-auto">
              {notifications.map((notification) => (
                <li 
                  key={notification.id} 
                  className="p-m hover:bg-slate-50 border-b border-slate-200 last:border-none"
                >
                  <span className="text-s text-slate-800 block mb-xxs">
                    {notification.message}
                  </span>
                  <span className="text-xs text-slate-600">
                    {notification.time}
                  </span>
                </li>
              ))}
            </ul>
          ) : (
            <div className="p-m text-s text-slate-600 text-center">
              No new notifications
            </div>
          )}
        </div>
      )}
    </div>
  );
}

export default Notification;