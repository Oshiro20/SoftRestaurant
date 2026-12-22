import { Router } from 'express';
import { PrismaClient } from '@prisma/client';
import { PrismaPedidoRepository } from './PrismaPedidoRepository';
import { PedidoService } from '../application/PedidoService';
import { PedidoController } from './PedidoController';
import { authMiddleware } from '../../auth/infrastructure/AuthMiddleware';

export function createPedidoRouter(prisma: PrismaClient, ioEmitter?: { emit(event: string, data: any): void }): Router {
  const router = Router();
  const repository = new PrismaPedidoRepository(prisma);

  const platoChecker = {
    esDisponible: async (platoId: number): Promise<boolean> => {
      const plato = await prisma.plato.findUnique({ where: { id: platoId } });
      return plato ? plato.disponible : false;
    }
  };

  const pedidoService = new PedidoService(repository, platoChecker, ioEmitter);
  const controller = new PedidoController(pedidoService);

  router.get('/mesa/:mesaId', controller.getByMesa);
  router.post('/', authMiddleware, controller.crear);
  router.post('/detalle', controller.agregarPlato);
  router.delete('/detalle/:detalleId', controller.anularDetalle);
  router.post('/mover-mesa', authMiddleware, controller.moverMesa);
  router.post('/juntar-mesas', authMiddleware, controller.juntarMesas);
  router.post('/:id/confirmar', controller.confirmar);
  router.post('/:id/precuenta', authMiddleware, controller.solicitarPrecuenta);

  return router;
}
