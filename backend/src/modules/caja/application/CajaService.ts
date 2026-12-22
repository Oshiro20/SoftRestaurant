import { CierreCaja, Pago, MetodoPago } from '@prisma/client';
import { ICajaRepository, RegistrarPagoDTO } from '../domain/ICajaRepository';
import { VueltoCalculator } from '../domain/VueltoCalculator';
import { ArqueoCajaCalculator, ArqueoResult } from '../domain/ArqueoCajaCalculator';
import { AppError } from '../../../shared/errors/AppError';

export interface IPedidoTotalFetcher {
  obtenerTotalPedido(pedidoId: number): Promise<number>;
  cerrarPedido(pedidoId: number): Promise<void>;
}

export class CajaService {
  constructor(
    private readonly cajaRepository: ICajaRepository,
    private readonly pedidoFetcher: IPedidoTotalFetcher
  ) {}

  public async abrirTurno(usuarioId: number, montoApertura: number): Promise<CierreCaja> {
    const turnoActivo = await this.cajaRepository.findTurnoAbierto(usuarioId);
    if (turnoActivo) {
      throw new AppError('El usuario ya cuenta con un turno de caja abierto', 400);
    }

    if (montoApertura < 0) {
      throw new AppError('El monto de apertura no puede ser negativo', 400);
    }

    return this.cajaRepository.abrirTurno(usuarioId, montoApertura);
  }

  public async procesarPago(
    pedidoId: number,
    usuarioId: number,
    metodo: MetodoPago,
    montoEntregado: number
  ): Promise<{ pago: Pago; vuelto: number }> {
    const totalPagar = await this.pedidoFetcher.obtenerTotalPedido(pedidoId);
    if (totalPagar <= 0) {
      throw new AppError('El pedido no tiene un monto válido a pagar', 400);
    }

    const { vuelto } = VueltoCalculator.calculate(totalPagar, montoEntregado, metodo);

    const pago = await this.cajaRepository.registrarPago({
      pedidoId,
      usuarioId,
      metodo,
      monto: montoEntregado,
      vuelto
    });

    // Marcar pedido como CERRADO tras completar el pago (RN08)
    await this.pedidoFetcher.cerrarPedido(pedidoId);

    return { pago, vuelto };
  }

  public async realizarArqueoYCierre(
    usuarioId: number,
    montoCierreDeclarado: number
  ): Promise<{ cierre: CierreCaja; arqueo: ArqueoResult }> {
    const turno = await this.cajaRepository.findTurnoAbierto(usuarioId);
    if (!turno) {
      throw new AppError('No hay un turno de caja abierto para este usuario', 404);
    }

    // Verificar RN07: no pueden haber pedidos abiertos pendientes
    const pedidosAbiertos = await this.cajaRepository.findPedidosAbiertos();
    if (pedidosAbiertos.length > 0) {
      throw new AppError(
        `No se puede cerrar la caja. Existen ${pedidosAbiertos.length} pedidos abiertos pendientes de cobro/cierre`,
        400
      );
    }

    const pagos = await this.cajaRepository.findPagosByTurno(turno.fecha);

    let totalEfectivo = 0;
    let totalTarjeta = 0;
    let totalYapePlin = 0;

    for (const pago of pagos) {
      const montoNeto = Number(pago.monto) - Number(pago.vuelto);
      if (pago.metodo === MetodoPago.EFECTIVO) {
        totalEfectivo += montoNeto;
      } else if (pago.metodo === MetodoPago.TARJETA) {
        totalTarjeta += montoNeto;
      } else if (pago.metodo === MetodoPago.YAPE || pago.metodo === MetodoPago.PLIN) {
        totalYapePlin += montoNeto;
      }
    }

    const arqueo = ArqueoCajaCalculator.calculate({
      montoApertura: Number(turno.montoApertura),
      montoCierreDeclarado,
      totalEfectivo,
      totalTarjeta,
      totalYapePlin
    });

    const cierreActualizado = await this.cajaRepository.cerrarTurno(turno.id, {
      montoCierre: montoCierreDeclarado,
      diferencia: arqueo.diferencia
    });

    return { cierre: cierreActualizado, arqueo };
  }

  public async getPedidosAbiertos() {
    return this.cajaRepository.findPedidosAbiertos();
  }

  public async getTurnoActivo(usuarioId: number): Promise<CierreCaja | null> {
    return this.cajaRepository.findTurnoAbierto(usuarioId);
  }
}
