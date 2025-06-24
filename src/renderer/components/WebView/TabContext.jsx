import React, { createContext, useContext, useState, useEffect } from 'react';

const TabContext = createContext();

export const useTabs = () => useContext(TabContext);

export const TabProvider = ({ children }) => {
    const [tabs, setTabs] = useState([]);
    const [activeTabId, setActiveTabId] = useState(1);
    const [nextTabId, setNextTabId] = useState(2);

    const reorderTabs = (newTabOrder) => {
        setTabs(newTabOrder);
    };

    const getCapitalizedToolName = (toolType) => {
        const toolNameMap = {
            'chatgpt': 'ChatGPT',
            'claude': 'Claude',
            'gemini': 'Gemini',
            'prompt-enhancer': 'Prompt Enhancer',
            'new-tab': 'New Tab'
        };
        return toolNameMap[toolType] || toolType;
    };

    const addTab = (toolType, url, payload) => {
        const validToolType = toolType || 'chatgpt';
        const newTab = {
            id: nextTabId,
            toolType: validToolType,
            title: getCapitalizedToolName(validToolType),
            url,
            payload
        };
        setTabs([...tabs, newTab]);
        setActiveTabId(nextTabId);
        setNextTabId(nextTabId + 1);
        window.electronAPI.aptabase.trackEvent(`opened_${toolType} - ${url} with tab id: ${nextTabId}`);
    };

    const updateTabTitle = (id, newTitle) => {
        setTabs((prevTabs) =>
            prevTabs.map((tab) =>
                tab.id === id ? { ...tab, title: newTitle || tab.title } : tab
            )
        );
    };

    const closeTab = (id) => {
        const tabIndex = tabs.findIndex(tab => tab.id === id);
        const filteredTabs = tabs.filter(tab => tab.id !== id);
        setTabs(filteredTabs);
        if (activeTabId === id && filteredTabs.length > 0) {
            // If there's a preceding tab, make it active, otherwise use the first tab
            const newActiveTabId = tabIndex > 0 ? tabs[tabIndex - 1].id : filteredTabs[0].id;
            setActiveTabId(newActiveTabId);
        }
    };

    return (
        <TabContext.Provider value={{ tabs, activeTabId, addTab, closeTab, updateTabTitle, setActiveTabId, reorderTabs }}>
            {children}
        </TabContext.Provider>
    );
};
