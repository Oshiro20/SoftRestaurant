import { Router } from 'express';
import { PrismaClient } from '@prisma/client';
import { Server as SocketServer } from 'socket.io';
import { PrismaCocinaRepository } from './PrismaCocinaRepository';
import { CocinaService } from '../application/CocinaService';
import { CocinaController } from './CocinaController';
import { authMiddleware, requireRole } from '../../auth/infrastructure/AuthMiddleware';

export function createCocinaRouter(prisma: PrismaClient, io?: SocketServer): Router {
  const router = Router();
  const repository = new PrismaCocinaRepository(prisma);

  const eventEmitter = io
    ? {
        emit: (event: string, data: any) => io.emit(event, data)
      }
    : undefined;

  const service = new CocinaService(repository, eventEmitter);
  const controller = new CocinaController(service);

  router.use(authMiddleware);
  router.get('/kds', requireRole(['ADMIN', 'COCINERO', 'MOZO']), controller.getComandasKds);
  router.patch('/detalle/:id/estado', requireRole(['ADMIN', 'COCINERO']), controller.cambiarEstado);
  router.post('/entregar-platos', requireRole(['ADMIN', 'MOZO', 'CAJERO']), controller.entregarPlatosMesa);
  router.post('/plato-agotado', requireRole(['ADMIN', 'COCINERO']), controller.marcarAgotado);
  router.post('/marcha-comanda', requireRole(['ADMIN', 'MOZO']), controller.marchaComanda);
  router.post('/prioridad', requireRole(['ADMIN', 'MOZO']), controller.solicitarPrioridad);

  return router;
}
