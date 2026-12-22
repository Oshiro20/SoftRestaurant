import { apiRequest } from './apiClient';

export interface IngredienteModel {
  id: number;
  nombre: string;
  unidadMedida: string;
  stockActual: number;
  stockMinimo: number;
  alerta?: {
    alerta: boolean;
    nivel: 'OK' | 'BAJO' | 'CRITICO';
    mensaje: string;
  };
}

export const inventarioApi = {
  getInventarioActual: async (): Promise<IngredienteModel[]> => {
    const res = await apiRequest<IngredienteModel[]>('/inventario');
    return res.data || [];
  },
  registrarMerma: async (ingredienteId: number, cantidad: number, motivo: string) => {
    const res = await apiRequest('/inventario/merma', {
      method: 'POST',
      body: JSON.stringify({ ingredienteId, cantidad, motivo })
    });
    if (res.status === 'error') {
      throw new Error(res.message || 'Error al registrar merma');
    }
    return res;
  },
  registrarCompra: async (ingredienteId: number, cantidad: number, motivo?: string) => {
    const res = await apiRequest('/inventario/compras', {
      method: 'POST',
      body: JSON.stringify({ ingredienteId, cantidad, motivo })
    });
    if (res.status === 'error') {
      throw new Error(res.message || 'Error al registrar compra');
    }
    return res;
  },
  getMovimientosKardex: async (): Promise<any[]> => {
    const res = await apiRequest<any[]>('/inventario/movimientos');
    return res.data || [];
  }
};
