import React, { useEffect, useState } from "react";
import { useTabs } from "../WebView/TabContext";
import { X } from "lucide-react";
import ModalPortal from "../common/ModalPortal";
import { getToolTypeFromUrl } from '../../../utils/historyUtils';

function SearchBar() {
  const [searchValue, setSearchValue] = useState("");
  const [searchResults, setSearchResults] = useState([]);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState(null);
  const [userId, setUserId] = useState("");
  const [isModalOpen, setIsModalOpen] = useState(false);

  const { addTab } = useTabs(); // Access the tab management context

  // Fetch user_id using electronAPI
  useEffect(() => {
    const fetchUser = async () => {
      try {
        const currentUser = await window.electronAPI.getUser();
        console.log(`current user:`, currentUser);
        console.log(`db user id:`, currentUser?.db?.id);
        setUserId(currentUser?.db?.id); // Store the user_id in state
      } catch (err) {
        console.error("Failed to fetch user:", err);
      }
    };
    if(searchValue.length >= 3) {
      fetchUser();
    }
  }, [searchValue]);

  const handleInputChange = (e) => {
    setSearchValue(e.target.value);
  };

  const handleSearch = async (e) => {
    e.preventDefault();
    if (searchValue.length < 3) {
      console.warn("Search query must be at least 3 characters long");
      return;
    }

    setIsLoading(true);
    setError(null);
    const searchApiRes = await window.electronAPI.performSearch(searchValue, userId);
    window.logger.info(`search res:`, searchApiRes);
    if(searchApiRes?.status === 200) {
      window.logger.info(`search results:`, searchApiRes);
      setSearchResults(searchApiRes.searchResults); // Use the `uniqueRecords` key from the response
      setIsModalOpen(true); // Open the modal to display results
      setIsLoading(false);
    } else {
      console.log(`some error occured in searching results`);
      setError(`some error occured in searching results`);
      setIsLoading(false);
    }
  };

  const closeModal = () => {
    setIsModalOpen(false);
  };

  const handleResultClick = (result) => {
    const { platform, chat_url } = result;

    if (chat_url) {
      // addTab(platform, chat_url); // Add a new tab with the clicked result's URL
      
      const toolType = getToolTypeFromUrl(chat_url);
      addTab(toolType || chatTitle || "Chat History", chat_url);
      closeModal(); // Close the modal after opening the tab
    } else {
      console.error("URL missing for this result");
    }
  };

  return (
    <div className="flex items-center justify-center w-full drag">
  <form className="flex w-full max-w-xl no-drag" onSubmit={handleSearch}>
    <div className="relative flex-grow">
      <div className="absolute inset-y-0 left-0 flex items-center pl-3 pointer-events-none">
        <svg
          className="w-5 h-5 text-gray-400"
          aria-hidden="true"
          xmlns="http://www.w3.org/2000/svg"
          fill="none"
          viewBox="0 0 20 20"
        >
          <path
            stroke="currentColor"
            strokeLinecap="round"
            strokeLinejoin="round"
            strokeWidth="2"
            d="m19 19-4-4m0-7A7 7 0 1 1 1 8a7 7 0 0 1 14 0Z"
          />
        </svg>
      </div>
      <input
          type="search"
          id="default-search"
          value={searchValue}
          onChange={handleInputChange}
          placeholder="Search past conversations..."
          required
          className="block w-full py-2 pl-10 pr-4 text-sm rounded-md transition-all border 
              bg-white text-gray-900 placeholder-gray-500 border-gray-300 
              focus:outline-none focus:ring-2 focus:ring-primary-500
              dark:bg-zinc-800 dark:text-gray-100 dark:placeholder-gray-400 dark:border-zinc-700"
        />

    </div>
  </form>
   {/* Modal for displaying results */}
   {isModalOpen && (
     <ModalPortal>
  <div className="fixed inset-0 flex items-center justify-center z-50">
    <div className="absolute inset-0 bg-black/30 backdrop-blur-md"></div>

    <div className="relative rounded-lg shadow-lg w-[90%] max-w-2xl z-50 bg-white dark:bg-zinc-900 text-black dark:text-white border border-zinc-200 dark:border-zinc-700">
      <div className="flex justify-between items-center p-4 border-b border-gray-200 dark:border-zinc-700">
        <h2 className="text-lg font-semibold">{`Search Results for "${searchValue}"`}</h2>
        <h6 className="text-sm text-gray-500 dark:text-gray-400">{`${searchResults?.length} results found`}</h6>
        <button className="text-red-500 font-bold" onClick={closeModal}>
          <X className="w-5 h-5" />
        </button>
      </div>

      <div className="p-4 overflow-y-auto max-h-[70vh]">
        {isLoading && <p>Loading...</p>}
        {error && <p className="text-red-500">Error: {error}</p>}
        {searchResults.length > 0 ? (
          <ul className="space-y-3">
            {searchResults.map((result, index) => (
              <li
                key={index}
                className="p-3 border rounded-md cursor-pointer hover:bg-gray-100 dark:hover:bg-zinc-800 border-gray-200 dark:border-zinc-700"
                onClick={() => handleResultClick(result)}
              >
                <p><strong>Platform:</strong> {result.platform || "—"}</p>
                <p><strong>Conversation ID:</strong> {result.conversation_id || "—"}</p>
                <p>
                  <strong>Link:</strong>{" "}
                  <span className="text-blue-500 underline">Open Chat</span>
                </p>
              </li>
            ))}
          </ul>
        ) : (
          !isLoading && <p>No results found.</p>
        )}
      </div>
    </div>
  </div>
  </ModalPortal>
)}

</div>  
  );
}

export default SearchBar;