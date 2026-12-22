import { Request, Response, NextFunction } from 'express';
import { CajaService } from '../application/CajaService';
import { MetodoPago } from '@prisma/client';
import { AuthenticatedRequest } from '../../auth/infrastructure/AuthMiddleware';

export class CajaController {
  constructor(private readonly cajaService: CajaService) {}

  public abrirTurno = async (req: AuthenticatedRequest, res: Response, next: NextFunction): Promise<void> => {
    try {
      const { montoApertura } = req.body;
      const usuarioId = req.user?.userId || 1;
      const turno = await this.cajaService.abrirTurno(usuarioId, parseFloat(montoApertura));
      res.status(201).json({ status: 'success', data: turno });
    } catch (error) {
      next(error);
    }
  };

  public procesarPago = async (req: AuthenticatedRequest, res: Response, next: NextFunction): Promise<void> => {
    try {
      const { pedidoId, metodo, montoEntregado } = req.body;
      const usuarioId = req.user?.userId || 1;

      const result = await this.cajaService.procesarPago(
        parseInt(pedidoId, 10),
        usuarioId,
        metodo as MetodoPago,
        parseFloat(montoEntregado)
      );

      res.status(200).json({ status: 'success', data: result });
    } catch (error) {
      next(error);
    }
  };

  public cerrarTurno = async (req: AuthenticatedRequest, res: Response, next: NextFunction): Promise<void> => {
    try {
      const { montoCierreDeclarado } = req.body;
      const usuarioId = req.user?.userId || 1;

      const result = await this.cajaService.realizarArqueoYCierre(
        usuarioId,
        parseFloat(montoCierreDeclarado)
      );

      res.status(200).json({ status: 'success', data: result });
    } catch (error) {
      next(error);
    }
  };

  public getPedidosAbiertos = async (req: AuthenticatedRequest, res: Response, next: NextFunction): Promise<void> => {
    try {
      const pedidos = await this.cajaService.getPedidosAbiertos();
      res.status(200).json({ status: 'success', data: pedidos });
    } catch (error) {
      next(error);
    }
  };

  public getTurnoActivo = async (req: AuthenticatedRequest, res: Response, next: NextFunction): Promise<void> => {
    try {
      const usuarioId = req.user?.userId || 1;
      const turno = await this.cajaService.getTurnoActivo(usuarioId);
      res.status(200).json({ status: 'success', data: turno });
    } catch (error) {
      next(error);
    }
  };
}
