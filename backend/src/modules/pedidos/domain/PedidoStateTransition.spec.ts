import { EstadoPedido } from '@prisma/client';
import { PedidoStateTransition } from './PedidoStateTransition';

describe('PedidoStateTransition (Reglas puras de Dominio)', () => {
  it('debe permitir la transicion de BORRADOR a CONFIRMADO o CANCELADO', () => {
    expect(PedidoStateTransition.validate(EstadoPedido.BORRADOR, EstadoPedido.CONFIRMADO)).toBe(true);
    expect(PedidoStateTransition.validate(EstadoPedido.BORRADOR, EstadoPedido.CANCELADO)).toBe(true);
  });

  it('debe permitir la secuencia de estados CONFIRMADO -> EN_PREPARACION -> LISTO -> ENTREGADO -> CERRADO', () => {
    expect(PedidoStateTransition.validate(EstadoPedido.CONFIRMADO, EstadoPedido.EN_PREPARACION)).toBe(true);
    expect(PedidoStateTransition.validate(EstadoPedido.EN_PREPARACION, EstadoPedido.LISTO)).toBe(true);
    expect(PedidoStateTransition.validate(EstadoPedido.LISTO, EstadoPedido.ENTREGADO)).toBe(true);
    expect(PedidoStateTransition.validate(EstadoPedido.ENTREGADO, EstadoPedido.CERRADO)).toBe(true);
  });

  it('debe rechazar saltar estados como BORRADOR directamente a CERRADO', () => {
    expect(PedidoStateTransition.validate(EstadoPedido.BORRADOR, EstadoPedido.CERRADO)).toBe(false);
    expect(() =>
      PedidoStateTransition.assertTransitionAllowed(EstadoPedido.BORRADOR, EstadoPedido.CERRADO)
    ).toThrow('Transición de estado de pedido no permitida');
  });
});
