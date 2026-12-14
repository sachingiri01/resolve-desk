# ResolveDesk handoff

The local application supports ticket intake, threaded communication through comments, assignment, prioritization, resolution and scoped reporting. React uses a JSON API and an HTTP-only session. Express enforces permissions, Mongoose manages relationships, and MongoDB transactions protect the history. See [README](../README.md) for commands, file layout, roles and screenshots, [architecture](ARCHITECTURE.md) for data and security, [API](API.md) for routes, [test report](TESTING.md) for results, and [limitations](LIMITATIONS.md) for tradeoffs.

## Phase review

| Phase | Files and decision                                                                                    | Evidence                                                                        |
| ----- | ----------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------- |
| 1     | PLAN.md, npm workspaces, server.ts and main.tsx separate startup from application code                | Scaffold type checks and builds passed                                          |
| 2     | models.ts, security.ts and validation.ts centralize boundary checks                                   | Three initial unit tests passed                                                 |
| 3     | services.ts, app.ts and openapi.ts implement atomic changes and documented reads                      | Five unit tests and transactional smoke test passed                             |
| 4     | App.tsx, api.ts, forms.tsx, ui.tsx, dashboard.tsx, detail.tsx and list.tsx share query and role state | Both builds, lint and type checks passed                                        |
| 5     | server/tests, app.test.tsx and workflows.mjs cover behavior and permission boundaries                 | Final 13 backend tests, 7 UI tests and 5 browser workflows passed               |
| 6     | README, docs, render.yaml, client/vercel.json, CI and screenshots                                     | Validated locally. Hosted environment and manual extension evidence outstanding |

The final client build reported two warnings about Rollup discarding annotation comments inside Zod. Jest uses experimental Node VM modules for its MongoDB driver.

## Submission checklist

- [x] Verify local workflows, role isolation, scoped stats, builds and test reports.
- [x] Include lockfile, environment templates and actual desktop and mobile captures.
- [ ] Use Code0 yourself for the five tasks in [PLAN](../PLAN.md). For the final task open server/tests/integration.test.ts and evaluate extra cases such as concurrent comment and deletion. Record the real prompt, response, evaluation, diff and verification for each task in [the log](CODE0_EXPERIENCE.md).
- [ ] Add three to five verified summaries to README. Explain the code independently and rerun checks after changes.
- [ ] Follow [deployment](DEPLOYMENT.md), configure the proxy host, test cookies, review live permissions and add only verified URLs.
- [ ] Refresh screenshots if the submitted UI changes. Check for secrets, publish the repository through your account and verify GitHub Actions and reviewer access.

## Interview preparation

1. How do you prevent users reading someone else's tickets? Trace the JWT subject lookup, scope filter, comment guard and aggregate match.
2. What if deletion races with a comment? Explain parent writes, transaction conflicts, retry and cascade.
3. Why use a cookie and custom header together? Explain token exposure, browser credentials, Origin validation, preflight and same-site restrictions.
4. Why keep a human ticket number alongside ObjectId? Discuss readability, collision probability, unique enforcement and 409 handling.
5. How do list indexes fit the board? Compare status and owner prefix matches, timestamp tie-breaking and substring scans.
6. What happens on reopening? Walk through allowed transitions, clearing resolution fields and recording activity.
7. How did browser testing catch a problem that unit tests missed? Explain why removing an active session query lost its observer and how scoped cache cleanup fixed it.
8. How would you scale this service? Start with real query plans, revocable sessions and shared rate limits before introducing more infrastructure.
