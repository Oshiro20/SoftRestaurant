# 🍳 Documentación Arquitectónica, UML, BPMN y ERD — Módulo del Chef y Cocina KDS (SoftRestaurant)

---

## 📄 1. Auditoría del Ciclo de Vida del Chef / Cocinero (User Journey KDS)

El flujo de trabajo en la cocina a través del **Kitchen Display System (KDS)** comprende **5 etapas clave**:

```mermaid
graph LR
    A["1. Recepción de Comanda<br/>(Alerta Sonora 🎵)"] --> B["2. Clasificación por Estación<br/>(Caliente, Fría, Parrilla, Bar)"]
    B --> C["3. Inicio de Preparación<br/>(EN_COLA -> PREPARANDO)"]
    C --> D["4. Gestión de Tiempos & Avisos<br/>(🔥 Marcha / ⚡ Prioridad)"]
    D --> E["5. Despacho & Notificación<br/>(PREPARANDO -> LISTO)"]
```

| Etapa | Descripción Operativa | Estado Implementación | Componente Responsable |
|---|---|---|---|
| **1. Recepción Real-Time** | Recepción de comanda en 0ms con tono de alerta sonora | `100% IMPLEMENTADO` | [`CocinaKdsScreen.tsx`](file:///d:/PROYECTOS%202026/SoftRestaurant/frontend/src/components/CocinaKdsScreen.tsx) |
| **2. Filtrado por Estación** | Pestañas de filtrado: Cocina Caliente, Fría, Parrilla, Bar | `100% IMPLEMENTADO` | [`useKds.ts`](file:///d:/PROYECTOS%202026/SoftRestaurant/frontend/src/hooks/useKds.ts) |
| **3. Control de Estados** | Cambios de estado de plato en 0ms optimista | `100% IMPLEMENTADO` | [`CocinaService.ts`](file:///d:/PROYECTOS%202026/SoftRestaurant/backend/src/modules/cocina/application/CocinaService.ts) |
| **4. Alertas Mozo ↔ Chef** | Distintivos parpadeantes `🔥 MARCHA FONDOS` y `⚡ PRIORIDAD ALTA` | `100% IMPLEMENTADO` | [`CocinaKdsScreen.tsx`](file:///d:/PROYECTOS%202026/SoftRestaurant/frontend/src/components/CocinaKdsScreen.tsx) |
| **5. Lista 86 & Mermas** | Desactivación instantánea de platos agotados e inventario Kárdex | `100% IMPLEMENTADO` | [`cocinaRoutes.ts`](file:///d:/PROYECTOS%202026/SoftRestaurant/backend/src/modules/cocina/infrastructure/cocinaRoutes.ts) |

---

## 🏛️ 2. Modelo C4 & Diagramas de Arquitectura (Cocina KDS)

### 2.1 C1 — Diagrama de Contexto (Chef)

```mermaid
graph TD
    Mozo["👤 Mozo / Garzón"]
    Chef["🍳 Chef / Cocinero KDS"]
    Inventario["📦 Módulo de Inventario"]

    SoftRest["🏰 Sistema SoftRestaurant KDS"]

    Mozo -- "Envía comanda / Marcha fondos" --> SoftRest
    SoftRest -- "Notifica comanda (0ms WebSocket)" --> Chef
    Chef -- "Marca plato PREPARANDO / LISTO" --> SoftRest
    SoftRest -- "Toast audio + Badge listo" --> Mozo
    Chef -- "Registra merma / Plato agotado (Lista 86)" --> SoftRest
    SoftRest -- "Descuenta Kárdex / Deshabilita plato" --> Inventario
```

### 2.2 C2 — Diagrama de Contenedores

```mermaid
graph TB
    subgraph KDS_Frontend["🌐 Frontend KDS (React SPA)"]
        UI_KDS["📺 Pantalla KDS (CocinaKdsScreen)"]
        Audio_API["🎵 Web Audio API Alert Generator"]
    end

    subgraph Backend["⚡ Backend Express (Node.js - Port 3001)"]
        CocinaModule["🍳 Cocina Module"]
        InventarioModule["📦 Inventario Module"]
        WS_Server["📡 Socket.io Real-Time Emitter"]
    end

    subgraph Database["🗄️ Base de Datos Persistente"]
        PostgreSQL["🐘 PostgreSQL Database"]
    end

    UI_KDS -- "REST HTTP API" --> CocinaModule
    UI_KDS <--> |WebSockets 0ms| WS_Server
    CocinaModule -- "Prisma ORM" --> PostgreSQL
    CocinaModule -- "Descuento Receta" --> InventarioModule
```

---

## 🎨 3. Diagramas UML

### 3.1 Diagrama de Casos de Uso (Chef)

```mermaid
usecaseDiagram
    actor Chef as "🍳 Chef / Cocinero"

    usecase UC1 as "📺 Visualizar Comandas Agrupadas por Mesa"
    usecase UC2 as "🔍 Filtrar Comandas por Estación (Caliente/Fría/Parrilla)"
    usecase UC3 as "👨‍🍳 Cambiar Estado de Plato a PREPARANDO"
    usecase UC4 as "✅ Marcar Plato / Comanda Completa como LISTA"
    usecase UC5 as "🔥 Atender Señal de Marcha Fondos"
    usecase UC6 as "⚡ Atender Alerta de Prioridad Alta"
    usecase UC7 as "🚫 Desactivar Plato Agotado (Lista 86)"
    usecase UC8 as "📜 Registrar Merma de Cocción en Kárdex"
    usecase UC9 as "📖 Consultar Ficha Técnica / Receta del Plato"

    Chef --> UC1
    Chef --> UC2
    Chef --> UC3
    Chef --> UC4
    Chef --> UC5
    Chef --> UC6
    Chef --> UC7
    Chef --> UC8
    Chef --> UC9
```

### 3.2 Diagrama de Secuencia (Flujo KDS: Comanda -> Preparación -> Listo)

```mermaid
sequenceDiagram
    autonumber
    actor Mozo
    participant WS as Socket.io Server
    actor Chef
    participant KDS as Pantalla Cocina KDS
    participant API as CocinaController / Service
    participant DB as PostgreSQL

    Mozo->>WS: Emit 'pedido:nuevo'
    WS-->>KDS: Notificación instantánea (0ms) + Chime Audio 🎵
    KDS->>Chef: Despliega comanda en tarjeta VERDE
    
    Chef->>KDS: Clic "👨‍🍳 Empezar"
    KDS->>API: PATCH /api/cocina/detalle/:id/estado (PREPARANDO)
    API->>DB: Actualiza DetallePedido.estado = PREPARANDO
    API->>WS: Emit 'plato:estado_cambiado'
    
    Note over Chef, KDS: Chef cocina el plato (Timer KDS corriendo)
    
    Chef->>KDS: Clic "✅ Marcar Listo"
    KDS->>API: PATCH /api/cocina/detalle/:id/estado (LISTO)
    API->>DB: Actualiza DetallePedido.estado = LISTO + horaListo = NOW()
    API->>WS: Emit 'plato:listo'
    WS-->>Mozo: Toast "🍽️ Lomo Saltado Listo para Mesa 4" + Chime 🎵
```

### 3.3 Diagrama de Actividades (Proceso KDS)

```mermaid
stateDiagram-v2
    [*] --> ComandaRecibida: Ingresa nueva comanda KDS
    ComandaRecibida --> VerificarEstacion: Revisa si pertenece a su estación
    VerificarEstacion --> EnCola: Comanda en cola de espera (Timer Verde)
    
    EnCola --> IniciarPreparacion: Chef da clic en "Empezar"
    IniciarPreparacion --> EnPreparacion: Estado cambia a PREPARANDO (Timer corriendo)
    
    state EnPreparacion {
        [*] --> Cocinando
        Cocinando --> ConsultarReceta: Clic en 📖 Receta
        Cocinando --> AlertaMarcha: Recibe "🔥 MARCHA FONDOS"
        Cocinando --> AlertaPrioridad: Recibe "⚡ PRIORIDAD ALTA"
    }
    
    EnPreparacion --> FinalizarPlato: Clic en "✅ Marcar Listo"
    FinalizarPlato --> EmitirAvisoMozo: WebSocket emite 'plato:listo'
    EmitirAvisoMozo --> [*]: Plato listo para recojo
```

---

## 🔄 4. BPMN 2.0 — Diagrama de Proceso de Negocio de Cocina KDS

```mermaid
graph TD
    subgraph Piscina_Cocina["🏊 POOL: PROCESO DE PRODUCCIÓN Y DESPACHO DE COCINA KDS"]
        Start(("🟢 Inicio: Nueva Comanda")) --> A1["Recibir comanda en pantalla KDS"]
        A1 --> A2{"¿Corresponde a mi estación?"}
        A2 -- No --> A3["Filtrar comanda"]
        A2 -- Sí --> A4["Visualizar platos y observaciones (Sin sal, etc)"]
        A4 --> A5["Presionar '👨‍🍳 Empezar' (Estado: PREPARANDO)"]
        A5 --> A6["Iniciar cocción de platillos"]
        A6 --> A7{"¿Falta algún insumo durante servicio?"}
        A7 -- Sí --> A8["Presionar '🚫 Desactivar Plato Agotado (Lista 86)'"]
        A8 --> A9["Notificación instantánea a Mozo"]
        A7 -- No --> A10["Continuar preparación"]
        A9 --> A10
        A10 --> A11{"¿Se quemó / mermó insumo?"}
        A11 -- Sí --> A12["Registrar Merma de Cocción"]
        A11 -- No --> A13["Concluir platillos"]
        A12 --> A13
        A13 --> A14["Presionar '✅ Marcar Listo'"]
        A14 --> A15["Emisión WebSocket 'plato:listo' al mozo"]
        A15 --> End(("🔴 Fin: Despachado a Salón"))
    end
```

---

## 🗄️ 5. ERD — Diagrama Entidad-Relación de Cocina e Inventario

```mermaid
erDiagram
    DETALLE_PEDIDO ||--o{ PLATO : referencia
    PLATO ||--|{ RECETA : requiere
    RECETA ||--|| INGREDIENTE : consume
    INGREDIENTE ||--o{ MOVIMIENTO_INVENTARIO : registra

    DETALLE_PEDIDO {
        int id PK
        int pedidoId FK
        int platoId FK
        int cocineroId FK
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

    RECETA {
        int id PK
        int platoId FK
        int ingredienteId FK
        decimal cantidad
        string unidadMedida
    }

    INGREDIENTE {
        int id PK
        string nombre
        string unidadMedida
        decimal stockActual
        decimal stockMinimo
    }

    MOVIMIENTO_INVENTARIO {
        int id PK
        int ingredienteId FK
        int usuarioId FK
        enum tipo "ENTRADA, SALIDA_VENTA, MERMA, AJUSTE"
        decimal cantidad
        string motivo
        datetime fecha
    }
```
