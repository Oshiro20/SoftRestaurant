import { DetallePedido, EstadoDetalle } from '@prisma/client';

export type ComandaKdsItem = DetallePedido & {
  plato: { nombre: string; estacion: string; categoria: string };
  pedido: { id: number; mesa: { numero: number }; mozo: { nombre: string } | null; clienteNombre: string | null };
};

export interface ICocinaRepository {
  findComandasActivas(estacion?: string): Promise<ComandaKdsItem[]>;
  findById(detalleId: number): Promise<ComandaKdsItem | null>;
  updateEstadoPlato(detalleId: number, estado: EstadoDetalle, cocineroId?: number): Promise<DetallePedido>;
  entregarPlatosDeMesa(mesaId: number): Promise<number>;
  marcarPlatoAgotado(platoId: number, disponible: boolean): Promise<any>;
}
