# SoftRestaurant — Sistema de Gestión de Restaurantes (LAN-First)

Sistema integral de gestión para restaurantes diseñado bajo arquitectura **Monolito Modular** con comunicación en tiempo real (**Socket.io**) y operación resiliente en red local (**LAN**), sin dependencia de internet para la operación diaria de salón, cocina (KDS) y caja.

## Funcionalidades principales

- **Salón y Toma de Pedidos (Mozo / QR):** Gestión de mesas con control de concurrencia (bloqueo pesimista para evitar colisiones entre mozos o clientes QR) y tolerancia a microcortes de Wi-Fi.
- **Cocina en Tiempo Real (KDS):** Pantalla de comandas con actualización instantánea vía WebSockets (`Socket.io`) y estados de preparación por plato.
- **Caja y Facturación:** Cobro por mesa, cierres de caja y soporte para integración con impresoras térmicas ESC/POS.
- **Inventario y Recetas:** Control de ingredientes, recetas por plato y descuentos automáticos de stock.
- **Autenticación Dual:** JWT estándar + acceso rápido por PIN de 4–6 dígitos para tablets compartidas en salón y cocina.
- **Documentación Arquitectónica:** Incluye especificación técnica y diagramas UML/BPMN de los módulos de Mozo y Chef en `Docs/`.

## Stack tecnológico

- **Backend:** Node.js, TypeScript, Express, Prisma ORM, PostgreSQL, Socket.io, JWT, Jest / Stryker.
- **Frontend:** React 18, TypeScript, Vite, Socket.io Client (enfoque PWA).
- **Infraestructura:** Docker y Docker Compose.

## Instalación y configuración

### 1. Clonar y configurar variables de entorno
```bash
git clone https://github.com/Oshiro20/SoftRestaurant.git
cd SoftRestaurant
cp .env.example .env
```
Edita `.env` con tus credenciales locales de PostgreSQL y un `JWT_SECRET` seguro.

### 2. Levantar con Docker Compose
```bash
docker-compose up -d --build
```

### 3. Ejecución manual en desarrollo
```bash
# Backend
cd backend
npm install
npm run prisma:generate
npm run prisma:migrate
npm run prisma:seed
npm run dev

# Frontend (en otra terminal)
cd frontend
npm install
npm run dev
```

## Variables de entorno (`.env.example`)

| Variable | Descripción |
| :--- | :--- |
| `PORT` | Puerto del servidor API (por defecto `4000`) |
| `DATABASE_URL` | Cadena de conexión PostgreSQL para Prisma |
| `JWT_SECRET` | Clave secreta para firmar tokens JWT |
| `JWT_EXPIRES_IN` | Tiempo de expiración del token (ej. `12h`) |
| `VITE_API_URL` | URL base de la API consumida por el frontend |
| `VITE_SOCKET_URL` | URL del servidor WebSocket (`Socket.io`) |

## Estado

🛠️ En desarrollo activo (MVP modular).
