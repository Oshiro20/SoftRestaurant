import { PrismaClient, Pedido, DetallePedido, EstadoPedido } from '@prisma/client';
import { IPedidoRepository, CrearPedidoDTO, AgregarDetalleDTO, PedidoConDetalles } from '../domain/IPedidoRepository';

export class PrismaPedidoRepository implements IPedidoRepository {
  constructor(private readonly prisma: PrismaClient) {}

  public async create(data: CrearPedidoDTO): Promise<Pedido> {
    return this.prisma.pedido.create({
      data: {
        mesaId: data.mesaId,
        mozoId: data.mozoId,
        clienteNombre: data.clienteNombre,
        clienteTelefono: data.clienteTelefono,
        origen: data.origen,
        estado: EstadoPedido.BORRADOR
      }
    });
  }

  public async findById(id: number): Promise<PedidoConDetalles | null> {
    return this.prisma.pedido.findUnique({
      where: { id },
      include: {
        mesa: { select: { numero: true } },
        detalles: {
          include: {
            plato: {
              select: { nombre: true, precio: true, estacion: true }
            }
          }
        }
      }
    }) as Promise<PedidoConDetalles | null>;
  }

  public async findPedidoActivoByMesa(mesaId: number): Promise<Pedido | null> {
    return this.prisma.pedido.findFirst({
      where: {
        mesaId,
        estado: {
          in: [EstadoPedido.BORRADOR, EstadoPedido.CONFIRMADO, EstadoPedido.EN_PREPARACION, EstadoPedido.LISTO]
        }
      }
    });
  }

  public async addDetalle(data: AgregarDetalleDTO): Promise<DetallePedido> {
    return this.prisma.detallePedido.create({
      data: {
        pedidoId: data.pedidoId,
        platoId: data.platoId,
        cantidad: data.cantidad,
        observaciones: data.observaciones
      }
    });
  }

  public async updateEstado(id: number, estado: EstadoPedido): Promise<Pedido> {
    const dataToUpdate: any = { estado };
    if (estado === EstadoPedido.CERRADO) {
      dataToUpdate.fechaCierre = new Date();
    }

    const pedidoActualizado = await this.prisma.pedido.update({
      where: { id },
      data: dataToUpdate
    });

    // Actualizar automáticamente el estado de la mesa física asociada
    if (pedidoActualizado.mesaId) {
      if (estado === EstadoPedido.CONFIRMADO || estado === EstadoPedido.EN_PREPARACION) {
        await this.prisma.mesa.update({
          where: { id: pedidoActualizado.mesaId },
          data: { estado: 'OCUPADA' as any }
        });
      } else if (estado === EstadoPedido.CERRADO) {
        await this.prisma.mesa.update({
          where: { id: pedidoActualizado.mesaId },
          data: { estado: 'LIBRE' as any }
        });
      }
    }

    return pedidoActualizado;
  }

  public async descontarStockPorPedido(pedidoId: number): Promise<void> {
    const pedido = await this.findById(pedidoId);
    if (!pedido) return;

    await this.prisma.$transaction(async (tx) => {
      for (const detalle of pedido.detalles) {
        const recetas = await tx.receta.findMany({
          where: { platoId: detalle.platoId }
        });

        for (const receta of recetas) {
          const cantidadADescontar = Number(receta.cantidad) * Number(receta.factorConversion) * detalle.cantidad;
          await tx.ingrediente.update({
            where: { id: receta.ingredienteId },
            data: {
              stockActual: {
                decrement: cantidadADescontar
              }
            }
          });
        }
      }
    });
  }

  public async moverMesa(pedidoId: number, mesaDestinoId: number): Promise<void> {
    const pedido = await this.findById(pedidoId);
    if (!pedido) return;

    const mesaOrigenId = pedido.mesaId;

    await this.prisma.$transaction([
      this.prisma.pedido.update({
        where: { id: pedidoId },
        data: { mesaId: mesaDestinoId }
      }),
      this.prisma.mesa.update({
        where: { id: mesaOrigenId },
        data: { estado: 'LIBRE' as any }
      }),
      this.prisma.mesa.update({
        where: { id: mesaDestinoId },
        data: { estado: 'OCUPADA' as any }
      })
    ]);
  }

  public async juntarMesas(mesaPrincipalId: number, mesaSecundariaId: number): Promise<void> {
    await this.prisma.mesa.update({
      where: { id: mesaSecundariaId },
      data: { estado: 'OCUPADA' as any }
    });
  }

  public async anularDetalle(detalleId: number, motivo?: string): Promise<void> {
    await this.prisma.detallePedido.update({
      where: { id: detalleId },
      data: {
        estado: 'CANCELADO' as any,
        motivoCancelacion: motivo || 'Anulado por mozo'
      }
    });
  }
}
