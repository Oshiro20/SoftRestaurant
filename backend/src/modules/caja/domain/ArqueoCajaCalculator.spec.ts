import { ArqueoCajaCalculator } from './ArqueoCajaCalculator';

describe('ArqueoCajaCalculator (Regla Pura de Dominio - RN07)', () => {
  it('debe calcular cuadre EXACTO si la caja contada coincide con el monto esperado', () => {
    // Apertura: 100, Ventas Efectivo: 200 -> Esperado en caja: 300. Declarado: 300.
    const result = ArqueoCajaCalculator.calculate({
      montoApertura: 100,
      totalEfectivo: 200,
      totalTarjeta: 150,
      totalYapePlin: 50,
      montoCierreDeclarado: 300
    });

    expect(result.totalEsperadoEnEfectivo).toBe(300);
    expect(result.totalVentasTurno).toBe(400);
    expect(result.diferencia).toBe(0);
    expect(result.estadoCuadre).toBe('EXACTO');
  });

  it('debe detectar FALTANTE cuando hay menos efectivo en caja', () => {
    const result = ArqueoCajaCalculator.calculate({
      montoApertura: 100,
      totalEfectivo: 200,
      totalTarjeta: 0,
      totalYapePlin: 0,
      montoCierreDeclarado: 280
    });

    expect(result.diferencia).toBe(-20);
    expect(result.estadoCuadre).toBe('FALTANTE');
  });

  it('debe detectar SOBRANTE cuando hay mas efectivo en caja', () => {
    const result = ArqueoCajaCalculator.calculate({
      montoApertura: 100,
      totalEfectivo: 200,
      totalTarjeta: 0,
      totalYapePlin: 0,
      montoCierreDeclarado: 310
    });

    expect(result.diferencia).toBe(10);
    expect(result.estadoCuadre).toBe('SOBRANTE');
  });
});
