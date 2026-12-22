import { apiRequest } from './apiClient';

export interface UserSession {
  id: number;
  nombre: string;
  email: string;
  rol: 'ADMIN' | 'MOZO' | 'COCINERO' | 'CAJERO';
}

export interface AuthLoginResponse {
  token: string;
  usuario: UserSession;
}

export const authApi = {
  loginWithEmail: (email: string, password: string) =>
    apiRequest<AuthLoginResponse>('/auth/login', {
      method: 'POST',
      body: JSON.stringify({ email, password })
    }),

  loginWithPin: (pin: string) =>
    apiRequest<AuthLoginResponse>('/auth/login-pin', {
      method: 'POST',
      body: JSON.stringify({ pin })
    }),

  getMe: () =>
    apiRequest<UserSession>('/auth/me')
};
