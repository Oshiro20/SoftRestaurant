import { KdsTimerCalculator } from './KdsTimerCalculator';

describe('KdsTimerCalculator (Regla Pura de Dominio - RN15)', () => {
  it('debe asignar nivel VERDE si han transcurrido menos de 10 minutos', () => {
    const ahora = new Date();
    const hace5Min = new Date(ahora.getTime() - 5 * 60 * 1000);

    const result = KdsTimerCalculator.calculate(hace5Min, ahora);

    expect(result.minutosTranscurridos).toBe(5);
    expect(result.nivelAlerta).toBe('VERDE');
    expect(result.esCritico).toBe(false);
  });

  it('debe asignar nivel AMARILLO entre 10 y 14 minutos transcurridos', () => {
    const ahora = new Date();
    const hace12Min = new Date(ahora.getTime() - 12 * 60 * 1000);

    const result = KdsTimerCalculator.calculate(hace12Min, ahora);

    expect(result.minutosTranscurridos).toBe(12);
    expect(result.nivelAlerta).toBe('AMARILLO');
    expect(result.esCritico).toBe(false);
  });

  it('debe asignar nivel ROJO y esCritico true si han transcurrido 15 o mas minutos (RN15)', () => {
    const ahora = new Date();
    const hace18Min = new Date(ahora.getTime() - 18 * 60 * 1000);

    const result = KdsTimerCalculator.calculate(hace18Min, ahora);

    expect(result.minutosTranscurridos).toBe(18);
    expect(result.nivelAlerta).toBe('ROJO');
    expect(result.esCritico).toBe(true);
  });
});
