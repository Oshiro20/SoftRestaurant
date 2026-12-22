import { Router } from 'express';
import { PrismaClient } from '@prisma/client';
import { EstadoPedido } from '../../../shared/domain/Enums';
import { PrismaCajaRepository } from './PrismaCajaRepository';
import { CajaService, IPedidoTotalFetcher } from '../application/CajaService';
import { CajaController } from './CajaController';
import { authMiddleware, requireRole } from '../../auth/infrastructure/AuthMiddleware';

export function createCajaRouter(prisma: PrismaClient): Router {
  const router = Router();
  const repository = new PrismaCajaRepository(prisma);

  const fetcher: IPedidoTotalFetcher = {
    obtenerTotalPedido: async (pedidoId: number): Promise<number> => {
      const pedido = await prisma.pedido.findUnique({
        where: { id: pedidoId },
        include: { detalles: { include: { plato: true } } }
      });

      if (!pedido || !pedido.detalles) return 0;

      return pedido.detalles.reduce((total, detalle) => {
        return total + Number(detalle.plato.precio) * detalle.cantidad;
      }, 0);
    },
    cerrarPedido: async (pedidoId: number): Promise<void> => {
      await prisma.pedido.update({
        where: { id: pedidoId },
        data: { estado: EstadoPedido.CERRADO as any, fechaCierre: new Date() }
      });
    }
  };

  const service = new CajaService(repository, fetcher);
  const controller = new CajaController(service);

  router.use(authMiddleware);
  router.get('/turno-activo', requireRole(['ADMIN', 'CAJERO']), controller.getTurnoActivo);
  router.get('/pedidos-activos', requireRole(['ADMIN', 'CAJERO']), controller.getPedidosAbiertos);
  router.post('/apertura', requireRole(['ADMIN', 'CAJERO']), controller.abrirTurno);
  router.post('/pago', requireRole(['ADMIN', 'CAJERO']), controller.procesarPago);
  router.post('/cierre', requireRole(['ADMIN', 'CAJERO']), controller.cerrarTurno);

  return router;
}
