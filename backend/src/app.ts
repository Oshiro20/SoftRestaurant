import express from 'express';
import cors from 'cors';
import { PrismaClient } from '@prisma/client';
import { Server as SocketServer } from 'socket.io';
import { createAuthRouter } from './modules/auth/infrastructure/authRoutes';
import { createMesaRouter } from './modules/mesas/infrastructure/mesaRoutes';
import { createPedidoRouter } from './modules/pedidos/infrastructure/pedidoRoutes';
import { createCocinaRouter } from './modules/cocina/infrastructure/cocinaRoutes';
import { createInventarioRouter } from './modules/inventario/infrastructure/inventarioRoutes';
import { createCajaRouter } from './modules/caja/infrastructure/cajaRoutes';
import { createAdminRouter } from './modules/admin/infrastructure/adminRoutes';
import { errorHandler } from './shared/middlewares/errorHandler';

export function createApp(prisma: PrismaClient, io?: SocketServer) {
  const app = express();

  app.use(cors());
  app.use(express.json());

  // Endpoint de prueba de salud (Healthcheck)
  app.get('/health', (_req, res) => {
    res.json({ status: 'ok', service: 'SoftRestaurant API', timestamp: new Date() });
  });

  // Endpoint directo de platos (Catálogo para mozo / QR)
  app.get('/api/platos', async (_req, res, next) => {
    try {
      const platos = await prisma.plato.findMany({ orderBy: { nombre: 'asc' } });
      res.json({ status: 'success', data: platos });
    } catch (error) {
      next(error);
    }
  });

  // Rutas por modulo (Monolito Modular)
  app.use('/api/auth', createAuthRouter(prisma));
  app.use('/api/mesas', createMesaRouter(prisma, io));
  app.use('/api/pedidos', createPedidoRouter(prisma, io));
  app.use('/api/cocina', createCocinaRouter(prisma, io));
  app.use('/api/inventario', createInventarioRouter(prisma));
  app.use('/api/caja', createCajaRouter(prisma, io));
  app.use('/api/admin', createAdminRouter(prisma));

  // Middleware global de manejo de errores
  app.use(errorHandler);

  return app;
}

const prisma = new PrismaClient();
const app = createApp(prisma);

export { app, prisma };
