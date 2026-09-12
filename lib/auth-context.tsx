'use client';

import React, { createContext, useContext, useState, useEffect } from 'react';
import { supabase } from './supabase';

export interface User {
  id: string;
  email: string;
  role: 'student' | 'mentor' | 'admin';
}

interface AuthContextType {
  user: User | null;
  loading: boolean;
  login: (email: string, role: 'student' | 'mentor' | 'admin', password?: string) => Promise<boolean>;
  logout: () => void;
}

const AuthContext = createContext<AuthContextType>({
  user: null,
  loading: true,
  login: async () => true,
  logout: () => {},
});

export const AuthProvider = ({ children }: { children: React.ReactNode }) => {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    // Restore session from localStorage
    try {
      const savedUser = localStorage.getItem('gst_user_session');
      if (savedUser) {
        setUser(JSON.parse(savedUser));
      }
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  }, []);

  const login = async (email: string, role: 'student' | 'mentor' | 'admin', password?: string) => {
    setLoading(true);
    let authenticatedUser: User = {
      id: `user-${Date.now()}`,
      email: email || 'ca.admin@gst20.com',
      role: role || 'admin',
    };

    // Try Supabase auth if password is provided
    if (email && password) {
      try {
        const { data, error } = await supabase.auth.signInWithPassword({ email, password });
        if (!error && data.user) {
          authenticatedUser = {
            id: data.user.id,
            email: data.user.email || email,
            role,
          };
        }
      } catch (err) {
        console.warn('Supabase auth notice (using demo session mode):', err);
      }
    }

    setUser(authenticatedUser);
    try {
      localStorage.setItem('gst_user_session', JSON.stringify(authenticatedUser));
    } catch (e) {
      console.error(e);
    }
    setLoading(false);
    return true;
  };

  const logout = () => {
    setUser(null);
    try {
      localStorage.removeItem('gst_user_session');
      supabase.auth.signOut().catch(() => {});
    } catch (e) {
      console.error(e);
    }
  };

  return (
    <AuthContext.Provider value={{ user, loading, login, logout }}>
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => useContext(AuthContext);
