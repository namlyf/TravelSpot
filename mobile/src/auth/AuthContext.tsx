import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import * as SecureStore from 'expo-secure-store';
import { api, ApiError, setAuthToken, setUnauthorizedHandler } from '../api/client';
import type { User } from '../api/types';

const TOKEN_KEY = 'token';
type AuthResult = { user: User; token: string };

type AuthContextValue = {
  user: User | null;
  loading: boolean; // true while checking the saved token at app start
  login: (email: string, password: string) => Promise<void>;
  register: (name: string, email: string, password: string) => Promise<void>;
  logout: () => Promise<void>;
};

const AuthContext = createContext<AuthContextValue | null>(null);

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider');
  return ctx;
}

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);

  // Forget the session (memory + secure storage)
  const clearSession = useCallback(async () => {
    setAuthToken(null);
    setUser(null);
    await SecureStore.deleteItemAsync(TOKEN_KEY);
  }, []);

  // App start: if a token was saved, ask the server who it belongs to
  useEffect(() => {
    setUnauthorizedHandler(() => {
      void clearSession();
    });
    (async () => {
      try {
        const saved = await SecureStore.getItemAsync(TOKEN_KEY);
        if (saved) {
          setAuthToken(saved);
          const data = await api<{ user: User }>('GET', '/auth/me');
          if (data.user.role === 'admin') await clearSession();
          else setUser(data.user);
        }
      } catch (e) {
        // Drop the token only if the server rejected it. On a network error keep it.
        if (e instanceof ApiError && e.status === 401) await clearSession();
      } finally {
        setLoading(false);
      }
    })();
  }, [clearSession]);

  const finishAuth = async ({ user: u, token }: AuthResult) => {
    // Admins use the website, not the app (frontend-guide, "Khác web ở đâu" #5)
    if (u.role === 'admin') {
      throw new ApiError('Tài khoản quản trị dùng trang web', 403);
    }
    await SecureStore.setItemAsync(TOKEN_KEY, token);
    setAuthToken(token);
    setUser(u);
  };

  const login = async (email: string, password: string) => {
    await finishAuth(await api<AuthResult>('POST', '/auth/login', { email, password }));
  };

  const register = async (name: string, email: string, password: string) => {
    await finishAuth(await api<AuthResult>('POST', '/auth/register', { name, email, password }));
  };

  const logout = async () => {
    try {
      await api('POST', '/auth/logout');
    } catch {
      // Even if the call fails we still log out locally
    }
    await clearSession();
  };

  return (
    <AuthContext.Provider value={{ user, loading, login, register, logout }}>
      {children}
    </AuthContext.Provider>
  );
}
