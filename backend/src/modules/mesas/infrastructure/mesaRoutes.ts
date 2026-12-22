import { Router } from 'express';
import { PrismaClient } from '@prisma/client';
import { PrismaMesaRepository } from './PrismaMesaRepository';
import { MesaService } from '../application/MesaService';
import { MesaController } from './MesaController';
import { authMiddleware, requireRole } from '../../auth/infrastructure/AuthMiddleware';

export function createMesaRouter(prisma: PrismaClient, ioEmitter?: { emit(event: string, data: any): void }): Router {
  const router = Router();
  const repository = new PrismaMesaRepository(prisma);
  const mesaService = new MesaService(repository, ioEmitter);
  const controller = new MesaController(mesaService);

  // Escaneo QR publico para clientes
  router.get('/qr/:numero', controller.escanearQr);

  // Rutas protegidas para personal
  router.get('/', authMiddleware, controller.getAll);
  router.get('/:id', authMiddleware, controller.getById);
  router.patch(
    '/:id/estado',
    authMiddleware,
    requireRole(['ADMIN', 'MOZO', 'CAJERO']),
    controller.updateEstado
  );

  return router;
}
