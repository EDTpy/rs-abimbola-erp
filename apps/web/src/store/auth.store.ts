import { create } from "zustand";
import { persist } from "zustand/middleware";

export type Role = "ADMIN" | "WAREHOUSE" | "DRIVER" | "CUSTOMER";

export interface AuthUser {
  id: string;
  name: string;
  email: string;
  phone?: string;
  role: Role;
}

interface AuthState {
  user: AuthUser | null;
  accessToken: string | null;
  refreshToken: string | null;
  isLoading: boolean;
  error: string | null;
  login: (email: string, password: string) => Promise<string>;
  logout: () => Promise<void>;
  clearError: () => void;
  fetchWithAuth: (url: string, options?: RequestInit) => Promise<Response>;
}

const API = process.env.NEXT_PUBLIC_API_URL || "http://localhost:3001/api/v1";

export const useAuthStore = create<AuthState>()(
  persist(
    (set, get) => ({
      user: null,
      accessToken: null,
      refreshToken: null,
      isLoading: false,
      error: null,

      login: async (email, password) => {
        set({ isLoading: true, error: null });
        try {
          const res = await fetch(`${API}/auth/login`, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ email, password }),
          });
          const data = await res.json();
          if (!res.ok) throw new Error(data.message || "Login failed");
          set({
            user: data.user,
            accessToken: data.accessToken,
            refreshToken: data.refreshToken,
            isLoading: false,
            error: null,
          });
          return data.redirectTo;
        } catch (err: any) {
          set({ isLoading: false, error: err.message });
          throw err;
        }
      },

      // ── Auto-refresh token on 401 ──────────────────────────────────
      fetchWithAuth: async (url, options = {}) => {
        const { accessToken, refreshToken } = get();

        // First attempt
        let res = await fetch(url, {
          ...options,
          headers: {
            "Content-Type": "application/json",
            ...options.headers,
            Authorization: `Bearer ${accessToken}`,
          },
        });

        // If 401 — try to refresh
        if (res.status === 401 && refreshToken) {
          try {
            const refreshRes = await fetch(`${API}/auth/refresh`, {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({ refreshToken }),
            });

            if (refreshRes.ok) {
              const tokens = await refreshRes.json();
              // Save new tokens
              set({
                accessToken: tokens.accessToken,
                refreshToken: tokens.refreshToken,
              });

              // Retry original request with new token
              res = await fetch(url, {
                ...options,
                headers: {
                  "Content-Type": "application/json",
                  ...options.headers,
                  Authorization: `Bearer ${tokens.accessToken}`,
                },
              });
            } else {
              // Refresh failed — log out
              set({ user: null, accessToken: null, refreshToken: null });
            }
          } catch {
            set({ user: null, accessToken: null, refreshToken: null });
          }
        }

        return res;
      },

      logout: async () => {
        const { refreshToken } = get();
        try {
          if (refreshToken) {
            await fetch(`${API}/auth/logout`, {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({ refreshToken }),
            });
          }
        } catch {}
        set({ user: null, accessToken: null, refreshToken: null, error: null });
      },

      clearError: () => set({ error: null }),
    }),
    {
      name: "rs-abimbola-auth",
      partialize: (state) => ({
        user: state.user,
        accessToken: state.accessToken,
        refreshToken: state.refreshToken,
      }),
    },
  ),
);
