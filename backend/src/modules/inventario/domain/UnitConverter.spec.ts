import { UnitConverter } from './UnitConverter';

describe('UnitConverter (Regla Pura de Dominio)', () => {
  it('debe convertir gramos a kilos usando el factor de conversion', () => {
    // 250 gramos de receta * 0.001 factor = 0.25 kg para 1 porcion
    const result = UnitConverter.calculateStockAdjustment(250, 0.001, 1);
    expect(result).toBe(0.25);
  });

  it('debe multiplicar por el numero de porciones solicitadas', () => {
    // 250 gramos * 0.001 factor * 4 porciones = 1.0 kg
    const result = UnitConverter.calculateStockAdjustment(250, 0.001, 4);
    expect(result).toBe(1);
  });

  it('debe retornar 0 si los parametros son invalidos o menores o iguales a 0', () => {
    expect(UnitConverter.calculateStockAdjustment(-100, 0.001, 1)).toBe(0);
    expect(UnitConverter.calculateStockAdjustment(250, 0, 1)).toBe(0);
  });
});
