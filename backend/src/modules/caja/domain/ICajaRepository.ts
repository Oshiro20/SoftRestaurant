import { CierreCaja, Pago, MetodoPago, Pedido } from '@prisma/client';

export interface RegistrarPagoDTO {
  pedidoId: number;
  usuarioId: number;
  metodo: MetodoPago;
  monto: number;
  vuelto: number;
}

export interface ICajaRepository {
  findTurnoAbierto(usuarioId: number): Promise<CierreCaja | null>;
  abrirTurno(usuarioId: number, montoApertura: number): Promise<CierreCaja>;
  cerrarTurno(cierreId: number, data: { montoCierre: number; diferencia: number }): Promise<CierreCaja>;
  registrarPago(dto: RegistrarPagoDTO): Promise<Pago>;
  findPagosByTurno(fechaInicio: Date): Promise<Pago[]>;
  findPedidosAbiertos(): Promise<Pedido[]>;
}
