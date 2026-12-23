# Codebase discovery | Ticketing on AlmaLinux 10

Working trees (including local changes): **F** = `C:\Users\Administrator\Downloads\ticketing-app-phase3\ticketing-app`, **B** = `E:\ticketing\ticketing-springboot-app`. Paths below are relative to those roots; **J** = `B/src/main/java/org/mapnaom/ticketingspringbootapp`. No application edits required for the proxy.

## What must change at deployment

| Evidence | Consequence and action |
| --- | --- |
| F/src/config/env.ts:2, F/.env.development:1, F/.env.example:1, F/dist/assets/index-pkru5sRU.js:81 | Default and existing bundle call **the browser's** localhost:8089. No production env file. Build with `VITE_API_BASE_URL=/api` (no final slash); changing the server environment after building cannot fix this. |
| F/vite.config.ts:5–11, F/src/app/AppProviders.tsx:24, F/src/app/App.tsx:31–45 | Vite defaults to root and dist, dev port 5173, no dev proxy. BrowserRouter has no basename. Serve index.html for history routes, never for missing assets or API errors. |
| B/src/main/resources/application.properties:1–20, J/controller/AuthController.java:18–29, J/config/ApiSecurity.java:115–121 | Port 8089, no explicit address, context path or forwarded-header strategy. Controllers and security already include /api. Bind loopback, set framework forwarded headers, overwrite untrusted forwarding headers and use **proxy_pass without a URI**. No prefix header. |
| B/src/main/resources/application.properties:2–8,12–13, J/config/ApiSecurity.java:49–58,79–85 | Local PostgreSQL, a literal password, SQL output and development origins are unsuitable defaults. Override credentials, disable SQL printing, use an explicit origin and stable standard Base64 JWT secret (at least 32 decoded bytes; blank generates a random key). Rotate any real embedded credential; remove it from source separately. Treat source and JAR as private. |
| J/config/DatabaseInitiator.java:34,47–57,102–115,175–199 | Default-on runner inserts role grants and demo accounts with fixed credentials on empty tables. Disable it. Provision real users and permissions separately; existing demo records are not removed. A clean migrated database alone has no usable admin. |
| B/src/main/resources/db/migration/V3__comment_attachments.sql:1–5 and V4__contract_scan.sql:1 | Existing B/target/ticketing-springboot-app-0.0.1-SNAPSHOT.jar contains only V1–V2. Rebuild. Back up database and scans together; rolling back the JAR does not reverse Flyway. |
| F/src/api/client.ts:11, F/src/services/contractScan.ts:3–14, J/service/impl/ContractScanStorage.java:77–87 | Axios times out after 15 s even if the proxy waits longer. Slow uploads may need a client timeout change. Server also validates file endings; passing the browser check is insufficient. |

## Build and runtime inventory

- F/package.json:2–11,30–36 and F/package-lock.json:4,3075–3090: app 0.1.0, npm lock v3 only, React 18.3.1, Router 6.30.6, Axios 1.22.0, TypeScript 5.6.3, Vite 5.4.21, React plugin 4.7.0. No project Node pin; Vite requires `^18.0.0 || >=20.0.0`. Use AlmaLinux Node 22, `npm ci --include=dev`, then `npm run build` (tsc --noEmit && vite build). Only VITE_API_BASE_URL is read.
- F/src/api/client.ts:9–32, F/src/api/sessionStore.ts:8–18, F/src/services/authService.ts:6–7: relative service paths, bearer token from sessionStorage except login, current-token 401 emits unauthorized event. No cookie path/SameSite dependency, WebSocket or SSE. The separate fetch at F/src/data-table/utils/exportUtils.ts:149 loads an optional PDF font.
- B/pom.xml:5–13,30–32,35–127, B/.mvn/wrapper/maven-wrapper.properties:1–3: single executable JAR, Boot 4.2.0, Java 17, Maven wrapper 3.3.4 downloads Maven 3.10.2. Default output `target/ticketing-springboot-app-0.0.1-SNAPSHOT.jar`; ignore .original. MVC, validation, Security/OAuth2 resource server, BCrypt, JJWT 0.13.0 HS256, JPA, PostgreSQL, Flyway V1–V4, Hibernate validate, Lombok, MapStruct 1.6.3. No Redis, LDAP, mail, Liquibase, broker, Actuator or external file service. No profile-specific files or @Profile; prod is a deployment label.
- B/src/main/resources/application.properties:18–20, J/service/impl/TicketServiceImpl.java:165, J/service/impl/ContractScanStorage.java:25–29,44–65,93: 10 MiB/file, 51 MiB/request, five comment files max (PostgreSQL bytea); PDF/JPG scans use ./uploads/contract-scans by default. Use /var/lib/ticketing/contract-scans, private temp and journald. Copy existing scans separately.
- Explicit runtime placeholders: TICKETING_JWT_SECRET, TICKETING_CORS_ALLOWED_ORIGINS (comma-separated, fallback TICKETING_FRONTEND_ORIGIN, then localhost ports 5173–5177), CONTRACT_SCAN_DIR. Spring overrides and optional build-only wrapper inputs are listed in backend.env.example. CORS allows GET, HEAD, POST, PUT, DELETE, OPTIONS and Authorization, Content-Type, Accept. Same-origin needs no wildcard.
- J/config/ApiSecurity.java:115–167, J/dto/common/ApiError.java:7–13: stateless, CSRF disabled, only POST login explicitly public. Anonymous GET /api/auth/me must yield JSON 401 with path /auth/me (prefix removed in **error body only**). This checks the filter and proxy, not ongoing database connectivity or authenticated operations.

## HTTP routes

All paths below follow `/api`. References are under J/controller. CRUD means GET collection, POST collection, GET/PUT/DELETE /{id}.

| Controller | Routes |
| --- | --- |
| AuthController.java:18–29 | POST /auth/login; GET /auth/me |
| UserController.java:26–56, CustomerController.java:26–56, CategoryController.java:26–56 | CRUD /users, /customers, /categories |
| ContractController.java:35–93 | CRUD /contracts (JSON or multipart writes); GET /contracts/{id}/scan/download |
| TicketController.java:33–97 | CRUD /tickets; POST /tickets/{id}/status, /assign and /comments (JSON or multipart); GET /tickets/{id}/attachments/{attachmentId}/download |
| DashboardController.java:16–31 | GET /dashboard/stats, /dashboard/expert-workloads |
| OptionsController.java:16–46 | GET /options/{roles,user-statuses,statuses,priorities,contract-statuses} |
| PermissionController.java:22–45 | GET /permissions/roles; PUT /permissions/roles/{role}; GET/PUT /permissions/users/{id} |
