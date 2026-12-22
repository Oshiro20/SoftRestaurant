import { apiRequest } from './apiClient';

export interface PlatoModel {
  id: number;
  nombre: string;
  precio: number;
  categoria: string;
  disponible: boolean;
  estacion: string;
}

export interface PedidoModel {
  id: number;
  mesaId: number;
  mozoId?: number;
  clienteNombre?: string;
  estado: string;
  detalles?: any[];
}

export const pedidosApi = {
  crearPedido: (mesaId: number, origen = 'MOZO', clienteNombre?: string, clienteTelefono?: string) => {
    const userStr = localStorage.getItem('softrestaurant_user');
    const user = userStr ? JSON.parse(userStr) : null;
    return apiRequest<PedidoModel>('/pedidos', {
      method: 'POST',
      body: JSON.stringify({ mesaId, origen, mozoId: user?.id, clienteNombre, clienteTelefono })
    });
  },

  agregarPlato: (pedidoId: number, platoId: number, cantidad: number, observaciones?: string) =>
    apiRequest('/pedidos/detalle', {
      method: 'POST',
      body: JSON.stringify({ pedidoId, platoId, cantidad, observaciones })
    }),

  anularDetalle: (detalleId: number, motivo?: string) =>
    apiRequest<{ message: string }>(`/pedidos/detalle/${detalleId}`, {
      method: 'DELETE',
      body: JSON.stringify({ motivo })
    }),

  confirmarPedido: (pedidoId: number) =>
    apiRequest<PedidoModel>(`/pedidos/${pedidoId}/confirmar`, {
      method: 'POST'
    }),

  moverMesa: (mesaOrigenId: number, mesaDestinoId: number) =>
    apiRequest<{ message: string }>('/pedidos/mover-mesa', {
      method: 'POST',
      body: JSON.stringify({ mesaOrigenId, mesaDestinoId })
    }),

  juntarMesas: (mesaPrincipalId: number, mesaSecundariaId: number) =>
    apiRequest<{ message: string }>('/pedidos/juntar-mesas', {
      method: 'POST',
      body: JSON.stringify({ mesaPrincipalId, mesaSecundariaId })
    }),

  getPedidoActivoPorMesa: (mesaId: number) =>
    apiRequest<PedidoModel>(`/pedidos/mesa/${mesaId}`)
};
