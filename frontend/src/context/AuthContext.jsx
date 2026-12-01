import React, { createContext, useContext, useState, useEffect } from 'react';
import authService from '../services/authService';

const AuthContext = createContext();

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(() => {
    const saved = localStorage.getItem('connectmeet_user');
    if (saved) {
      try {
        return JSON.parse(saved);
      } catch (e) {
        return null;
      }
    }
    return null;
  });

  const [token, setToken] = useState(() => localStorage.getItem('connectmeet_token') || null);
  const [loading, setLoading] = useState(true);

  // Verify stored token on initial load
  useEffect(() => {
    async function verifyAuth() {
      const storedToken = localStorage.getItem('connectmeet_token');
      if (storedToken) {
        try {
          const res = await authService.getProfile();
          if (res.user) {
            setUser(res.user);
            localStorage.setItem('connectmeet_user', JSON.stringify(res.user));
          }
        } catch (err) {
          console.warn('Stored token is invalid or server was restarted:', err.message);
          // Don't wipe demo session if working offline
          const savedUser = localStorage.getItem('connectmeet_user');
          if (!savedUser) {
            localStorage.removeItem('connectmeet_token');
            setUser(null);
            setToken(null);
          }
        }
      }
      setLoading(false);
    }

    verifyAuth();
  }, []);

  const login = async (email, password) => {
    setLoading(true);
    try {
      const data = await authService.login({ email, password });
      setUser(data.user);
      setToken(data.token);
      localStorage.setItem('connectmeet_token', data.token);
      localStorage.setItem('connectmeet_user', JSON.stringify(data.user));
      return data;
    } finally {
      setLoading(false);
    }
  };

  const register = async (name, email, password) => {
    setLoading(true);
    try {
      const data = await authService.register({ name, email, password });
      setUser(data.user);
      setToken(data.token);
      localStorage.setItem('connectmeet_token', data.token);
      localStorage.setItem('connectmeet_user', JSON.stringify(data.user));
      return data;
    } finally {
      setLoading(false);
    }
  };

  const logout = () => {
    setUser(null);
    setToken(null);
    localStorage.removeItem('connectmeet_user');
    localStorage.removeItem('connectmeet_token');
  };

  const updateProfile = async (updatedFields) => {
    try {
      const res = await authService.updateProfile(updatedFields);
      if (res.user) {
        setUser(res.user);
        localStorage.setItem('connectmeet_user', JSON.stringify(res.user));
      }
      return res;
    } catch (err) {
      // Optimistic local update fallback
      setUser((prev) => {
        const next = { ...prev, ...updatedFields };
        localStorage.setItem('connectmeet_user', JSON.stringify(next));
        return next;
      });
      throw err;
    }
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        token,
        isAuthenticated: !!user,
        loading,
        login,
        register,
        logout,
        updateProfile,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => useContext(AuthContext);
