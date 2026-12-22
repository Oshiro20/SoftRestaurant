# language: es
Característica: Gestión de Caja, Pagos y Cierre de Turno
  Como cajero o administrador
  Quiero procesar el cobro de pedidos, calcular vueltos automáticos y realizar el arqueo de caja
  Para cerrar el turno financiero sin diferencias ni descuadres.

  Escenario: Cálculo automático de vuelto en pagos en efectivo (RN09)
    Dado un pedido de la mesa 3 con un total a pagar de S/. 45.00
    Cuando el cliente paga en efectivo con un billete de S/. 100.00
    Entonces el vuelto calculado debe ser exactamente "S/. 55.00"
    Y se registra el pago exitosamente.

  Escenario: Rechazo de pago insuficiente (RN08)
    Dado un pedido de la mesa 1 con un total a pagar de S/. 80.00
    Cuando se intenta registrar un pago de S/. 50.00
    Entonces el sistema debe rechazar el pago con un error 400
    Y el mensaje debe ser "El monto entregado es insuficiente para cubrir el total del pedido".

  Escenario: Arqueo y Cierre de turno de caja (RN07)
    Dado que la caja se abrió con S/. 100.00 en efectivo
    Y en el turno se cobraron S/. 200.00 en Efectivo, S/. 150.00 en Tarjeta y S/. 50.00 en Yape/Plin
    Cuando el cajero realiza el arqueo ingresando S/. 300.00 contados en caja física
    Entonces la diferencia calculada debe ser "0.00"
    Y el turno de caja cambia a estado "CERRADO".
