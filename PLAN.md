# ResolveDesk development checklist

Scattered requests lose ownership and history. Centralize intake, discussion, assignment and resolution for one organization.

- [x] 1. Scaffold npm workspaces, validated configuration, Express health endpoint, Vite and CI.
- [x] 2. Normalize unique user emails, hash passwords, enforce strict inputs, role and owner checks and expiring cookie sessions.
- [x] 3. Implement /api/v1 auth, users, paginated tickets, status, assignment, priority, comments, activities and scoped dashboard aggregates. Document with OpenAPI.
- [x] 4. Build responsive keyboard accessible React routes for intake, list, board, dashboard, detail, profile and directory.
- [x] 5. Run Jest against disposable MongoDB, Vitest component tests, lint, type checks and builds. Verify unauthorized access, filtering, workflow and cleanup.
- [x] 6. Document setup, screenshots, limitations and deployment. Verify demo locally.
- [ ] Verify hosted deployment and final submission with genuine developer evidence.

## Architecture and assumptions

Vite SPA uses React Query for remote state. Express services own permissions and lifecycle. MongoDB replica set transactions keep ticket changes, activity and comment deletion atomic. Tickets reference creator and optional administrator. Comments and activities reference ticket and actor. Index scoped timelines and filters. Assume one tenant, public registration, name-only profile editing, and closed records immutable except confirmed admin deletion.

## Acceptance

Register, sign in, submit, comment and inspect history. Admin finds, assigns, prioritizes, starts and resolves with summary. Owner reads resolution. Other users denied. Verify search, sort, filters, paging and reset, role-specific totals, mobile and desktop, meaningful errors, secure configuration, passing CI, reproducible setup and developer explanation.

## Manual developer checkpoints in VS Code with Code0

- [ ] Phase 2 review server/src/models.ts indexes and schemas
- [ ] Phase 3 inspect server/src/app.ts and services for validation and permissions
- [ ] Phase 4 refactor a reusable client/src/ui.tsx component
- [ ] Phase 5 investigate a real failure or improve error handling
- [ ] Phase 5 extend server/tests integration cases

Record genuine evidence in docs/CODE0_EXPERIENCE.md and summarize verified work in README.
