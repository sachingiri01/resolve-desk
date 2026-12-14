# REST reference

Use /api/v1. Open /api-docs/ on the API server or fetch /openapi.json for generated schemas, parameters, permissions and errors. Swagger on another origin is for inspection. For writes use the configured client Origin, X-ResolveDesk header set to 1, application/json and credentials. Keep the cookie returned on signup or login. No bearer token needs to be copied.

| Method | Path                                             | Access and input                                      |
| ------ | ------------------------------------------------ | ----------------------------------------------------- |
| GET    | /health                                          | Public connection status                              |
| POST   | /auth/register, /auth/login                      | email, password and registration-only name            |
| POST   | /auth/logout                                     | Clears session, 204                                   |
| GET    | /auth/me, /users/me                              | Current account                                       |
| PATCH  | /users/me                                        | name                                                  |
| GET    | /users, /users/admins                            | Admin, search and paging                              |
| POST   | /tickets                                         | title, description, category, optional priority       |
| GET    | /tickets, /tickets/{id}                          | Owner or admin                                        |
| PATCH  | /tickets/{id}                                    | Open owner, title, category or description            |
| DELETE | /tickets/{id}                                    | Admin or open unassigned owner, {"confirm":true}, 204 |
| PATCH  | /tickets/{id}/assign                             | Admin, assignedTo admin ObjectId or null              |
| PATCH  | /tickets/{id}/priority                           | Admin, priority                                       |
| PATCH  | /tickets/{id}/status                             | Admin, status and resolutionSummary when resolving    |
| GET    | /tickets/{id}/comments, /tickets/{id}/activities | Owner or admin, newest first                          |
| POST   | /tickets/{id}/comments                           | Owner or admin before closure, content                |
| GET    | /dashboard/stats, /dashboard/trends              | Scoped counts, activity and UTC series                |

Use the MongoDB _id in routes. Search by human ticket number, title or description. Lists accept page from 1 and limit 1–50 (default 10). Ticket filters include status, priority, category and assignedTo (ID or unassigned). Sort by createdAt, updatedAt, title, priority or status using sortBy and sortOrder asc or desc. String sorting is lexical. Example GET /api/v1/tickets?status=Open&sortBy=createdAt&sortOrder=desc&page=1&limit=10.

Success wraps data with success and message, plus pagination with page, limit, total and totalPages for lists. Errors carry success false, message, code and errors. Expect 400 validation, 401 missing/expired session, 403 forbidden, 404 missing/inaccessible, 409 duplicate or invalid state, 429 throttling and 500 unexpected failure. Health returns 503 when disconnected.
