import { CajaService, IPedidoTotalFetcher } from './CajaService';
import { ICajaRepository } from '../domain/ICajaRepository';
import { CierreCaja, Pago, MetodoPago } from '@prisma/client';
import { Prisma } from '@prisma/client';

describe('CajaService (Casos de Uso)', () => {
  let mockRepo: jest.Mocked<ICajaRepository>;
  let mockFetcher: jest.Mocked<IPedidoTotalFetcher>;
  let cajaService: CajaService;

  const mockTurno: CierreCaja = {
    id: 1,
    usuarioId: 3,
    montoApertura: new Prisma.Decimal(100.0),
    montoCierre: null,
    totalEfectivo: new Prisma.Decimal(0),
    totalTarjeta: new Prisma.Decimal(0),
    totalYapePlin: new Prisma.Decimal(0),
    diferencia: null,
    fecha: new Date()
  };

  beforeEach(() => {
    mockRepo = {
      findTurnoAbierto: jest.fn(),
      abrirTurno: jest.fn(),
      cerrarTurno: jest.fn(),
      registrarPago: jest.fn(),
      findPagosByTurno: jest.fn(),
      findPedidosAbiertos: jest.fn()
    };

    mockFetcher = {
      obtenerTotalPedido: jest.fn(),
      cerrarPedido: jest.fn()
    };

    cajaService = new CajaService(mockRepo, mockFetcher);
  });

  it('debe procesar un pago en efectivo calculando el vuelto y cerrando el pedido (RN08, RN09)', async () => {
    mockFetcher.obtenerTotalPedido.mockResolvedValue(45.0);
    mockRepo.registrarPago.mockResolvedValue({
      id: 1,
      pedidoId: 10,
      usuarioId: 3,
      metodo: MetodoPago.EFECTIVO,
      monto: new Prisma.Decimal(100.0),
      vuelto: new Prisma.Decimal(55.0),
      fecha: new Date()
    });

    const result = await cajaService.procesarPago(10, 3, MetodoPago.EFECTIVO, 100.0);

    expect(result.vuelto).toBe(55.0);
    expect(mockFetcher.cerrarPedido).toHaveBeenCalledWith(10);
  });

  it('debe impedir el cierre de caja si existen pedidos abiertos pendientes (RN07)', async () => {
    mockRepo.findTurnoAbierto.mockResolvedValue(mockTurno);
    mockRepo.findPedidosAbiertos.mockResolvedValue([{ id: 5 } as any]);

    await expect(cajaService.realizarArqueoYCierre(3, 300.0)).rejects.toThrow(
      'No se puede cerrar la caja. Existen 1 pedidos abiertos pendientes'
    );

    expect(mockRepo.cerrarTurno).not.toHaveBeenCalled();
  });
});
