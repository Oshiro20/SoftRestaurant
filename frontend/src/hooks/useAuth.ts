import { useState, useEffect, useCallback } from 'react';
import { authApi, UserSession } from '../api/authApi';

// Constantes de claves de storage — centralizadas para evitar typos
const STORAGE_TOKEN_KEY = 'softrestaurant_token';
const STORAGE_USER_KEY = 'softrestaurant_user';
const STORAGE_ACTIVE_TAB_KEY = 'softrestaurant_active_tab';

type AuthStatus = 'loading' | 'authenticated' | 'unauthenticated';

export function useAuth() {
  const [user, setUser] = useState<UserSession | null>(null);
  const [authStatus, setAuthStatus] = useState<AuthStatus>('loading');
  const [error, setError] = useState<string | null>(null);

  // Al montar: verificar token contra el servidor para garantizar sesión válida
  useEffect(() => {
    const validateSession = async () => {
      const token = localStorage.getItem(STORAGE_TOKEN_KEY);

      if (!token) {
        setAuthStatus('unauthenticated');
        return;
      }

      // Verificar el token con el backend (/auth/me) — no solo confiar en localStorage
      const res = await authApi.getMe();

      if (res.status === 'success' && res.data) {
        // Token válido: restaurar la sesión con datos frescos del servidor
        setUser(res.data);
        // Sincronizar localStorage con los datos actuales del servidor
        localStorage.setItem(STORAGE_USER_KEY, JSON.stringify(res.data));
        setAuthStatus('authenticated');
      } else {
        // Token inválido o expirado: limpiar todo y forzar login
        clearSession();
        setAuthStatus('unauthenticated');
      }
    };

    validateSession();
  }, []);

  const clearSession = () => {
    localStorage.removeItem(STORAGE_TOKEN_KEY);
    localStorage.removeItem(STORAGE_USER_KEY);
  };

  const persistSession = (token: string, usuario: UserSession) => {
    localStorage.setItem(STORAGE_TOKEN_KEY, token);
    localStorage.setItem(STORAGE_USER_KEY, JSON.stringify(usuario));
    setUser(usuario);
    setAuthStatus('authenticated');
  };

  const loginWithPin = useCallback(async (pin: string): Promise<boolean> => {
    setError(null);
    const res = await authApi.loginWithPin(pin);

    if (res.status === 'success' && res.data) {
      persistSession(res.data.token, res.data.usuario);
      return true;
    } else {
      setError(res.message || 'PIN incorrecto o usuario inactivo');
      return false;
    }
  }, []);

  const loginWithEmail = useCallback(async (email: string, pass: string): Promise<boolean> => {
    setError(null);
    const res = await authApi.loginWithEmail(email, pass);

    if (res.status === 'success' && res.data) {
      persistSession(res.data.token, res.data.usuario);
      return true;
    } else {
      setError(res.message || 'Credenciales incorrectas');
      return false;
    }
  }, []);

  const logout = useCallback(() => {
    clearSession();
    // Limpiar también el módulo activo al cerrar sesión
    localStorage.removeItem(STORAGE_ACTIVE_TAB_KEY);
    localStorage.removeItem('softrestaurant_caja_abierta');
    setUser(null);
    setError(null);
    setAuthStatus('unauthenticated');
  }, []);

  return {
    user,
    authStatus,
    isLoading: authStatus === 'loading',
    isAuthenticated: authStatus === 'authenticated',
    error,
    loginWithPin,
    loginWithEmail,
    logout
  };
}
