# Task Management API (NestJS)

REST API for sign-up / sign-in, JWT + refresh tokens, per-user task CRUD, `admin` / `user` roles, Swagger, rate limiting, logging (Winston), Docker.

## Prerequisites

- Docker Desktop (or Docker Engine + Compose)

## Run project (Docker)

```bash
docker compose up --build
```

- API base URL: `http://localhost:3000/api/v1`
- Swagger: `http://localhost:3000/api/v1/docs`

### Seed admin (optional)

After containers are up:

```bash
docker compose exec api node dist/seed.js
```

Default email/password are constants in `src/seed.ts` (not from `.env`).

### Stop containers

```bash
docker compose down
```

### TypeORM `synchronize`

Compose sets `TYPEORM_SYNCHRONIZE=true` so tables are created on first run (demo / non-production only). In production, prefer migrations / managed schema changes.

### Granting admin

Users created via `/register` always have the `user` role. To create an initial admin in development, run the seed command in the container (credentials are defined in `src/seed.ts`).

A logged-in admin can change another user's role via `PATCH /api/v1/admin/users/:id/role` (JWT + admin role; demoting the only admin is blocked).

**Role behavior**

- **User**: can only see and modify their own tasks.
- **Admin**: `GET /api/v1/tasks` returns all tasks; `PUT` / `DELETE` may target any user's task (useful for RBAC testing).

## API (summary)

Prefix: `**/api/v1`**.


| Method | Path                            | Auth                      | Description                            |
| ------ | ------------------------------- | ------------------------- | -------------------------------------- |
| POST   | `/api/v1/register`              | None                      | Register (strict rate limit)           |
| POST   | `/api/v1/login`                 | None                      | Login (strict rate limit)              |
| POST   | `/api/v1/refresh`               | Body `{ "refreshToken" }` | New access + refresh tokens            |
| GET    | `/api/v1/me`                    | Bearer access JWT         | Current user                           |
| PATCH  | `/api/v1/admin/users/:id/role`  | Bearer + **admin**        | Body `{ "role": "user" }` or `"admin"` |
| GET    | `/api/v1/tasks?page=1&limit=10` | Bearer                    | Paginated list                         |
| POST   | `/api/v1/tasks`                 | Bearer                    | Create task (owned by current user)    |
| PUT    | `/api/v1/tasks/:id`             | Bearer                    | Update                                 |
| DELETE | `/api/v1/tasks/:id`             | Bearer                    | Delete                                 |


**Auth header:** `Authorization: Bearer <accessToken>`

Request/response details: **Swagger** at `/api/v1/docs`.

## Rate limiting

- App-wide: `@nestjs/throttler` (default ~120 requests / minute / IP — see `AppModule`).
- `/api/v1/register`, `/api/v1/login`: **5 requests / minute / IP** (brute-force mitigation).
- `/api/v1/refresh`: **10 requests / minute / IP**.

## Tests

```bash
npm test          # unit
npm run test:e2e  # light e2e smoke (no DB)
npm run test:cov
```

## API documentation

Swagger UI: `/api/v1/docs`

## Logging

- **Requests**: Winston at `info` (method, URL, status, duration).
- **Errors**: `AllExceptionsFilter` logs `error` with stack / payload.

## Design decisions

1. **Access + refresh JWT**: short-lived access token, refresh signed with a separate secret; refresh tokens are not stored in the DB (simple; global revoke by rotating secrets).
2. **RBAC**: `RolesGuard` + `@Roles`; task routes require `user` or `admin`; "admin sees all tasks" lives in `TasksService` to keep controllers thin.
3. **Validation**: global `ValidationPipe` (`whitelist`, `forbidNonWhitelisted`, `transform`).
4. **TypeORM**: `autoLoadEntities`; in Docker demo, compose enables sync for first run convenience.
5. **Docker**: multi-stage production image; compose runs API + Postgres together.
6. **API versioning**: URI prefix `api/v1` so `v2` can be added alongside without breaking old clients.
7. **Seed admin**: constants in `seed.ts` instead of env for a simple bootstrap; change the default password after first login if you use the defaults.

## Project layout 

```text
src/
  auth/           # register, login, refresh, /me
  admin/          # PATCH .../admin/users/:id/role (admin only)
  tasks/          # CRUD + pagination
  users/          # user persistence
  common/         # guards, decorators, filters, enums
  config/         # api prefix (e.g. api/v1)
  seed.ts         # bootstrap admin (node dist/seed.js)
```

---

