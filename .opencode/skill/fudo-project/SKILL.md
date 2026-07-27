---
name: fudo-project
description: Use when working on the Fudo POS clone project. Includes context about the restaurant POS system, its features, architecture, and coding conventions. Trigger with keywords like fudo, pos, restaurant, dashboard, metrics, reports.
---

# Fudo Project Skill

This skill provides context for working on the Fudo POS clone - a complete Point of Sale system for restaurants.

## Project Overview

A monorepo with React frontend and Express backend, designed for restaurant management with emphasis on:
- **Ease of use** for restaurant staff
- **Complete metrics** and analytics
- **Detailed reports** with export functionality
- **Automation** to reduce administrative work

## Tech Stack

### Frontend (apps/web)
- React 18 + TypeScript
- Tailwind CSS
- React Query (TanStack Query)
- Zustand (state management)
- Recharts (charts)
- React Hook Form
- React Router DOM
- Socket.io Client

### Backend (apps/api)
- Node.js + Express
- TypeScript
- Prisma ORM
- PostgreSQL
- JWT authentication
- Socket.io

### Database (packages/database)
- Prisma schema with 30+ tables
- UUID primary keys
- Soft delete pattern
- Timestamps on all records

## Key Files

```
packages/database/prisma/schema.prisma  # Database schema
apps/web/src/lib/api.ts                 # API client
apps/web/src/stores/                    # Zustand stores
apps/web/src/pages/                     # All pages
apps/api/src/controllers/               # Business logic
apps/web/src/components/ui/             # Reusable components
```

## Coding Patterns

### API Response Format
```typescript
{ success: boolean, data?: T, error?: string }
```

### Component Pattern
```tsx
// Functional component with React Query
const MyComponent = () => {
  const { data, isLoading } = useQuery({
    queryKey: ['resource'],
    queryFn: () => api.get('/resource'),
  });

  if (isLoading) return <LoadingSpinner />;
  return <div>{/* content */}</div>;
};
```

### Store Pattern (Zustand)
```typescript
interface State {
  // State
  items: Item[];
  // Actions
  addItem: (item: Item) => void;
}
```

## Available Agents

- `fudo-developer` - Main developer (primary)
- `fudo-reviewer` - Code reviewer
- `fudo-database` - Database specialist
- `fudo-frontend` - Frontend specialist
- `fudo-api` - Backend specialist

## Commands

- `fudo-dev` - Start development server
- `fudo-db` - Run database migrations
- `fudo-seed` - Load test data
- `fudo-status` - Show project status

## User Requirements

From info.txt:
1. Easy to use for everyone
2. Most complete metrics possible
3. Complete info by day/week/month/year
4. Easy to administer
5. Clean internal system for payments, accounts, suppliers
6. Well-built user/roles system
7. Software should do most things automatically

## Database Credentials

- Test user: admin@restaurante.com / admin123
- Database URL: See packages/database/.env

## Common Tasks

### Adding a new page
1. Create page in `apps/web/src/pages/`
2. Add route in `apps/web/src/App.tsx`
3. Add navigation in `apps/web/src/layouts/DashboardLayout.tsx`

### Adding a new API endpoint
1. Create controller in `apps/api/src/controllers/`
2. Create routes in `apps/api/src/routes/`
3. Register routes in `apps/api/src/index.ts`

### Adding a new database table
1. Add model in `packages/database/prisma/schema.prisma`
2. Run `npm run db:generate`
3. Run `npm run db:push`
