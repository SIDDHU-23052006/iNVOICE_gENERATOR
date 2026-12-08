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

The API uses Express, Drizzle, and PostgreSQL. Set `DATABASE_URL` to a development database connection string and run the schema setup and API from the repo root:

```sh
pnpm --filter @workspace/db push
PORT=3001 pnpm --filter @workspace/api-server dev
```

For end-to-end local testing, configure the frontend host to forward `/api` to the API port. Never commit database credentials.

## Repository map

- `artifacts/yasi`: React UI, invoice editor, calculation logic, and PDF export
- `artifacts/api-server`: Express API
- `lib/db`: Drizzle schema and PostgreSQL connection
- `lib/api-client-react`: Shared frontend API client
