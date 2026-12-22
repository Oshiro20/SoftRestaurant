import { MesaService } from './MesaService';
import { IMesaRepository } from '../domain/IMesaRepository';
import { Mesa, EstadoMesa } from '@prisma/client';

describe('MesaService (Casos de Uso)', () => {
  let mockRepo: jest.Mocked<IMesaRepository>;
  let mesaService: MesaService;

  const mockMesa: Mesa = {
    id: 1,
    numero: 5,
    capacidad: 4,
    estado: EstadoMesa.LIBRE
  };

  beforeEach(() => {
    mockRepo = {
      findAll: jest.fn(),
      findById: jest.fn(),
      findByNumero: jest.fn(),
      updateEstado: jest.fn(),
      create: jest.fn()
    };
    mesaService = new MesaService(mockRepo);
  });

  it('debe cambiar el estado de mesa de LIBRE a PRE_OCUPADA', async () => {
    mockRepo.findById.mockResolvedValue(mockMesa);
    mockRepo.updateEstado.mockResolvedValue({ ...mockMesa, estado: EstadoMesa.PRE_OCUPADA });

    const result = await mesaService.cambiarEstadoMesa(1, EstadoMesa.PRE_OCUPADA);

    expect(result.estado).toBe(EstadoMesa.PRE_OCUPADA);
    expect(mockRepo.updateEstado).toHaveBeenCalledWith(1, EstadoMesa.PRE_OCUPADA);
  });

  it('debe rechazar un cambio de estado invalido de OCUPADA a LIBRE sin cobro', async () => {
    const mesaOcupada = { ...mockMesa, estado: EstadoMesa.OCUPADA };
    mockRepo.findById.mockResolvedValue(mesaOcupada);

    await expect(mesaService.cambiarEstadoMesa(1, EstadoMesa.LIBRE)).rejects.toThrow(
      'Transición de estado de mesa no permitida'
    );
  });

  it('debe marcar la mesa como PRE_OCUPADA al escanear QR si estaba LIBRE', async () => {
    mockRepo.findByNumero.mockResolvedValue(mockMesa);
    mockRepo.updateEstado.mockResolvedValue({ ...mockMesa, estado: EstadoMesa.PRE_OCUPADA });

    const result = await mesaService.escanearQrMesa(5);

    expect(result.requiereNuevoPedido).toBe(true);
    expect(mockRepo.updateEstado).toHaveBeenCalledWith(1, EstadoMesa.PRE_OCUPADA);
  });
});
