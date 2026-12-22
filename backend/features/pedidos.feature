# language: es
Característica: Gestión de Pedidos y Comandas (Mozo y QR)
  Como mozo o cliente (autoseguridad QR)
  Quiero registrar un pedido seleccionando platos del menú
  Para que cocina reciba la comanda inmediatamente y se descuenten los insumos.

  Escenario: Crear pedido en borrador para una mesa
    Dado que la mesa 4 está en estado "PRE_OCUPADA" u "OCUPADA"
    Cuando el mozo crea un nuevo pedido para la mesa 4
    Entonces el pedido se genera en estado "BORRADOR"
    Y la mesa pasa formalmente a estado "OCUPADA".

  Escenario: Rechazo de pedido con plato marcado como NO DISPONIBLE (RN03)
    Dado que el plato "Lomo Saltado" está marcado como "disponible: false" por falta de stock
    Cuando el mozo intenta agregar el plato "Lomo Saltado" al pedido
    Entonces el sistema debe rechazar la acción con un error 400
    Y el mensaje debe ser "El plato seleccionado no se encuentra disponible".

  Escenario: Confirmar pedido hacia cocina y emisión de evento WebSocket
    Dado que el pedido 10 contiene 2 platos en estado "BORRADOR"
    Y todos los platos tienen stock suficiente de insumos
    Cuando el mozo confirma el pedido 10 para cocina
    Entonces el estado del pedido pasa a "CONFIRMADO"
    Y se emite el evento WebSocket "pedido:nuevo" hacia el KDS de cocina
    Y el stock de los insumos según la receta se descuenta automáticamente (RN02).
