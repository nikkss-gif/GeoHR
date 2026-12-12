# VeloceHR — Modern Enterprise HRMS

A full-stack Human Resource & Employee Management System built with React, Vite, Tailwind CSS, Node.js, Express, Prisma ORM, and PostgreSQL.

## Technology Stack

- **Frontend**: React 18, Vite, Tailwind CSS, Radix/shadcn UI primitives, Lucide React, React Router DOM, Axios, Recharts
- **Backend**: Node.js, Express.js, JWT Authentication, bcrypt, Zod validation, Multer, PDFKit, Swagger / OpenAPI
- **Database**: PostgreSQL with Prisma ORM (13 relational tables, initial SQL migration, and seed data)

## Demo Credentials

| Portal | Email | Password |
| :--- | :--- | :--- |
| **HR / Admin Console** | `admin@velocehr.com` | `Admin@123` |
| **Employee Portal** | `employee@velocehr.com` | `Employee@123` |

## Local Quickstart

### 1. Backend Setup

```bash
cd hrms/backend
npm install
```

Configure `hrms/backend/.env` with your PostgreSQL `DATABASE_URL` (Supabase, local Postgres, or the built-in PGlite PostgreSQL wire server):

```bash
# Optional: start built-in local PostgreSQL server on port 5432
npm run db:local-pg

# In a second terminal: generate Prisma client & seed demo data
npm run db:generate
npm run db:seed
npm run dev
```

- API Base URL: `http://localhost:5000/api/v1`
- Swagger API Docs: `http://localhost:5000/api-docs`
- Health Check: `http://localhost:5000/health`

### 2. Frontend Setup

```bash
cd hrms/frontend
npm install
npm run dev
```

- Frontend App URL: `http://localhost:5173`

## Testing

```bash
cd hrms/backend
npm test
```

## Cloud Deployment (Free Tier)

1. **PostgreSQL (Supabase)**: Create a Supabase project, copy the Transaction/Session Pooler `DATABASE_URL` into Render environment variables, and run `npx prisma migrate deploy && npm run db:seed`.
2. **Backend (Render)**: Deploy `hrms/backend` using `hrms/backend/render.yaml` (`npm install && npx prisma generate` build, `npx prisma migrate deploy && npm start` start). Set `CORS_ORIGIN` to your Vercel URL.
3. **Frontend (Vercel)**: Deploy `hrms/frontend` with `VITE_API_URL=https://your-render-api.onrender.com/api/v1`. `vercel.json` handles SPA routing rewrites.
=======
# GeoHR
