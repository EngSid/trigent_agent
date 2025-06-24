import React, { useEffect, useState } from "react";
import "@fontsource/inter/400.css";
import "@fontsource/inter/500.css";
import "@fontsource/inter/600.css";
import "@fontsource/inter/700.css";
import MainPage from './components/MainPage';
import Login from './components/Login/Login';

function App() {
  const [isAuthenticated, setIsAuthenticated] = useState(false);

  useEffect(() => {
    const checkAuthStatus = () => {
      const sessionToken = localStorage.getItem("clerkSessionToken");
      setIsAuthenticated(!!sessionToken);
    };

    checkAuthStatus(); // ✅ Initial check
    window.addEventListener("storage", checkAuthStatus); // ✅ Listen for storage changes

    return () => {
      window.removeEventListener("storage", checkAuthStatus);
    };
  }, []);

  return isAuthenticated ? <MainPage /> : <Login />;
}

export default App;
