const getApiBase = (): string => {
  if (import.meta.env.VITE_API_URL) {
    return import.meta.env.VITE_API_URL;
  }
  const hostname = window.location.hostname;
  return `http://${hostname}:3001/api`;
};

const API_BASE = getApiBase();

export interface ApiResponse<T = any> {
  status: 'success' | 'error';
  data?: T;
  message?: string;
}

/** Limpia sesión local sin recargar la página (useAuth lo detecta vía el estado) */
const clearLocalSession = () => {
  localStorage.removeItem('softrestaurant_token');
  localStorage.removeItem('softrestaurant_user');
  localStorage.removeItem('softrestaurant_active_tab');
  localStorage.removeItem('softrestaurant_caja_abierta');
};

export async function apiRequest<T = any>(
  endpoint: string,
  options: RequestInit = {}
): Promise<ApiResponse<T>> {
  const token = localStorage.getItem('softrestaurant_token');

  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    ...(options.headers as Record<string, string>)
  };

  if (token) {
    headers['Authorization'] = `Bearer ${token}`;
  }

  try {
    const response = await fetch(`${API_BASE}${endpoint}`, {
      ...options,
      headers
    });

    // Si el servidor responde 401 (token expirado/inválido) y la petición envió un token
    if (response.status === 401 && token) {
      // Verificar si el token guardado actualmente sigue siendo el mismo token que falló
      const currentToken = localStorage.getItem('softrestaurant_token');
      if (currentToken === token && !endpoint.includes('/auth/login')) {
        clearLocalSession();
      }
      return {
        status: 'error',
        message: 'Sesión expirada. Por favor, ingresa de nuevo.'
      };
    }

    const data = await response.json();

    if (!response.ok) {
      return {
        status: 'error',
        message: data.message || `Error del servidor (${response.status})`
      };
    }

    return data;
  } catch (error: any) {
    return {
      status: 'error',
      message: error.message || 'No se pudo conectar con el servidor'
    };
  }
}
