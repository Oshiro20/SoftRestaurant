import { apiRequest } from './apiClient';

export interface MesaModel {
  id: number;
  numero: number;
  capacidad: number;
  estado: 'LIBRE' | 'PRE_OCUPADA' | 'OCUPADA' | 'PENDIENTE_PAGO' | 'MANTENIMIENTO';
}

export const mesasApi = {
  getMesas: () => apiRequest<MesaModel[]>('/mesas'),

  updateEstado: (id: number, estado: string) =>
    apiRequest<MesaModel>(`/mesas/${id}/estado`, {
      method: 'PATCH',
      body: JSON.stringify({ estado })
    }),

  escanearQr: (numero: number) =>
    apiRequest<{ mesa: MesaModel; requiereNuevoPedido: boolean }>(`/mesas/qr/${numero}`)
};
