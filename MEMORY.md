# MEMORY.md - Cubo Project Memory

## 📅 Project Timeline

- **Start Date**: July 21, 2026
- **Status**: In Development
- **Last Updated**: July 21, 2026

## 👤 User Context

### Original Request (Spanish)
> "vamos a crear un clon de FUDO https://fu.do/es-ar/funcionalidades/"

### Requirements from info.txt
1. **Fácil de usar para todos** - Must be easy for all restaurant staff
2. **Lo más completo en métricas** - Most complete metrics possible
3. **Información completa por evento, finde, semana, mes, año** - Complete info by event, weekend, week, month, year
4. **Fácil de administrar** - Easy to administer
5. **Que la parte interna tenga todo fácil prolijo de pagos, cuentas, proveedores** - Internal part should have everything neat for payments, accounts, suppliers
6. **Sistema de usuarios, roles bien armado** - Well-built user/roles system
7. **Todo lo más completo y fácil de usar** - Everything as complete and easy to use as possible
8. **Que el soft haga la mayoría de cosas para que se tenga todo fácil y rápido** - Software should do most things to keep everything easy and fast

## 🎯 Key Decisions

### Architecture
- **Monorepo** with npm workspaces
- **React + Express** (not Next.js for flexibility)
- **Prisma ORM** for type-safe database
- **PostgreSQL** for production-grade database
- **Tailwind CSS** for rapid UI development
- **Recharts** for beautiful charts

### Design Philosophy
- **Mobile-first** responsive design
- **Keyboard shortcuts** for power users (Ctrl+F for search)
- **Visual indicators** for all states
- **Real-time updates** with Socket.io
- **Export to CSV** for all reports

## 📊 Implemented Features

### Core Modules (17 total)
1. ✅ Dashboard - KPIs, charts, trends
2. ✅ Point of Sale - Cart, products, favorites, search
3. ✅ Products - CRUD, categories, stock, modifiers
4. ✅ Orders - Status flow, items, notes
5. ✅ Tables - Rooms, floor map, transfers
6. ✅ Reservations - Calendar, time slots
7. ✅ Delivery - Tracking, status updates
8. ✅ Clients - CRUD, accounts
9. ✅ Suppliers - CRUD, accounts
10. ✅ Expenses - CRUD, categories
11. ✅ Coupons - Percentage/fixed discounts
12. ✅ Reports - Sales, products, expenses, stock
13. ✅ Analytics - Advanced analysis, comparisons
14. ✅ Cash Register - Open/close, movements
15. ✅ Kitchen Display (KDS) - Digital orders
16. ✅ Users - CRUD, roles, permissions, PIN
17. ✅ Settings - Business, POS, notifications

### UI Components Created
- `StatCard` - KPI display with trends
- `DataTable` - Sortable tables
- `ChartCard` - Chart containers
- `FilterBar` - Search and filters

### Custom Hooks Created
- `useDebounce` - Search optimization
- `usePagination` - Table pagination
- `useExport` - CSV/JSON export
- `useConfirm` - Confirmation dialogs

## 🔧 Technical Details

### Database Schema (30+ tables)
- Users, Roles, Businesses
- Categories, Products, Ingredients, Recipes
- Rooms, Tables, Orders, Order Items
- Payments, Payment Methods
- Cash Registers, Shifts
- Expenses, Suppliers, Clients
- Coupons, Reservations
- Tips, Notifications
- Price Lists, Delivery Drivers

### API Endpoints (15+ routes)
- `/api/auth` - Authentication
- `/api/users` - User management
- `/api/products` - Product CRUD
- `/api/categories` - Category management
- `/api/orders` - Order management
- `/api/tables` - Table management
- `/api/payments` - Payment processing
- `/api/cash-registers` - Cash register operations
- `/api/expenses` - Expense tracking
- `/api/suppliers` - Supplier management
- `/api/clients` - Client management
- `/api/reports` - Report generation
- `/api/dashboard` - Dashboard data
- `/api/coupons` - Coupon management
- `/api/reservations` - Reservation management

### Frontend Pages (19 pages)
- Login, Register
- Dashboard
- POS (Point of Sale)
- Products, Orders, Tables
- Clients, Suppliers, Expenses
- Reports, Analytics
- Cash Register, Kitchen Display
- Users, Settings
- Delivery, Coupons, Reservations

## 🐛 Known Issues

None currently identified.

## 📝 TODO / Future Enhancements

### High Priority
- [ ] Complete payment integration (Mercado Pago)
- [ ] Add receipt printing support
- [ ] Implement inventory counting feature

### Medium Priority
- [ ] Add multi-language support (i18n)
- [ ] Implement offline mode
- [ ] Add automated backups

### Low Priority
- [ ] Create React Native mobile app
- [ ] Add audit logging
- [ ] Implement public API for integrations

## 💡 User Preferences

- **Language**: Spanish (user communicates in Spanish)
- **Communication**: Direct, wants complete solutions
- **Focus**: Ease of use, metrics, reports
- **Style**: Professional, modern UI

## 🔐 Credentials

### Test User
- **Email**: admin@restaurante.com
- **Password**: admin123

### Database
- **URL**: See packages/database/.env

## 📚 References

- Original FUDO site: https://fu.do/es-ar/funcionalidades/
- Project status: PROJECT_STATUS.md
- User requirements: info.txt

## 🎨 Branding

- **Primary Color**: #FF6B35 (Orange)
- **App Name**: Fudo Clone
- **Logo**: Custom (not implemented yet)

## 🚀 Deployment

### Development
```bash
npm run dev
```

### Production
```bash
npm run build
npm start
```

## 📞 Support

- Check PROJECT_STATUS.md for current state
- Check this MEMORY.md for context
- Check AGENTS.md for coding conventions
