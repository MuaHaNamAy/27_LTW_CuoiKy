import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { apiRequest } from '../api/api.js';
import { useLocalStorage } from '../hooks/useLocalStorage.js';

const AuthContext = createContext(null);

export const AuthProvider = ({ children }) => {
  const [token, setToken] = useLocalStorage('token', null);
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(Boolean(token));
  const bootToken = useRef(token); // token có sẵn khi mở trang

  // Mở lại trang: nếu còn token thì hỏi server xem token còn hợp lệ không
  useEffect(() => {
    const restoreSession = async () => {
      if (!bootToken.current) {
        setLoading(false);
        return;
      }
      try {
        const data = await apiRequest('/api/auth/me', { token: bootToken.current });
        setUser(data.user);
      } catch {
        setToken(null);
      } finally {
        setLoading(false);
      }
    };
    restoreSession();
  }, [setToken]);

  const saveSession = useCallback(
    (data) => {
      setToken(data.token);
      setUser(data.user);
      return data.user;
    },
    [setToken]
  );

  const login = useCallback(
    async (credentials) =>
      saveSession(await apiRequest('/api/auth/login', { method: 'POST', body: credentials })),
    [saveSession]
  );

  const register = useCallback(
    async (info) => saveSession(await apiRequest('/api/auth/register', { method: 'POST', body: info })),
    [saveSession]
  );

  const logout = useCallback(() => {
    setToken(null);
    setUser(null);
  }, [setToken]);

  const value = useMemo(
    () => ({ user, token, loading, login, register, logout }),
    [user, token, loading, login, register, logout]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) throw new Error('useAuth phải được dùng bên trong <AuthProvider>');
  return context;
};