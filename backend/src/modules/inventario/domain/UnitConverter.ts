export class UnitConverter {
  /**
   * Convierte la cantidad utilizada en receta a la unidad de medida almacenada en inventario.
   * Ej: 250 (gramos) * 0.001 (factor) * 2 (porciones) = 0.500 (kg descontados en almacén).
   */
  public static calculateStockAdjustment(
    cantidadReceta: number,
    factorConversion: number,
    porciones = 1
  ): number {
    if (cantidadReceta <= 0 || factorConversion <= 0 || porciones <= 0) {
      return 0;
    }
    return Number((cantidadReceta * factorConversion * porciones).toFixed(4));
  }
}
