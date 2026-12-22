import { StockAlertChecker } from './StockAlertChecker';

describe('StockAlertChecker (Regla Pura de Dominio)', () => {
  it('debe indicar NORMAL si el stock esta por encima del minimo', () => {
    const result = StockAlertChecker.check(10, 5);
    expect(result.estadoStock).toBe('NORMAL');
    expect(result.requiereReposicion).toBe(false);
  });

  it('debe indicar BAJO_STOCK si el stock es menor o igual al minimo', () => {
    const result = StockAlertChecker.check(4, 5);
    expect(result.estadoStock).toBe('BAJO_STOCK');
    expect(result.requiereReposicion).toBe(true);
  });

  it('debe indicar SIN_STOCK si el stock llega a 0 o negativo', () => {
    const result = StockAlertChecker.check(0, 5);
    expect(result.estadoStock).toBe('SIN_STOCK');
    expect(result.requiereReposicion).toBe(true);
  });
});
