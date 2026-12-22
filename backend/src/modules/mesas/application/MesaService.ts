import { Mesa, EstadoMesa } from '@prisma/client';
import { IMesaRepository } from '../domain/IMesaRepository';
import { MesaStateTransition } from '../domain/MesaStateTransition';
import { AppError } from '../../../shared/errors/AppError';

export interface IEventEmitter {
  emit(event: string, data: any): void;
}

export class MesaService {
  constructor(
    private readonly mesaRepository: IMesaRepository,
    private readonly eventEmitter?: IEventEmitter
  ) {}

  public async getAllMesas(): Promise<Mesa[]> {
    return this.mesaRepository.findAll();
  }

  public async getMesaById(id: number): Promise<Mesa> {
    const mesa = await this.mesaRepository.findById(id);
    if (!mesa) {
      throw new AppError(`Mesa con ID ${id} no encontrada`, 404);
    }
    return mesa;
  }

  public async cambiarEstadoMesa(id: number, nuevoEstado: EstadoMesa): Promise<Mesa> {
    const mesa = await this.getMesaById(id);
    MesaStateTransition.assertTransitionAllowed(mesa.estado, nuevoEstado);
    const mesaActualizada = await this.mesaRepository.updateEstado(id, nuevoEstado);

    if (this.eventEmitter) {
      this.eventEmitter.emit('mesa:estado_cambiado', mesaActualizada);
    }

    return mesaActualizada;
  }

  public async escanearQrMesa(numeroMesa: number): Promise<{ mesa: Mesa; requiereNuevoPedido: boolean }> {
    const mesa = await this.mesaRepository.findByNumero(numeroMesa);
    if (!mesa) {
      throw new AppError(`Mesa N° ${numeroMesa} no encontrada`, 404);
    }

    if (mesa.estado === EstadoMesa.OCUPADA || mesa.estado === EstadoMesa.PENDIENTE_PAGO) {
      return { mesa, requiereNuevoPedido: false };
    }

    if (mesa.estado === EstadoMesa.LIBRE) {
      const mesaActualizada = await this.mesaRepository.updateEstado(mesa.id, EstadoMesa.PRE_OCUPADA);
      return { mesa: mesaActualizada, requiereNuevoPedido: true };
    }

    return { mesa, requiereNuevoPedido: true };
  }
}
