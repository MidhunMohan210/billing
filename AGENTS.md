# Retail Billing — Development Guidelines

## Core Philosophy

Build production-quality software with the simplest maintainable implementation that satisfies the requirements.

Prioritize readability, debugging, maintainability, correctness, and developer control over unnecessary abstraction.

## Coding Rules

1. Prefer straightforward, explicit code over clever or overly generic solutions.
2. Do not introduce abstractions, shared components, helpers, or services unless they provide a clear practical benefit.
3. Separate components are acceptable when they make individual business flows easier to understand.
4. Avoid unnecessary architectural patterns, wrappers, configuration layers, and dependencies.
5. Reuse existing code when it genuinely improves maintainability.
6. Keep business logic easy to locate, follow, test, and modify.
7. Preserve established project conventions and technology choices. Do not introduce TypeScript or additional technologies unless explicitly requested.
8. Do not refactor unrelated working functionality.
9. Maintain proper validation, authorization, error handling, database integrity, and performance.
10. Avoid speculative future-proofing. Support current requirements with a structure that can reasonably evolve.

## Master Development Rules

1. Follow the explicitly approved master specifications.
2. Never invent business fields, dropdown values, defaults, relationships, or validation rules.
3. Use the provided Notion specifications or repository documentation as the source of truth.
4. If specifications are missing or ambiguous, ask for clarification before implementing.
5. Implement only the requested master and its necessary dependencies.
6. Keep CRUD flows, API calls, state management, and UI components straightforward and easy to debug.

## Before Implementation

- Inspect the relevant existing code.
- Identify the smallest appropriate change.
- Reuse existing architecture where suitable.
- Clarify missing business requirements before making assumptions.

## After Implementation

- Summarize what changed.
- Mention important design decisions.
- Explain any necessary complexity.
- Report verification results and remaining issues.

## Component Reusability and Abstraction Rules

1. If two features have different business behavior,
   prefer separate components.

2. If two tables look similar but have different actions
   or workflows, prefer separate implementations.

3. Reuse simple, genuinely common UI elements such as
   buttons, inputs, and dialogs.

4. Extract shared logic when it is substantial,
   identical, and improves maintainability.

5. If a reusable component requires many conditional props,
   consider separate components instead.

6. Never introduce abstractions solely for hypothetical
   future requirements.

7. Do not force code reuse at the expense of readability.

8. Some duplication is acceptable when it makes business
   logic clearer and easier to maintain.

9. Before introducing a new abstraction, evaluate whether
   it actually reduces complexity.

10. Prefer explicit, understandable implementations over
    highly configurable generic components.

**Guiding principle: Every additional abstraction must justify the complexity it introduces.**

## Backend Structure

The backend is in `server/`. Keep new files in the existing JavaScript structure:

```text
server/
  src/
    constants/           Shared auth, branch, and validation constants
    controllers/         Auth, Company, and Branch request/response handling
    middleware/          Authentication, rate limits, access checks, and Zod validation
    models/              Mongoose schemas and indexes
    routes/              Auth, Company, and nested Branch endpoints
    services/            Auth, Company, and Branch business logic and transactions
    validators/          Zod request schemas for auth, Company, and Branch
    app.js               Express configuration and API mounts
    index.js             Environment checks, database startup, and server startup
  tests/
    auth/                Registration, login, and session tests
    infrastructure/      Replica set and transaction tests
    masters/             Company and Branch API tests
    setup.js             Shared MongoDB replica set and database isolation setup
  jest.config.cjs        Backend test discovery and setup
```

## Backend Development Conventions

1. Keep routes limited to endpoint wiring. Controllers handle request/response behavior; services own database operations, business rules, and transactions.
2. Put request schemas and normalization in `src/validators/` and apply them through `src/middleware/validate.js`. Keep Mongoose schema validation in the models.
3. Keep authentication, rate limiting, Company membership and admin checks, and Branch access checks in the matching middleware. Preserve their order relative to validation and handlers.
4. Put constants in `src/constants/` only when shared. Keep flow-specific helpers near their use; add `src/utils/` only for genuinely reusable functions.
5. Preserve the existing `/api/auth` and `/api/companies` URLs, including nested Branch URLs, response messages, status codes, and error handling.
6. Place backend tests under `server/tests/`. The shared setup uses a temporary MongoDB replica set and verifies the connection before clearing data; preserve these safeguards. Run `npm test` from `server/` after backend changes.

## Frontend Structure

The frontend is in `client/`. Keep new files in the existing JavaScript and JSX structure:

```text
client/
  src/
    api/                 Axios instance, interceptors, and auth/company/branch requests
    components/
      auth/              Shared authentication form
      common/            Components shared across flows
      layout/            AppShell, header, and workspace dialog
      masters/           Reusable master forms and master-specific controls
      ui/                shadcn UI primitives
    constants/           Navigation definitions and read-only units
    lib/utils.js         shadcn class-name utility; retain this path
    pages/
      auth/              Login and Register pages
      masters/           Company and Branch master pages
      onboarding/        Company onboarding page
      Dashboard.jsx      Authenticated workspace layout and data loading
    queries/             TanStack Query keys, hooks, mutations, and cache updates
    redux/
      slices/            Auth and workspace state
      store.js           Store setup and workspace persistence
    routes/              Nested routes and protected-route guard
    schemas/             One Zod schema file per business module
    App.jsx              Session bootstrap and authentication lifecycle
    main.jsx             Frontend providers and entry point
  tests/
    auth/                Registration, login, and session tests
    infrastructure/      Network, query-cache, and persistence tests
    routing/             Route and workspace navigation tests
    setup.js             Vitest setup
```

## Frontend Development Conventions

1. Put HTTP requests in the matching `src/api/` module. Keep the Axios instance and session interceptors in `src/api/api.js`; pages and components should call API or query functions.
2. Keep TanStack Query keys, query and mutation hooks, and cache writes or invalidation in `src/queries/`. Scope branch cache keys by company ID. Keep UI messages, navigation, and form callbacks in components.
3. Keep Redux actions and reducers in their respective slices. Configure the store and persist workspace selection in `src/redux/store.js`. Clear auth state, workspace state, and query data together when a session ends or changes.
4. Define routes in `src/routes/AppRoutes.jsx`, guard authenticated routes with `ProtectedRoute`, and render nested workspace screens through `Outlet` inside the shared `AppShell` layout. Preserve existing URLs.
5. Keep validation rules in the relevant `src/schemas/` file. Put approved shared lists in `src/constants/`. Business type is currently free text; do not add options without an approved specification.
6. Keep `src/lib/utils.js` at its current path for shadcn imports. Add a `src/utils/` file only when a genuinely reusable helper warrants it.
7. Place frontend tests under `client/tests/` and update imports when files move. Run `npm test` and `npm run build` from `client/` after frontend changes.
