import { AdminService } from './AdminService';
import { PrismaClient } from '@prisma/client';

describe('AdminService', () => {
  let adminService: AdminService;
  let mockPrisma: any;

  beforeEach(() => {
    mockPrisma = {
      pago: {
        aggregate: jest.fn().mockResolvedValue({ _sum: { monto: 150.5 } }),
        findMany: jest.fn().mockResolvedValue([])
      },
      pedido: {
        count: jest.fn().mockResolvedValue(12),
        findMany: jest.fn().mockResolvedValue([])
      },
      detallePedido: {
        findMany: jest.fn().mockResolvedValue([])
      },
      mesa: {
        count: jest.fn().mockImplementation((args?: any) => {
          if (args?.where) return Promise.resolve(4); // ocupadas
          return Promise.resolve(8); // total
        }),
        findUnique: jest.fn(),
        create: jest.fn(),
        update: jest.fn(),
        delete: jest.fn()
      },
      ingrediente: {
        findMany: jest.fn().mockResolvedValue([
          { id: 1, nombre: 'Carne Lomo', stockActual: 2, stockMinimo: 5, unidadMedida: 'KG' }
        ]),
        fields: {
          stockMinimo: 'stockMinimo'
        }
      },
      plato: {
        findMany: jest.fn().mockResolvedValue([]),
        findUnique: jest.fn(),
        create: jest.fn().mockImplementation((args) => Promise.resolve({ id: 10, ...args.data })),
        update: jest.fn(),
        delete: jest.fn()
      },
      usuario: {
        findMany: jest.fn().mockResolvedValue([]),
        findUnique: jest.fn(),
        findFirst: jest.fn(),
        create: jest.fn().mockImplementation((args) => Promise.resolve({ id: 20, ...args.data })),
        update: jest.fn()
      },
      $transaction: jest.fn().mockImplementation((cb) => cb(mockPrisma)),
      receta: {
        deleteMany: jest.fn().mockResolvedValue({ count: 1 }),
        createMany: jest.fn().mockResolvedValue({ count: 2 }),
        findMany: jest.fn().mockResolvedValue([
          { id: 1, platoId: 10, ingredienteId: 1, cantidad: 0.2, unidadMedida: 'KG' }
        ])
      }
    };

    adminService = new AdminService(mockPrisma as unknown as PrismaClient);
  });

  describe('getKpis', () => {
    it('debe calcular métricas del día correctamente', async () => {
      const result = await adminService.getKpis();

      expect(result.ventasHoy).toBe(150.5);
      expect(result.comandasHoyCount).toBe(12);
      expect(result.totalMesas).toBe(8);
      expect(result.mesasOcupadas).toBe(4);
      expect(result.tasaOcupacion).toBe(50);
      expect(result.ingredientesCriticosCount).toBe(1);
    });
  });

  describe('createPlato', () => {
    it('debe crear un plato exitosamente', async () => {
      const data = {
        nombre: 'Ceviche de Pescado',
        precio: 35.0,
        categoria: 'ENTRADAS' as any,
        estacion: 'cocina_fria'
      };

      const plato = await adminService.createPlato(data);

      expect(plato.nombre).toBe('Ceviche de Pescado');
      expect(mockPrisma.plato.create).toHaveBeenCalled();
    });

    it('debe lanzar un error si el precio es menor o igual a 0', async () => {
      const data = {
        nombre: 'Plato Gratuito',
        precio: 0,
        categoria: 'ENTRADAS' as any
      };

      await expect(adminService.createPlato(data)).rejects.toThrow('El nombre es obligatorio y el precio debe ser mayor a 0');
    });
  });

  describe('guardarReceta', () => {
    it('debe reemplazar la receta existente y devolver la nueva lista', async () => {
      mockPrisma.plato.findUnique.mockResolvedValue({ id: 10, nombre: 'Lomo Saltado' });

      const items = [
        { ingredienteId: 1, cantidad: 0.25, unidadMedida: 'KG' }
      ];

      const receta = await adminService.guardarReceta(10, items);

      expect(mockPrisma.receta.deleteMany).toHaveBeenCalledWith({ where: { platoId: 10 } });
      expect(mockPrisma.receta.createMany).toHaveBeenCalled();
      expect(receta.length).toBe(1);
    });
  });

  describe('crearMesa', () => {
    it('debe crear una nueva mesa exitosamente', async () => {
      mockPrisma.mesa.findUnique.mockResolvedValue(null);
      mockPrisma.mesa.create.mockResolvedValue({ id: 9, numero: 9, capacidad: 6, estado: 'LIBRE' });

      const mesa = await adminService.crearMesa(9, 6);
      expect(mesa.numero).toBe(9);
      expect(mesa.capacidad).toBe(6);
    });

    it('debe fallar si el número de mesa ya existe', async () => {
      mockPrisma.mesa.findUnique.mockResolvedValue({ id: 1, numero: 1 });

      await expect(adminService.crearMesa(1, 4)).rejects.toThrow('La Mesa N° 1 ya se encuentra registrada');
    });
  });

  describe('actualizarMesa', () => {
    it('debe actualizar el estado o capacidad de una mesa existente', async () => {
      mockPrisma.mesa.findUnique.mockResolvedValue({ id: 1, numero: 1, capacidad: 4, estado: 'LIBRE' });
      mockPrisma.mesa.update.mockResolvedValue({ id: 1, numero: 1, capacidad: 6, estado: 'MANTENIMIENTO' });

      const actualizada = await adminService.actualizarMesa(1, { capacidad: 6, estado: 'MANTENIMIENTO' });
      expect(actualizada.capacidad).toBe(6);
      expect(actualizada.estado).toBe('MANTENIMIENTO');
    });
  });

  describe('eliminarMesa', () => {
    it('debe eliminar una mesa libre sin comandas activas', async () => {
      mockPrisma.mesa.findUnique.mockResolvedValue({ id: 1, numero: 1, pedidos: [] });
      mockPrisma.mesa.delete.mockResolvedValue({ id: 1, numero: 1 });

      await expect(adminService.eliminarMesa(1)).resolves.not.toThrow();
      expect(mockPrisma.mesa.delete).toHaveBeenCalledWith({ where: { id: 1 } });
    });

    it('debe impedir eliminar una mesa con comandas activas', async () => {
      mockPrisma.mesa.findUnique.mockResolvedValue({
        id: 2,
        numero: 2,
        pedidos: [{ id: 10, estado: 'CONFIRMADO' }]
      });

      await expect(adminService.eliminarMesa(2)).rejects.toThrow('No se puede eliminar una mesa que tiene comandas activas o pendientes');
    });
  });

  describe('getReportes', () => {
    it('debe calcular métricas de ventas, ranking de platos y ventas por mozo', async () => {
      mockPrisma.pago.findMany = jest.fn().mockResolvedValue([
        { id: 1, monto: 100, fecha: new Date(), usuario: { nombre: 'Cajero 1' } },
        { id: 2, monto: 50, fecha: new Date(), usuario: { nombre: 'Cajero 1' } }
      ]);
      mockPrisma.detallePedido.findMany = jest.fn().mockResolvedValue([
        { platoId: 10, cantidad: 3, horaPedido: new Date(), estado: 'ENTREGADO', plato: { nombre: 'Ceviche', precio: 30 } }
      ]);
      mockPrisma.pedido.findMany = jest.fn().mockResolvedValue([
        { mozoId: 2, mozo: { nombre: 'Juan Mozo' }, fechaApertura: new Date(), pagos: [{ monto: 150 }] }
      ]);

      const reportes = await adminService.getReportes('2026-08-01', '2026-08-22');

      expect(reportes.totalVentas).toBe(150);
      expect(reportes.totalPagosCount).toBe(2);
      expect(reportes.ticketPromedio).toBe(75);
      expect(reportes.rankingPlatos.length).toBe(1);
      expect(reportes.rankingPlatos[0].nombre).toBe('Ceviche');
      expect(reportes.ventasPorMozo.length).toBe(1);
      expect(reportes.ventasPorMozo[0].nombre).toBe('Juan Mozo');
    });
  });
});
