# Retail Billing

Minimal MERN starter with a React/Vite client and an Express API.

## Setup

Requires Node.js 20.19+ or 22.12+ and MongoDB.

```sh
npm --prefix client install
npm --prefix server install
cp -n server/.env.example server/.env
```

Edit `server/.env` if MongoDB runs at a different address. Set `JWT_SECRET` to a random value of at least 32 characters, for example by running `openssl rand -hex 32`. In development, the client sends `/api` requests through Vite's proxy to the API on port 5001. Copy `client/.env.example` to `client/.env` only if you need to override the client API URL.

## Development

Run in separate terminals:

```sh
npm run dev:server
npm run dev:client
```

The client runs at `http://localhost:5173`. The API health endpoint is `http://localhost:5001/api/health` (or `/api/health` through Vite). If you change the API port, update the Vite proxy target in `client/vite.config.js` too.

Registration and login are at `/register` and `/login`; `/dashboard` requires a session. The API provides `POST /api/auth/register`, `POST /api/auth/login`, `POST /api/auth/logout`, and `GET /api/auth/me`. Each successful registration or login creates a separate `UserSession` record. A seven-day HTTP-only cookie holds a JWT with the user and session IDs; the JWT, cookie, and database session have aligned expiry. Logout deletes only that session. Expired sessions are rejected immediately and removed later by MongoDB's TTL index. Production requires HTTPS for the cookie's `Secure` setting. Sessions issued before this change have no session ID and will require login again.

Login permits 30 requests per IP per 15 minutes and five failed attempts per normalized email and IP in that window. A successful login resets the failed-attempt counter. These in-memory limits are per API process. Set `TRUST_PROXY_HOPS` to the exact number of trusted reverse proxies in front of the API; leave it at `0` when directly exposed. Only enable proxy trust when requests cannot bypass those proxies. A shared rate-limit store is needed for multiple API instances.

Browser mutations, including login and logout, must send an allowed `Origin`. The client also sends `X-Requested-With: XMLHttpRequest` so same-origin browser requests remain valid if `Origin` is omitted. Origin-less non-browser clients must send that header explicitly. This header does not grant a cross-origin browser access because the browser's CORS preflight still requires an allowed origin. Set `CLIENT_ORIGIN` to the deployed client origin.

Registration requires a name, globally unique email, 10-digit Indian mobile number starting with 6–9, and password of at least 8 characters and at most 72 UTF-8 bytes. Phone numbers are not unique. The registration endpoint allows 10 attempts per IP in a 15-minute window and returns HTTP 429 when the limit is reached. The in-memory limiter is per server process; a shared store and a deployment-specific trusted proxy setting are needed if the API runs behind multiple instances or a reverse proxy.

Run `npm --prefix client test` for the Vitest/React Testing Library suite and `npm --prefix server test` for the Jest/Supertest suite. Backend tests use an isolated MongoDB Memory Server database and do not use `MONGODB_URI`.

An authenticated user can create a company with `POST /api/companies`. The request body is:

```json
{
  "company_name": "Acme Retail",
  "business_type": "General Retail",
  "phone": "9876543210",
  "email": "accounts@acme.example",
  "gstin": "32ABCDE1234F1Z5",
  "address_line1": "42 Market Road",
  "address_line2": "Near Central Junction",
  "city": "Kochi",
  "state": "Kerala",
  "pincode": "682001",
  "country": "India"
}
```

`email`, `gstin`, and `address_line2` are optional; `country` defaults to `India`. The API creates the company, its default `MAIN` branch, and an admin membership for the logged-in user in one transaction. MongoDB must therefore run as a replica set or sharded cluster, including in development.

Company and branch master endpoints all require authentication:

- `GET /api/companies`
- `GET /api/companies/:companyId`
- `PATCH /api/companies/:companyId`
- `PATCH /api/companies/:companyId/status` with `{ "is_active": true|false }`
- `GET /api/companies/:companyId/branches`
- `POST /api/companies/:companyId/branches`
- `GET /api/companies/:companyId/branches/:branchId`
- `PATCH /api/companies/:companyId/branches/:branchId`
- `PATCH /api/companies/:companyId/branches/:branchId/status` with `{ "is_active": true|false }`
- `PATCH /api/companies/:companyId/branches/:branchId/default` with an empty body

Company and branch mutations require an active company-admin membership. Regular memberships use their `branch_ids` to limit branch access. Inactive companies remain visible so an authorized admin can reactivate them, but branch mutations are blocked until the company is active again.

The authentication screens use a replaceable local image at `client/public/images/auth-building.png`.

To add shadcn/ui components later, run the CLI from `client/`, for example `npx shadcn@latest add button`. The project is configured to generate JavaScript/JSX components.
