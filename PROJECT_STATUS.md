# Cubo - Estado del Proyecto

## 📊 Resumen General

| Métrica | Valor |
|---------|-------|
| Archivos totales | 90+ |
| Frontend | React + TypeScript + Tailwind |
| Backend | Express + TypeScript + Prisma |
| Base de datos | PostgreSQL (30+ tablas) |
| Dark Mode | Paleta neutral (refinado, tipo Onda) |

## 📁 Estructura del Proyecto

```
fudo-clone/
├── apps/
│   ├── api/                        # Backend
│   │   ├── src/
│   │   │   ├── config/
│   │   │   │   ├── database.ts     # Prisma client
│   │   │   │   └── env.ts          # Variables de entorno
│   │   │   ├── controllers/
│   │   │   │   ├── auth.controller.ts
│   │   │   │   ├── user.controller.ts
│   │   │   │   ├── product.controller.ts
│   │   │   │   ├── category.controller.ts
│   │   │   │   ├── order.controller.ts
│   │   │   │   ├── sale.controller.ts
│   │   │   │   ├── ticket.controller.ts
│   │   │   │   ├── table.controller.ts
│   │   │   │   ├── payment.controller.ts
│   │   │   │   ├── cashRegister.controller.ts
│   │   │   │   ├── expense.controller.ts
│   │   │   │   ├── supplier.controller.ts
│   │   │   │   ├── client.controller.ts
│   │   │   │   ├── report.controller.ts
│   │   │   │   ├── dashboard.controller.ts
│   │   │   │   ├── coupon.controller.ts
│   │   │   │   ├── reservation.controller.ts
│   │   │   │   ├── event.controller.ts
│   │   │   │   ├── stock.controller.ts
│   │   │   │   ├── task.controller.ts
│   │   │   │   ├── loyalty.controller.ts
│   │   │   │   └── upload.controller.ts
│   │   │   ├── middleware/
│   │   │   │   └── auth.ts
│   │   │   ├── routes/
│   │   │   │   ├── auth.routes.ts
│   │   │   │   ├── user.routes.ts
│   │   │   │   ├── product.routes.ts
│   │   │   │   ├── category.routes.ts
│   │   │   │   ├── order.routes.ts
│   │   │   │   ├── sale.routes.ts
│   │   │   │   ├── ticket.routes.ts
│   │   │   │   ├── table.routes.ts
│   │   │   │   ├── payment.routes.ts
│   │   │   │   ├── cashRegister.routes.ts
│   │   │   │   ├── expense.routes.ts
│   │   │   │   ├── supplier.routes.ts
│   │   │   │   ├── client.routes.ts
│   │   │   │   ├── report.routes.ts
│   │   │   │   ├── dashboard.routes.ts
│   │   │   │   ├── coupon.routes.ts
│   │   │   │   ├── reservation.routes.ts
│   │   │   │   ├── event.routes.ts
│   │   │   │   ├── stock.routes.ts
│   │   │   │   ├── task.routes.ts
│   │   │   │   ├── loyalty.routes.ts
│   │   │   │   └── upload.routes.ts
│   │   │   ├── utils/
│   │   │   │   └── helpers.ts
│   │   │   └── index.ts
│   │   ├── .env.example
│   │   └── package.json
│   └── web/                        # Frontend
│       ├── src/
│       │   ├── components/
│       │   │   ├── tasks/
│       │   │   │   ├── TaskItem.tsx
│       │   │   │   ├── TaskProgressBar.tsx
│       │   │   │   ├── TaskProfileCard.tsx
│       │   │   │   ├── TaskMonitorCard.tsx
│       │   │   │   └── TaskSuccessScreen.tsx
│       │   │   └── ui/
│       │   │       ├── StatCard.tsx
│       │   │       ├── DataTable.tsx
│       │   │       ├── ChartCard.tsx
│       │   │       ├── FilterBar.tsx
│       │   │       └── SearchableSelect.tsx
│       │   ├── hooks/
│       │   │   ├── useDebounce.ts
│       │   │   ├── usePagination.ts
│       │   │   ├── useExport.ts       # Exporta a .xlsx (SheetJS)
│       │   │   └── useConfirm.ts
│       │   ├── layouts/
│       │   │   ├── AuthLayout.tsx      # Dark mode toggle
│       │   │   └── DashboardLayout.tsx
│       │   ├── pages/
│       │   │   ├── Login.tsx
│       │   │   ├── Register.tsx
│       │   │   ├── PinLogin.tsx
│       │   │   ├── Dashboard.tsx
│       │   │   ├── POS.tsx
│       │   │   ├── Products.tsx
│       │   │   ├── Stock.tsx
│       │   │   ├── StockAnalytics.tsx
│       │   │   ├── Tables.tsx
│       │   │   ├── Clients.tsx
│       │   │   ├── Suppliers.tsx
│       │   │   ├── Expenses.tsx
│       │   │   ├── Reports.tsx        # Botón volver al Dashboard
│       │   │   ├── CashRegister.tsx
│       │   │   ├── Users.tsx
│       │   │   ├── Settings.tsx
│       │   │   ├── KitchenDisplay.tsx
│       │   │   ├── BarDisplay.tsx
│       │   │   ├── Tasks.tsx
│       │   │   ├── TaskManagement.tsx
│       │   │   ├── Loyalty.tsx
│       │   │   ├── Analytics.tsx      # Botón volver al Dashboard
│       │   │   ├── Coupons.tsx
│       │   │   ├── Reservations.tsx
│       │   │   ├── Events.tsx
│       │   │   ├── EventDetail.tsx
│       │   │   ├── EventSelection.tsx
│       │   │   └── InvoiceUpload.tsx
│       │   ├── stores/
│       │   │   ├── authStore.ts
│       │   │   ├── posStore.ts
│       │   │   ├── themeStore.ts
│       │   │   └── eventStore.ts
│       │   ├── lib/
│       │   │   └── api.ts
│       │   ├── App.tsx
│       │   ├── main.tsx
│       │   └── index.css
│       ├── index.html
│       ├── tailwind.config.js
│       ├── postcss.config.js
│       ├── tsconfig.json
│       ├── tsconfig.node.json
│       └── package.json
├── packages/
│   ├── database/
│   │   ├── prisma/
│   │   │   ├── schema.prisma
│   │   │   └── seed.ts
│   │   ├── .env.example
│   │   └── package.json
│   └── types/
│       ├── index.ts
│       └── package.json
├── package.json
├── tsconfig.base.json
├── info.txt
├── AGENTS.md
└── PROJECT_STATUS.md
```

## 🚀 Para Continuar (en otra PC)

### 1. Instalar dependencias
```bash
npm install
```

### 2. Configurar base de datos
```bash
cp packages/database/.env.example packages/database/.env
# Editar DATABASE_URL con tu conexión PostgreSQL
```

### 3. Generar Prisma y crear tablas
```bash
npm run db:generate
npm run db:push
```

### 4. Cargar datos de prueba
```bash
npm run db:seed
```

### 5. Configurar API
```bash
cp apps/api/.env.example apps/api/.env
```

### 6. Iniciar en desarrollo
```bash
npm run dev
```

## 🔑 Credenciales de Prueba

- **Email:** admin@restaurante.com
- **Password:** admin123

## 📊 Módulos Implementados

### ✅ Completados
1. **Dashboard** - KPIs, gráficos, métricas por período, eventos, accesos directos a Reportes y Analytics
2. **Punto de Venta** - Carrito, búsqueda, favoritos, filtros por tipo (Sin Alcohol/Con Alcohol/Comidas)
3. **Productos** - CRUD, categorías, stock, activar/desactivar, recetas con ml/gr según categoría
4. **Stock** - Ingredientes, movimientos, activar/desactivar, cascade, columna "Realizado por"
5. **Pedidos** - Estados, items, notas, cancelación, usuario asignado
6. **Mesas** - Salas, mapa, estados, transferencia
7. **Reservas** - Calendario, horarios, estados
8. **Eventos** - CRUD, tickets, check-in, métricas
9. **Clientes** - CRUD, cuentas corrientes
10. **Proveedores** - CRUD, cuentas corrientes
11. **Gastos** - CRUD, categorías, fechas
12. **Cupones** - Descuentos porcentaje/fijo
13. **Reportes** - Ventas, productos, gastos, stock, exportar .xlsx
14. **Analytics** - Análisis avanzado, comparativas
15. **Caja** - Apertura/cierre, movimientos con usuario, Caja 1 y Caja 2
16. **Cocina (KDS)** - Monitor digital, alertas con biper
17. **Barra (KDS)** - Pantalla de barra, escaneo QR para retiro
18. **Usuarios** - CRUD, roles, permisos, PIN
19. **Configuración** - Negocio, POS, notificaciones
20. **Upload** - Subida de archivos (imágenes)
21. **Dark Mode** - Paleta neutral refinada, toggle en Login y sidebar
22. **Tareas Diarias** - Checklist entrada/salida, grupos/sectores, monitor en tiempo real, historial
23. **Fidelización VIP** - Puntos por compra, niveles (Bronce/Plata/Oro/Platino), recompensas canjeables

### 🔗 Funcionalidades Avanzadas
- **Cascade Ingredient→Product**: Al desactivar ingrediente, se desactivan productos relacionados (directo + recetas)
- **Auto-desactivar ingrediente**: Si stock llega a 0, ingrediente se desactiva automáticamente
- **Auto-reactivar ingrediente**: Si stock vuelve a >0, ingrediente y productos se reactivan
- **Reactivar ingrediente**: Re-activa automáticamente productos si todos sus ingredientes están activos con stock
- **Imagen de producto**: Upload de foto con preview, preview en tabla y POS
- **Imagen de ingrediente**: Upload de foto desde Stock, edición de ingrediente con datos + foto
- **Fallback de imagen**: Si un producto no tiene foto pero su ingrediente sí, usa la del ingrediente
- **Persistencia de tabs**: useSearchParams mantiene la pestaña activa al recargar
- **Sorting de columnas**: Tablas con ordenamiento por columna
- **Filtros de movimiento**: Tipo de movimiento (Compra/Consumo/Ajuste/Merma/Devolución)
- **SearchableSelect**: Dropdowns con búsqueda para listas largas

### 📋 Sistema de Tareas Diarias
- **Checklist entrada/salida**: Tareas de ingreso bloquean egreso hasta completar todas
- **Grupos/sectores**: Cocina, Barra, Caja, etc. con tareas propias
- **Monitor en tiempo real**: Admin/gerente ve estado de todos los empleados (Socket.IO)
- **Historial diario**: Registro de qué tareas completó cada usuario cada día
- **Reset de jornada**: Reiniciar tareas de un usuario para el día actual
- **Pantalla de éxito**: Animación al completar todas las tareas
- **Asignación de grupos**: Admin/gerente asigna empleados a grupos
- **Roles**: Admin y gerente pueden gestionar tareas, empleados solo ven las suyas

### 🧮 Unidades de Receta por Tipo
- **BEBIDAS (BARRA/CAJA)**: Ingredientes en mililitros (ml)
- **COMIDAS (COCINA)**: Ingredientes en gramos (gr)
- El modal de receta muestra automáticamente la unidad según la categoría del producto

### 🎫 Sistema de Tickets (Flujo de Venta)
- **POS = Punto de Venta = Caja**: Todo se compra en caja, no hay delivery ni takeaway
- **Sin alcohol (CAJA)**: Cajero entrega en caja + emite ticket de compra
- **Con alcohol (BARRA)**: Bartender entrega en barra + ticket con QR para retiro
- **Comida (COCINA)**: Cocinero entrega en cocina + ticket con número de biper
- **Selección de caja**: Caja 1 o Caja 2 al cobrar
- **Tickets imprimibles**: Separados por zona de entrega (caja/barra/cocina)
- **QR para barra**: Código QR en ticket para que el cliente retire en barra
- **Biper para cocina**: Número de biper seleccionado por el cajero en el ticket
- **Venta en un paso**: El POS crea la venta + pago + genera tickets automáticamente

### 📈 Métricas Implementadas
- Ventas por día/semana/mes/año
- Ticket promedio por cliente
- Hora pico de ventas
- Rendimiento por usuario
- Margen de ganancia por producto
- Alertas de stock bajo
- Top productos vendidos
- Distribución de medios de pago
- Métricas por evento

### 🎫 Sistema de Fidelización VIP
- **Puntos por compra**: Configurables (1 punto por $1 por defecto)
- **Multiplicador por nivel**: Bronce x1, Plata x1.5, Oro x2, Platino x3
- **Niveles VIP**: Bronce → Plata → Oro → Platino (asignación automática por puntos acumulados)
- **Recompensas canjeables**: Descuentos fijos, porcentuales o beneficios especiales
- **Acumulación automática**: Al crear una venta con cliente asociado
- **Panel de gestión**: Configuración, niveles VIP, recompensas, estadísticas
- **Beneficio de nivel**: Acceso exclusivo según categoría VIP

### 🎨 Componentes UI
- `StatCard` - Tarjetas de estadísticas
- `DataTable` - Tablas con sorting
- `ChartCard` - Contenedor de gráficos
- `FilterBar` - Barra de filtros
- `SearchableSelect` - Dropdown con búsqueda

### 🪝 Hooks Personalizados
- `useDebounce` - Búsqueda optimizada
- `usePagination` - Paginación
- `useExport` - Exportación a .xlsx (SheetJS)
- `useConfirm` - Diálogos de confirmación

## 📋 Rastreo de Usuarios

### Quién realizó qué
| Entidad | Campo | Descripción |
|---------|-------|-------------|
| Factura | `userId` | Quién recibió y subió la factura/remito |
| Factura | `requestedById` | Quién realizó el pedido al proveedor |
| Movimiento de caja | `userId` | Quién realizó el movimiento (apertura/venta/cierre) |
| Stock movement | `userId` | Quién realizó el movimiento de stock |
| Pedido | `userId` | Quién creó el pedido (cajero) |

## 🛠️ Stack Tecnológico

### Frontend
- React 18
- TypeScript
- Tailwind CSS (dark mode: class-based)
- React Query (TanStack Query)
- Zustand (Estado global)
- Recharts (Gráficos)
- React Hook Form
- React Router DOM
- Socket.io Client
- Lucide React (iconos)
- xlsx (SheetJS) - Exportación Excel

### Backend
- Node.js
- Express
- TypeScript
- Prisma ORM
- PostgreSQL
- JWT (Autenticación)
- Bcrypt (Contraseñas)
- Socket.io (Real-time)

### Base de datos
- PostgreSQL (Neon cloud compatible)
- 30+ tablas con relaciones completas

## 🐛 Solución de Problemas

### Error de Prisma
```bash
npx prisma generate
npx prisma db push
```

### Error de TypeScript
```bash
npm run build --workspace=apps/api
npm run build --workspace=apps/web
```

### Puerto en uso
```bash
# Cambiar puerto en apps/api/.env
PORT=3002
```

### Dark mode no funciona
- Verificar que `darkMode: 'class'` esté en tailwind.config.js
- Verificar que el store `themeStore.ts` esté correctamente configurado
- Hard refresh (Ctrl+Shift+R) para limpiar caché

## 📞 Soporte

- **Documentación:** Ver archivos .md (PROJECT_STATUS.md, AGENTS.md)
- **Errores:** Revisar logs en consola
- **Base de datos:** Usar Prisma Studio (`npx prisma studio`)
