import { Pedido, DetallePedido, EstadoPedido, OrigenPedido } from '@prisma/client';
import { IPedidoRepository, CrearPedidoDTO, AgregarDetalleDTO, PedidoConDetalles } from '../domain/IPedidoRepository';
import { PedidoStateTransition } from '../domain/PedidoStateTransition';
import { AppError } from '../../../shared/errors/AppError';

export interface IPlatoDisponibilidadChecker {
  esDisponible(platoId: number): Promise<boolean>;
}

export interface IEventEmitter {
  emit(event: string, data: any): void;
}

export class PedidoService {
  constructor(
    private readonly pedidoRepository: IPedidoRepository,
    private readonly platoChecker: IPlatoDisponibilidadChecker,
    private readonly eventEmitter?: IEventEmitter
  ) {}

  public async crearPedido(dto: CrearPedidoDTO): Promise<Pedido> {
    const pedidoExistente = await this.pedidoRepository.findPedidoActivoByMesa(dto.mesaId);
    if (pedidoExistente) {
      return pedidoExistente;
    }

    return this.pedidoRepository.create({
      ...dto,
      origen: dto.origen || OrigenPedido.MOZO
    });
  }

  public async agregarPlato(dto: AgregarDetalleDTO): Promise<DetallePedido> {
    const estaDisponible = await this.platoChecker.esDisponible(dto.platoId);
    if (!estaDisponible) {
      throw new AppError('El plato seleccionado no se encuentra disponible', 400);
    }

    const pedido = await this.pedidoRepository.findById(dto.pedidoId);
    if (!pedido) {
      throw new AppError('Pedido no encontrado', 404);
    }

    if (pedido.estado === EstadoPedido.CERRADO || pedido.estado === EstadoPedido.CANCELADO) {
      throw new AppError('No se pueden agregar platos a un pedido que ya fue cerrado o cancelado', 400);
    }

    return this.pedidoRepository.addDetalle(dto);
  }

  public async confirmarPedido(pedidoId: number): Promise<PedidoConDetalles> {
    const pedido = await this.pedidoRepository.findById(pedidoId);
    if (!pedido) {
      throw new AppError('Pedido no encontrado', 404);
    }

    if (!pedido.detalles || pedido.detalles.length === 0) {
      throw new AppError('No se puede confirmar un pedido sin platos agregados', 400);
    }

    PedidoStateTransition.assertTransitionAllowed(pedido.estado, EstadoPedido.CONFIRMADO);

    // Descontar stock segun la receta (RN02)
    await this.pedidoRepository.descontarStockPorPedido(pedidoId);

    // Actualizar estado del pedido a CONFIRMADO
    await this.pedidoRepository.updateEstado(pedidoId, EstadoPedido.CONFIRMADO);

    const pedidoActualizado = await this.pedidoRepository.findById(pedidoId);
    if (!pedidoActualizado) {
      throw new AppError('Error al recuperar pedido actualizado', 500);
    }

    // Emitir evento WebSocket para el KDS de cocina y actualización del mapa de salón
    if (this.eventEmitter) {
      this.eventEmitter.emit('pedido:nuevo', pedidoActualizado);
      this.eventEmitter.emit('mesa:estado_cambiado', { mesaId: pedidoActualizado.mesaId, estado: 'OCUPADA' });
    }

    return pedidoActualizado;
  }

  public async solicitarPrecuenta(pedidoId: number): Promise<any> {
    const pedido = await this.pedidoRepository.findById(pedidoId);
    if (!pedido) {
      throw new AppError('Pedido no encontrado', 404);
    }

    const subtotal = pedido.detalles.reduce((acc, d) => acc + Number(d.plato.precio) * d.cantidad, 0);
    const igv = subtotal * 0.18;
    const total = subtotal + igv;

    // Cambiar estado de la mesa a PENDIENTE_PAGO
    await this.pedidoRepository.updateEstado(pedidoId, pedido.estado); // Preserva estado
    if (this.eventEmitter) {
      this.eventEmitter.emit('mesa:estado_cambiado', { mesaId: pedido.mesaId, estado: 'PENDIENTE_PAGO' });
    }

    return {
      pedidoId: pedido.id,
      mesaNumero: pedido.mesa.numero,
      items: pedido.detalles.map((d) => ({
        nombre: d.plato.nombre,
        cantidad: d.cantidad,
        precioUnitario: Number(d.plato.precio),
        totalItem: Number(d.plato.precio) * d.cantidad
      })),
      subtotal,
      igv,
      total
    };
  }

  public async moverMesa(mesaOrigenId: number, mesaDestinoId: number): Promise<void> {
    const pedido = await this.pedidoRepository.findPedidoActivoByMesa(mesaOrigenId);
    if (!pedido) {
      throw new AppError('No existe un pedido activo en la mesa de origen', 404);
    }

    await this.pedidoRepository.moverMesa(pedido.id, mesaDestinoId);

    if (this.eventEmitter) {
      this.eventEmitter.emit('mesa:estado_cambiado', { mesaId: mesaOrigenId, estado: 'LIBRE' });
      this.eventEmitter.emit('mesa:estado_cambiado', { mesaId: mesaDestinoId, estado: 'OCUPADA' });
    }
  }

  public async juntarMesas(mesaPrincipalId: number, mesaSecundariaId: number): Promise<void> {
    let pedido = await this.pedidoRepository.findPedidoActivoByMesa(mesaPrincipalId);
    
    // Si la mesa principal está LIBRE aún, se crea el pedido borrador automáticamente
    if (!pedido) {
      pedido = await this.pedidoRepository.create({
        mesaId: mesaPrincipalId,
        origen: 'MOZO' as any
      });
    }

    await this.pedidoRepository.juntarMesas(mesaPrincipalId, mesaSecundariaId);

    if (this.eventEmitter) {
      this.eventEmitter.emit('mesa:estado_cambiado', { mesaId: mesaPrincipalId, estado: 'OCUPADA' });
      this.eventEmitter.emit('mesa:estado_cambiado', { mesaId: mesaSecundariaId, estado: 'OCUPADA' });
    }
  }

  public async getPedidoActivoPorMesa(mesaId: number) {
    return this.pedidoRepository.findPedidoActivoByMesa(mesaId);
  }

  public async anularDetalle(detalleId: number, motivo?: string): Promise<void> {
    await this.pedidoRepository.anularDetalle(detalleId, motivo);
    if (this.eventEmitter) {
      this.eventEmitter.emit('detalle:anulado', { detalleId, motivo });
    }
  }
}
