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

Registration and login are at `/register` and `/login`; `/dashboard` requires a session. The API provides `POST /api/auth/register`, `POST /api/auth/login`, `POST /api/auth/logout`, and `GET /api/auth/me`. Sessions use a seven-day HTTP-only cookie. Production requires HTTPS for the cookie's `Secure` setting.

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
