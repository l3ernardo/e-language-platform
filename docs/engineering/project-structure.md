# Project Structure

## 1. Purpose

This document defines the organization of the application source code and the responsibilities of its main directories.

The goal is to keep the application understandable, maintainable, and easy to extend as the platform grows.

The project uses Next.js App Router and a modular monolith architecture.

The structure should support clear separation between:

- Routing and page composition.
- Reusable UI components.
- Feature-specific implementation.
- Application and domain logic.
- Infrastructure and integrations.
- Automated tests.

## 2. Structural Principles

Follow these principles:

1. Organize code around clear responsibilities.
2. Keep Next.js routing concerns inside `app/`.
3. Keep reusable UI components separate from route definitions.
4. Group feature-specific code when a feature has enough complexity to justify it.
5. Keep infrastructure concerns separate from domain behavior.
6. Avoid creating empty folders for hypothetical future functionality.
7. Prefer simple organization over excessive abstraction.

## 3. Current Application and Engineering Structure

The following selected tree reflects the current application routes and
maintained engineering areas. Generated Prisma Client files are omitted;
they live under `app/generated/prisma/` and must not be edited manually.

```text
e-language-platform/
│
├── app/
│   ├── api/
│   │   ├── auth/[...all]/route.ts
│   │   └── students/route.ts
│   ├── activate/
│   ├── admin/
│   ├── dashboard/
│   │   ├── logout-button.tsx
│   │   ├── dashboard-resolver.ts
│   │   └── page.tsx
│   ├── sign-in/page.tsx
│   ├── student/
│   │   ├── components/
│   │   ├── layout.tsx
│   │   ├── page.tsx
│   │   └── profile/page.tsx
│   ├── teacher/
│   │   ├── components/
│   │   ├── calendar/
│   │   │   ├── availability/
│   │   │   ├── availability-calendar.tsx
│   │   │   ├── availability-editor.tsx
│   │   │   ├── actions.ts
│   │   │   └── page.tsx
│   │   ├── students/
│   │   ├── layout.tsx
│   │   ├── page.tsx
│   │   └── teacher-workspace-access.ts
│   ├── unauthorized/page.tsx
│   ├── globals.css
│   ├── layout.tsx
│   └── favicon.ico
│
├── components/
│   └── calendar/
│
├── lib/
│   ├── auth.ts
│   ├── auth-client.ts
│   ├── auth-roles.ts
│   ├── auth-authorization.ts
│   ├── workspace-routing.ts
│   ├── admin/
│   ├── invitations/
│   ├── scheduling/
│   ├── students/
│   ├── validations/
│   └── prisma.ts
│
├── tests/
│   ├── unit/
│   └── integration/
│
├── prisma/
│   ├── schema.prisma
│   └── migrations/
│
├── docs/
│   ├── architecture/
│   ├── engineering/
│   └── product/
│
├── public/
├── AGENTS.md
└── README.md
```

The top-level `components/` directory currently contains the reusable
FullCalendar boundary. There is no `features/` directory; add feature-specific
organization or browser end-to-end tests only when an approved implementation
requires them.

## 4. Application Routes — `app/`

The `app/` directory contains Next.js routes, layouts, loading states, error boundaries, and route handlers.

A `page.tsx` file should primarily compose the page and connect it to the appropriate application functionality.

Avoid placing extensive business logic or large collections of UI components directly inside page files.

### Current Teacher Workspace

The Teacher Workspace and teacher-owned student management routes are
implemented under `app/teacher/`:

```text
app/teacher/
├── layout.tsx
├── page.tsx
├── calendar/
│   ├── actions.ts
│   ├── availability-calendar.tsx
│   ├── availability-editor.tsx
│   ├── page.tsx
│   └── availability/page.tsx
├── students/
├── teacher-workspace-access.ts
└── components/
    ├── teacher-navigation.tsx
    └── teacher-workspace-shell.tsx
```

The Teacher Workspace layout and Overview page are Server Components. Both
use the shared `requireTeacherWorkspaceAccess` helper, which delegates to
`requirePermission("teacher-workspace")` and memoizes the user lookup only for
the current React render. The page-level check remains necessary; authorization
must not rely on layout rendering or navigation visibility alone.

The workspace shell and navigation use Client Components only for responsive
navigation state and browser interaction. Authenticated identity is resolved
on the server; only the display name and a navigation capability flag are
passed to the shell. Teacher-owned Students and Calendar navigation is shown
only for TEACHER accounts.

The `/teacher/calendar` and `/teacher/calendar/availability` pages use
server-side scheduling services that enforce `requireTeacher`. Calendar
actions independently authorize every read and mutation. Ownership is derived
from the authenticated user ID, not client input. The reusable
`components/calendar/workspace-calendar.tsx` Client Component receives
serializable events; it does not access Prisma or implement availability
rules. Domain calculations and persistence are under `lib/scheduling/`.

### Current Admin Workspace

The Admin Workspace and account-management routes are under `app/admin/`.
Server layouts, pages, and server-side services enforce administrative access.
Its responsive shell is a Client Component and reuses the sign-out control
from `app/dashboard/logout-button.tsx`.

### Current Student Workspace

The personal Student Workspace is implemented under `app/student/`:

```text
app/student/
├── layout.tsx
├── page.tsx
├── profile/page.tsx
└── components/
    ├── student-navigation.tsx
    └── student-workspace-shell.tsx
```

The layout and each page call the server-side
`requireStudentWorkspaceAccess` helper in `lib/students/student-workspace.ts`.
It requires the current database role to be `STUDENT` and resolves only the
ACTIVE Student profile linked to that authenticated user ID. The profile query
does not accept a student ID from the URL or client.

The shell and navigation are Client Components only for responsive navigation
state and browser interaction. Session and profile data are resolved on the
server; only the display name is passed to the shell. React `cache()` is used
only to deduplicate within a render pass, not as a persistent per-user cache.

`/dashboard` is the canonical server-side role resolver. Its fixed destinations
are `/admin`, `/teacher`, and `/student`; unauthenticated, suspended, unknown,
or ineligible accounts are redirected to the appropriate sign-in or
unauthorized route. Each destination retains its own server-side authorization
boundary.

### Route Groups

The current routes are not organized into route groups. Route groups may be
introduced later to organize related routes without changing their public
URLs. If introduced, avoid duplicate routes with the same resulting URL.

### API Routes

Use `app/api/` for HTTP route handlers.

Route handlers should remain focused on HTTP concerns:

- Request parsing.
- Authentication and authorization.
- Input validation.
- Calling application services.
- Returning appropriate HTTP responses.

Avoid placing complex business rules directly inside route handlers.

## 5. Components — `components/`

The `components/` directory contains reusable UI components.

`components/calendar/workspace-calendar.tsx` is a reusable FullCalendar
rendering boundary. It receives events, a time zone, and visible-range
callbacks; feature-specific queries, authorization, and domain rules remain
outside the component.

### `components/ui/`

Generic UI building blocks.

Examples:

- Buttons.
- Inputs.
- Dialogs.
- Badges.
- Cards.

These components should not contain feature-specific business logic.

### `components/layout/`

Components used to structure application experiences.

Examples:

- Navigation.
- Headers.
- Sidebars.
- Application shells.

### `components/shared/`

Components reused across multiple features but not necessarily generic UI primitives.

Do not move a component here merely because it could theoretically be reused.

## 6. Features — `features/`

The `features/` directory groups implementation around business capabilities.

A feature may contain:

```text
features/
└── students/
    ├── components/
    ├── hooks/
    ├── services/
    ├── validations/
    └── types/
```

Use only the subdirectories that the feature actually needs.

Feature-specific components should remain within the feature.

Promote components to `components/shared/` only when there is a genuine reuse requirement.

Feature services should encapsulate application operations and business workflows where appropriate.

## 7. Shared Infrastructure — `lib/`

The `lib/` directory contains shared infrastructure and technical utilities.

Examples:

- Authentication configuration.
- Authorization helpers.
- Prisma client.
- Shared technical utilities.

Avoid turning `lib/` into a general-purpose location for unrelated business logic.

As the application grows, business-specific logic should be organized within its feature or an explicitly defined application/domain layer.

## 8. Database — `prisma/`

The `prisma/` directory contains:

- Prisma schema.
- Database migrations.
- Related database configuration.

Database changes must be represented by migrations.

Do not manually change a database schema without keeping the Prisma schema and migration history consistent.

Do not execute migrations without the required approval.

## 9. Automated Tests — `tests/`

The `tests/` directory organizes automated tests.

Suggested organization:

- `unit/`: isolated functions and business rules.
- `integration/`: interactions between application components, infrastructure, and database boundaries.
- `e2e/`: complete user workflows through the application.

Test organization should remain consistent with the testing strategy.

## 10. Import and Dependency Guidelines

- Prefer the project's configured path aliases.
- Avoid circular dependencies.
- Avoid importing page modules as reusable components.
- Avoid importing server-only modules into client components.
- Keep dependencies flowing toward the appropriate application and domain responsibilities.
- Do not create abstractions solely to reduce the number of files.

## 11. Evolution of the Structure

This structure is intended to evolve with the application.

Before introducing a new architectural layer or reorganizing multiple directories:

1. Inspect the current implementation.
2. Explain the motivation.
3. Identify the affected modules.
4. Propose a migration plan.
5. Obtain approval for significant structural changes.

The objective is clarity and maintainability, not strict adherence to a folder hierarchy.