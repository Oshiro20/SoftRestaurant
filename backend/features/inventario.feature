# language: es
Característica: Gestión de Inventario, Insumos y Mermas
  Como administrador o cocinero
  Quiero consultar el stock de insumos, recibir alertas de stock mínimo y registrar mermas
  Para mantener un control preciso de la materia prima en almacén.

  Escenario: Consultar stock de ingredientes y detectar alertas de stock mínimo
    Dado que el ingrediente "Carne de Lomo" tiene stock de 2.000 kg y stock mínimo de 5.000 kg
    Cuando el administrador consulta el inventario actual
    Entonces el ingrediente "Carne de Lomo" debe ser marcado con estado "BAJO_STOCK"
    Y el sistema debe generar una alerta visual de reposición urgente.

  Escenario: Conversión automática de unidades de receta a almacén (factor_conversion)
    Dado que un plato utiliza "250 gramos" de carne en su receta
    Y el ingrediente en inventario se almacena en "Kilogramos" con factor de conversión 0.001
    Cuando se descuenta el stock de 1 porción vendida
    Entonces la cantidad descontada del inventario debe ser exactamente "0.250 kg".

  Escenario: Registro de merma con motivo obligatorio (RN06)
    Dado que se venció 1.500 kg de "Tomate" en cocina
    Cuando el cocinero registra una merma de 1.500 kg con el motivo "Insumo vencido"
    Entonces el stock de "Tomate" se reduce en 1.500 kg
    Y se registra el movimiento de inventario tipo "MERMA" asociado al ID del usuario autenticado.

  Escenario: Rechazo de registro de merma sin motivo
    Cuando se intenta registrar una merma sin especificar el motivo
    Entonces el sistema rechaza la solicitud con un error 400
    Y el mensaje de error debe ser "El motivo de la merma es obligatorio".
