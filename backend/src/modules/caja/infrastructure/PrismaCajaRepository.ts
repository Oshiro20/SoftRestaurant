import { PrismaClient, CierreCaja, Pago, Pedido } from '@prisma/client';
import { EstadoPedido } from '../../../shared/domain/Enums';
import { ICajaRepository, RegistrarPagoDTO } from '../domain/ICajaRepository';

export class PrismaCajaRepository implements ICajaRepository {
  constructor(private readonly prisma: PrismaClient) {}

  public async findTurnoAbierto(usuarioId: number): Promise<CierreCaja | null> {
    return this.prisma.cierreCaja.findFirst({
      where: {
        usuarioId,
        montoCierre: null
      },
      orderBy: { fecha: 'desc' }
    });
  }

  public async abrirTurno(usuarioId: number, montoApertura: number): Promise<CierreCaja> {
    return this.prisma.cierreCaja.create({
      data: {
        usuarioId,
        montoApertura
      }
    });
  }

  public async cerrarTurno(cierreId: number, data: { montoCierre: number; diferencia: number }): Promise<CierreCaja> {
    return this.prisma.cierreCaja.update({
      where: { id: cierreId },
      data: {
        montoCierre: data.montoCierre,
        diferencia: data.diferencia
      }
    });
  }

  public async registrarPago(dto: RegistrarPagoDTO): Promise<Pago> {
    return this.prisma.pago.create({
      data: {
        pedidoId: dto.pedidoId,
        usuarioId: dto.usuarioId,
        metodo: dto.metodo,
        monto: dto.monto,
        vuelto: dto.vuelto
      }
    });
  }

  public async findPagosByTurno(fechaInicio: Date): Promise<Pago[]> {
    return this.prisma.pago.findMany({
      where: {
        fecha: { gte: fechaInicio }
      }
    });
  }

  public async findPedidosAbiertos(): Promise<Pedido[]> {
    return this.prisma.pedido.findMany({
      where: {
        estado: {
          in: [
            EstadoPedido.BORRADOR,
            EstadoPedido.CONFIRMADO,
            EstadoPedido.EN_PREPARACION,
            EstadoPedido.LISTO,
            EstadoPedido.ENTREGADO
          ] as any[]
        }
      },
      include: {
        mesa: true,
        detalles: {
          include: {
            plato: true
          }
        }
      },
      orderBy: {
        fechaApertura: 'asc'
      }
    });
  }
}
