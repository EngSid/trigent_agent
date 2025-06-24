import React, { useState, useRef, useEffect } from "react";

const DashboardDropdown = ({ items, onSelect }) => {
  const [isOpen, setIsOpen] = useState(false);
  const [openSubmenu, setOpenSubmenu] = useState(null);
  const dropdownRef = useRef(null);

  // Toggle main dropdown
  const toggleDropdown = () => {
    setIsOpen((prev) => !prev);
    setOpenSubmenu(null);
  };

  // Handle selection
  const handleSelection = (value) => {
    onSelect(value);
    setIsOpen(false);
    setOpenSubmenu(null);
  };

  // Toggle submenu
  const toggleSubmenu = (label) => {
    setOpenSubmenu((prev) => (prev === label ? null : label));
  };

  // Close dropdown when clicking outside
  useEffect(() => {
    const handleClickOutside = (event) => {
      if (
        dropdownRef.current &&
        !dropdownRef.current.contains(event.target)
      ) {
        setIsOpen(false);
        setOpenSubmenu(null);
      }
    };

    const handleWebViewFocus = () => {
      setIsOpen(false);
      setOpenSubmenu(null);
    };

    document.addEventListener("mousedown", handleClickOutside);
    document.addEventListener('webview-focus', handleWebViewFocus);

    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
      document.removeEventListener('webview-focus', handleWebViewFocus);
    };
  }, []);

  return (
    <div className="relative inline-block text-left" ref={dropdownRef}>
      {/* Dropdown Button */}
      <button
        type="button"
        className="inline-flex items-center justify-center gap-x-1.5 rounded-md bg-white px-3 py-2 text-sm font-semibold text-gray-900 shadow-sm ring-1 ring-inset ring-gray-300 hover:bg-gray-50"
        id="dashboard-menu-button"
        aria-expanded={isOpen}
        aria-haspopup="true"
        onClick={toggleDropdown}
      >
        Dashboard
        <svg
          className="-mr-1 ml-2 h-5 w-5 text-gray-400"
          viewBox="0 0 20 20"
          fill="currentColor"
          aria-hidden="true"
        >
          <path
            fillRule="evenodd"
            d="M5.22 8.22a.75.75 0 011.06 0L10 11.94l3.72-3.72a.75.75 0 111.06 1.06l-4.25 4.25a.75.75 0 01-1.06 0L5.22 9.28a.75.75 0 010-1.06Z"
            clipRule="evenodd"
          />
        </svg>
      </button>

      {/* Dropdown Menu */}
      <div
        className={`absolute right-0 z-10 mt-2 w-56 origin-top-right rounded-md bg-white shadow-lg ring-1 ring-black/5 focus:outline-none transform transition ease-out duration-100 ${
          isOpen
            ? "opacity-100 scale-100"
            : "opacity-0 scale-95 pointer-events-none"
        }`}
        role="menu"
        aria-orientation="vertical"
        aria-labelledby="dashboard-menu-button"
        tabIndex="-1"
      >
        <div className="py-1" role="none">
          {items.map((item) =>
            item.isSubmenu ? (
              <div key={item.value} className="relative">
                <button
                  type="button"
                  className="w-full text-left px-4 py-2 text-sm text-gray-700 hover:bg-gray-100 flex justify-between items-center"
                  onClick={() => toggleSubmenu(item.label)}
                >
                  {item.label}
                  <svg
                    className="h-5 w-5 text-gray-400"
                    viewBox="0 0 20 20"
                    fill="currentColor"
                    aria-hidden="true"
                  >
                    <path
                      fillRule="evenodd"
                      d="M6 4a1 1 0 011 1v10a1 1 0 11-2 0V5a1 1 0 011-1zm8 8a1 1 0 100-2h-4a1 1 0 100 2h4z"
                      clipRule="evenodd"
                    />
                  </svg>
                </button>
                {/* Submenu */}
                <div
                  className={`absolute left-full top-0 mt-0 w-56 origin-top-left rounded-md bg-white shadow-lg ring-1 ring-black/5 focus:outline-none transform transition ease-out duration-100 ${
                    openSubmenu === item.label
                      ? "opacity-100 scale-100"
                      : "opacity-0 scale-95 pointer-events-none"
                  }`}
                  role="menu"
                  aria-orientation="vertical"
                  aria-labelledby="submenu-button"
                  tabIndex="-1"
                >
                  <div className="py-1" role="none">
                    {item.subItems.map((subItem) => (
                      <button
                        key={subItem.value}
                        className="w-full text-left px-4 py-2 text-sm text-gray-700 hover:bg-gray-100"
                        role="menuitem"
                        tabIndex="-1"
                        onClick={() => handleSelection(subItem.value)}
                      >
                        {subItem.label}
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            ) : (
              <button
                key={item.value}
                className="w-full text-left px-4 py-2 text-sm text-gray-700 hover:bg-gray-100"
                role="menuitem"
                tabIndex="-1"
                onClick={() => handleSelection(item.value)}
              >
                {item.label}
              </button>
            )
          )}
        </div>
      </div>
    </div>
  );
};

export default DashboardDropdown;