# Drinkit Backend

Node + Express + TypeScript + Prisma (PostgreSQL). One API for the mobile app and admin panel.
See [../ARCHITECTURE.md](../ARCHITECTURE.md) for the full design.

## Local setup

```bash
cd backend
npm install
cp .env.example .env          # then edit .env (see below)
npm run prisma:generate       # generate the Prisma client
npm run prisma:migrate        # create tables (needs a real DATABASE_URL)
npm run seed                  # optional: demo stores, drinks, users
npm run dev                   # http://localhost:8080
```

`GET http://localhost:8080/health` → `{ "status": "ok" }`.

### .env

| Var | What |
|---|---|
| `DATABASE_URL` | Postgres connection (Neon: the **pooled** string) |
| `DIRECT_URL` | Postgres direct connection (Neon: for migrations) |
| `JWT_ACCESS_SECRET` / `JWT_REFRESH_SECRET` | random strings ≥16 chars |
| `ACCESS_TOKEN_TTL` / `REFRESH_TOKEN_TTL` | e.g. `15m` / `30d` |
| `CORS_ORIGINS` | comma-separated admin origins (e.g. `http://localhost:5173`) |
| `PORT` | default `8080` |

## Free database (Neon)

1. Create a project at https://neon.tech (free tier).
2. Copy the **pooled** connection string → `DATABASE_URL` (append `&pgbouncer=true&connection_limit=1`).
3. Copy the **direct** connection string → `DIRECT_URL`.
4. `npm run prisma:migrate` then `npm run seed`.

## Deploy (Render free tier)

- Build command: `npm install && npm run build`
- Start command: `npm run prisma:deploy && npm start`
- Add all `.env` vars in the Render dashboard.
- Free instances sleep when idle (~30s cold start); ping `/health` with a free cron (cron-job.org) to keep warm.

## Seeded logins

| Role | Email | Password |
|---|---|---|
| Admin | `admin@drinkit.dev` | `admin12345` |
| Store manager | `manager@drinkit.dev` | `manager12345` |
| Customer | `customer@drinkit.dev` | `customer12345` |

## Scripts

| Script | Does |
|---|---|
| `npm run dev` | Watch-mode dev server (tsx) |
| `npm run build` | `prisma generate` + `tsc` → `dist/` |
| `npm start` | Run `dist/server.js` |
| `npm run typecheck` | `tsc --noEmit` |
| `npm run prisma:migrate` | Create/apply a migration (dev) |
| `npm run prisma:deploy` | Apply migrations (prod) |
| `npm run seed` | Seed demo data |

## API (base `/api/v1`)

`/auth` (register, login, refresh, logout, me) · `/stores` · `/products` (dashboard w/ filters) ·
`/categories` · `/cart` (customer) · `/admin/*` (admin + store_manager). Full route table in
[../ARCHITECTURE.md §6](../ARCHITECTURE.md).
