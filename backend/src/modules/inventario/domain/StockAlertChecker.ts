export type EstadoStock = 'NORMAL' | 'BAJO_STOCK' | 'SIN_STOCK';

export interface StockAlertResult {
  estadoStock: EstadoStock;
  requiereReposicion: boolean;
}

export class StockAlertChecker {
  public static check(stockActual: number, stockMinimo: number): StockAlertResult {
    if (stockActual <= 0) {
      return { estadoStock: 'SIN_STOCK', requiereReposicion: true };
    }

    if (stockActual <= stockMinimo) {
      return { estadoStock: 'BAJO_STOCK', requiereReposicion: true };
    }

    return { estadoStock: 'NORMAL', requiereReposicion: false };
  }
}
