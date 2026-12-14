# Architecture

A browser SPA calls one versioned Express application. The app module has no listener. The startup module validates environment values, checks replica-set support, awaits unique indexes and then listens. Route handlers in app.ts coordinate requests. Security and validation are shared middleware and schemas. services.ts owns state transitions and visibility. Small related modules are grouped by concern instead of directories with one file each. UI primitives use Tailwind and the Radix dialog primitive with local styles following the shadcn/ui approach. Data flows through the query cache. No separate global store.

## Data and consistency

User has name, unique lowercase email, hidden bcrypt hash and role. Ticket has a unique RD number, title, description, category, priority, status, creator, nullable admin, optional resolution text and time. Comments reference ticket and author. Activities reference ticket and actor and carry an action and before/after strings. All records have creation times. Only activities omit updatedAt.

Unique indexes arbitrate concurrent email registration and random 48-bit ticket number collisions. A collision returns 409 and the caller can retry. Newest-first indexes end in _id for stable timestamp ties. The global, per-status, per-owner and owner/status indexes match list and board access. Separate priority and assignee indexes help filters. Comment and activity indexes serve per-ticket timelines. The global activity index supports the recent feed. Substring search escapes regex syntax but can scan documents. Other sorts can require in-memory sorting. Use explain with representative workloads before adding indexes.

Transactions couple mutations to activity creation. A comment also writes its parent so concurrent deletion or closure conflicts and retries against current permissions. Deletion removes ticket, comments and activities within one transaction. External direct writes bypass these guarantees. A replica set is mandatory. Reopening clears the active resolution fields. History records status edges rather than old summary text.

## Authorization

User registration strictly rejects role and unknown fields. Signed JWT subject reloads the account on each request. Non-admin ticket queries constrain createdBy, including lookup before thread reads. A wrong owner sees 404. Admin-only changes require role checks inside the service. Only the creator edits content while Open. Closed records allow only explicit admin deletion. Profile updates are name-only. Dashboard counts include all matching tickets including closed. Trends cover 14 UTC calendar days.

The HTTP-only session is scoped to /api/v1. SameSite=Lax works across localhost ports or via the same-origin production proxy. Production requires HTTPS and Secure. Mutations check the exact Origin plus a custom header, with credentialed CORS restricted to one client. Helmet, 32 KB JSON input cap, authentication and general IP limits, strict validators and sanitized errors supplement access checks. Pino logs request IDs, method, status and timing without bodies, query strings or cookies.
