import React from "react";
import ReactDOM from "react-dom/client";
import App from "./App";
import { Provider } from 'react-redux';
import { TabProvider } from "./components/WebView/TabContext";
import store from './redux/store';
import "../index.css";
import useAuthListener from '../hooks/useAuthListener';

// Retrieve your publishable key from environment.
// const publishableKey = process.env.VITE_CLERK_PUBLISHABLE_KEY || import.meta.env.VITE_CLERK_PUBLISHABLE_KEY;

// Hydrate initial session state (if available) from localStorage.
const token = localStorage.getItem("token");
const userDataRaw = localStorage.getItem("user_data");
let initialState = undefined;
if (token && userDataRaw) {
  try {
    const userData = JSON.parse(userDataRaw);
    initialState = {
      session: {
        id: token,
        user: userData,
      },
    };
  } catch (e) {
    console.error("Error parsing user_data from localStorage", e);
  }
}

const Root = () => {
  // Register the auth listener hook globally.
  useAuthListener();
  return <App />;
};

ReactDOM.createRoot(document.getElementById("root")).render(
  // <React.StrictMode>
    <>
      <Provider store={store}>
        <TabProvider>
          <Root />
        </TabProvider>
      </Provider>
    </>
  // </React.StrictMode>
);
