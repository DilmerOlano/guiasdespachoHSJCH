import { create } from "zustand";
import { getDesktopApi } from "../lib/desktopApi";

export const useAuthStore = create((set) => ({
  user: null,
  loading: true,
  error: null,

  hydrateSession: async () => {
    try {
      const response = await getDesktopApi().auth.checkSession();
      set({ user: response.user, loading: false, error: null });
    } catch (error) {
      set({ user: null, loading: false, error: error.message });
    }
  },

  login: async (payload) => {
    const response = await getDesktopApi().auth.login(payload);
    set({ user: response.user, error: null });
    return response;
  },

  changePassword: async (payload) => {
    const response = await getDesktopApi().auth.changePassword(payload);
    set({ user: response.user, error: null });
    return response;
  },

  logout: async () => {
    await getDesktopApi().auth.logout();
    set({ user: null, error: null });
  }
}));
