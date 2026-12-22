import { PrismaClient, DetallePedido, EstadoDetalle } from '@prisma/client';
import { ICocinaRepository, ComandaKdsItem } from '../domain/ICocinaRepository';

export class PrismaCocinaRepository implements ICocinaRepository {
  constructor(private readonly prisma: PrismaClient) {}

  public async findComandasActivas(estacion?: string): Promise<ComandaKdsItem[]> {
    const whereCondition: any = {
      estado: {
        in: [EstadoDetalle.EN_COLA, EstadoDetalle.PREPARANDO]
      }
    };

    if (estacion) {
      whereCondition.plato = { estacion };
    }

    return this.prisma.detallePedido.findMany({
      where: whereCondition,
      orderBy: { horaPedido: 'asc' }, // FIFO: Primeros en llegar primero en salir
      include: {
        plato: { select: { nombre: true, estacion: true, categoria: true } },
        pedido: {
          select: {
            id: true,
            clienteNombre: true,
            mesa: { select: { numero: true } },
            mozo: { select: { nombre: true } }
          }
        }
      }
    }) as Promise<ComandaKdsItem[]>;
  }

  public async findById(detalleId: number): Promise<ComandaKdsItem | null> {
    return this.prisma.detallePedido.findUnique({
      where: { id: detalleId },
      include: {
        plato: { select: { nombre: true, estacion: true, categoria: true } },
        pedido: {
          select: {
            id: true,
            mozoId: true,
            clienteNombre: true,
            mesa: { select: { numero: true } },
            mozo: { select: { nombre: true } }
          }
        }
      }
    }) as Promise<ComandaKdsItem | null>;
  }

  public async updateEstadoPlato(
    detalleId: number,
    estado: EstadoDetalle,
    cocineroId?: number
  ): Promise<DetallePedido> {
    const dataToUpdate: any = { estado };
    if (cocineroId) {
      dataToUpdate.cocineroId = cocineroId;
    }
    if (estado === EstadoDetalle.LISTO) {
      dataToUpdate.horaListo = new Date();
    }

    return this.prisma.detallePedido.update({
      where: { id: detalleId },
      data: dataToUpdate
    });
  }

  public async entregarPlatosDeMesa(mesaId: number): Promise<number> {
    const pedidoActivo = await this.prisma.pedido.findFirst({
      where: {
        mesaId,
        estado: { in: ['CONFIRMADO', 'EN_PREPARACION', 'LISTO'] as any }
      }
    });

    if (!pedidoActivo) return 0;

    const res = await this.prisma.detallePedido.updateMany({
      where: {
        pedidoId: pedidoActivo.id,
        estado: EstadoDetalle.LISTO
      },
      data: {
        estado: EstadoDetalle.ENTREGADO
      }
    });

    return res.count;
  }

  public async marcarPlatoAgotado(platoId: number, disponible: boolean): Promise<any> {
    return this.prisma.plato.update({
      where: { id: platoId },
      data: { disponible }
    });
  }
}
