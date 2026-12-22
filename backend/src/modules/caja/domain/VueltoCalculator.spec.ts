import { MetodoPago } from '@prisma/client';
import { VueltoCalculator } from './VueltoCalculator';

describe('VueltoCalculator (Regla Pura de Dominio - RN08, RN09)', () => {
  it('debe calcular correctamente el vuelto en pago con efectivo (RN09)', () => {
    // Total 45.00, Paga 100.00 -> Vuelto 55.00
    const result = VueltoCalculator.calculate(45.0, 100.0, MetodoPago.EFECTIVO);

    expect(result.vuelto).toBe(55.0);
    expect(result.esSuficiente).toBe(true);
  });

  it('debe retornar vuelto 0 en pagos con tarjeta o Yape/Plin', () => {
    const resultTarjeta = VueltoCalculator.calculate(45.0, 45.0, MetodoPago.TARJETA);
    const resultYape = VueltoCalculator.calculate(45.0, 45.0, MetodoPago.YAPE);

    expect(resultTarjeta.vuelto).toBe(0);
    expect(resultYape.vuelto).toBe(0);
  });

  it('debe rechazar pagos donde el monto entregado es menor al total (RN08)', () => {
    expect(() =>
      VueltoCalculator.calculate(80.0, 50.0, MetodoPago.EFECTIVO)
    ).toThrow('El monto entregado es insuficiente');
  });
});
