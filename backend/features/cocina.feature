# language: es
Característica: Dashboard de Cocina y KDS en Tablet
  Como cocinero
  Quiero visualizar la cola de pedidos activos ordenada por hora de llegada y avanzar el estado de los platos
  Para preparar los alimentos a tiempo y notificar al mozo cuando estén listos.

  Escenario: Consultar comandas activas para el KDS ordenadas por orden de llegada (FIFO)
    Dado que existen pedidos confirmados con platos en estado "en_cola" o "preparando"
    Cuando el cocinero ingresa al KDS de cocina
    Entonces se muestran las tarjetas de comandas ordenadas desde el pedido más antiguo al más reciente
    Y cada comanda calcula su tiempo transcurrido indicando el nivel de alerta (VERDE, AMARILLO o ROJO).

  Escenario: Filtrar KDS por estación de trabajo
    Dado que existen platos para la estación "parrilla" y otros para "cocina_fria"
    Cuando el cocinero selecciona filtrar por estación "parrilla"
    Entonces el KDS muestra únicamente los ítems asignados a la estación "parrilla".

  Escenario: Marcar plato como LISTO y emitir notificación al mozo
    Dado que un plato "Lomo Saltado" de la mesa 2 está en estado "preparando"
    Cuando el cocinero presiona el botón "LISTO" en la tablet del KDS
    Entonces el estado del plato cambia a "listo" con la hora de salida registrada
    Y se emite la notificación WebSocket "plato:listo" hacia la tablet del mozo indicando mesa 2 y plato "Lomo Saltado".
