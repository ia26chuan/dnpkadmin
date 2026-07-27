# AGENTS.md - Cubo Project

## 🎯 Project Overview

This is a **Cubo POS** - a complete Point of Sale system for restaurants, built as a monorepo with React (frontend) and Express (backend).

**Primary Goal**: Create a complete, easy-to-use POS system with comprehensive metrics, reports, and automated features that minimizes administrative work.

## 📁 Project Structure

```
fudo-clone/
├── apps/
│   ├── api/          # Backend (Express + TypeScript + Prisma)
│   └── web/          # Frontend (React + TypeScript + Tailwind)
├── packages/
│   ├── database/     # Prisma schema + seed
│   └── types/        # Shared TypeScript types
└── package.json      # Root workspace config
```

## 🛠️ Tech Stack

### Frontend
- React 18 + TypeScript
- Tailwind CSS (dark mode: class-based, neutral palette)
- React Query (data fetching)
- Zustand (state management)
- Recharts (charts/graphs)
- React Hook Form (forms)
- React Router DOM (routing)
- Socket.io Client (real-time)
- Lucide React (icons)
- xlsx (SheetJS) - Excel export

### Backend
- Node.js + Express
- TypeScript
- Prisma ORM
- PostgreSQL (Neon cloud compatible)
- JWT (authentication)
- Bcrypt (passwords)
- Socket.io (real-time)

## 📊 Key Features (Priority Order)

### 1. Ease of Use (FÁCIL DE USAR)
- Clean, intuitive UI
- Keyboard shortcuts (Ctrl+F for search)
- Quick actions on dashboard
- Visual indicators for states
- Mobile-responsive design
- Dark mode with refined neutral palette

### 2. Complete Metrics (MÉTRICAS COMPLETAS)
- Sales by: day, week, month, year
- Average ticket per customer
- Peak hours analysis
- User performance tracking
- Product profitability margins
- Stock level alerts
- Top selling products
- Payment method distribution
- Event metrics

### 3. Reports (REPORTES)
- Sales reports with filters
- Product performance analysis
- Expense tracking by category
- Stock inventory reports
- Export to CSV functionality
- Comparative period analysis

### 4. Automation (AUTOMATIZACIÓN)
- Low stock notifications
- Shift reminders
- Order status updates
- Automatic table status changes
- Cash register alerts
- Ingredient→Product cascade (deactivate/reactivate)

## 🧩 Component Architecture

### UI Components (Reusable)
- `StatCard` - KPI display cards with trends
- `DataTable` - Sortable tables with loading states
- `ChartCard` - Chart containers with export
- `FilterBar` - Search and filter controls
- `SearchableSelect` - Dropdown with search for long lists

### Custom Hooks
- `useDebounce` - Optimized search
- `usePagination` - Table pagination
- `useExport` - Excel export (SheetJS .xlsx)
- `useConfirm` - Confirmation dialogs

### Stores (State)
- `authStore` - Authentication state
- `posStore` - Point of Sale cart state
- `themeStore` - Dark mode toggle (localStorage persisted)
- `eventStore` - Selected event state

## 📋 Coding Conventions

### TypeScript
- Use strict TypeScript
- Define interfaces for all data structures
- Use type imports from `@fudo/types`

### React Components
- Functional components only
- Use hooks for state and effects
- Implement loading and error states
- Use Tailwind for all styling
- Dark mode: use `dark:` prefix with neutral palette (neutral-50 to neutral-950)

### API Design
- RESTful endpoints
- Consistent response format: `{ success: boolean, data?: T, error?: string }`
- Use middleware for auth validation
- Prisma error handling maps to appropriate HTTP codes

### Database (Prisma)
- Use UUID for all IDs
- Soft delete for important data (isActive field)
- Include timestamps (createdAt, updatedAt)
- Use relations properly

## 🚨 Important Rules

1. **Always check existing code** before adding new features
2. **Follow existing patterns** in the codebase
3. **Add loading states** for all async operations
4. **Handle errors gracefully** with user-friendly messages
5. **Export data** should be available in all report views
6. **Mobile-first** design approach
7. **Never expose password/pin** in API responses
8. **Always scope mutations** to the authenticated user's business

## 🔄 Development Workflow

1. **Plan**: Check PROJECT_STATUS.md for current state
2. **Implement**: Follow existing patterns
3. **Test**: Verify functionality works
4. **Document**: Update PROJECT_STATUS.md if needed

## 📝 Common Commands

```bash
# Development
npm run dev

# Database
npm run db:generate
npm run db:push
npm run db:seed

# Build
npm run build
```

## 🎨 Design Principles

1. **Simplicity**: Easy for restaurant staff to use
2. **Visibility**: Important info always visible
3. **Feedback**: Clear responses to user actions
4. **Consistency**: Same patterns throughout
5. **Efficiency**: Minimize clicks for common tasks

## 🐛 Debugging Tips

- Check browser console for frontend errors
- Check terminal for backend errors
- Use Prisma Studio for database: `npx prisma studio`
- Verify environment variables in `.env` files
- Dark mode issues: verify `darkMode: 'class'` in tailwind.config.js

## 📚 Key Files Reference

- `apps/web/src/pages/` - All page components
- `apps/api/src/controllers/` - Business logic
- `packages/database/prisma/schema.prisma` - Database schema
- `apps/web/src/lib/api.ts` - API client functions
- `apps/web/src/stores/` - Zustand stores
- `apps/web/src/components/ui/` - Reusable UI components
- `apps/web/src/index.css` - Global styles with dark mode

---

**Remember**: The user wants a system that is EASY TO USE, has COMPLETE METRICS, detailed REPORTS, and AUTOMATES as much as possible to reduce administrative work.
