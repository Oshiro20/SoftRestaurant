export class PinValidator {
  private static readonly PIN_REGEX = /^\d{4,6}$/;

  public static isValid(pin: string): boolean {
    if (!pin) return false;
    return this.PIN_REGEX.test(pin);
  }
}
