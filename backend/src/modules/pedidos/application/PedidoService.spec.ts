import { PedidoService, IPlatoDisponibilidadChecker, IEventEmitter } from './PedidoService';
import { IPedidoRepository, PedidoConDetalles } from '../domain/IPedidoRepository';
import { Pedido, EstadoPedido, OrigenPedido, EstadoDetalle } from '@prisma/client';

describe('PedidoService (Casos de Uso)', () => {
  let mockRepo: jest.Mocked<IPedidoRepository>;
  let mockPlatoChecker: jest.Mocked<IPlatoDisponibilidadChecker>;
  let mockEventEmitter: jest.Mocked<IEventEmitter>;
  let pedidoService: PedidoService;

  const mockPedido: PedidoConDetalles = {
    id: 10,
    mesaId: 4,
    mozoId: 1,
    clienteNombre: null,
    clienteTelefono: null,
    origen: OrigenPedido.MOZO,
    estado: EstadoPedido.BORRADOR,
    fechaApertura: new Date(),
    fechaCierre: null,
    mesa: { numero: 4 },
    detalles: [
      {
        id: 1,
        pedidoId: 10,
        platoId: 101,
        cocineroId: null,
        cantidad: 2,
        estado: EstadoDetalle.EN_COLA,
        observaciones: 'Sin sal',
        motivoCancelacion: null,
        horaPedido: new Date(),
        horaListo: null,
        horaEntregado: null,
        plato: { nombre: 'Lomo Saltado', precio: 35.0, estacion: 'cocina_caliente' }
      }
    ]
  };

  beforeEach(() => {
    mockRepo = {
      create: jest.fn(),
      findById: jest.fn(),
      findPedidoActivoByMesa: jest.fn(),
      addDetalle: jest.fn(),
      updateEstado: jest.fn(),
      descontarStockPorPedido: jest.fn(),
      moverMesa: jest.fn(),
      juntarMesas: jest.fn(),
      anularDetalle: jest.fn()
    };

    mockPlatoChecker = {
      esDisponible: jest.fn()
    };

    mockEventEmitter = {
      emit: jest.fn()
    };

    pedidoService = new PedidoService(mockRepo, mockPlatoChecker, mockEventEmitter);
  });

  it('debe rechazar agregar un plato que no esta disponible (RN03)', async () => {
    mockPlatoChecker.esDisponible.mockResolvedValue(false);

    await expect(
      pedidoService.agregarPlato({ pedidoId: 10, platoId: 101, cantidad: 1 })
    ).rejects.toThrow('El plato seleccionado no se encuentra disponible');

    expect(mockRepo.addDetalle).not.toHaveBeenCalled();
  });

  it('debe confirmar el pedido hacia cocina, descontar stock y emitir evento WebSocket (RN02)', async () => {
    mockRepo.findById.mockResolvedValueOnce(mockPedido);
    mockRepo.descontarStockPorPedido.mockResolvedValue();
    mockRepo.updateEstado.mockResolvedValue({ ...mockPedido, estado: EstadoPedido.CONFIRMADO });
    mockRepo.findById.mockResolvedValueOnce({ ...mockPedido, estado: EstadoPedido.CONFIRMADO });

    const result = await pedidoService.confirmarPedido(10);

    expect(result.estado).toBe(EstadoPedido.CONFIRMADO);
    expect(mockRepo.descontarStockPorPedido).toHaveBeenCalledWith(10);
    expect(mockRepo.updateEstado).toHaveBeenCalledWith(10, EstadoPedido.CONFIRMADO);
    expect(mockEventEmitter.emit).toHaveBeenCalledWith('pedido:nuevo', expect.anything());
  });
});
