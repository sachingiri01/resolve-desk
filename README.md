# ResolveDesk

A single-team support desk for requests that would otherwise disappear across inboxes, spreadsheets and chat. Employees can follow one conversation from intake to resolution. Administrators can see ownership, priorities, queue volume and a timestamped activity history.

[Screenshots](#screenshots) · [API](docs/API.md) · [Architecture](docs/ARCHITECTURE.md) · [Code0 review notes](docs/CODE0_EXPERIENCE.md)

## Run in minutes

Use Node 22.16+ on the 22.x line, npm 10+, Git and a modern browser. From the repository root run the following.

```sh
npm ci
npm run demo
```

Wait for **Disposable demo ready**. Open [localhost:5173](http://localhost:5173). This starts Vite, Express and a temporary single-member MongoDB replica set bound locally. No .env is required. Use default client settings. The first MongoDB download can take several minutes and needs internet and disk space. Ctrl+C stops the demo. Data disappears on shutdown. If a compatible mongod binary is already installed, set MONGOMS_SYSTEM_BINARY to its absolute path.

| Local role | Email                                                    | Local-only password |
| ---------- | -------------------------------------------------------- | ------------------- |
| Admin      | admin123 (Avery Chen)                                    | admin123            |
| Admin      | sam@example.test                                         | DeskDemo!2026       |
| User       | maya@example.test, leo@example.test or nora@example.test | DeskDemo!2026       |

Open a private window as Maya. Create a request and post a comment. In the admin window find it by title, assign Avery, change priority, move to In Progress and resolve with a summary. Refresh Maya's detail page to read the resolution. Try a third account to confirm access is denied.

## Persistent development

1. Use a MongoDB replica set or dedicated Atlas development database. For a local installation create a data directory and run `mongod --dbpath ./data --replSet rs0 --bind_ip localhost` outside the repository. In a second terminal run `mongosh --eval "rs.initiate()"` once and wait until primary.
2. Copy server/.env.example to server/.env and client/.env.example to client/.env. On PowerShell use `Copy-Item server/.env.example server/.env` and `Copy-Item client/.env.example client/.env`. Set JWT_SECRET to fresh output from `node -p "require('crypto').randomBytes(48).toString('hex')"`. Never reuse the sample marker.
3. Set MONGODB_URI to `mongodb://localhost:27017/resolvedesk?replicaSet=rs0` or a private Atlas URI. Leave NODE_ENV=development, PORT=5000, JWT_EXPIRES_IN=1d, CLIENT_URL=http://localhost:5173 and VITE_API_BASE_URL=http://localhost:5000/api/v1 for local use. Expirations accept positive durations in minutes, hours or days. The client URL is an origin without a trailing slash. Vite variables are public.
4. Run `npm run seed` on the dedicated development database and then `npm run dev`. Stop the disposable demo first to release ports. Seed creates two admins, three users, 20 tickets, 15 comments and corresponding activity through the ticket services. Repeat runs skip existing demo emails and matching creator/title pairs. Avoid concurrent seeds. See [deployment](docs/DEPLOYMENT.md) for remote demo passwords.

## Capabilities

- Everyone can register as USER, sign in, restore a session, log out and edit their display name. The dashboard shows live counts, status distribution, a 14-day UTC creation trend, recent tickets and activity.
- Users see only their tickets. They can choose initial priority, edit open content, delete open unassigned requests with confirmation, and comment until closure.
- Administrators see the organization queue and directory. They can assign or unassign administrators, change priority, progress tickets and confirm permanent deletion. The list supports debounced search, filters, sorting and pagination. The four-column board has status controls.
- Open → In Progress → Resolved → Closed. In Progress can return to Open. Resolved requires a summary and can return to In Progress. Closure locks edits and comments.

## Design and stack

```mermaid
flowchart LR
  Browser[React SPA on Vercel] -->|Same origin /api/v1| Proxy[Vercel rewrite]
  Proxy -->|HTTPS cookie| API[Express on Render]
  API --> Services[Validation and ticket services]
  Services -->|Mongoose transactions| DB[(MongoDB Atlas)]
  API --> OpenAPI[Swagger UI]
```

React, TypeScript, Vite, Tailwind, Radix Dialog, Lucide and Recharts provide the UI. React Router handles routes, React Hook Form and Zod validate input, and TanStack Query manages fetch results. Node, Express, Mongoose and Zod implement one REST service. JWT cookies, bcryptjs, Helmet, CORS, rate limits and structured Pino logging protect the boundary. Jest, Supertest and mongodb-memory-server cover the backend. Vitest and Testing Library cover the UI. Playwright exercises the local demo.

A user creates many tickets. Each ticket can reference one admin. Comments and activities each reference one ticket and one user. See [architecture](docs/ARCHITECTURE.md) for schema details, index choices, authorization, transactions and tradeoffs.

| Path                     | Contents                                                                                 |
| ------------------------ | ---------------------------------------------------------------------------------------- |
| client/src               | Routing, API cache, shared UI, forms, dashboard, list, board and detail views            |
| server/src               | Configuration, app and startup, models, services, security, validation, OpenAPI and seed |
| server/tests             | Unit and isolated integration suites                                                     |
| docs                     | Architecture, API, tests, deployment, limitations, review notes and screenshots          |
| .github/workflows/ci.yml | Clean install, lint, type checks, tests and builds                                       |
| workflows.mjs            | Browser acceptance test against local demo                                               |

## API and verification

[Swagger UI](http://localhost:5000/api-docs/) and [OpenAPI JSON](http://localhost:5000/openapi.json) are served by Express. Under /api/v1 use /auth for sessions, /users for profile and directory, /tickets for requests and their actions, /dashboard for stats and trends and /health for readiness. [API details](docs/API.md) include write headers and permissions.

```sh
npm run lint
npm run typecheck
npm run test:server
npm run test:client
npm test
npm run build
```

Build outputs are client/dist and server/dist. Start the compiled server with `npm start -w server` after configuring its environment. Use npm install to intentionally update dependencies and commit package-lock.json. Use npm ci to reproduce the lockfile.

Local verification passed 13 Jest tests, 7 Vitest tests and all five browser workflows. See [test results](docs/TESTING.md), [deployment steps](docs/DEPLOYMENT.md) and [limitations and improvements](docs/LIMITATIONS.md). No hosted deployment has been verified.

## Screenshots

The local demo started with 20 tickets. The browser test added one more and took it through resolution.

### Sign in

![ResolveDesk sign-in form](docs/screenshots/login.png)

### Dashboard

![Dashboard with ticket counts, trends and recent activity](docs/screenshots/overview.png)

### Ticket board

![Tickets grouped by status from Open to Closed](docs/screenshots/board.png)

### Ticket details

![Ticket conversation and activity history](docs/screenshots/details.png)

### Mobile

| Dashboard | Ticket details |
| --- | --- |
| ![Dashboard on a phone](docs/screenshots/mobile.png) | ![Ticket details on a phone](docs/screenshots/mobile-ticket.png) |

## Development notes

The [Code0 review guide](docs/CODE0_EXPERIENCE.md) covers ticket indexes, access rules, deletion confirmation, a sign-in bug and integration tests. It pairs proposed review prompts with evidence from the project.

An AI tool helped with planning, implementation, debugging, tests, screenshots and documentation.
