import { apiRequest } from './apiClient';

export interface ComandaKdsItem {
  id: number;
  pedidoId: number;
  platoId: number;
  cantidad: number;
  estado: 'EN_COLA' | 'PREPARANDO' | 'LISTO' | 'ENTREGADO';
  observaciones?: string;
  horaPedido: string;
  plato: { nombre: string; estacion: string; categoria: string };
  pedido: { id: number; mesa: { numero: number }; clienteNombre?: string };
  kdsTimer: { minutosTranscurridos: number; nivelAlerta: 'VERDE' | 'AMARILLO' | 'ROJO'; esCritico: boolean };
}

export const cocinaApi = {
  getComandasKds: (estacion?: string) =>
    apiRequest<ComandaKdsItem[]>(`/cocina/kds${estacion ? `?estacion=${estacion}` : ''}`),

  cambiarEstadoPlato: (detalleId: number, estado: string) =>
    apiRequest(`/cocina/detalle/${detalleId}/estado`, {
      method: 'PATCH',
      body: JSON.stringify({ estado })
    }),

  entregarPlatosDeMesa: (mesaId: number) =>
    apiRequest('/cocina/entregar-platos', {
      method: 'POST',
      body: JSON.stringify({ mesaId })
    }),

  marcarPlatoAgotado: (platoId: number, disponible: boolean) =>
    apiRequest('/cocina/plato-agotado', {
      method: 'POST',
      body: JSON.stringify({ platoId, disponible })
    }),

  marchaComanda: (pedidoId: number, mesaNumero?: number | string) =>
    apiRequest('/cocina/marcha-comanda', {
      method: 'POST',
      body: JSON.stringify({ pedidoId, mesaNumero })
    }),

  solicitarPrioridad: (pedidoId: number, mesaNumero?: number | string) =>
    apiRequest('/cocina/prioridad', {
      method: 'POST',
      body: JSON.stringify({ pedidoId, mesaNumero })
    })
};
