import { createSlice } from '@reduxjs/toolkit';

const initialState = {
  currentView: 'default', // 'default' or 'dashboard'
  dashboardUrl: '',
};

const viewSlice = createSlice({
  name: 'view',
  initialState,
  reducers: {
    setView: (state, action) => {
      state.currentView = action.payload;
    },
    setDashboardUrl: (state, action) => {
      state.dashboardUrl = action.payload;
    },
  },
});

export const { setView, setDashboardUrl } = viewSlice.actions;
export default viewSlice.reducer;
