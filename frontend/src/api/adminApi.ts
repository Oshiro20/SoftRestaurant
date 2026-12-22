import { apiRequest } from './apiClient';

export interface AdminKpis {
  ventasHoy: number;
  comandasHoyCount: number;
  totalMesas: number;
  mesasOcupadas: number;
  tasaOcupacion: number;
  ingredientesCriticosCount: number;
  ingredientesCriticos: Array<{
    id: number;
    nombre: string;
    stockActual: number;
    stockMinimo: number;
    unidadMedida: string;
  }>;
}

export interface AdminPlato {
  id: number;
  nombre: string;
  precio: number;
  categoria: 'ENTRADAS' | 'FONDOS' | 'BEBIDAS' | 'POSTRES' | 'OTROS';
  disponible: boolean;
  estacion: string;
  recetas?: Array<{
    id: number;
    ingredienteId: number;
    cantidad: number;
    unidadMedida: string;
    ingrediente: {
      nombre: string;
      unidadMedida: string;
    };
  }>;
}

export interface AdminUsuario {
  id: number;
  nombre: string;
  email: string;
  pinCode?: string | null;
  rol: 'ADMIN' | 'MOZO' | 'COCINERO' | 'CAJERO';
  activo: boolean;
  createdAt?: string;
}

export interface RecetaItemPayload {
  ingredienteId: number;
  cantidad: number;
  unidadMedida: string;
}

export interface AdminReporteData {
  rango: { inicio: string; fin: string };
  totalVentas: number;
  totalPagosCount: number;
  ticketPromedio: number;
  rankingPlatos: Array<{
    id: number;
    nombre: string;
    cantidad: number;
    totalRecaudado: number;
  }>;
  ventasPorMozo: Array<{
    mozoId: number;
    nombre: string;
    totalVendido: number;
    comandasCount: number;
  }>;
}

export const adminApi = {
  getKpis: () => apiRequest<AdminKpis>('/admin/kpis'),

  getReportes: (fechaInicio?: string, fechaFin?: string) => {
    const params = new URLSearchParams();
    if (fechaInicio) params.append('fechaInicio', fechaInicio);
    if (fechaFin) params.append('fechaFin', fechaFin);
    const query = params.toString() ? `?${params.toString()}` : '';
    return apiRequest<AdminReporteData>(`/admin/reportes${query}`);
  },

  getPlatos: () => apiRequest<AdminPlato[]>('/admin/platos'),

  createPlato: (data: Partial<AdminPlato>) =>
    apiRequest<AdminPlato>('/admin/platos', {
      method: 'POST',
      body: JSON.stringify(data)
    }),

  updatePlato: (id: number, data: Partial<AdminPlato>) =>
    apiRequest<AdminPlato>(`/admin/platos/${id}`, {
      method: 'PUT',
      body: JSON.stringify(data)
    }),

  deletePlato: (id: number) =>
    apiRequest<{ message: string }>(`/admin/platos/${id}`, {
      method: 'DELETE'
    }),

  guardarReceta: (platoId: number, items: RecetaItemPayload[]) =>
    apiRequest<any>(`/admin/platos/${platoId}/receta`, {
      method: 'POST',
      body: JSON.stringify({ items })
    }),

  getUsuarios: () => apiRequest<AdminUsuario[]>('/admin/usuarios'),

  createUsuario: (data: Partial<AdminUsuario> & { password?: string }) =>
    apiRequest<AdminUsuario>('/admin/usuarios', {
      method: 'POST',
      body: JSON.stringify(data)
    }),

  updateUsuario: (id: number, data: Partial<AdminUsuario> & { password?: string }) =>
    apiRequest<AdminUsuario>(`/admin/usuarios/${id}`, {
      method: 'PUT',
      body: JSON.stringify(data)
    }),

  crearMesa: (numero: number, capacidad: number) =>
    apiRequest<any>('/admin/mesas', {
      method: 'POST',
      body: JSON.stringify({ numero, capacidad })
    }),

  updateMesa: (id: number, data: { capacidad?: number; estado?: string }) =>
    apiRequest<any>(`/admin/mesas/${id}`, {
      method: 'PUT',
      body: JSON.stringify(data)
    }),

  deleteMesa: (id: number) =>
    apiRequest<{ message: string }>(`/admin/mesas/${id}`, {
      method: 'DELETE'
    }),

  getReporteMozos: (fechaInicio?: string, fechaFin?: string) => {
    const params = new URLSearchParams();
    if (fechaInicio) params.append('fechaInicio', fechaInicio);
    if (fechaFin) params.append('fechaFin', fechaFin);
    const query = params.toString() ? `?${params.toString()}` : '';
    return apiRequest<any[]>(`/admin/reportes/mozos${query}`);
  },

  liberarTodasLasMesas: () =>
    apiRequest<{ message: string }>('/admin/mesas/liberar-todas', {
      method: 'POST'
    }),

  resetDemoData: () =>
    apiRequest<{ message: string }>('/admin/reset-demo', {
      method: 'POST'
    })
};
