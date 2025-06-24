import React, { useState, useRef } from "react";
import WebViewComponent from "./WebViewComponent";
import { Button } from "@/components/ui/button";
import { useTabs } from "./TabContext";
import { X, Plus } from "lucide-react";
import serviceConfig from "../../../config/serviceConfig.json";
import { Icon } from "@opnbook/opnbook-common";
import aiServices from "../../../config/aiServices.json";
import {
  DndContext,
  closestCenter,
  KeyboardSensor,
  PointerSensor,
  useSensor,
  useSensors,
} from "@dnd-kit/core";
import {
  arrayMove,
  SortableContext,
  sortableKeyboardCoordinates,
  horizontalListSortingStrategy,
  useSortable,
} from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";

// Sortable Tab Component
const SortableTab = ({ tab, activeTabId, onTabClick, onCloseTab }) => {
  const {
    attributes,
    listeners,
    setNodeRef,
    transform,
    transition,
    isDragging,
  } = useSortable({ id: tab.id });

  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
    zIndex: isDragging ? 50 : tab.id === activeTabId ? 10 : 1,
  };

  const truncateText = (text, maxLength) => {
    if (text.length > maxLength) {
      return `${text.substring(0, maxLength)}...`;
    }
    return text;
  };

  return (
    <div
      ref={setNodeRef}
      style={style}
      {...attributes}
      {...listeners}
      className={`
        relative flex items-center min-w-[140px] max-w-[240px] h-[32px] px-3 py-1 mr-[1px]
        rounded-t-lg cursor-default group
        ${tab.id === activeTabId
          ? "bg-white dark:bg-zinc-700 chrome-tab active"
          : "bg-[#dee1e6] dark:bg-zinc-800 hover:bg-[#e8eaed] dark:hover:bg-zinc-900 chrome-tab"}
        ${isDragging ? "opacity-70" : ""}
      `}
      onClick={() => onTabClick(tab.id)}
    >
      <div className="flex items-center flex-grow truncate">
        {tab.title && (
          <div className="mr-1.5 flex-shrink-0">
            <Icon className="!bg-transparent" name={tab.title} size="sm" />
          </div>
        )}
        <span
          title={tab.title}
          className="truncate text-black dark:text-white text-xs font-inter"
        >
          {truncateText(tab.title, 20)}
        </span>
      </div>
      <button
        onClick={(e) => {
          e.stopPropagation();
          onCloseTab(tab.id);
        }}
        className="flex-shrink-0 flex items-center justify-center ml-1 w-5 h-5 rounded-full 
          hover:bg-gray-200 dark:hover:bg-zinc-600"
      >
        <X size={14} strokeWidth={2} className="text-gray-500 dark:text-gray-300" />
      </button>
    </div>
  );
};

const Tabs = () => {
  const { tabs, activeTabId, addTab, closeTab, setActiveTabId, reorderTabs } = useTabs();

  const [isMenuVisible, setMenuVisible] = useState(false);
  const menuRef = useRef();

  const sensors = useSensors(
    useSensor(PointerSensor, {
      activationConstraint: {
        distance: 8,
      },
    }),
    useSensor(KeyboardSensor, {
      coordinateGetter: sortableKeyboardCoordinates,
    })
  );

  const handleNewTab = (service) => {
    const config = serviceConfig[service];
    if (config && config.url) {
      addTab(service, config.url);
    } else {
      console.error(`URL not found for service: ${service}`);
    }
    setMenuVisible(false);
  };

  const handleOutsideClick = (e) => {
    if (menuRef.current && !menuRef.current.contains(e.target)) {
      setMenuVisible(false);
    }
  };

  const handleWebViewFocus = () => {
    setMenuVisible(false);
  };

  React.useEffect(() => {
    document.addEventListener("mousedown", handleOutsideClick);
    document.addEventListener("webview-focus", handleWebViewFocus);

    return () => {
      document.removeEventListener("mousedown", handleOutsideClick);
      document.removeEventListener("webview-focus", handleWebViewFocus);
    };
  }, []);

  const handleDragEnd = (event) => {
    const { active, over } = event;

    if (active.id !== over.id) {
      const oldIndex = tabs.findIndex(tab => tab.id === active.id);
      const newIndex = tabs.findIndex(tab => tab.id === over.id);

      reorderTabs(arrayMove(tabs, oldIndex, newIndex));
    }
  };

  return (
    <div className="flex flex-col flex-1 min-h-0 h-full bg-[#f8f9ff] dark:bg-zinc-900">
      {/* Tabs Header - Only render if there are tabs */}
      {tabs.length > 0 && (
        <div className="relative h-10 flex items-end px-1 bg-[#dee1e6] dark:bg-zinc-800">
          <DndContext
            sensors={sensors}
            collisionDetection={closestCenter}
            onDragEnd={handleDragEnd}
          >
            <div className="flex h-full items-end overflow-x-auto hide-scrollbar">
              <SortableContext
                items={tabs.map(tab => tab.id)}
                strategy={horizontalListSortingStrategy}
              >
                {tabs.map((tab) => (
                  <SortableTab
                    key={tab.id}
                    tab={tab}
                    activeTabId={activeTabId}
                    onTabClick={setActiveTabId}
                    onCloseTab={closeTab}
                  />
                ))}
              </SortableContext>
            </div>
          </DndContext>

          {/* New tab button */}
          <div className="relative">
            <button
              onClick={() => setMenuVisible(!isMenuVisible)}
              className="flex-shrink-0 flex items-center justify-center w-8 h-8 ml-1 rounded-full
                bg-transparent hover:bg-gray-200 dark:hover:bg-zinc-700"
            >
              <Plus size={16} className="text-gray-500 dark:text-gray-300" />
            </button>

            {/* Context Menu */}
            {isMenuVisible && (
              <div
                ref={menuRef}
                className="absolute top-full right-0 mt-1 bg-white dark:bg-zinc-800 shadow-lg rounded-lg w-48 z-50 border border-gray-200 dark:border-zinc-600"
              >
                <ul className="p-2">
                  {aiServices.services.map(({ name, label }) => (
                    <li key={name}>
                      <Button
                        variant="ghost"
                        className="w-full text-left text-black dark:text-white hover:bg-gray-100 dark:hover:bg-zinc-700"
                        onClick={() => handleNewTab(name)}
                      >
                        {label}
                      </Button>
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Tabs Content */}
      <div className={`flex-1 min-h-0 overflow-hidden ${tabs.length === 0 ? "flex justify-center items-center bg-[#f8f9ff] dark:bg-zinc-900" : ""}`}>
        {tabs.length > 0 ? (
          tabs.map((tab) => (
            <div
              key={tab.id}
              style={{ display: tab.id === activeTabId ? "block" : "none", height: "100%" }}
            >
              <WebViewComponent
                key={tab.id}
                tabId={tab.id}
                toolType={tab.toolType}
                url={tab.url}
                payload={tab.payload}
              />
            </div>
          ))
        ) :
          (
            <div className="flex flex-1 justify-center items-center gap-6 p-6 min-h-[calc(100vh-56px)]">
              {aiServices.services.map(({ name, label, icon }) => (
                <div
                  key={name}
                  className="flex flex-col items-center bg-white dark:bg-zinc-800 border border-gray-200 dark:border-zinc-700 rounded-2xl shadow-md p-6 w-48 cursor-pointer hover:bg-gray-100 dark:hover:bg-zinc-700"
                  onClick={() => handleNewTab(name)}
                >
                  <div className="w-24 h-24 rounded-full flex items-center justify-center bg-zinc-100 dark:bg-zinc-800 shadow-inner dark:shadow-md">
                    <Icon name={icon} size="lg" />
                  </div>
                  <p className="text-lg font-semibold mt-4">{label}</p>
                </div>
              ))}
            </div>
          )
        }
      </div>
    </div>
  );
};

export default Tabs;