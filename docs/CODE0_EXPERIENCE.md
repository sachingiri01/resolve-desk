# Code0 review guide for ResolveDesk

[Back to README](../README.md) · [Test report](TESTING.md) · [Code0 extension](https://marketplace.visualstudio.com/items?itemName=frigga.code0)

The five prompts below are ready to use in VS Code. The project has no saved Code0 responses. The findings come from the implementation and the recorded test runs.

## Activity 1 — Review ticket indexes

**What I asked Code0**

> Compare the indexes in models.ts with the ticket queries in services.ts. Which index fits an employee viewing open tickets? What changes when an administrator opens the same board? Check how the list handles identical timestamps.

An employee sees their own requests, while an administrator can see everyone's. That distinction changes the first field the database can use to narrow the search.

| View, newest first | Matching index fields in order |
| --- | --- |
| All tickets for an administrator | `createdAt`, `_id` |
| One board column for an administrator | `status`, `createdAt`, `_id` |
| All tickets for one employee | `createdBy`, `createdAt`, `_id` |
| One board column for one employee | `createdBy`, `status`, `createdAt`, `_id` |

**Review finding** — The final `_id` gives tickets a consistent order when two creation timestamps match. An index beginning with `createdBy` fits the employee view. The administrator's queue can use a separate index without that field.

**Verification** — The [integration tests](../server/tests/integration.test.ts) cover visibility, sorting and pagination. To confirm which index MongoDB actually selects, inspect `explain("executionStats")` for each query on a representative dataset. The demo's 20 tickets give little evidence about performance at scale.

[Schemas and indexes](../server/src/models.ts) · [Ticket queries](../server/src/services.ts)

## Activity 2 — Check ownership and permissions

**What I asked Code0**

> Trace a request from registration to ticket deletion. Can someone register as an administrator, access another employee's ticket by ID or delete their own ticket after assignment? Show where the API makes each decision.

**Review finding** — Three requests that look similar in the browser exercise different server rules.

| Attempt | Expected result | Reason |
| --- | --- | --- |
| Include `role` in public registration | Validation fails | Registration accepts only the public account fields. |
| Delete another employee's ticket with confirmation | HTTP 404 | The ticket is outside the caller's visible records. |
| Delete an assigned ticket as its creator | HTTP 403 | The creator can see the ticket but can only delete an open, unassigned request. |

**Verification** — The [validation tests](../server/tests/validation.test.ts) check role injection. The [integration suite](../server/tests/integration.test.ts) sends requests directly to Express, including a confirmed deletion from a second account. This checks the permission rules even when someone bypasses the interface.

[API routes](../server/src/app.ts) · [Input validation](../server/src/validation.ts) · [Ticket services](../server/src/services.ts)

## Activity 3 — Review the deletion dialog

**What I asked Code0**

> Follow the Delete button from detail.tsx into ConfirmDialog and back to the API. Which parts belong in the shared component? Check what happens if the user cancels or sends a request without confirmation.

**Review finding** — The shared [ConfirmDialog](../client/src/ui.tsx) receives a callback. The [ticket page](../client/src/detail.tsx) owns the request path and sends `{ confirm: true }`. The [server schema](../server/src/validation.ts) requires the literal value `true`. A confirmation flag records intent, while the service checks permission separately.

**Verification** — Backend tests cover confirmation and deletion. The [component tests](../client/src/app.test.tsx) cover role-based controls but leave the dialog interaction untested. A focused browser check would open the dialog, cancel and confirm that no DELETE request appears in the network log. Reopen it and confirm once, then check for a single request.

## Activity 4 — Investigate a successful login that stayed on the sign-in page

**What I asked Code0**

> Edge received HTTP 200 from login but kept showing the form. Trace the session query through sign-in, logout and account switching. How can the app clear the previous user's tickets while keeping the session observer active?

**What happened** — The [browser test report](TESTING.md#failures-resolved) records a successful response followed by a stalled sign-in screen. Clearing the entire query cache removed the active session observer. The page stopped reacting to the updated session.

**Fix** — The client now removes queries under the `['data']` key. That clears cached resources such as ticket lists while keeping the session query active. The same distinction matters when someone signs out and another person uses the same browser.

**Verification** — The recorded Edge run passed sign-in, logout and account switching. Checking the page after login caught a failure that a test of the HTTP response alone would have missed.

[Sign-in form](../client/src/forms.tsx) · [Session handling](../client/src/App.tsx) · [API client](../client/src/api.ts)

## Activity 5 — Test deletion while a comment is being posted

**What I asked Code0**

> Read the deletion and comment transactions in services.ts alongside integration.test.ts. Design a test where an administrator deletes an open ticket while its creator posts a comment. Which database records should remain after both requests finish?

**Existing coverage** — The [integration suite](../server/tests/integration.test.ts) checks confirmed deletion by an administrator and by an eligible owner. The [service](../server/src/services.ts) removes comments and activity in the same transaction as the ticket.

**Proposed test** — Create a fresh ticket with an existing comment. Start a new comment and a confirmed administrator deletion concurrently, then wait for both responses.

- If the comment commits first, deletion should remove that comment along with the earlier one.
- If deletion commits first, the comment request should fail because the ticket no longer exists.
- After successful deletion, query all three collections by ticket ID. Expect no ticket, comments or activity entries.

**Verification gap** — The recorded tests cover ordinary deletion. This concurrent case remains untested. Checking the collections directly would catch an orphaned comment even if the ticket had disappeared from the interface.

## Lessons from the project

- Test permissions through the API as well as through the buttons a user can see.
- For sign-in, check the next screen and the next account's data alongside the response status.
- For changes involving several collections, verify what remains in the database after the operation.
