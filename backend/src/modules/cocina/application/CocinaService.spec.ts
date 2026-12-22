import { CocinaService, IEventEmitter } from './CocinaService';
import { ICocinaRepository, ComandaKdsItem } from '../domain/ICocinaRepository';
import { EstadoDetalle } from '@shared/domain/Enums';
import { DetallePedido } from '@prisma/client';

describe('CocinaService (Casos de Uso - P2)', () => {
  let mockRepo: jest.Mocked<ICocinaRepository>;
  let mockEmitter: jest.Mocked<IEventEmitter>;
  let cocinaService: CocinaService;

  const mockDetalle: ComandaKdsItem = {
    id: 1,
    pedidoId: 10,
    platoId: 2,
    cocineroId: null,
    cantidad: 2,
    estado: EstadoDetalle.EN_COLA as any,
    observaciones: 'Sin sal',
    motivoCancelacion: null,
    horaPedido: new Date(),
    horaListo: null,
    horaEntregado: null,
    plato: { nombre: 'Lomo Saltado', estacion: 'cocina_caliente', categoria: 'FONDOS' },
    pedido: { id: 10, mesa: { numero: 4 }, mozo: { nombre: 'Carlos' }, clienteNombre: null }
  };

  beforeEach(() => {
    mockRepo = {
      findComandasActivas: jest.fn(),
      findById: jest.fn(),
      updateEstadoPlato: jest.fn(),
      entregarPlatosDeMesa: jest.fn(),
      marcarPlatoAgotado: jest.fn()
    };
    mockEmitter = {
      emit: jest.fn()
    };
    cocinaService = new CocinaService(mockRepo, mockEmitter);
  });

  it('debe listar comandas activas agregando la clasificacion de tiempo KDS', async () => {
    mockRepo.findComandasActivas.mockResolvedValue([mockDetalle]);

    const result = await cocinaService.getComandasKds('cocina_caliente');

    expect(result).toHaveLength(1);
    expect(result[0].kdsTimer.nivelAlerta).toBe('VERDE');
  });

  it('debe cambiar estado a LISTO y emitir evento WebSocket plato:listo al mozo (RN11)', async () => {
    mockRepo.findById.mockResolvedValue(mockDetalle);
    const mockActualizado: DetallePedido = { ...mockDetalle, estado: EstadoDetalle.LISTO as any, horaListo: new Date() };
    mockRepo.updateEstadoPlato.mockResolvedValue(mockActualizado);

    const result = await cocinaService.cambiarEstadoPlato(1, EstadoDetalle.LISTO, 3);

    expect(result.estado).toBe(EstadoDetalle.LISTO);
    expect(mockRepo.updateEstadoPlato).toHaveBeenCalledWith(1, EstadoDetalle.LISTO, 3);
    expect(mockEmitter.emit).toHaveBeenCalledWith('plato:listo', expect.objectContaining({
      detalleId: 1,
      pedidoId: 10,
      mesaNumero: 4,
      platoNombre: 'Lomo Saltado'
    }));
  });

  it('debe rechazar si la cocina intenta marcar un plato como entregado al cliente', async () => {
    mockRepo.findById.mockResolvedValue(mockDetalle);

    await expect(cocinaService.cambiarEstadoPlato(1, EstadoDetalle.ENTREGADO)).rejects.toThrow(
      'La cocina no puede marcar un plato como entregado'
    );
  });
});
