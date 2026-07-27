# 🍽️ Cubo - Entornos Unificados

Un sistema de punto de venta completo para restaurantes, inspirado en [Fudo](https://fu.do/es-ar/funcionalidades/).

## ✨ Características Principales

### 📊 Dashboard Completo
- KPIs en tiempo real
- Gráficos de ventas por hora/día/semana/mes
- Top productos vendidos
- Rendimiento del equipo
- Medios de pago
- Alertas de stock

### 🛒 Punto de Venta (POS)
- Búsqueda rápida con Ctrl+F
- Productos favoritos
- Selección de mesa visual
- Múltiples tipos de pedido (Mesa, Para llevar, Delivery)
- Notas del pedido
- Control de stock en tiempo real

### 📦 Gestión de Productos
- Categorías y subcategorías
- Modificadores y adicionales
- Control de stock
- Múltiples listas de precios
- Importación masiva

### 📋 Pedidos
- Flujo de estados (Pendiente → En preparación → Listo → Entregado)
- Notas y modificaciones
- Cancelación con registro

### 🪑 Mesas
- Salas y mapa de mesas
- Estados visuales (Libre, Ocupada, Esperando pago)
- Transferencia entre mesas

### 📅 Reservas
- Calendario visual
- Horarios disponibles
- Estados (Pendiente, Confirmada, Sentada)

### 🚗 Delivery
- Tracking de pedidos
- Estados de envío
- Información del cliente

### 💰 Finanzas
- Gestión de caja (Apertura/Cierre)
- Movimientos de caja
- Gastos por categoría
- Cuentas corrientes de clientes y proveedores

### 🏷️ Cupones
- Descuentos por porcentaje o monto fijo
- Vigencia y límite de usos
- Aplicación a productos específicos

### 📈 Reportes
- Ventas por período
- Productos más vendidos
- Análisis de rentabilidad
- Gastos por categoría
- Niveles de stock
- Exportación a CSV

### 👥 Usuarios
- Roles y permisos
- PIN de autorización
- Asignación de cajas

### 🍳 Monitor de Cocina (KDS)
- Pedidos digitales
- Tiempos de preparación
- Alertas sonoras

## 🛠️ Tecnologías

### Frontend
- React 18
- TypeScript
- Tailwind CSS
- React Query
- Zustand
- Recharts
- React Hook Form
- Socket.io Client

### Backend
- Node.js
- Express
- TypeScript
- Prisma ORM
- PostgreSQL
- JWT
- Socket.io

## 🚀 Instalación

### 1. Clonar el repositorio
```bash
git clone <repository-url>
cd fudo-clone
```

### 2. Instalar dependencias
```bash
npm install
```

### 3. Configurar base de datos
```bash
cp packages/database/.env.example packages/database/.env
# Editar DATABASE_URL con tu conexión PostgreSQL
```

### 4. Generar Prisma Client
```bash
npm run db:generate
```

### 5. Crear tablas en la BD
```bash
npm run db:push
```

### 6. Cargar datos de prueba
```bash
npm run db:seed
```

### 7. Configurar API
```bash
cp apps/api/.env.example apps/api/.env
```

### 8. Iniciar en desarrollo
```bash
npm run dev
```

## 🔑 Credenciales de Prueba

- **Email:** admin@restaurante.com
- **Password:** admin123

## 📁 Estructura del Proyecto

```
fudo-clone/
├── apps/
│   ├── api/                    # Backend
│   │   ├── src/
│   │   │   ├── config/         # Configuración
│   │   │   ├── controllers/    # Lógica de negocio
│   │   │   ├── middleware/     # Auth, validación
│   │   │   ├── routes/        # Endpoints API
│   │   │   └── utils/         # Helpers
│   │   └── package.json
│   └── web/                    # Frontend
│       ├── src/
│       │   ├── components/     # Componentes UI
│       │   ├── hooks/         # Custom hooks
│       │   ├── layouts/       # Layouts
│       │   ├── pages/         # Páginas
│       │   ├── stores/        # Estado global
│       │   └── lib/           # API client
│       └── package.json
├── packages/
│   ├── database/               # Prisma schema + seed
│   └── types/                  # Tipos compartidos
├── package.json                # Root workspace
├── AGENTS.md                   # Convenciones de código
├── MEMORY.md                   # Memoria del proyecto
└── PROJECT_STATUS.md           # Estado actual
```

## 📊 Módulos Implementados

| Módulo | Estado | Descripción |
|--------|--------|-------------|
| Dashboard | ✅ | KPIs, gráficos, métricas |
| Punto de Venta | ✅ | Carrito, productos, búsqueda |
| Productos | ✅ | CRUD, categorías, stock |
| Pedidos | ✅ | Estados, items, notas |
| Mesas | ✅ | Salas, mapa, estados |
| Reservas | ✅ | Calendario, horarios |
| Delivery | ✅ | Tracking, estados |
| Clientes | ✅ | CRUD, cuentas corrientes |
| Proveedores | ✅ | CRUD, cuentas corrientes |
| Gastos | ✅ | CRUD, categorías |
| Cupones | ✅ | Descuentos |
| Reportes | ✅ | Ventas, productos, gastos |
| Analytics | ✅ | Análisis avanzado |
| Caja | ✅ | Apertura/cierre |
| Cocina | ✅ | Monitor digital |
| Usuarios | ✅ | Roles, permisos |
| Configuración | ✅ | Ajustes del sistema |

## 📝 Comandos Útiles

```bash
# Desarrollo
npm run dev

# Base de datos
npm run db:generate
npm run db:push
npm run db:seed

# Build
npm run build

# Prisma Studio
npx prisma studio
```

## 🐛 Solución de Problemas

### Error de Prisma
```bash
npx prisma generate
npx prisma db push
```

### Puerto en uso
```bash
# Cambiar en apps/api/.env
PORT=3002
```

### Limpiar caché
```bash
rm -rf node_modules
rm -rf apps/*/node_modules
rm -rf packages/*/node_modules
npm install
```

## 📄 Documentación

- `PROJECT_STATUS.md` - Estado del proyecto y estructura
- `MEMORY.md` - Memoria y contexto del proyecto
- `AGENTS.md` - Convenciones de código
- `info.txt` - Requisitos originales

## 📄 Licencia

MIT
