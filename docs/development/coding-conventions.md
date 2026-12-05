# Coding Conventions

## 1. Purpose

This document establishes coding conventions for the e-language-platform project.

The objective is to maintain consistency, readability, testability, and separation of responsibilities.

All contributors, including AI coding agents, should follow these conventions.

## 2. General Principles

- Prefer readable and maintainable code over clever implementations.
- Keep functions and components focused on a clear responsibility.
- Avoid unnecessary abstractions and premature generalization.
- Follow existing patterns unless there is a justified reason to change them.
- Make dependencies explicit.
- Avoid duplicating business rules.
- Handle errors deliberately.
- Do not silently ignore unexpected failures.

## 3. TypeScript

Use TypeScript throughout the application.

Guidelines:

- Prefer explicit types for public function interfaces.
- Avoid `any`.
- Use `unknown` when a value has not yet been validated.
- Use type narrowing and guards instead of unsafe assumptions.
- Prefer interfaces or type aliases according to the shape and purpose of the definition.
- Use `as const` for fixed literal collections when appropriate.
- Avoid unnecessary type assertions.
- Keep shared types in an appropriate feature or shared module.

Do not duplicate types that can be derived from a single source of truth.

For example, role types should derive from the central role definition rather than being independently redefined across the application.

## 4. React and Components

Use functional React components.

Guidelines:

- Keep components focused on presentation and composition.
- Extract reusable components when there is a real reuse or complexity benefit.
- Keep feature-specific components close to their feature.
- Avoid excessively large components.
- Use props to make component dependencies explicit.
- Avoid unnecessary state.
- Prefer derived values over duplicated state.
- Use React hooks according to their rules.
- Avoid introducing client-side rendering when server rendering is sufficient.

Do not turn every small JSX fragment into a separate component.

## 5. Next.js App Router

Follow the Next.js App Router architecture.

### Server Components

Prefer Server Components by default.

Use them for:

- Server-side data retrieval.
- Authenticated page rendering.
- Server-side authorization.
- Composition of application experiences.

### Client Components

Use `"use client"` only when browser-side interaction requires it.

Examples:

- Local interactive state.
- Browser APIs.
- Client-side event handling.
- Client-side authentication interactions.

Keep client boundaries as small as practical.

Do not expose server-only dependencies, database clients, or secrets to client components.

### Pages and Route Handlers

Pages should primarily compose the page experience.

Route handlers should focus on HTTP responsibilities and delegate business operations to appropriate application services.

Do not implement authorization exclusively through hidden navigation items or client-side checks.

## 6. Authentication and Authorization

Authentication and authorization are distinct concerns.

Authentication establishes who the current user is.

Authorization determines what the user is allowed to do.

Guidelines:

- Use Better Auth for authentication.
- Use the centralized authentication configuration.
- Use the shared authorization helpers where appropriate.
- Enforce authorization on the server.
- Validate permissions in protected pages, route handlers, and server actions.
- Never trust a role supplied by the client.
- Never allow public registration or profile updates to assign privileged roles.
- Keep authentication accounts separate from educational domain profiles.

Current application roles:

- `ADMIN`
- `TEACHER`
- `STUDENT`

The current role model uses one role per user.

An ADMIN does not automatically inherit TEACHER permissions. Access must be explicitly granted by the authorization design.

Any change to role semantics or permission policies requires architectural review.

## 7. Validation and Data Handling

Use Zod for runtime validation of untrusted input.

Validate data at application boundaries, including:

- Form submissions.
- API requests.
- External integrations.
- User-provided identifiers and parameters.

TypeScript types alone do not validate runtime data.

Keep validation schemas organized with the feature or capability they support.

Avoid duplicating validation rules between client and server when a shared schema is appropriate.

Client-side validation improves usability but does not replace server-side validation.

## 8. Database and Prisma

Use Prisma for database access.

Guidelines:

- Keep the Prisma schema as the source of truth for the application's database model.
- Use Prisma Migrate to manage schema changes.
- Do not modify generated Prisma Client files manually.
- Avoid exposing Prisma operations directly to client components.
- Keep database access on the server.
- Use transactions when multiple database operations must succeed or fail together.
- Handle database errors deliberately.
- Avoid unnecessary database queries and N+1 patterns.

Do not couple domain rules directly to Prisma-specific implementation details.

Where appropriate, place database operations behind repositories or application services. Do not introduce repository abstractions mechanically for every query.

## 9. Naming and File Organization

Use consistent naming:

- Components: PascalCase.
- Functions and variables: camelCase.
- Constants: follow the existing project convention; use uppercase for fixed global constants where appropriate.
- React component files: kebab-case.
- Test files: descriptive names ending in `.test.ts` or `.test.tsx`.

Examples:

- `student-card.tsx`
- `auth-authorization.ts`
- `auth-roles.ts`
- `auth-roles.test.ts`

Use names that communicate intent rather than implementation details.

## 10. Error Handling

- Do not swallow errors silently.
- Distinguish expected application errors from unexpected infrastructure failures.
- Return appropriate HTTP status codes from route handlers.
- Avoid exposing internal stack traces, database details, or secrets to users.
- Use clear and actionable error messages.
- Log only information appropriate for the environment and data sensitivity.

## 11. Environment Configuration and Secrets

- Store local secrets in `.env`.
- Keep `.env` out of version control.
- Use environment variables for credentials and environment-specific configuration.
- Do not hardcode secrets.
- Do not print secrets in logs or terminal output.
- Validate required environment variables where appropriate.

Never request or include actual credentials in code reviews or documentation.

## 12. Dependencies

Before adding a dependency:

1. Check whether the functionality already exists in the project.
2. Evaluate whether the dependency is necessary.
3. Consider maintenance, security, bundle size, and compatibility.
4. Explain the reason for introducing it.

Do not upgrade major dependencies as part of unrelated feature work.

## 13. Formatting and Static Analysis

Follow the project's configured TypeScript, ESLint, and formatting rules.

Before completing implementation, run the relevant checks.

Do not suppress lint or TypeScript errors without understanding the underlying issue.

If a rule must be disabled, keep the exception narrow and explain why.

## 14. Documentation

Update relevant documentation when a change affects:

- Public interfaces.
- Architecture.
- Development conventions.
- Database models.
- Authentication and authorization behavior.
- Testing requirements.

Do not document implementation details that are likely to change unless they provide meaningful value.

The documentation should describe the actual implementation, not an assumed future state.