import { configureStore, combineReducers } from '@reduxjs/toolkit';
import pingPongReducer from './slices/pingPongSlice';
import userReducer from './slices/userSlice';
import viewReducer from './slices/viewSlice';

// Combine all reducers (for scalability)
const rootReducer = combineReducers({
  pingPong: pingPongReducer,
  user: userReducer,
  view: viewReducer
  // Add other reducers here
});

// Configure the store
const store = configureStore({
  reducer: rootReducer,
  // You can add middleware here if needed
});

export default store;
