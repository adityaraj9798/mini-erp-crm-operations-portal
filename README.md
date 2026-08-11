# Mini ERP + CRM Operations Portal

A full-stack mini ERP and CRM portal for wholesale/distribution operations. The project demonstrates role-based access, customer management, inventory tracking, stock validation, and sales challan flows.

## Stack

- Backend: Node.js + TypeScript + Express
- Frontend: React + TypeScript + Vite
- Auth: JWT with role-based access
- Data layer: in-memory demo store with optional PostgreSQL env support
- Validation: Zod

## Features

- Login for Admin, Sales, Warehouse, and Accounts roles
- Customer CRM with add/edit/search and follow-up notes
- Product and inventory tracking with stock movement logs
- Sales challan creation with draft/confirmed flows
- Auto validation to reject negative stock scenarios
- Admin-style dashboard and responsive UI

## Local Setup

1. Clone the repository.
2. Install workspace dependencies:
   - `npm install`
   - `cd server && npm install`
   - `cd client && npm install`
3. Create environment files:
   - `server/.env` (copy from `.env.example`)
   - `client/.env` (copy from `.env.example`)
4. Start backend:
   - `npm --workspace server run dev`
5. Start frontend:
   - `npm --workspace client run dev`
6. Open the frontend at `http://localhost:5173`
7. API runs at `http://localhost:4000/api`

## Default Login Credentials

- Admin: `admin@mini.erp` / `admin123`
- Sales: `sales@mini.erp` / `sales123`
- Warehouse: `warehouse@mini.erp` / `warehouse123`
- Accounts: `accounts@mini.erp` / `accounts123`

## Server Environment Variables

Create `server/.env` with:

```bash
PORT=4000
JWT_SECRET=change_me_in_production
DATABASE_URL=postgresql://postgres:postgres@localhost:5432/mini_erp
```

If `DATABASE_URL` is omitted, the server runs using an in-memory demo data store so the app remains easy to run locally.

## Frontend Environment Variables

Create `client/.env` with:

```bash
VITE_API_URL=http://localhost:4000/api
```

## Deployment Notes

The application is designed for deployment on modern hosting providers such as Render, Railway, Vercel, or a single Linux EC2 instance.

Recommended deployment pattern:

- Frontend: Vercel or Netlify
- Backend: Render or Railway
- Database: Supabase / Neon / Render Postgres
- Set `JWT_SECRET`, `PORT`, and `DATABASE_URL` in the hosting environment

## Postman / API Collection

A sample Postman collection is included at `postman/mini-erp-crm.postman_collection.json`.

## Assumptions

- This prototype uses in-memory records by default for a fast local demo.
- Product stock reductions are enforced server-side when a challan is confirmed.
- GST fields are optional and customer type is limited to the requested values.

## Known Limitations

- No real file upload flow for product images (bonus feature not implemented)
- No PDF invoice export (bonus feature not implemented)
- Database is demo-ready but simple rather than fully normalized for enterprise scale
