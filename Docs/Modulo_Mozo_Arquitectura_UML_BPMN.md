# 📋 Documentación Arquitectónica, UML, BPMN y ERD — Módulo del Mozo (SoftRestaurant)

---

## 📄 1. Auditoría del Ciclo de Vida del Mozo (User Journey: Recepción -> Salida)

El ciclo de atención de un cliente en SoftRestaurant comprende **6 etapas operativas**. A continuación se audita el estado actual de implementación y las adiciones de valor:

```mermaid
graph LR
    A["1. Recepción & Asignación<br/>(Mesa LIBRE -> OCUPADA)"] --> B["2. Toma de Pedido<br/>(Categorías & Observaciones)"]
    B --> C["3. Envío & Monitoreo<br/>(Comanda a Cocina KDS)"]
    C --> D["4. Notificación & Entrega<br/>(🛎️ Listo -> ✅ Entregado)"]
    D --> E["5. Atención & Tiempos<br/>(🔥 Marcha / ⚡ Prioridad / Adiciones)"]
    E --> F["6. Pre-cuenta & Cobro<br/>(📄 Pre-cuenta -> Caja -> LIBRE)"]
```

| Etapa | Descripción Operativa | Estado Implementación | Componente Responsable |
|---|---|---|---|
| **1. Asignación de Mesa** | Selección de mesa en salón visual | `100% IMPLEMENTADO` | [`MesasMapa.tsx`](file:///d:/PROYECTOS%202026/SoftRestaurant/frontend/src/components/MesasMapa.tsx) |
| **2. Toma de Pedido** | Selección de platos, filtro por categoría, búsqueda y observaciones | `100% IMPLEMENTADO` | [`TomarPedidoModal.tsx`](file:///d:/PROYECTOS%202026/SoftRestaurant/frontend/src/components/TomarPedidoModal.tsx) |
| **3. Envío a KDS** | Registro en BD y notificación instantánea a cocina | `100% IMPLEMENTADO` | [`PedidoService.ts`](file:///d:/PROYECTOS%202026/SoftRestaurant/backend/src/modules/pedidos/application/PedidoService.ts) |
| **4. Notificación & Entrega** | Toast emergente, aviso `🛎️ LISTO PARA SERVIR` y botón `✅ Marcar Entregados` | `100% IMPLEMENTADO` | [`NotificacionesMozo.tsx`](file:///d:/PROYECTOS%202026/SoftRestaurant/frontend/src/components/NotificacionesMozo.tsx) |
| **5. Operaciones de Servicio** | Botón `🔥 Marchar Fondos`, `⚡ Prioridad Alta`, adición de bebidas/postres y `🔄 Mover Mesa` | `100% IMPLEMENTADO` | [`cocinaRoutes.ts`](file:///d:/PROYECTOS%202026/SoftRestaurant/backend/src/modules/cocina/infrastructure/cocinaRoutes.ts) |
| **6. Pre-cuenta & Cobro** | Emisión de pre-cuenta (`📄 Solicitar Pre-cuenta`), cambio a `PENDIENTE_PAGO` y liberación | `100% IMPLEMENTADO` | [`pedidoRoutes.ts`](file:///d:/PROYECTOS%202026/SoftRestaurant/backend/src/modules/pedidos/infrastructure/pedidoRoutes.ts) |

---

## 🏛️ 2. Modelo C4 & Diagramas de Arquitectura

### 2.1 C1 — Diagrama de Contexto del Sistema (Mozo)

```mermaid
graph TD
    Mozo["👤 Mozo / Garzón"]
    Cliente["👤 Cliente en Mesa"]
    Cocina["🍳 Cocinero / Chef (KDS)"]
    Caja["💰 Cajero / Admin"]

    SoftRest["🏰 Sistema SoftRestaurant<br/>(Monolito Modular)"]

    Cliente -- "Solicita atención / pedido" --> Mozo
    Mozo -- "Toma pedido, marcha fondos,<br/>solicita pre-cuenta" --> SoftRest
    SoftRest -- "Comanda KDS (0ms WebSocket)" --> Cocina
    Cocina -- "Notificación Plato Listo" --> SoftRest
    SoftRest -- "Toast + Badge 'Listo para servir'" --> Mozo
    Mozo -- "Sirve platos en mesa" --> Cliente
    Mozo -- "Solicita Pre-cuenta / Cobro" --> SoftRest
    SoftRest -- "Cobro & Cierre de Mesa" --> Caja
```

### 2.2 C2 — Diagrama de Contenedores

```mermaid
graph TB
    subgraph Frontend["🌐 Frontend (SPA React + Vite + CSS Vanilla)"]
        UI_Mozo["📱 App Mozo (MesasMapa & TomarPedidoModal)"]
        UI_Notif["🔔 NotificacionesMozo & Singleton Socket.io"]
    end

    subgraph Backend["⚡ Backend (Node.js Express + TypeScript - Port 3001)"]
        AuthModule["🔐 Auth Module"]
        MesaModule["🪑 Mesas Module"]
        PedidoModule["📝 Pedidos Module"]
        CocinaModule["🍳 Cocina Module"]
        SocketServer["📡 Socket.io Server (Real-Time Emitter)"]
    end

    subgraph Database["🗄️ Base de Datos Persistente"]
        PostgreSQL["🐘 PostgreSQL Database (Docker Volume)"]
    end

    UI_Mozo -- "HTTP REST JSON / API Client" --> PedidoModule
    UI_Mozo -- "HTTP REST JSON" --> MesaModule
    UI_Notif <--> |WebSockets (Real-time 0ms)| SocketServer
    PedidoModule -- "Prisma ORM" --> PostgreSQL
    CocinaModule -- "Prisma ORM" --> PostgreSQL
    SocketServer -- "Emites: pedido:nuevo, plato:listo, mesa:estado_cambiado" --> UI_Notif
```

### 2.3 C3 — Diagrama de Componentes (Módulo Pedidos & Mozo)

```mermaid
graph LR
    subgraph CapaPresentacion["Capa de Presentación (Infrastructure / Frontend)"]
        PC["PedidoController.ts"]
        PR["pedidoRoutes.ts"]
    end

    subgraph CapaAplicacion["Capa de Aplicación (Use Cases)"]
        PS["PedidoService.ts"]
    end

    subgraph CapaDominio["Capa de Dominio (Pure Rules)"]
        PST["PedidoStateTransition.ts"]
        IPR["IPedidoRepository.ts"]
    end

    subgraph CapaInfraestructura["Capa de Infraestructura (Prisma)"]
        PPR["PrismaPedidoRepository.ts"]
    end

    PR --> PC
    PC --> PS
    PS --> PST
    PS --> IPR
    PPR ..|> IPR
```

### 2.4 C4 — Diagrama de Despliegue (Entorno LAN Restaurante)

```mermaid
graph TD
    subgraph LAN_Restaurante["🌐 Red Local del Restaurante (LAN 192.168.1.X)"]
        TabletMozo["📱 Tablet / Smartphone Mozo<br/>(Chrome / Safari Web App)"]
        PC_Cocina["📺 Pantalla KDS Cocina<br/>(Smart TV / Monitor)"]
        PC_Servidor["💻 PC Servidor Principal Restaurante<br/>(Docker Compose Container: API + Postgres)"]
    end

    TabletMozo -- "WiFi LAN HTTP/WS Port 3001" --> PC_Servidor
    PC_Cocina -- "WiFi LAN HTTP/WS Port 3001" --> PC_Servidor
```

---

## 🎨 3. Diagramas UML

### 3.1 Diagrama de Casos de Uso (Mozo)

```mermaid
usecaseDiagram
    actor Mozo as "👤 Mozo"

    usecase UC1 as "🪑 Seleccionar Mesa en Salón"
    usecase UC2 as "📝 Tomar y Armar Pedido (Filtros & Obs)"
    usecase UC3 as "🚀 Confirmar y Enviar Comanda a KDS"
    usecase UC4 as "🔥 Marchar Fondos / Tiempos"
    usecase UC5 as "⚡ Solicitar Prioridad Alta"
    usecase UC6 as "🛎️ Recibir Notificación Plato Listo"
    usecase UC7 as "✅ Marcar Platos Entregados en Mesa"
    usecase UC8 as "🔄 Mover Comanda a Otra Mesa"
    usecase UC9 as "📄 Solicitar Pre-cuenta"

    Mozo --> UC1
    Mozo --> UC2
    Mozo --> UC3
    Mozo --> UC4
    Mozo --> UC5
    Mozo --> UC6
    Mozo --> UC7
    Mozo --> UC8
    Mozo --> UC9
```

### 3.2 Diagrama de Secuencia (Flujo Completo de Pedido -> Entrega -> Pre-cuenta)

```mermaid
sequenceDiagram
    autonumber
    actor Mozo
    participant UI as MesasMapa / TomarPedidoModal
    participant API as PedidoController / Service
    participant DB as PostgreSQL (Prisma)
    participant WS as Socket.io Server
    participant KDS as Pantalla Cocina KDS

    Mozo->>UI: Selecciona Mesa 2 y agrega platos
    UI->>API: POST /api/pedidos/ (crear) + /detalle
    API->>DB: Registra Pedido (BORRADOR)
    Mozo->>UI: Clic "Confirmar y Enviar a Cocina"
    UI->>API: POST /api/pedidos/:id/confirmar
    API->>DB: Actualiza Pedido (CONFIRMADO) y Mesa (OCUPADA)
    API->>WS: Emit 'pedido:nuevo' + 'mesa:estado_cambiado'
    WS-->>KDS: Notificación instantánea (0ms) -> Muestra comanda
    WS-->>UI: Mesa 2 cambia a color ROJO (OCUPADA)

    Note over KDS: Cocinero prepara y marca LISTO
    KDS->>API: PATCH /api/cocina/detalle/:id/estado (LISTO)
    API->>WS: Emit 'plato:listo'
    WS-->>UI: Sonido 🎵 + Toast + Badge '🛎️ LISTO PARA SERVIR' en Mesa 2

    Mozo->>UI: Lleva platos y clic "✅ Marcar Entregados"
    UI->>API: POST /api/cocina/entregar-platos
    API->>DB: DetallePedido.estado = ENTREGADO
    API->>WS: Emit 'mesa:platos_entregados'
    WS-->>UI: Limpia badge de la mesa

    Mozo->>UI: Clic "📄 Solicitar Pre-cuenta"
    UI->>API: POST /api/pedidos/:id/precuenta
    API->>WS: Emit 'mesa:estado_cambiado' (PENDIENTE_PAGO)
    WS-->>UI: Mesa cambia a color PURPURA (POR COBRAR)
```

### 3.3 Diagrama de Actividades (Proceso del Mozo)

```mermaid
stateDiagram-v2
    [*] --> ClienteLlega: Cliente ingresa al salón
    ClienteLlega --> SeleccionarMesa: Mozo ubica mesa libre
    SeleccionarMesa --> TomarPedido: Abre modal de comandero
    TomarPedido --> AgregarPlatos: Filtra por categoría y agrega items
    AgregarPlatos --> ConfirmarComanda: Clic "Confirmar y Enviar"
    ConfirmarComanda --> EsperandoCocina: Pedido enviado a KDS (Mesa OCUPADA)
    
    state EsperandoCocina {
        [*] --> EnPreparacion
        EnPreparacion --> MarcharFondos: Clic "🔥 Marchar Fondos"
        EnPreparacion --> SolicitarPrioridad: Clic "⚡ Prioridad Alta"
        EnPreparacion --> PlatoListo: Chef marca LISTO
    }

    PlatoListo --> NotificacionToast: Recibe Toast + Chime Audio 🎵
    NotificacionToast --> ServirEnMesa: Mozo lleva comida al cliente
    ServirEnMesa --> MarcarEntregado: Clic "✅ Marcar Entregados"
    MarcarEntregado --> SolicitarPrecuenta: Cliente solicita la cuenta
    SolicitarPrecuenta --> PrecuentaEmitida: Mesa pasa a PENDIENTE_PAGO
    PrecuentaEmitida --> CobroEnCaja: Cajero procesa pago
    CobroEnCaja --> [*]: Mesa vuelve a LIBRE
```

### 3.4 Diagrama de Clases (Dominio Mozo & Pedidos)

```mermaid
classDiagram
    class Mesa {
        +int id
        +int numero
        +int capacidad
        +EstadoMesa estado
    }

    class Pedido {
        +int id
        +int mesaId
        +int mozoId
        +EstadoPedido estado
        +OrigenPedido origen
        +DateTime fechaApertura
        +DateTime fechaCierre
        +confirmar()
        +solicitarPrecuenta()
    }

    class DetallePedido {
        +int id
        +int pedidoId
        +int platoId
        +int cantidad
        +EstadoDetalle estado
        +String observaciones
        +DateTime horaPedido
        +DateTime horaListo
    }

    class Plato {
        +int id
        +String nombre
        +Decimal precio
        +String categoria
        +String estacion
        +boolean disponible
    }

    class Usuario {
        +int id
        +String nombre
        +RolUsuario rol
        +String pinCode
    }

    Mesa "1" -- "0..*" Pedido : asignada
    Usuario "1" -- "0..*" Pedido : atiende
    Pedido "1" *-- "1..*" DetallePedido : contiene
    Plato "1" -- "0..*" DetallePedido : referencia
```

---

## 🔄 4. BPMN 2.0 — Diagrama de Proceso de Negocio del Mozo

```mermaid
graph TD
    subgraph Piscina_Mozo["🏊 POOL: PROCESO DE ATENCIÓN DE MOZO EN RESTAURANTE"]
        Start(("🟢 Inicio: Cliente Arriba")) --> A1["Asignar Mesa en Salón"]
        A1 --> A2["Tomar Pedido en Tablet/PWA"]
        A2 --> A3{"¿Tiene Observaciones?"}
        A3 -- Sí --> A4["Ingresar notas (sin sal, picante)"]
        A3 -- No --> A5["Confirmar Comanda"]
        A4 --> A5
        A5 --> A6["Enviar a Cocina KDS via Socket.io"]
        A6 --> A7["Monitorear Preparación"]
        A7 --> A8{"¿Mesa solicita Fondos o Apurar?"}
        A8 -- Marchar Fondos --> A9["Presionar '🔥 Marchar Fondos'"]
        A8 -- Prioridad --> A10["Presionar '⚡ Prioridad Alta'"]
        A8 -- Normal --> A11["Esperar Notificación"]
        A9 --> A11
        A10 --> A11
        A11 --> A12["Recibir Toast '🍽️ Plato Listo' + Chime"]
        A12 --> A13["Recoger platos de cocina y servir"]
        A13 --> A14["Presionar '✅ Marcar Entregados'"]
        A14 --> A15["Atender estancia del cliente"]
        A15 --> A16{"¿Solicita Pre-cuenta?"}
        A16 -- Sí --> A17["Presionar '📄 Solicitar Pre-cuenta'"]
        A17 --> A18["Entregar ticket pre-cuenta"]
        A18 --> A19["Dirigir cliente a Caja / Cobro"]
        A19 --> End(("🔴 Fin: Mesa Liberada"))
    end
```

---

## 🗄️ 5. ERD — Diagrama Entidad-Relación de la Base de Datos

```mermaid
erDiagram
    MESA ||--o{ PEDIDO : contiene
    USUARIO ||--o{ PEDIDO : atiende
    PEDIDO ||--|{ DETALLE_PEDIDO : incluye
    PLATO ||--o{ DETALLE_PEDIDO : especifica
    USUARIO ||--o{ CIERRE_CAJA : abre_cierra
    PEDIDO ||--o{ PAGO : liquida

    MESA {
        int id PK
        int numero UK
        int capacidad
        enum estado "LIBRE, PRE_OCUPADA, OCUPADA, PENDIENTE_PAGO"
    }

    PEDIDO {
        int id PK
        int mesaId FK
        int usuarioId FK "Mozo Responsable"
        enum estado "BORRADOR, CONFIRMADO, EN_PREPARACION, LISTO, ENTREGADO, CERRADO"
        enum origen "MOZO, QR_CLIENTE, DELIVERY"
        datetime fechaApertura
        datetime fechaCierre
    }

    DETALLE_PEDIDO {
        int id PK
        int pedidoId FK
        int platoId FK
        int cantidad
        enum estado "EN_COLA, PREPARANDO, LISTO, ENTREGADO"
        string observaciones
        datetime horaPedido
        datetime horaListo
    }

    PLATO {
        int id PK
        string nombre
        decimal precio
        string categoria
        string estacion
        boolean disponible
    }

    USUARIO {
        int id PK
        string nombre
        string email
        enum rol "ADMIN, MOZO, COCINERO, CAJERO"
        string pinCode
    }
```
