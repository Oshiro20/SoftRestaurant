import { Request, Response, NextFunction } from 'express';
import { AdminService } from '../application/AdminService';

export class AdminController {
  constructor(private readonly adminService: AdminService) {}

  public getKpis = async (_req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const kpis = await this.adminService.getKpis();
      res.status(200).json({ status: 'success', data: kpis });
    } catch (error) {
      next(error);
    }
  };

  public getPlatos = async (_req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const platos = await this.adminService.getPlatos();
      res.status(200).json({ status: 'success', data: platos });
    } catch (error) {
      next(error);
    }
  };

  public createPlato = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const plato = await this.adminService.createPlato(req.body);
      res.status(201).json({ status: 'success', data: plato });
    } catch (error) {
      next(error);
    }
  };

  public updatePlato = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const id = parseInt(req.params.id, 10);
      const plato = await this.adminService.updatePlato(id, req.body);
      res.status(200).json({ status: 'success', data: plato });
    } catch (error) {
      next(error);
    }
  };

  public deletePlato = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const id = parseInt(req.params.id, 10);
      await this.adminService.deletePlato(id);
      res.status(200).json({ status: 'success', message: 'Plato eliminado correctamente' });
    } catch (error) {
      next(error);
    }
  };

  public guardarReceta = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const id = parseInt(req.params.id, 10);
      const receta = await this.adminService.guardarReceta(id, req.body.items || []);
      res.status(200).json({ status: 'success', data: receta });
    } catch (error) {
      next(error);
    }
  };

  public getUsuarios = async (_req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const usuarios = await this.adminService.getUsuarios();
      res.status(200).json({ status: 'success', data: usuarios });
    } catch (error) {
      next(error);
    }
  };

  public createUsuario = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const usuario = await this.adminService.createUsuario(req.body);
      res.status(201).json({ status: 'success', data: usuario });
    } catch (error) {
      next(error);
    }
  };

  public updateUsuario = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const id = parseInt(req.params.id, 10);
      const usuario = await this.adminService.updateUsuario(id, req.body);
      res.status(200).json({ status: 'success', data: usuario });
    } catch (error) {
      next(error);
    }
  };

  public getReportes = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const { fechaInicio, fechaFin } = req.query as { fechaInicio?: string; fechaFin?: string };
      const reportes = await this.adminService.getReportes(fechaInicio, fechaFin);
      res.status(200).json({ status: 'success', data: reportes });
    } catch (error) {
      next(error);
    }
  };

  public getReporteMozos = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const { fechaInicio, fechaFin } = req.query as { fechaInicio?: string; fechaFin?: string };
      const reportesMozos = await this.adminService.getReporteDetalladoMozos(fechaInicio, fechaFin);
      res.status(200).json({ status: 'success', data: reportesMozos });
    } catch (error) {
      next(error);
    }
  };

  public crearMesa = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const { numero, capacidad } = req.body;
      const mesa = await this.adminService.crearMesa(parseInt(numero, 10), parseInt(capacidad, 10));
      res.status(201).json({ status: 'success', data: mesa });
    } catch (error) {
      next(error);
    }
  };

  public updateMesa = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const id = parseInt(req.params.id, 10);
      const mesa = await this.adminService.actualizarMesa(id, req.body);
      res.status(200).json({ status: 'success', data: mesa });
    } catch (error) {
      next(error);
    }
  };

  public deleteMesa = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const id = parseInt(req.params.id, 10);
      await this.adminService.eliminarMesa(id);
      res.status(200).json({ status: 'success', message: 'Mesa eliminada correctamente' });
    } catch (error) {
      next(error);
    }
  };

  public liberarMesas = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const result = await this.adminService.liberarTodasLasMesas();
      res.status(200).json({ status: 'success', data: result });
    } catch (error) {
      next(error);
    }
  };

  public resetDemo = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const result = await this.adminService.resetDemoData();
      res.status(200).json({ status: 'success', data: result });
    } catch (error) {
      next(error);
    }
  };
}

