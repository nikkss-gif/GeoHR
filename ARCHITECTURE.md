# VeloceHR — Modern Enterprise HRMS Architecture & Design System

## 1. System Architecture

VeloceHR follows a decoupled client-server REST architecture designed for zero-cost or free-tier cloud deployment (Vercel + Render + Supabase PostgreSQL) as well as frictionless local development.

```
┌─────────────────────────────────────────────────────────────────────────┐
│                    React 18 + Vite SPA (Vercel)                         │
│  Tailwind CSS · Radix/shadcn UI · Recharts · React Router · Axios       │
│  ├── Admin Portal (/admin/*)   [Role: ADMIN]                            │
│  └── Employee Portal (/portal/*) [Role: EMPLOYEE]                       │
└───────────────────────────────┬─────────────────────────────────────────┘
                                │ HTTPS + JWT Bearer Token (JSON / Blob)
┌───────────────────────────────▼─────────────────────────────────────────┐
│                   Node.js + Express REST API (Render)                   │
│  Helmet · CORS · Rate Limiter · Zod Validation · Multer · PDFKit        │
│  Routes -> Middlewares (Auth/RBAC/Validate) -> Controllers -> Services  │
│  Swagger / OpenAPI Docs at /api-docs                                    │
└───────────────────────────────┬─────────────────────────────────────────┘
                                │ Prisma ORM (PostgreSQL Wire Protocol)
┌───────────────────────────────▼─────────────────────────────────────────┐
│                     PostgreSQL (Supabase / Local)                       │
│  users, employees, departments, attendance, leaves, leave_types,        │
│  salary_structures, payroll, documents, notifications, holidays,        │
│  activity_logs, company_settings                                        │
└─────────────────────────────────────────────────────────────────────────┘
```

## 2. Folder Structure

```text
hrms/
├── ARCHITECTURE.md
├── README.md
├── backend/
│   ├── prisma/
│   │   ├── schema.prisma
│   │   └── seed.js
│   ├── scripts/
│   │   └── local-pg.js
│   ├── src/
│   │   ├── config/          # env, prisma client, swagger, multer upload
│   │   ├── controllers/     # HTTP request/response mapping
│   │   ├── middlewares/     # JWT auth, RBAC authorize, Zod validator, error handler
│   │   ├── routes/          # Express v1 routers + Swagger JSDoc specs
│   │   ├── services/        # Business logic, transactions, PDF generation
│   │   ├── utils/           # ApiError, asyncHandler, CSV serializer, date helpers
│   │   ├── validators/      # Zod schemas for all payloads
│   │   ├── app.js
│   │   └── server.js
│   ├── tests/
│   └── uploads/
└── frontend/
    ├── index.html
    ├── tailwind.config.js
    └── src/
        ├── api/             # Axios client + domain API modules
        ├── components/
        │   ├── layout/      # Sidebar, Topbar, Breadcrumbs, GlobalSearch, NotificationsPopover
        │   ├── shared/      # DataTable, StatCard, PageHeader, EmptyState, ConfirmDialog, StatusBadge
        │   └── ui/          # shadcn/ui primitives (Button, Card, Dialog, Select, Tabs, Toast, ...)
        ├── contexts/        # AuthContext, ThemeContext, ToastContext
        ├── hooks/           # useDebounce, usePagination, useAsync
        ├── layouts/         # AppLayout, AuthLayout
        ├── pages/
        │   ├── auth/        # LoginPage
        │   ├── admin/       # Dashboard, Employees, EmployeeProfile, Departments, Attendance, Leaves, Payroll, Documents, Reports, Settings
        │   └── employee/    # Dashboard, MyProfile, MyAttendance, MyLeaves, MyPayroll, MyDocuments, Notifications
        └── utils/           # formatters, cn, csv download
```

## 3. Design System

- **Aesthetic**: Linear / Stripe Dashboard / Notion — crisp 1px hairline borders, restrained elevation, dense yet airy 4px/8px grid spacing, tabular numerals (`tabular-nums`) for all financial figures and counts.
- **Color Tokens**:
  - Primary: Deep Indigo (`#312E81` / `#4338CA` / `#1E1B4B`)
  - Secondary: Slate Gray (`#475569` / `#64748B`)
  - Accent: Modern Blue (`#2563EB`)
  - Canvas Background: `#F8FAFC` (Light) / `#0B1120` (Dark)
  - Card Surface: `#FFFFFF` (Light) / `#111827` (Dark)
  - Semantic: Emerald (`#059669`), Amber (`#D97706`), Rose (`#E11D48`)
- **Typography**: `Inter` across UI with tight tracking on headings (`-0.02em`) and clean `13px–14px` body copy.

## 4. Development Phases

1. **Phase 1**: Project setup, architecture, Prisma PostgreSQL schema, design system, Auth UI & JWT API.
2. **Phase 2**: HR/Admin Dashboard, persistent Sidebar, Topbar, Breadcrumbs, Global Search, Notifications.
3. **Phase 3**: Employee Portal Dashboard, My Profile (personal, contact, job, emergency contact, avatar upload).
4. **Phase 4**: Employee Directory, Add/Edit/Deactivate, Employee ID generation, Department Management & stats.
5. **Phase 5**: Attendance Management (Check-in/Check-out, Late tracking, Calendar view, Monthly summary).
6. **Phase 6**: Leave Management (Leave Types, Balance tracking, Apply/Cancel, HR Approve/Reject, Calendar).
7. **Phase 7**: Payroll Management (Salary Structures, Monthly Payroll Run, PDF Payslip generation & download).
8. **Phase 8**: Document Management, Notifications Center, Reports & CSV Export, Company/Admin Settings.
9. **Phase 9**: Full backend API integration, Swagger docs verification, and automated API + DB test suite.
10. **Phase 10**: Security hardening, responsive audit, frontend production build, and deployment configuration.
