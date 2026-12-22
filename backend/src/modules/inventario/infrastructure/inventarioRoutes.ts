import { Router } from 'express';
import { PrismaClient } from '@prisma/client';
import { PrismaInventarioRepository } from './PrismaInventarioRepository';
import { InventarioService } from '../application/InventarioService';
import { InventarioController } from './InventarioController';
import { authMiddleware, requireRole } from '../../auth/infrastructure/AuthMiddleware';

export function createInventarioRouter(prisma: PrismaClient): Router {
  const router = Router();
  const repository = new PrismaInventarioRepository(prisma);
  const service = new InventarioService(repository);
  const controller = new InventarioController(service);

  router.use(authMiddleware);
  router.get('/', requireRole(['ADMIN', 'COCINERO']), controller.getStockActual);
  router.get('/movimientos', requireRole(['ADMIN']), controller.getMovimientosKardex);
  router.post('/merma', requireRole(['ADMIN', 'COCINERO']), controller.registrarMerma);
  router.post('/compras', requireRole(['ADMIN']), controller.registrarCompra);

  return router;
}
