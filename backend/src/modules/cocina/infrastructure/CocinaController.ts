import { Request, Response, NextFunction } from 'express';
import { CocinaService } from '../application/CocinaService';
import { EstadoDetalle } from '../../../shared/domain/Enums';
import { AuthenticatedRequest } from '../../auth/infrastructure/AuthMiddleware';

export class CocinaController {
  constructor(private readonly cocinaService: CocinaService) {}

  public getComandasKds = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const estacion = req.query.estacion as string | undefined;
      const comandas = await this.cocinaService.getComandasKds(estacion);
      res.status(200).json({ status: 'success', data: comandas });
    } catch (error) {
      next(error);
    }
  };

  public cambiarEstado = async (req: AuthenticatedRequest, res: Response, next: NextFunction): Promise<void> => {
    try {
      const id = parseInt(req.params.id, 10);
      const { estado } = req.body as { estado: EstadoDetalle };
      const cocineroId = req.user?.userId;

      const detalleActualizado = await this.cocinaService.cambiarEstadoPlato(id, estado, cocineroId);
      res.status(200).json({ status: 'success', data: detalleActualizado });
    } catch (error) {
      next(error);
    }
  };

  public entregarPlatosMesa = async (req: AuthenticatedRequest, res: Response, next: NextFunction): Promise<void> => {
    try {
      const { mesaId } = req.body;
      const count = await this.cocinaService.entregarPlatosDeMesa(parseInt(mesaId, 10));
      res.status(200).json({ status: 'success', data: { entregados: count } });
    } catch (error) {
      next(error);
    }
  };

  public marcarAgotado = async (req: AuthenticatedRequest, res: Response, next: NextFunction): Promise<void> => {
    try {
      const { platoId, disponible } = req.body;
      const result = await this.cocinaService.marcarPlatoAgotado(parseInt(platoId, 10), Boolean(disponible));
      res.status(200).json({ status: 'success', data: result });
    } catch (error) {
      next(error);
    }
  };

  public marchaComanda = async (req: AuthenticatedRequest, res: Response, next: NextFunction): Promise<void> => {
    try {
      const { pedidoId, mesaNumero } = req.body;
      await this.cocinaService.marchaComanda(parseInt(pedidoId, 10), mesaNumero ? parseInt(mesaNumero, 10) : undefined);
      res.status(200).json({ status: 'success', message: 'Se envió señal de Marcha Comanda a Cocina' });
    } catch (error) {
      next(error);
    }
  };

  public solicitarPrioridad = async (req: AuthenticatedRequest, res: Response, next: NextFunction): Promise<void> => {
    try {
      const { pedidoId, mesaNumero } = req.body;
      await this.cocinaService.solicitarPrioridad(parseInt(pedidoId, 10), mesaNumero ? parseInt(mesaNumero, 10) : undefined);
      res.status(200).json({ status: 'success', message: 'Se envió solicitud de prioridad alta a Cocina' });
    } catch (error) {
      next(error);
    }
  };
}
