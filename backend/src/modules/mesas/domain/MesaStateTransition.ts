import { EstadoMesa } from '../../../shared/domain/Enums';
import { AppError } from '../../../shared/errors/AppError';

export class MesaStateTransition {
  private static readonly ALLOWED_TRANSITIONS: Record<string, string[]> = {
    [EstadoMesa.LIBRE]: [EstadoMesa.PRE_OCUPADA, EstadoMesa.OCUPADA, EstadoMesa.MANTENIMIENTO],
    [EstadoMesa.PRE_OCUPADA]: [EstadoMesa.OCUPADA, EstadoMesa.LIBRE],
    [EstadoMesa.OCUPADA]: [EstadoMesa.PENDIENTE_PAGO],
    [EstadoMesa.PENDIENTE_PAGO]: [EstadoMesa.LIBRE],
    [EstadoMesa.MANTENIMIENTO]: [EstadoMesa.LIBRE]
  };

  public static validate(current: string, target: string): boolean {
    if (current === target) return true;
    const allowed = this.ALLOWED_TRANSITIONS[current] || [];
    return allowed.includes(target);
  }

  public static assertTransitionAllowed(current: string, target: string): void {
    if (!this.validate(current, target)) {
      throw new AppError(
        `Transición de estado de mesa no permitida: de '${current}' a '${target}'`,
        400
      );
    }
  }
}
