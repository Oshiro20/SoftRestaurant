export type NivelAlertaKds = 'VERDE' | 'AMARILLO' | 'ROJO';

export interface KdsTimeResult {
  minutosTranscurridos: number;
  nivelAlerta: NivelAlertaKds;
  esCritico: boolean;
}

export class KdsTimerCalculator {
  public static calculate(horaPedido: Date, horaActual: Date = new Date()): KdsTimeResult {
    const diffMs = horaActual.getTime() - horaPedido.getTime();
    const minutosTranscurridos = Math.max(0, Math.floor(diffMs / (1000 * 60)));

    let nivelAlerta: NivelAlertaKds = 'VERDE';
    let esCritico = false;

    if (minutosTranscurridos >= 15) {
      nivelAlerta = 'ROJO';
      esCritico = true;
    } else if (minutosTranscurridos >= 10) {
      nivelAlerta = 'AMARILLO';
    }

    return {
      minutosTranscurridos,
      nivelAlerta,
      esCritico
    };
  }
}
