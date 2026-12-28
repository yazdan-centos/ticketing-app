# سامانه تیکتینگ — Persian (fa-IR, RTL) Ticketing App

React 18 + Vite + TypeScript (strict).
Phase 1 = foundation · Phase 2 = app shell, guards, UI primitives, Modal Form engine · Phase 3 = feature screens (all complete).

## Run
```bash
npm install
cp .env.example .env.development   # already provided
npm run typecheck
npm run dev          # open the printed URL, log in with a backend account
```

## API connection

`VITE_API_BASE_URL` defaults to `/api`. Vite proxies local API and WebSocket requests to `127.0.0.1:8089`. In production, Nginx forwards `/api/` (including the `/api/ws` WebSocket upgrade) to Spring Boot. Rebuild after changing the value. `VITE_WS_URL` is optional; when empty the STOMP endpoint is derived as `<api>/ws`.

Real-time ticket-reply notifications use STOMP over WebSocket at `/api/ws`, authenticating with the existing JWT in the STOMP `CONNECT` frame and subscribing to `/user/queue/ticket-replies` for every authenticated role. Customers are notified of staff replies and opt in through the notification-consent banner, which stores `ticketing_notification_consent=granted|denied` (`SameSite=Lax`, `Secure` on HTTPS, 180-day expiry); missing or denied consent suppresses the customer toast. Experts are notified of customer replies on tickets assigned to them; managers and admins are notified of customer replies on unassigned or HIGH/URGENT tickets (staff toasts are not consent-gated). Toasts stay open until closed by the user and are colored purple (manager/admin), blue (expert) and orange (customer). Authentication remains in `sessionStorage` and is never moved into a cookie.

## REST contract (what the Spring Boot controllers must expose)
| Endpoint | Permission |
|---|---|
| `POST /auth/login` → `{accessToken, tokenType, expiresIn, user}` · `GET /auth/me` | public / token |
| `GET/POST /users`, `GET/PUT/DELETE /users/{id}` | `users.view` (or `tickets.assign`, staff only) / `users.manage` |
| `…/customers`, `…/contracts`, `…/categories` | `*.view` / `*.manage` (contracts & categories lists also open to `tickets.create`) |
| `GET/POST /tickets`, `GET/PUT/DELETE /tickets/{id}` | `tickets.view` / `create` / `edit` / `delete` |
| `POST /tickets/{id}/comments` · `/resolve` · `/close` · `/assign` | `tickets.comment` (+`internalNotes`) / `changeStatus` / `changeStatus` / `assign` |
| `GET /dashboard/stats` | `dashboard.view` |
| `GET /permissions/roles`, `PUT /permissions/roles/{role}`, `GET/PUT /permissions/users/{id}` | `permissions.manage` |

Lists return `PageResponse<T>` (0-based `page`, `size`, `sort=field,dir`, `search`); errors return `ApiError` with optional `fieldErrors`.
Effective permissions = role defaults + user grants − user revokes, delivered inside `AuthUser.permissions`.
Row-level rule: without `tickets.viewAll`, users see tickets they created, are assigned to, or that belong to their own customer organisation.

## Source map
```
src/
  app/            App routes, providers, navigation (NAV_ITEMS = menu + guards)
  api/            axios client + JWT interceptor, errors, queryKeys, queryClient
  services/       REST services (Spring Boot contract) — crud factory + ticket/auth/dashboard/permissions
  auth/           AuthProvider, usePermission, <Can>, ProtectedRoute/GuestRoute
  components/     ui/ (primitives), form/ (ModalForm engine), layout/, domain/ (badges)
  features/       dashboard, tickets, users, customers, contracts, categories, permissions, common/
  i18n/fa.ts      every UI string        theme/   typed styled-components theme
```
