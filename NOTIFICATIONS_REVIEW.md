# NOTIFICATIONS REVIEW — PRIORITIZED

## Summary

The notification system has a solid starting point, but a few structural issues are holding it back. The biggest problems are security (header-based auth), runtime stability (unbound controller methods), and architecture (no single source of truth). Right now, business logic is split across controllers, services, and queries, while controllers also hit Prisma directly, which makes the flow inconsistent and harder to maintain. There is also missing validation, overly open CORS, and unbounded reads that will become more painful as data grows. The main priorities should be fixing auth, routing requests through a real service layer, and standardizing how notification logic is executed.


## P0 — Urgent (must fix immediately)

### 1. Insecure authentication (header-based identity)
- Files:
  - backend/src/app.ts
  - backend/src/middleware/auth.middleware.ts
- Issue:
  - Relies on `x-auth-user-id` header → any client can impersonate any user
  - Performs DB lookup on every request
- Fix:
  - Replace with JWT or session-based auth
  - Use shared Prisma client
  - Return auth failures via error pipeline

---

### 2. Controller methods not bound (API routes broken at runtime)
- Files:
  - backend/src/routes/notifications.router.ts
- Issue:
  - Controller methods lose their `this` context when passed to Express.
  - There is no backend linting, so the issue went unnoticed.
  - This causes runtime failures, and the endpoints do not work.
- Fix:
  - Use `.bind(controller)` or convert the handlers to arrow functions.
  - Add ESLint to the backend and enable the `@typescript-eslint/unbound-method` rule.

---

### 3. Fragmented architecture (no single source of truth)
- Files:
  - controllers/notifications
  - services/notification.service
  - queries/notification.queries
  - models/notification.model
- Issue:
  - Logic split across controller, queries, unused service + model
  - No clear ownership of business logic
- Fix:
  - Make `NotificationService` the single source of truth
  - Controller → Service only
  - Remove or consolidate queries/models

---

### 4. Controller bypasses service layer (direct DB access)
- Files:
  - controllers/notifications/index.ts
- Issue:
  - Controller calls Prisma directly
  - Breaks separation of concerns
- Fix:
  - Move ALL DB + business logic into service
  - Controller = request/response only

---

## P1 — High (correctness / scalability risks)

### 5. No input validation on create endpoint
- Files:
  - controllers/notifications/index.ts
- Issue:
  - Writes raw `req.body` into DB
- Fix:
  - Add schema validation, e.g: https://github.com/LMS007/easy-validation
  - Return 400 on invalid input

---

### 6. No pagination, limits, or ordering
- Files:
  - controllers/notifications
  - queries/notification.queries
- Issue:
  - Unbounded reads
  - No sort → unstable results
- Fix:
  - Add pagination (cursor preferred)
  - Order by `createdAt DESC`

---

### 7. Auth middleware error handling is inconsistent
- Files:
  - auth.middleware.ts
  - error-handler.ts
- Issue:
  - Returns 404 instead of 401
  - Sends inline 500 instead of `next(error)`
- Fix:
  - Standardize on 401
  - Delegate to global error handler

---

### 8. Multiple Prisma clients created
- Files:
  - auth.middleware.ts
  - prisma/client.ts
- Issue:
  - Duplicate PrismaClient instance
- Fix:
  - Use shared singleton Prisma client

---

### 9. Daily digest feature exposed but not implemented
- Files:
  - cron routes + controller
  - schema.prisma
- Issue:
  - API surface does not match functionality
- Fix:
  - Implement fully OR remove route
  - Do not put this scheduler route behind user auth middleware
  - Consider whether this should be a background job or Temporal workflow instead of an API route

---

## P2 — Medium (design / maintainability)

### 10. No domain events / extensibility in notification flow
- Files:
  - controller + service
- Issue:
  - No event emission on create
- Fix:
  - Emit `notification.created` from service

---

### 11. Notification schema missing indexes
- Files:
  - schema.prisma
- Issue:
  - Queries filter by `userId` and `readAt` without indexes
- Fix:
  - Add:
    - index(userId)
    - index(userId, readAt)

---

### 12. Weak typing + improper responses
- Files:
  - controllers
  - express types
- Issue:
  - Uses `req.user!`
  - Returns raw Prisma objects
  - Uses 200 instead of 201
- Fix:
  - Use `AuthenticatedRequest`
  - Return DTOs
  - Use 201 for create

---

### 13. Notification types are freeform strings
- Files:
  - schema.prisma
- Issue:
  - No constraints on type/status fields
- Fix:
  - Use enums or validation layer

---

## P3 — Low (cleanup / polish)

### 14. Dead query code (N+1 pattern)
- Files:
  - queries/notification.queries.ts
- Issue:
  - Unused + inefficient
- Fix:
  - Remove or rewrite

---

### 15. Stale entity/model layer
- Files:
  - notification.entity.ts
  - notification.model.ts
  - prisma/schema.prisma

- Issue:
  - Entity + model are not used in the active notification flow (controller/service use Prisma directly)
  - Out of sync with schema (`updatedAt` expected but not defined)
  - Creates confusion about the real data model and source of truth

- Fix:
  - Remove if not part of intended architecture
  - OR align with Prisma schema and integrate into service layer as the single abstraction

---

### 16. NotificationService does not use Temporal
- Files:
  - notification.service.ts
- Issue:
  - Only persists data, no async handling
- Fix:
  - Decide:
    - simple in-app → OK
    - async → integrate Temporal

---

### 17. No API tests
- Files:
  - routes/controllers/services
- Issue:
  - No coverage for core flows
- Fix:
  - Add tests for:
    - auth
    - create
    - validation
    - pagination

---

### 18. CORS policy is overly open
- Files:
  - app.ts
- Issue:
  - CORS currently allows any origin and credentials together
  - That is broader than needed for notification endpoints
- Fix:
  - Restrict allowed origins and headers to known clients