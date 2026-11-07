# Retail Billing

Minimal MERN starter with a React/Vite client and an Express API.

## Setup

Requires Node.js 20.19+ or 22.12+ and MongoDB.

```sh
npm --prefix client install
npm --prefix server install
cp -n server/.env.example server/.env
```

Edit `server/.env` if MongoDB runs at a different address. Set `JWT_SECRET` to a random value of at least 32 characters, for example by running `openssl rand -hex 32`. The client uses `http://localhost:5000` by default; copy `client/.env.example` to `client/.env` to change it. Use the same hostname (`localhost` or `127.0.0.1`) for both apps in development so the browser sends the session cookie.

## Development

Run in separate terminals:

```sh
npm run dev:server
npm run dev:client
```

The client runs at `http://localhost:5173`. The API health endpoint is `http://localhost:5000/api/health`.

Registration and login are at `/register` and `/login`; `/dashboard` requires a session. The API provides `POST /api/auth/register`, `POST /api/auth/login`, `POST /api/auth/logout`, and `GET /api/auth/me`. Sessions use a seven-day HTTP-only cookie. Production requires HTTPS for the cookie's `Secure` setting.

The authentication screens use a replaceable local image at `client/public/images/auth-building.png`.

To add shadcn/ui components later, run the CLI from `client/`, for example `npx shadcn@latest add button`. The project is configured to generate JavaScript/JSX components.
