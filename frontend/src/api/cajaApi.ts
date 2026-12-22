import { apiRequest } from './apiClient';

export interface CierreCajaModel {
  id: number;
  usuarioId: number;
  montoApertura: number;
  montoCierre?: number;
  diferencia?: number;
}

export const cajaApi = {
  abrirTurno: (montoApertura: number) =>
    apiRequest<CierreCajaModel>('/caja/apertura', {
      method: 'POST',
      body: JSON.stringify({ montoApertura })
    }),

  procesarPago: (pedidoId: number, metodo: string, montoEntregado: number) =>
    apiRequest<{ pago: any; vuelto: number }>('/caja/pago', {
      method: 'POST',
      body: JSON.stringify({ pedidoId, metodo, montoEntregado })
    }),

  cerrarTurno: (montoCierreDeclarado: number) =>
    apiRequest<{ cierre: CierreCajaModel; arqueo: any }>('/caja/cierre', {
      method: 'POST',
      body: JSON.stringify({ montoCierreDeclarado })
    }),

  getPedidosActivos: () =>
    apiRequest<any[]>('/caja/pedidos-activos'),

  getTurnoActivo: () =>
    apiRequest<CierreCajaModel | null>('/caja/turno-activo')
};
