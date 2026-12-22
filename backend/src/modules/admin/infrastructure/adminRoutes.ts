import { Router } from 'express';
import { PrismaClient } from '@prisma/client';
import { AdminService } from '../application/AdminService';
import { AdminController } from './AdminController';
import { authMiddleware, requireRole } from '../../auth/infrastructure/AuthMiddleware';

export function createAdminRouter(prisma: PrismaClient): Router {
  const router = Router();
  const service = new AdminService(prisma);
  const controller = new AdminController(service);

  // Proteger todas las rutas de administración con authMiddleware y requireRole(['ADMIN'])
  router.use(authMiddleware);
  router.use(requireRole(['ADMIN']));

  // 1. Resumen de KPIs
  router.get('/kpis', controller.getKpis);

  // 2. Gestión de Platos
  router.get('/platos', controller.getPlatos);
  router.post('/platos', controller.createPlato);
  router.put('/platos/:id', controller.updatePlato);
  router.delete('/platos/:id', controller.deletePlato);

  // 3. Ficha Técnica / Receta de un Plato
  router.post('/platos/:id/receta', controller.guardarReceta);

  // 4. Gestión de Usuarios y PINes
  router.get('/usuarios', controller.getUsuarios);
  router.post('/usuarios', controller.createUsuario);
  router.put('/usuarios/:id', controller.updateUsuario);

  // 5. Reportes Históricos y Business Intelligence
  router.get('/reportes', controller.getReportes);
  router.get('/reportes/mozos', controller.getReporteMozos);

  // 6. Configuración de Mesas de Salón y Control Global
  router.post('/mesas', controller.crearMesa);
  router.put('/mesas/:id', controller.updateMesa);
  router.delete('/mesas/:id', controller.deleteMesa);
  router.post('/mesas/liberar-todas', controller.liberarMesas);
  router.post('/reset-demo', controller.resetDemo);

  return router;
}
