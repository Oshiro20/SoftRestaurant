import { AppError } from '../../../shared/errors/AppError';
import { MetodoPago } from '../../../shared/domain/Enums';

export interface VueltoResult {
  montoTotal: number;
  montoEntregado: number;
  vuelto: number;
  esSuficiente: boolean;
}

export class VueltoCalculator {
  public static calculate(
    montoTotal: number,
    montoEntregado: number,
    metodo: string
  ): VueltoResult {
    if (montoTotal <= 0) {
      throw new AppError('El monto total a pagar debe ser mayor a 0', 400);
    }

    if (montoEntregado < montoTotal) {
      throw new AppError('El monto entregado es insuficiente para cubrir el total del pedido', 400);
    }

    // Para tarjeta, Yape o Plin no hay vuelto en efectivo
    const vuelto = metodo === MetodoPago.EFECTIVO ? Number((montoEntregado - montoTotal).toFixed(2)) : 0;

    return {
      montoTotal,
      montoEntregado,
      vuelto,
      esSuficiente: true
    };
  }
}
