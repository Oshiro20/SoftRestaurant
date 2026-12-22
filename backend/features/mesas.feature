# language: es
Característica: Gestión de Mesas del Salón
  Como mozo o cliente (QR)
  Quiero consultar y cambiar el estado de las mesas
  Para controlar la ocupación del salón sin conflictos de concurrencia.

  Escenario: Consultar listado de mesas con su estado actual
    Dado que existen mesas registradas en el sistema
    Cuando consulto el mapa de mesas del salón
    Entonces la respuesta debe tener un código de estado 200
    Y debe retornar el listado completo de mesas con sus estados "LIBRE", "OCUPADA" o "PRE_OCUPADA".

  Escenario: Cambiar estado de mesa a PRE_OCUPADA tras escaneo QR de cliente
    Dado que la mesa número 5 se encuentra en estado "LIBRE"
    Cuando un cliente escanea el código QR de la mesa 5
    Entonces la mesa 5 debe cambiar automáticamente a estado "PRE_OCUPADA"
    Y se genera una notificación WebSocket "mesa:estado_cambiado".

  Escenario: Bloqueo de escaneo QR si la mesa ya está OCUPADA
    Dado que la mesa número 3 se encuentra en estado "OCUPADA"
    Cuando un nuevo cliente intenta escanear el QR de la mesa 3
    Entonces la pantalla debe mostrar únicamente el resumen de cuenta en solo lectura
    Y no debe permitir la apertura de una nueva sesión de pedido.
