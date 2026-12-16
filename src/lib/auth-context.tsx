'use client';

import { createContext, useContext, useState, useEffect, ReactNode, useCallback } from 'react';
import { api } from '@/lib/api';

export interface User {
  id: number;
  username: string;
  email: string;
  first_name: string;
  last_name: string;
  phone?: string;
  country?: string;
  role: string;
  is_active: boolean;
  created_at: string;
  updated_at?: string;
}

interface AuthContextType {
  user: User | null;
  token: string | null;
  loading: boolean;
  login: (email: string, password: string) => Promise<User>;
  register: (data: { username: string; email: string; password: string; first_name?: string; last_name?: string }) => Promise<User>;
  logout: () => void;
  updateUser: (user: User) => void;
  isAuthenticated: boolean;
  isAdmin: boolean;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [token, setToken] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  const login = useCallback(async (email: string, password: string): Promise<User> => {
    // Trim accidental copy/paste whitespace. The stored password itself has no
    // meaningful leading/trailing spaces, and a single trailing space otherwise
    // produces a confusing 401.
    const response = await api.post<{ user: User; token: string }>('/auth/login', {
      email: email.trim(),
      password: password.trim(),
    });
    if (response.success) {
      const { user, token } = response.data;
      setToken(token);
      setUser(user);
      localStorage.setItem('ticu-auth-token', token);
      localStorage.setItem('ticu-auth-user', JSON.stringify(user));
      return user;
    } else {
      throw new Error(response.error || 'Login failed');
    }
  }, []);

  const register = useCallback(async (data: { username: string; email: string; password: string; first_name?: string; last_name?: string }): Promise<User> => {
    const response = await api.post<{ user: User; token: string }>('/auth/register', data);
    if (response.success) {
      const { user, token } = response.data;
      setToken(token);
      setUser(user);
      localStorage.setItem('ticu-auth-token', token);
      localStorage.setItem('ticu-auth-user', JSON.stringify(user));
      return user;
    } else {
      throw new Error(response.error || 'Registration failed');
    }
  }, []);

  const logout = useCallback(() => {
    setUser(null);
    setToken(null);
    localStorage.removeItem('ticu-auth-token');
    localStorage.removeItem('ticu-auth-user');
  }, []);

  const updateUser = useCallback((next: User) => {
    setUser(next);
    localStorage.setItem('ticu-auth-user', JSON.stringify(next));
  }, []);

  // Load token and user from localStorage on mount
  useEffect(() => {
    const savedToken = localStorage.getItem('ticu-auth-token');
    const savedUser = localStorage.getItem('ticu-auth-user');

    if (savedToken) {
      setToken(savedToken);
    }
    if (savedUser) {
      try {
        setUser(JSON.parse(savedUser));
      } catch {
        localStorage.removeItem('ticu-auth-user');
      }
    }
    setLoading(false);
  }, []);

  // Fetch user profile when token changes. Only clear the session when the
  // token is actually rejected (401/403) — a transient network/server error
  // must not log an otherwise-valid user out.
  useEffect(() => {
    if (!token) return;
    api.get<User>('/auth/me').then((response) => {
      if (response.success) {
        setUser(response.data);
        localStorage.setItem('ticu-auth-user', JSON.stringify(response.data));
      }
    }).catch((err: any) => {
      const status = err?.status;
      if (status === 401 || status === 403) {
        logout();
      } else {
        console.warn('Keeping local session; /auth/me failed with', status ?? err?.message);
      }
    });
  }, [token, logout]);

  return (
    <AuthContext.Provider value={{
      user,
      token,
      loading,
      login,
      register,
      logout,
      updateUser,
      isAuthenticated: !!token && !!user,
      isAdmin: user?.role === 'admin',
    }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
}