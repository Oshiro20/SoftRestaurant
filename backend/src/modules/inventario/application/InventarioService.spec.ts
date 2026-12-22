import { InventarioService } from './InventarioService';
import { IInventarioRepository } from '../domain/IInventarioRepository';
import { Ingrediente, MovimientoInventario, TipoMovimiento } from '@prisma/client';
import { Prisma } from '@prisma/client';

describe('InventarioService (Casos de Uso)', () => {
  let mockRepo: jest.Mocked<IInventarioRepository>;
  let inventarioService: InventarioService;

  const mockIngrediente: Ingrediente = {
    id: 1,
    nombre: 'Carne de Lomo',
    unidadMedida: 'kg',
    stockActual: new Prisma.Decimal(2.0),
    stockMinimo: new Prisma.Decimal(5.0)
  };

  beforeEach(() => {
    mockRepo = {
      findAll: jest.fn(),
      findById: jest.fn(),
      registrarMovimiento: jest.fn(),
      updateStock: jest.fn(),
      findMovimientos: jest.fn()
    };
    inventarioService = new InventarioService(mockRepo);
  });

  it('debe listar inventario incluyendo alertas (BAJO_STOCK si 2.0 <= 5.0)', async () => {
    mockRepo.findAll.mockResolvedValue([mockIngrediente]);

    const result = await inventarioService.getInventarioActual();

    expect(result).toHaveLength(1);
    expect(result[0].alerta.estadoStock).toBe('BAJO_STOCK');
    expect(result[0].alerta.requiereReposicion).toBe(true);
  });

  it('debe registrar merma descontando el stock y requiriendo motivo obligatorio (RN06)', async () => {
    mockRepo.findById.mockResolvedValue(mockIngrediente);
    mockRepo.updateStock.mockResolvedValue({ ...mockIngrediente, stockActual: new Prisma.Decimal(0.5) });
    const mockMov: MovimientoInventario = {
      id: 1,
      ingredienteId: 1,
      usuarioId: 2,
      tipo: TipoMovimiento.MERMA,
      cantidad: new Prisma.Decimal(1.5),
      motivo: 'Insumo vencido',
      fecha: new Date()
    };
    mockRepo.registrarMovimiento.mockResolvedValue(mockMov);

    const result = await inventarioService.registrarMerma(1, 2, 1.5, 'Insumo vencido');

    expect(result.tipo).toBe(TipoMovimiento.MERMA);
    expect(mockRepo.updateStock).toHaveBeenCalledWith(1, 0.5);
    expect(mockRepo.registrarMovimiento).toHaveBeenCalledWith({
      ingredienteId: 1,
      usuarioId: 2,
      tipo: TipoMovimiento.MERMA,
      cantidad: 1.5,
      motivo: 'Insumo vencido'
    });
  });

  it('debe rechazar merma sin motivo (RN06)', async () => {
    await expect(inventarioService.registrarMerma(1, 2, 1.5, '')).rejects.toThrow(
      'El motivo de la merma es obligatorio'
    );
    expect(mockRepo.updateStock).not.toHaveBeenCalled();
  });
});
