# Especificación Técnica — Sistema de Gestión de Restaurante (MVP)

**Alcance:** Módulos núcleo — Pedidos/Salón (P1), Cocina/KDS (P2), Facturación/Caja (P3), Inventario (P5)  
**Equipo:** 2 desarrolladores | **Plazo:** 1.5 - 2 meses | **Contexto:** Producto real para un restaurante con arquitectura resiliente en red local (LAN)

---

## 1. Stack Tecnológico

| Capa | Tecnología | Justificación |
|---|---|---|
| Frontend | **React** (Progressive Web App - PWA) | Un solo lenguaje (JS/TS) en todo el stack; instalable en tablets/iPads sin tienda de apps; almacenamiento local en `IndexedDB` para tolerancia a fallos de Wi-Fi |
| Backend | **Node.js + Express** | Ligero, corre bien en la mini PC del restaurante; excelente manejo de concurrencia e I/O en tiempo real |
| Base de datos | **PostgreSQL** | Maneja escrituras concurrentes (varios mozos y clientes QR a la vez) con transacciones atómicas |
| Tiempo real | **Socket.io** + **Web Audio API** | Notificaciones instantáneas cocina↔mozo↔caja sin refrescar pantalla y alertas sonoras configurables en cocina (KDS) |
| Contenedores | **Docker + Docker Compose** | Despliegue consistente e igual en dev y en la PC del restaurante (Windows 10, i5, 8GB RAM) |
| Autenticación | **JWT** + **PIN rápido (4-6 dígitos)** | JWT estándar para persistencia; PIN de acceso rápido para tablets compartidas por mozos y cocineros |
| ORM | **Prisma** | Migraciones versionadas y tipado seguro con TypeScript, reduce errores en el modelo de datos |
| Impresión (Opcional) | **ESC/POS** (`node-escpos`) | Comunicación directa vía red/USB con ticketeras térmicas de comanda y pre-cuenta |

**Infraestructura:** Servidor local (LAN) en la PC del restaurante, sin dependencia de internet para operar la toma de pedidos, KDS de cocina ni cobro en caja. Internet solo para funciones secundarias (envío de boleta por WhatsApp/correo, respaldo en la nube opcional).

---

## 2. Arquitectura

```mermaid
graph TD
    subgraph Dispositivos["Dispositivos en Wi-Fi Local"]
        T1[Tablet Mozo]
        T2["Tablet / Monitor Cocina (KDS)"]
        T3[PC / Tablet Caja]
        T4[Celular Cliente - QR Autogestión]
    end

    subgraph Servidor["Servidor Local (PC del Restaurante)"]
        FE[React PWA servida por Nginx/Express]
        BE[API REST - Node/Express]
        WS[Socket.io - Eventos Tiempo Real]
        DB[(PostgreSQL)]
        IMP[Módulo Impresión ESC/POS]
    end

    subgraph Perifericos["Periféricos Local"]
        PR1[Ticketera Térmica Cocina]
        PR2[Ticketera Térmica Caja]
    end

    T1 & T2 & T3 & T4 -->|HTTP/HTTPS local| FE
    FE --> BE
    T1 & T2 & T3 & T4 -->|WebSocket| WS
    BE --> DB
    WS --> DB
    BE -.-> IMP
    IMP -.-> PR1 & PR2
    BE -.->|Opcional, con internet| EXT[WhatsApp / Correo API]
```

**Patrón:** Monolito modular. Módulos internos separados por dominio: `pedidos`, `cocina`, `facturacion`, `inventario`, `auth`.

### 2.1 Resiliencia en Red Local (LAN)
- **Tolerancia a microcortes de Wi-Fi:** Si una tablet pierde señal momentáneamente, la PWA guarda las acciones en `IndexedDB` y reconecta automáticamente con Socket.io sincronizando los cambios pendientes sin perder la comanda.
- **Concurrencia en Mesas:** El servidor aplica transacciones con bloqueo pesimista (`SELECT FOR UPDATE`) para evitar que dos mozos o un cliente QR ocupen la misma mesa en el mismo milisegundo.

---

## 3. Modelo de Datos (ERD)

```mermaid
erDiagram
    USUARIO ||--o{ PEDIDO : toma
    USUARIO ||--o{ MOVIMIENTO_INVENTARIO : registra
    USUARIO ||--o{ CIERRE_CAJA : realiza
    MESA ||--o{ PEDIDO : tiene
    PEDIDO ||--|{ DETALLE_PEDIDO : contiene
    PEDIDO ||--o{ PAGO : recibe
    PEDIDO ||--o| BOLETA : genera
    PLATO ||--o{ DETALLE_PEDIDO : referencia
    PLATO ||--|{ RECETA : requiere
    INGREDIENTE ||--|{ RECETA : usado_en
    INGREDIENTE ||--o{ MOVIMIENTO_INVENTARIO : afecta
    USUARIO ||--o{ DETALLE_PEDIDO : prepara

    USUARIO {
        int id PK
        string nombre
        string email
        string pin_code "PIN rápido 4-6 dígitos"
        string password_hash
        enum rol "admin, mozo, cocinero, cajero"
        boolean activo
    }
    MESA {
        int id PK
        int numero
        int capacidad
        enum estado "LIBRE, PRE_OCUPADA, OCUPADA, PENDIENTE_PAGO, MANTENIMIENTO"
    }
    PEDIDO {
        int id PK
        int mesa_id FK
        int mozo_id FK "Nullable para QR"
        string cliente_nombre "Nullable"
        string cliente_telefono "Nullable"
        enum origen "MOZO, QR_AUTOGESTION, DELIVERY, LLEVAR"
        enum estado "BORRADOR, CONFIRMADO, EN_PREPARACION, LISTO, ENTREGADO, CERRADO, CANCELADO"
        datetime fecha_apertura
        datetime fecha_cierre
    }
    DETALLE_PEDIDO {
        int id PK
        int pedido_id FK
        int plato_id FK
        int cocinero_id FK "Nullable"
        int cantidad
        enum estado "en_cola, preparando, listo, entregado, cancelado"
        string observaciones
        string motivo_cancelacion "Nullable"
        datetime hora_pedido
        datetime hora_listo
        datetime hora_entregado
    }
    PLATO {
        int id PK
        string nombre
        decimal precio
        enum categoria "entradas, fondos, bebidas, postres, otros"
        boolean disponible
        string estacion "cocina_caliente, cocina_fria, parrilla, bar"
    }
    RECETA {
        int id PK
        int plato_id FK
        int ingrediente_id FK
        decimal cantidad
        string unidad_medida "ej. gramos, ml, unidades"
        decimal factor_conversion "ej. 0.001 para convertir gramos a kg"
    }
    INGREDIENTE {
        int id PK
        string nombre
        string unidad_medida "ej. kg, litros, unidades"
        decimal stock_actual
        decimal stock_minimo
    }
    MOVIMIENTO_INVENTARIO {
        int id PK
        int ingrediente_id FK
        int usuario_id FK
        enum tipo "ENTRADA, SALIDA_VENTA, MERMA, AJUSTE"
        decimal cantidad
        string motivo
        datetime fecha
    }
    PAGO {
        int id PK
        int pedido_id FK
        int usuario_id FK
        enum metodo "efectivo, tarjeta, yape, plin"
        decimal monto
        decimal vuelto
        datetime fecha
    }
    BOLETA {
        int id PK
        int pedido_id FK
        string numero
        decimal total
        string pdf_url
        datetime fecha
    }
    CIERRE_CAJA {
        int id PK
        int usuario_id FK
        decimal monto_apertura
        decimal monto_cierre
        decimal total_efectivo
        decimal total_tarjeta
        decimal total_yape_plin
        decimal diferencia
        datetime fecha
    }
```

---

### 3.1 Reglas de Negocio

| # | Regla |
|---|---|
| RN01 | Una mesa solo puede tener un pedido en estado `CONFIRMADO` o `EN_PREPARACION` simultáneamente. |
| RN02 | El stock de los ingredientes se descuenta automáticamente según la receta y su `factor_conversion` al confirmar el pedido. |
| RN03 | Si el stock de algún ingrediente de la receta es insuficiente, el plato se marca automáticamente como `disponible: false`. |
| RN04 | Un pedido no puede cerrarse mientras tenga ítems en estado `en_cola` o `preparando`. |
| RN05 | Solo el rol `administrador` puede gestionar platos, recetas, precios y factores de conversión de unidades. |
| RN06 | Toda merma requiere un motivo obligatorio registrado por usuario autenticado. |
| RN07 | El cierre de caja exige que todos los pedidos del turno estén en estado `CERRADO` o `PENDIENTE_PAGO` justificado. |
| RN08 | La suma de pagos registrados debe ser igual o mayor al monto total del pedido para procesar el cierre del pedido. |
| RN09 | El vuelto se calcula automáticamente para pagos en efectivo mayores al monto a pagar. |
| RN10 | El estado de un `DETALLE_PEDIDO` avanza en secuencia: `en_cola` → `preparando` → `listo` → `entregado`. |
| RN11 | Solo el cocinero/KDS puede cambiar estado a `preparando` y `listo`; solo el mozo puede marcar `entregado`. |
| RN12 | **(QR Autogestión):** Al escanear el QR, la mesa pasa a `PRE_OCUPADA`. Si no se confirma pedido en 5 minutos, vuelve automáticamente a `LIBRE`. |
| RN13 | **(Seguridad QR):** Si una mesa está en estado `OCUPADA`, escaneos QR adicionales mostrarán únicamente la vista en solo lectura de la cuenta activa. |
| RN14 | **(Cancelación):** Si se cancela un plato en estado `preparando`, el sistema exige motivo y registra automáticamente una `MERMA` de insumos si ya fueron procesados. |
| RN15 | **(Alerta KDS):** Si un pedido supera los 15 minutos en estado `en_cola` o `preparando`, el KDS destaca la tarjeta en color rojo y emite un tono de alerta. |

---

## 4. Casos de Uso (por actor)

| Actor | Casos de uso principales |
|---|---|
| **Mozo** | Login rápido por PIN · Abrir mesa · Tomar pedido · Enviar pedido a cocina/KDS · Recibir alerta de plato listo · Marcar entregado · Solicitar pre-cuenta |
| **Cocinero / KDS** | Login rápido por PIN · Ver tarjetas de comandas ordenadas por tiempo (FIFO) · Filtrar por estación (Parrilla/Fríos/Calientes) · Avanzar estado del plato (`Preparando`/`Listo`) · Registrar merma |
| **Cajero** | Abrir turno de caja · Consultar cuenta de mesa · Procesar pago (Efectivo/Tarjeta/Yape/Plin) · Generar e imprimir comprobante · Cerrar turno (arqueo) |
| **Cliente (QR)** | Escanear QR de mesa · Visualizar carta digital interactiva · Agregar al carrito · Confirmar pedido · Consultar estado de preparación en tiempo real |
| **Administrador** | Gestionar usuarios y PINs · Administrar menú, recetas e inventario · Consultar reporte de ventas, cierres y mermas |

---

## 5. Historias de Usuario (Ejemplos claves)

**HU-01 — Tomar pedido desde tablet mozo**
> Como mozo, quiero registrar el pedido seleccionando platos del menú con un par de taps para que el KDS de cocina lo reciba al instante.
> *Criterios de aceptación:* No permite seleccionar platos sin stock; el pedido aparece en el KDS de cocina en menos de 1 segundo tras confirmarse.

**HU-02 — Gestión KDS de cocina en tablet táctil**
> Como cocinero, quiero ver en la tablet de cocina los platos pendientes organizados en tarjetas gigantes con código de colores por tiempo transcurrido, para priorizar la preparación sin usar papeles.
> *Criterios de aceptación:* Tarjetas dinámicas con temporizador; actualización vía WebSocket; avance de estado con un solo tap; alerta sonora al ingresar nuevo pedido.

**HU-03 — Notificación de plato listo al mozo**
> Como mozo, quiero recibir una notificación silenciosa/vibración en mi tablet cuando el KDS marque un plato como listo, para servirlo caliente al cliente.
> *Criterios de aceptación:* La notificación llega en menos de 1 segundo y especifica mesa, plato y tiempo de salida.

**HU-04 — Descuento automático con conversión de unidades**
> Como administrador, quiero que al vender un plato se descuenten los insumos convirtiendo automáticamente las unidades de la receta (ej. gramos) a las unidades de almacén (ej. kg).
> *Criterios de aceptación:* Aplica `factor_conversion`; genera alerta automática de stock mínimo.

---

## 6. Diseño UI/UX y Especificaciones KDS

### 6.1 Principios de Diseño
- **Pantallas bajo presión (Mozo / KDS Cocina / Caja):** Diseñadas para operar a una mano o con dedos húmedos/apurados. Botones táctiles grandes (mínimo 48x48px), sin menús desplegables profundos.

### 6.2 Especificaciones detalladas del KDS (Tablet / Monitor Cocina)
- **Modo Oscuro / Alto Contraste:** Para facilitar la lectura en entornos con humo o iluminación cambiante de cocina.
- **Diseño basado en Tarjetas (Kanban Gastronómico):**
  - Encabezado: N° de Mesa, Origen (Mozo o QR), Mesero, Tiempo Transcurrido.
  - Cuerpo: Lista de platos con observaciones (ej. *"Sin cebolla"*, *"Término medio"*).
  - Pie de tarjeta: Botón de acción grande `[ EMPEZAR ]` / `[ LISTO ]`.
- **Código de Colores por Temporizador:**
  - 🟢 **Verde:** < 10 minutos transcurridos.
  - 🟡 **Amarillo:** 10 a 15 minutos transcurridos.
  - 🔴 **Rojo (Alerta):** > 15 minutos transcurridos + pulso visual.
- **Filtro por Estación:** Posibilidad de filtrar el KDS según el área de la cocina (`Cocina Caliente`, `Parrilla`, `Cocina Fría`, `Bar`).
- **Resistencia física recomendada:** Tablet de 10.5" o monitor táctil de 15" montado en pared VESA, protegido con funda anti-salpicaduras (IP65) y mica protectora lavable.

---

## 7. API (REST + WebSockets)

### 7.1 Endpoints REST Principales

| Método | Endpoint | Descripción | Rol |
|---|---|---|---|
| POST | `/auth/login` | Login estándar (Email + Password) | Público |
| POST | `/auth/login-pin` | Login rápido en tablet (PIN 4-6 dígitos) | Mozo / Cocinero / Cajero |
| GET | `/mesas` | Listar mesas y sus estados | Todos |
| POST | `/pedidos` | Crear pedido (mesa + detalle + origen) | Mozo / Cliente QR |
| PATCH | `/pedidos/:id/detalle/:detalleId/estado` | Cambiar estado de plato (`preparando`, `listo`, `entregado`) | Cocinero / Mozo |
| GET | `/pedidos/cocina` | Obtener comandas activas para KDS | Cocinero |
| POST | `/pedidos/:id/pago` | Registrar pago (efectivo/tarjeta/Yape/Plin) | Cajero |
| POST | `/pedidos/:id/boleta` | Generar e imprimir comprobante | Cajero |
| GET | `/platos` | Listar catálogo de platos | Todos |
| POST | `/platos` / `PATCH /platos/:id` | Gestionar menú, recetas y factores de conversión | Admin |
| GET | `/inventario` | Consultar stock de insumos | Admin / Cocinero |
| POST | `/inventario/merma` | Registrar merma de insumo | Cocinero / Admin |
| POST | `/caja/apertura` / `/caja/cierre` | Gestión de turno de caja | Cajero |

### 7.2 Eventos WebSocket (Socket.io)

| Evento | Emisor → Receptor | Payload |
|---|---|---|
| `pedido:nuevo` | Backend → KDS Cocina | Detalle del pedido, mesa, hora, observaciones |
| `plato:listo` | KDS Cocina → Mozo | Mesa, plato, hora de listo |
| `plato:entregado` | Tablet Mozo → KDS / Sala | Confirmación de entrega |
| `mesa:estado_cambiado` | Backend → Todos | Cambio de estado (`LIBRE`, `PRE_OCUPADA`, `OCUPADA`, `PENDIENTE_PAGO`) |
| `kds:alerta_tiempo` | Backend → KDS Cocina | Alerta por pedido retrasado (>15 min) |

---

## 8. Planificación (Scrum) — 6 Sprints de 1 semana (1.5 meses)

| Sprint | Objetivo | Entregable |
|---|---|---|
| **1** | Setup + Auth + Mesas + Carta | Repo, Docker Compose, DB Postgres, Login JWT/PIN, CRUD Mesas y Menú |
| **2** | Módulo Pedidos Sala (Mozo) | Toma de pedidos desde PWA Mozo, carrito, envio a backend |
| **3** | Módulo KDS Cocina (Tablet) | Dashboard KDS en tablet táctil, Socket.io en tiempo real, alertas sonoras, cambio de estados |
| **4** | Módulo Inventario + Recetas | Recetas con `factor_conversion`, descuento automático, alertas de stock mínimo y mermas |
| **5** | Módulo Caja + Facturación | Pre-cuenta, métodos de pago, boleta/ticketera térmica, apertura y cierre de caja |
| **6** | QR Autogestión + Testing + Despliegue | Canal QR clientes, pruebas end-to-end en LAN local, despliegue en PC del restaurante y capacitación |

---

## 9. Desarrollo y Buenas Prácticas

- **Control de Versiones:** Git con `main`, `develop` y ramas por característica (`feature/kds-cocina`, `feature/pedidos-mozo`).
- **Commits:** Conventional Commits (`feat:`, `fix:`, `refactor:`).
- **Variables de Entorno:** `.env` configurado por ambiente.
- **Docker Compose:** Servicios para `backend`, `frontend`, `db` con volúmenes persistentes en PostgreSQL.

---

## 10. Testing y Control de Calidad

| Tipo | Qué cubre | Herramienta |
|---|---|---|
| Unitario | Reglas de negocio (cálculo de vuelto, conversión de unidades, reglas de estado) | Jest |
| Integración | Endpoints REST y eventos Socket.io contra BD de pruebas | Jest + Supertest |
| UAT (Aceptación) | Pruebas operativas guiadas con personal real (mozos, cocineros con tablet, cajero) | Pruebas de campo 2 días antes del lanzamiento |

---

## 11. Despliegue e Instalación Local

1. Instalar Docker Desktop en la PC Servidor del restaurante.
2. Clonar el repositorio y configurar el archivo `.env` de producción.
3. Ejecutar `docker-compose up -d`.
4. Configurar IP fija en la PC Servidor dentro de la red Wi-Fi local (ej. `192.168.1.100`).
5. Configurar inicio automático del contenedor al encender la PC.
6. Respaldos diarios automáticos de PostgreSQL con script `pg_dump`.

---

## 12. Mantenimiento y Soporte Post-Lanzamiento

- Acompañamiento presencial durante los primeros 3 días de servicio.
- Canal directo de soporte técnico por WhatsApp.
- Monitoreo periódico de respaldos de base de datos.
