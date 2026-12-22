import { EstadoPedido } from '../../../shared/domain/Enums';
import { AppError } from '../../../shared/errors/AppError';

export class PedidoStateTransition {
  private static readonly ALLOWED_TRANSITIONS: Record<string, string[]> = {
    [EstadoPedido.BORRADOR]: [EstadoPedido.CONFIRMADO, EstadoPedido.CANCELADO],
    [EstadoPedido.CONFIRMADO]: [EstadoPedido.EN_PREPARACION, EstadoPedido.CANCELADO],
    [EstadoPedido.EN_PREPARACION]: [EstadoPedido.LISTO, EstadoPedido.CANCELADO],
    [EstadoPedido.LISTO]: [EstadoPedido.ENTREGADO, EstadoPedido.CERRADO],
    [EstadoPedido.ENTREGADO]: [EstadoPedido.CERRADO],
    [EstadoPedido.CERRADO]: [],
    [EstadoPedido.CANCELADO]: []
  };

  public static validate(current: string, target: string): boolean {
    if (current === target) return true;
    const allowed = this.ALLOWED_TRANSITIONS[current] || [];
    return allowed.includes(target);
  }

  public static assertTransitionAllowed(current: string, target: string): void {
    if (!this.validate(current, target)) {
      throw new AppError(
        `Transición de estado de pedido no permitida: de '${current}' a '${target}'`,
        400
      );
    }
  }
}
