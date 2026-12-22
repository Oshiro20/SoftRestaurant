import { PinValidator } from './PinValidator';

describe('PinValidator', () => {
  it('debe aceptar PINs de 4 a 6 digitos numericos', () => {
    expect(PinValidator.isValid('1234')).toBe(true);
    expect(PinValidator.isValid('123456')).toBe(true);
  });

  it('debe rechazar PINs invalidos o con letras', () => {
    expect(PinValidator.isValid('123')).toBe(false);
    expect(PinValidator.isValid('1234567')).toBe(false);
    expect(PinValidator.isValid('123a')).toBe(false);
    expect(PinValidator.isValid('')).toBe(false);
  });
});
