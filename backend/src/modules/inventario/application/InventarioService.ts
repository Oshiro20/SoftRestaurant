import { Ingrediente, MovimientoInventario, TipoMovimiento } from '@prisma/client';
import { IInventarioRepository, RegistrarMovimientoDTO } from '../domain/IInventarioRepository';
import { StockAlertChecker, StockAlertResult } from '../domain/StockAlertChecker';
import { AppError } from '../../../shared/errors/AppError';

export interface IngredienteConAlerta extends Ingrediente {
  alerta: StockAlertResult;
}

export class InventarioService {
  constructor(private readonly inventarioRepository: IInventarioRepository) {}

  public async getInventarioActual(): Promise<IngredienteConAlerta[]> {
    const ingredientes = await this.inventarioRepository.findAll();
    return ingredientes.map((ing) => ({
      ...ing,
      alerta: StockAlertChecker.check(Number(ing.stockActual), Number(ing.stockMinimo))
    }));
  }

  public async registrarMerma(
    ingredienteId: number,
    usuarioId: number,
    cantidad: number,
    motivo: string
  ): Promise<MovimientoInventario> {
    if (!motivo || motivo.trim().length === 0) {
      throw new AppError('El motivo de la merma es obligatorio', 400); // RN06
    }

    if (cantidad <= 0) {
      throw new AppError('La cantidad de merma debe ser mayor a 0', 400);
    }

    const ingrediente = await this.inventarioRepository.findById(ingredienteId);
    if (!ingrediente) {
      throw new AppError('Ingrediente no encontrado', 404);
    }

    const stockActual = Number(ingrediente.stockActual);
    if (cantidad > stockActual) {
      throw new AppError('La cantidad de merma supera el stock actual disponible', 400);
    }

    // Registrar el movimiento de inventario y actualizar el stock
    const nuevoStock = stockActual - cantidad;
    await this.inventarioRepository.updateStock(ingredienteId, nuevoStock);

    return this.inventarioRepository.registrarMovimiento({
      ingredienteId,
      usuarioId,
      tipo: TipoMovimiento.MERMA,
      cantidad,
      motivo
    });
  }

  public async registrarCompra(
    ingredienteId: number,
    usuarioId: number,
    cantidad: number,
    costoUnitario?: number,
    motivo?: string
  ): Promise<MovimientoInventario> {
    if (cantidad <= 0) {
      throw new AppError('La cantidad comprada debe ser mayor a 0', 400);
    }

    const ingrediente = await this.inventarioRepository.findById(ingredienteId);
    if (!ingrediente) {
      throw new AppError('Ingrediente no encontrado', 404);
    }

    const stockActual = Number(ingrediente.stockActual);
    const nuevoStock = stockActual + cantidad;
    await this.inventarioRepository.updateStock(ingredienteId, nuevoStock);

    return this.inventarioRepository.registrarMovimiento({
      ingredienteId,
      usuarioId,
      tipo: TipoMovimiento.ENTRADA,
      cantidad,
      motivo: motivo || 'Abastecimiento de Compra / Ingreso de Almacén'
    });
  }

  public async getMovimientosKardex(): Promise<any[]> {
    return this.inventarioRepository.findMovimientos();
  }
}
