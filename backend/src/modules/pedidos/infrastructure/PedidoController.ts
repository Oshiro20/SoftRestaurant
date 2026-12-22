import { Request, Response, NextFunction } from 'express';
import { PedidoService } from '../application/PedidoService';
import { AuthenticatedRequest } from '../../auth/infrastructure/AuthMiddleware';

export class PedidoController {
  constructor(private readonly pedidoService: PedidoService) {}

  public crear = async (req: AuthenticatedRequest, res: Response, next: NextFunction): Promise<void> => {
    try {
      const { mesaId, clienteNombre, clienteTelefono, origen, mozoId: bodyMozoId } = req.body;
      const mozoId = req.user?.userId || (bodyMozoId ? parseInt(bodyMozoId, 10) : undefined);

      const pedido = await this.pedidoService.crearPedido({
        mesaId: parseInt(mesaId, 10),
        mozoId,
        clienteNombre,
        clienteTelefono,
        origen
      });

      res.status(201).json({ status: 'success', data: pedido });
    } catch (error) {
      next(error);
    }
  };

  public agregarPlato = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const { pedidoId, platoId, cantidad, observaciones } = req.body;
      const detalle = await this.pedidoService.agregarPlato({
        pedidoId: parseInt(pedidoId, 10),
        platoId: parseInt(platoId, 10),
        cantidad: parseInt(cantidad, 10),
        observaciones
      });

      res.status(200).json({ status: 'success', data: detalle });
    } catch (error) {
      next(error);
    }
  };

  public confirmar = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const id = parseInt(req.params.id, 10);
      const pedidoConfirmado = await this.pedidoService.confirmarPedido(id);

      res.status(200).json({ status: 'success', data: pedidoConfirmado });
    } catch (error) {
      next(error);
    }
  };

  public solicitarPrecuenta = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const id = parseInt(req.params.id, 10);
      const precuenta = await this.pedidoService.solicitarPrecuenta(id);
      res.status(200).json({ status: 'success', data: precuenta });
    } catch (error) {
      next(error);
    }
  };

  public moverMesa = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const { mesaOrigenId, mesaDestinoId } = req.body;
      await this.pedidoService.moverMesa(parseInt(mesaOrigenId, 10), parseInt(mesaDestinoId, 10));
      res.status(200).json({ status: 'success', message: 'Mesa movida exitosamente' });
    } catch (error) {
      next(error);
    }
  };

  public juntarMesas = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const { mesaPrincipalId, mesaSecundariaId } = req.body;
      await this.pedidoService.juntarMesas(parseInt(mesaPrincipalId, 10), parseInt(mesaSecundariaId, 10));
      res.status(200).json({ status: 'success', message: 'Mesas unidas exitosamente' });
    } catch (error) {
      next(error);
    }
  };

  public getByMesa = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const mesaId = parseInt(req.params.mesaId, 10);
      const pedido = await this.pedidoService.getPedidoActivoPorMesa(mesaId);
      res.status(200).json({ status: 'success', data: pedido });
    } catch (error) {
      next(error);
    }
  };

  public anularDetalle = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const detalleId = parseInt(req.params.detalleId, 10);
      const { motivo } = req.body || {};
      await this.pedidoService.anularDetalle(detalleId, motivo);
      res.status(200).json({ status: 'success', message: 'Plato anulado correctamente' });
    } catch (error) {
      next(error);
    }
  };
}
