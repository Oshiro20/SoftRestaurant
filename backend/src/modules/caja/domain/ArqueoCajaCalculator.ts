export interface ArqueoInput {
  montoApertura: number;
  montoCierreDeclarado: number;
  totalEfectivo: number;
  totalTarjeta: number;
  totalYapePlin: number;
}

export interface ArqueoResult {
  totalEsperadoEnEfectivo: number;
  totalVentasTurno: number;
  diferencia: number; // 0 = exacto, negativo = faltante, positivo = sobrante
  estadoCuadre: 'EXACTO' | 'FALTANTE' | 'SOBRANTE';
}

export class ArqueoCajaCalculator {
  public static calculate(input: ArqueoInput): ArqueoResult {
    const totalEsperadoEnEfectivo = Number((input.montoApertura + input.totalEfectivo).toFixed(2));
    const totalVentasTurno = Number((input.totalEfectivo + input.totalTarjeta + input.totalYapePlin).toFixed(2));
    const diferencia = Number((input.montoCierreDeclarado - totalEsperadoEnEfectivo).toFixed(2));

    let estadoCuadre: 'EXACTO' | 'FALTANTE' | 'SOBRANTE' = 'EXACTO';
    if (diferencia < 0) {
      estadoCuadre = 'FALTANTE';
    } else if (diferencia > 0) {
      estadoCuadre = 'SOBRANTE';
    }

    return {
      totalEsperadoEnEfectivo,
      totalVentasTurno,
      diferencia,
      estadoCuadre
    };
  }
}
