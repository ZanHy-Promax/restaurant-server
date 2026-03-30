import { create } from 'zustand';
import { persist } from 'zustand/middleware';

const useAuthStore = create(
  persist(
    (set) => ({
      token: null,
      user: null,
      setAuth: (token, user) => set({ token, user }),
      logout: () => {
        set({ token: null, user: null });
        window.location.hash = '/login'; // Về trang đăng nhập
      },
    }),
    {
      name: 'auth-storage', // Lưu vào localStorage
    }
  )
);

export default useAuthStore;
