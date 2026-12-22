import { EstadoMesa } from '@prisma/client';
import { MesaStateTransition } from './MesaStateTransition';

describe('MesaStateTransition (Reglas puras de Dominio)', () => {
  it('debe permitir la transicion de LIBRE a PRE_OCUPADA o OCUPADA', () => {
    expect(MesaStateTransition.validate(EstadoMesa.LIBRE, EstadoMesa.PRE_OCUPADA)).toBe(true);
    expect(MesaStateTransition.validate(EstadoMesa.LIBRE, EstadoMesa.OCUPADA)).toBe(true);
  });

  it('debe permitir la transicion de PRE_OCUPADA a OCUPADA o LIBRE (expiracion)', () => {
    expect(MesaStateTransition.validate(EstadoMesa.PRE_OCUPADA, EstadoMesa.OCUPADA)).toBe(true);
    expect(MesaStateTransition.validate(EstadoMesa.PRE_OCUPADA, EstadoMesa.LIBRE)).toBe(true);
  });

  it('debe permitir la transicion de OCUPADA a PENDIENTE_PAGO', () => {
    expect(MesaStateTransition.validate(EstadoMesa.OCUPADA, EstadoMesa.PENDIENTE_PAGO)).toBe(true);
  });

  it('debe rechazar transiciones invalidas como OCUPADA directamente a LIBRE sin pagar', () => {
    expect(MesaStateTransition.validate(EstadoMesa.OCUPADA, EstadoMesa.LIBRE)).toBe(false);
    expect(() =>
      MesaStateTransition.assertTransitionAllowed(EstadoMesa.OCUPADA, EstadoMesa.LIBRE)
    ).toThrow('Transición de estado de mesa no permitida');
  });
});
