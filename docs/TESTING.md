# Verification report

Windows, Node 22.16.0, npm 10.9.2, MongoDB 7.0.24 disposable replica sets and headless Edge. No production URI was used. Coverage percentages were not collected.

| Command              | Observed result                                         |
| -------------------- | ------------------------------------------------------- |
| npm run lint         | Passed                                                  |
| npm run typecheck    | Both workspaces passed                                  |
| npm run test:server  | 4 suites, 13 tests passed                               |
| npm run test:client  | 7 tests passed                                          |
| npm run build        | TypeScript server and Vite client built                 |
| npm audit --omit=dev | Zero reported production vulnerabilities after upgrades |
| node workflows.mjs   | A, D, B, C and E passed                                 |

Run npm ci then npm test for both suites. Jest starts temporary replica sets. Run npm run demo separately, wait for the API ready message, then run node workflows.mjs with Microsoft Edge installed. BROWSER_CHANNEL can select another installed Playwright-supported Chromium channel. Use a fresh disposable demo for each browser run. It adds one throwaway user and a resolved ticket. The browser test assumes default ports and local credentials.

The browser registered and signed in an owner, created a request, commented and checked history. The admin paged, sorted, filtered, searched, cleared filters, assigned the ticket, raised priority, moved it to In Progress and resolved with a summary. The owner read the resolution and history. Another account saw ticket not found and an access denial on the directory. Captures used 1440×1024 and 390×844 viewports. Both mobile pages matched viewport width. Demo seeding twice produced 20 tickets and 15 comments.

## Failures resolved

- Edge sign-in initially returned 200 without leaving the form. Clearing all cached queries dropped the active session observer. Restricting removal to resource queries restored navigation. Browser login, logout and switching users now pass.
- The initial OpenAPI converter hit recursive TypeScript inference. Migration to native Zod JSON schema generation removed that dependency.
- Production audit flagged the older MongoDB driver and Zod. Upgrades required a literal admin filter type and Jest VM modules. Plain Node connected while Jest initially failed handshake metadata. Enabling VM modules restored both integration suites. Node emits an experimental warning for this test flag.
- A browser selector expected only a title but links include ticket IDs. Matching the link by contained title fixed the screenshot check.

## Independent checks

Inspect the authorization scope and data projections. Repeat ownership and deletion tests with two accounts. Confirm no untracked credentials appear in git status. Verify the deployed cookie and proxy separately. Before submission run the checklist in PLAN.md and record actual Code0 outcomes. No coverage, accessibility certification, hosted workflow or provider deployment result is inferred from local checks.
