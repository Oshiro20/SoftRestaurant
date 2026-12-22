import { Pedido, DetallePedido, EstadoPedido, OrigenPedido } from '@prisma/client';

export type PedidoConDetalles = Pedido & {
  detalles: (DetallePedido & { plato: { nombre: string; precio: any; estacion: string } })[];
  mesa: { numero: number };
};

export interface CrearPedidoDTO {
  mesaId: number;
  mozoId?: number;
  clienteNombre?: string;
  clienteTelefono?: string;
  origen?: OrigenPedido;
}

export interface AgregarDetalleDTO {
  pedidoId: number;
  platoId: number;
  cantidad: number;
  observaciones?: string;
}

export interface IPedidoRepository {
  create(data: CrearPedidoDTO): Promise<Pedido>;
  findById(id: number): Promise<PedidoConDetalles | null>;
  findPedidoActivoByMesa(mesaId: number): Promise<Pedido | null>;
  addDetalle(data: AgregarDetalleDTO): Promise<DetallePedido>;
  updateEstado(id: number, estado: EstadoPedido): Promise<Pedido>;
  descontarStockPorPedido(pedidoId: number): Promise<void>;
  moverMesa(pedidoId: number, mesaDestinoId: number): Promise<void>;
  juntarMesas(mesaPrincipalId: number, mesaSecundariaId: number): Promise<void>;
  anularDetalle(detalleId: number, motivo?: string): Promise<void>;
}
