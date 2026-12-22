import { ICocinaRepository, ComandaKdsItem } from '../domain/ICocinaRepository';
import { KdsTimerCalculator, KdsTimeResult } from '../domain/KdsTimerCalculator';
import { EstadoDetalle } from '../../../shared/domain/Enums';
import { AppError } from '../../../shared/errors/AppError';

export interface IEventEmitter {
  emit(event: string, data: any): void;
}

export type ComandaConTimer = ComandaKdsItem & {
  kdsTimer: KdsTimeResult;
};

export class CocinaService {
  constructor(
    private readonly cocinaRepository: ICocinaRepository,
    private readonly eventEmitter?: IEventEmitter
  ) {}

  public async getComandasKds(estacionFilter?: string): Promise<ComandaConTimer[]> {
    const detalles = await this.cocinaRepository.findComandasActivas(estacionFilter);

    return detalles.map((detalle) => {
      const kdsTimer = KdsTimerCalculator.calculate(detalle.horaPedido);
      return {
        ...detalle,
        kdsTimer
      };
    });
  }

  public async cambiarEstadoPlato(
    detalleId: number,
    nuevoEstado: EstadoDetalle,
    cocineroId?: number
  ): Promise<any> {
    const detalle = await this.cocinaRepository.findById(detalleId);
    if (!detalle) {
      throw new AppError('Detalle de pedido no encontrado', 404);
    }

    if (nuevoEstado === EstadoDetalle.ENTREGADO) {
      throw new AppError('La cocina no puede marcar un plato como entregado al cliente', 400);
    }

    const actualizado = await this.cocinaRepository.updateEstadoPlato(detalleId, nuevoEstado, cocineroId);

    // Emisión de evento al mozo (RN11)
    if (this.eventEmitter) {
      if (nuevoEstado === EstadoDetalle.LISTO) {
        this.eventEmitter.emit('plato:listo', {
          detalleId,
          pedidoId: detalle.pedidoId,
          mozoId: (detalle.pedido as any)?.mozoId,
          mozoNombre: (detalle.pedido as any)?.mozo?.nombre || 'Mozo',
          mesaNumero: detalle.pedido?.mesa?.numero,
          platoNombre: detalle.plato?.nombre
        });
      }
      this.eventEmitter.emit('plato:estado_cambiado', {
        detalleId,
        nuevoEstado,
        pedidoId: detalle.pedidoId,
        mesaNumero: detalle.pedido?.mesa?.numero
      });
    }

    return actualizado;
  }

  public async entregarPlatosDeMesa(mesaId: number): Promise<number> {
    const count = await this.cocinaRepository.entregarPlatosDeMesa(mesaId);
    if (this.eventEmitter) {
      this.eventEmitter.emit('mesa:platos_entregados', { mesaId });
      this.eventEmitter.emit('plato:estado_cambiado', { mesaId, nuevoEstado: EstadoDetalle.ENTREGADO });
    }
    return count;
  }

  public async marcarPlatoAgotado(platoId: number, disponible: boolean): Promise<any> {
    const plato = await this.cocinaRepository.marcarPlatoAgotado(platoId, disponible);
    if (this.eventEmitter) {
      this.eventEmitter.emit('plato:disponibilidad_cambiada', { platoId, disponible, nombre: plato.nombre });
    }
    return plato;
  }

  public async marchaComanda(pedidoId: number, mesaNumero?: number): Promise<void> {
    if (this.eventEmitter) {
      this.eventEmitter.emit('comanda:marcha', { pedidoId, mesaNumero, tiempo: 'FONDOS', timestamp: new Date() });
    }
  }

  public async solicitarPrioridad(pedidoId: number, mesaNumero?: number): Promise<void> {
    if (this.eventEmitter) {
      this.eventEmitter.emit('comanda:prioridad', { pedidoId, mesaNumero, prioridad: 'ALTA', timestamp: new Date() });
    }
  }
}
