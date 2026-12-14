# YaSi Invoice Generator

A React and TypeScript invoice builder. Create an invoice with line items, calculate taxes and totals, preview the result, and download a PDF. The app can save drafts locally and sync them when the backend is configured.

## Run the frontend

Use Node.js 22 or later and pnpm. From the repository root:

```sh
pnpm install --frozen-lockfile
pnpm dev
```

Open http://localhost:3000. The Vite frontend can start independently. Account sign-in and server-backed draft sync require a configured API.

## Backend

The API uses Express, Drizzle, and PostgreSQL. Set `DATABASE_URL` to your development database connection string and set `SESSION_SECRET` to a private random value of at least 32 bytes (for example from `openssl rand -hex 32`). Run the schema setup and API from the repo root:

```sh
pnpm --filter @workspace/db push
PORT=3001 pnpm --filter @workspace/api-server dev
```

Vite proxies `/api` to port 3001 by default. Use `YASI_API_PROXY` to specify a different local API host. Never commit database credentials or the session secret.

### Deploy accounts on Vercel

Set **both** `DATABASE_URL` (the existing YaSi PostgreSQL/Neon database with the schema applied) and `SESSION_SECRET` in the Vercel environment you are deploying to, then redeploy. Use separate credentials and a separate database for Preview. Do not reset the Production database or use a new database for existing users. The app uses a same-origin HTTP-only session cookie; keep the UI and `/api` on the same host. Existing sessions must sign in again. Existing passwords are upgraded to salted hashes after successful sign-in.

After deploying, check `/api/healthz` and then create and sign in to a dummy account on the preview environment. A healthy response proves that the API started, not that the database is reachable.

### Local regression checks

```sh
pnpm --filter @workspace/api-server build
node --experimental-strip-types --test artifacts/api-server/tests/*.test.mjs
```

## Repository map

- `artifacts/yasi`: React UI, invoice editor, calculation logic, and PDF export
- `artifacts/api-server`: Express API
- `lib/db`: Drizzle schema and PostgreSQL connection
- `lib/api-client-react`: Shared frontend API client
