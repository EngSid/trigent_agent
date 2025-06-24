import { useEffect } from 'react';

const useAuthListener = () => {

  useEffect(() => {
    const handleAuthComplete = async (authData) => {
      console.log('Auth data received:', authData?.length);
      if (!authData?.token) {
        console.error('No OAuth code found in authData:', authData);
        return;
      }
  
      try {
        // Persist token in localStorage
        localStorage.setItem("clerkSessionToken", JSON.stringify(authData.token));
        // localStorage.setItem("clerkAuthData", JSON.stringify(authData));
        localStorage.setItem("clerkUserData", JSON.stringify(authData.userData));


        console.log("✅ Clerk session token stored!");
        window.dispatchEvent(new Event("storage"));
      } catch (error) {
        console.error('❌ Error handling OAuth authentication:', error);
      }
    };
  
    if(window.electronAPI.onAuthComplete) {
      window.electronAPI.onAuthComplete(handleAuthComplete);
    }
  
    return () => {
      // Cleanup listener
    };
  }, []);
  
};

export default useAuthListener;