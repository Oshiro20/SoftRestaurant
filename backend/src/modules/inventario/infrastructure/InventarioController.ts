import { Request, Response, NextFunction } from 'express';
import { InventarioService } from '../application/InventarioService';
import { AuthenticatedRequest } from '../../auth/infrastructure/AuthMiddleware';

export class InventarioController {
  constructor(private readonly inventarioService: InventarioService) {}

  public getStockActual = async (_req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const inventario = await this.inventarioService.getInventarioActual();
      res.status(200).json({ status: 'success', data: inventario });
    } catch (error) {
      next(error);
    }
  };

  public registrarMerma = async (req: AuthenticatedRequest, res: Response, next: NextFunction): Promise<void> => {
    try {
      const { ingredienteId, cantidad, motivo } = req.body;
      const usuarioId = req.user?.userId || 1;

      const movimiento = await this.inventarioService.registrarMerma(
        parseInt(ingredienteId, 10),
        usuarioId,
        parseFloat(cantidad),
        motivo
      );

      res.status(201).json({ status: 'success', data: movimiento });
    } catch (error) {
      next(error);
    }
  };

  public registrarCompra = async (req: AuthenticatedRequest, res: Response, next: NextFunction): Promise<void> => {
    try {
      const { ingredienteId, cantidad, costoUnitario, motivo } = req.body;
      const usuarioId = req.user?.userId || 1;

      const movimiento = await this.inventarioService.registrarCompra(
        parseInt(ingredienteId, 10),
        usuarioId,
        parseFloat(cantidad),
        costoUnitario ? parseFloat(costoUnitario) : undefined,
        motivo
      );

      res.status(201).json({ status: 'success', data: movimiento });
    } catch (error) {
      next(error);
    }
  };

  public getMovimientosKardex = async (_req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const movimientos = await this.inventarioService.getMovimientosKardex();
      res.status(200).json({ status: 'success', data: movimientos });
    } catch (error) {
      next(error);
    }
  };
}
