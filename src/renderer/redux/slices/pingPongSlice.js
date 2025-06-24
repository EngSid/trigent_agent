import { createSlice } from '@reduxjs/toolkit';

const initialState = {
  message: 'Pong',
};

const pingPongSlice = createSlice({
  name: 'pingPong',
  initialState,
  reducers: {
    setPing(state, action) {
      state.message = 'Ping';
      const plainState = { ...state };
      window.electronAPI.ipc.send('setStoreValue', { key: 'pingPong', state: plainState });
    },
    setPong(state, action) {
      state.message = 'Pong';
      const plainState = { ...state };
      window.electronAPI.ipc.send('setStoreValue', { key: 'pingPong', state: plainState });
    },
    setState(state, action) {
      return action.payload;
    },
  },
});

export const { setPing, setPong, setState } = pingPongSlice.actions;
export default pingPongSlice.reducer;
