# Mini ERP + CRM Operations Portal

A full-stack mini ERP and CRM portal designed for a wholesale/distribution business. The system demonstrates realistic operational workflows for sales, warehouse, and accounts teams with role-based access, order tracking, customer follow-up, and stock control.

## Stack

- Backend: Node.js + TypeScript + Express
- Frontend: React + TypeScript + Vite
- Auth: JWT and role-based middleware
- Validation: Zod
- Data layer: in-memory demo store with optional PostgreSQL support

## Business Workflow Covered

- Admin, Sales, Warehouse, and Accounts role login
- Lead and customer management with GST, follow-up date, and notes
- Product catalog, stock levels, and minimum alert thresholds
- Inventory movement log for stock in/out adjustments
- Sales challan creation with Draft and Confirmed status
- Server-side stock validation before confirmation
- Dashboard metrics for revenue, active customer count, follow-up reminders, and low-stock alerts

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

If `DATABASE_URL` is omitted, the backend falls back to the demo in-memory store so the app runs locally without any setup friction.

## Frontend Environment Variables

Create `client/.env` with:

```bash
VITE_API_URL=http://localhost:4000/api
```

## Deployment Notes

The application is intended for cloud deployment on services such as Vercel, Netlify, Render, or Railway, with Postgres-backed persistence for production use.

## Postman / API Collection

A sample Postman collection is included at `postman/mini-erp-crm.postman_collection.json`.

## Assumptions

- This is a functional prototype using in-memory records by default.
- Confirmed challans reduce stock server-side and log movement entries.
- GST fields are optional and customer categories align with the business brief.
- The project is intentionally focused on clarity and workflow fidelity rather than enterprise-scale complexity.

## Considerations for Future Upgrade

- Sales invoice generation and PDF export
- Real database persistence with normalized schemas
- File uploads for product catalog images
- Advanced reporting and analytics dashboards
