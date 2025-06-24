import { createSlice } from '@reduxjs/toolkit';

const initialState = {
  id: null,
  name: null,
  email: null,
  profileImage: "https://hebbkx1anhila5yf.public.blob.vercel-storage.com/image-Zzkd17K0iZZOmwgeVDRFE6hWw9O9TQ.png",
};

const userSlice = createSlice({
  name: 'user',
  initialState,
  reducers: {
    setUser(state, action) {
      const { id, name, email, profileImage } = action.payload;
      state.id = id;
      state.name = name;
      state.email = email;
      state.profileImage = profileImage;
    },
    updateUser(state, action) {
      const { id, name, email, profileImage } = action.payload;
      if (name !== undefined) state.name = name;
      if (email !== undefined) state.email = email;
      if (profileImage !== undefined) state.profileImage = profileImage;
    },
    clearUser(state) {
      state.id = '';
      state.name = '';
      state.email = '';
      state.profileImage = '';
    },
  },
});

export const { setUser, updateUser, clearUser } = userSlice.actions;
export default userSlice.reducer;
