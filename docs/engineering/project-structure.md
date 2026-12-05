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

## 3. Intended Directory Structure

The following structure represents the intended direction. It should evolve incrementally as actual implementation needs arise.

```text
e-language-platform/
│
├── app/
│   ├── (auth)/
│   │   └── sign-in/
│   │       └── page.tsx
│   │
│   ├── (dashboard)/
│   │   └── dashboard/
│   │       ├── page.tsx
│   │       └── components/
│   │
│   ├── unauthorized/
│   │   └── page.tsx
│   │
│   ├── api/
│   │   ├── auth/
│   │   └── students/
│   │
│   ├── layout.tsx
│   └── page.tsx
│
├── components/
│   ├── ui/
│   ├── layout/
│   └── shared/
│
├── features/
│   ├── authentication/
│   ├── students/
│   ├── lessons/
│   └── learning-materials/
│
├── lib/
│   ├── auth.ts
│   ├── auth-client.ts
│   ├── auth-roles.ts
│   ├── auth-authorization.ts
│   └── prisma.ts
│
├── tests/
│   ├── unit/
│   ├── integration/
│   └── e2e/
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

Directories such as `features/lessons`, `features/learning-materials`, and `tests/e2e` are examples of future organization. Create them only when implementation requires them.

## 4. Application Routes — `app/`

The `app/` directory contains Next.js routes, layouts, loading states, error boundaries, and route handlers.

A `page.tsx` file should primarily compose the page and connect it to the appropriate application functionality.

Avoid placing extensive business logic or large collections of UI components directly inside page files.

### Current Teacher Workspace

The initial Teacher Workspace is implemented under `app/teacher/`:

```text
app/teacher/
├── layout.tsx
├── page.tsx
├── teacher-workspace-access.ts
└── components/
    ├── teacher-navigation.tsx
    └── teacher-workspace-shell.tsx
```

The layout and page are Server Components. Both use the shared
`requireTeacherWorkspaceAccess` helper, which delegates to
`requirePermission("teacher-workspace")` and memoizes the user lookup only for
the current React render. The page-level check remains necessary; authorization
must not rely on layout rendering or navigation visibility alone.

The workspace shell and navigation use Client Components only for responsive
navigation state and browser interaction. Authenticated identity is resolved
on the server and only the display name is passed to the shell.

### Route Groups

Use Next.js route groups to organize related routes without changing their public URLs.

Examples:

- `(auth)` for authentication-related pages.
- `(dashboard)` for authenticated application experiences.

Route groups use parentheses and do not appear in the URL.

For example:

- `app/(auth)/sign-in/page.tsx` maps to `/sign-in`.
- `app/(dashboard)/dashboard/page.tsx` maps to `/dashboard`.

Do not create duplicate routes with the same resulting URL.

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