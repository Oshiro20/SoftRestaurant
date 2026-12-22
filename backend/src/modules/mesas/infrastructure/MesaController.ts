import { Request, Response, NextFunction } from 'express';
import { MesaService } from '../application/MesaService';
import { EstadoMesa } from '@prisma/client';

export class MesaController {
  constructor(private readonly mesaService: MesaService) {}

  public getAll = async (_req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const mesas = await this.mesaService.getAllMesas();
      res.status(200).json({ status: 'success', data: mesas });
    } catch (error) {
      next(error);
    }
  };

  public getById = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const id = parseInt(req.params.id, 10);
      const mesa = await this.mesaService.getMesaById(id);
      res.status(200).json({ status: 'success', data: mesa });
    } catch (error) {
      next(error);
    }
  };

  public updateEstado = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const id = parseInt(req.params.id, 10);
      const { estado } = req.body as { estado: EstadoMesa };
      const mesaActualizada = await this.mesaService.cambiarEstadoMesa(id, estado);
      res.status(200).json({ status: 'success', data: mesaActualizada });
    } catch (error) {
      next(error);
    }
  };

  public escanearQr = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const numero = parseInt(req.params.numero, 10);
      const result = await this.mesaService.escanearQrMesa(numero);
      res.status(200).json({ status: 'success', data: result });
    } catch (error) {
      next(error);
    }
  };
}
