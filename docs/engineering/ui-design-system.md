# 2Connect UI Design System — v1.0 baseline

Date: 2026-12-11
Status: Implemented on exploration branch; regression acceptance pending.
Scope: Teacher workspace and shared sign-in experience. Not a new product requirements document.

## Design direction
Professional, light educational workspace: light-gray canvas, white cards and sidebar, charcoal page headers, amber primary actions. White canvas with gray cards was explored and rejected. The 2connect. text wordmark is provisional; official artwork remains pending. Tagline: A space to teach. A world to learn.

## Tokens
Source: [app/globals.css](../../app/globals.css), Tailwind 4 @theme.
| Token | Value | Purpose |
| --- | --- | --- |
| brand | #7D7F85 | Brand gray |
| brand-ink | #454850 | Secondary ink |
| brand-charcoal | #242424 | Hero surfaces and dark actions |
| brand-accent | #FFAB17 | Primary actions and selection |
| brand-accent-soft | #FFF3D9 | Hover and icon surfaces |
| brand-accent-ink | #A36100 | Link hover and light-mode focus |
| brand-on-accent | #303238 | Text on accent |
| workspace | #F5F6F8 | Workspace canvas |
| workspace-surface | #FFFFFF | Cards |
| workspace-border | #E5E7EB | Separators |
Body currently uses Arial/Helvetica/sans-serif; Geist is loaded in the root layout but not the body default. Retain existing system dark-mode behavior; runtime contrast remains to be validated.

## Shared components
[primitives.tsx](../../app/components/ui/primitives.tsx): Button (primary, secondary, outline, danger), buttonStyles (including link usage), Card, CardLink, IconCircle (charcoal, amber, soft), textLinkClass, arrowMotionClass.
[controls.tsx](../../app/components/ui/controls.tsx): Input, Select, Textarea, fieldClass, StatusBadge (success, warning, neutral, danger, info), tableStyles, dialogSurfaceClass, emptyStateClass, PaginationButton.
Native React/HTML and Tailwind; no new UI dependency. Some style helpers are defined for future adoption rather than universally integrated. Preserve native labels, refs, keyboard behavior, aria attributes, disabled and pending states. Button defaults to type=button; set type=submit explicitly for forms. Use semantic links for navigation and buttons for actions.

## Interaction rules
Primary amber -> charcoal with white text and retained amber border; secondary charcoal -> amber with charcoal text; outline -> soft amber; danger red outline -> solid red. Disabled native buttons remain muted without normal hover. Link hover uses dark amber in light mode and bright amber in dark mode. Selection remains distinct from hover: amber underline or rail for navigation; solid amber for selected grid/list controls. Interactive CardLink uses amber border and optional 2px lift; arrows move 4px. Resource cards use border transitions without lift. Target duration 180ms; reduced motion disables shared movement/transition effects. Keyboard focus uses dark amber on light surfaces and bright amber in dark mode. Verify contrast and focus in actual browser; these are design rules, not WCAG certification.

## Screen inventory
- POC-01/02: tokens, teacher shell, light navigation, charcoal dashboard greeting, indicators, Quick add, shortcuts.
- POC-03.1/03.2: primitives, forms, semantic badges, data surface helpers.
- POC-04: student list, status filters, registration, profile tabs, academic status management.
- POC-05: calendar, availability settings, lesson creation/details; retain FullCalendar Breezy and scheduling/event semantics.
- POC-06: Discover, Learning Capsules, Content Packs, shared filters and grid/list presentation; retain My Stuff navigation, taxonomy, versioning and assignment logic.
- POC-07: transcripts upload, association, download/delete, and three derived summary counts; no AI analysis.
- POC-08.1/08.2: interaction states and targeted consistency audit (dashboard supporting cards, student notes/classes/records, lesson booking/meeting/assignment controls, My Stuff and capsule previews).
- Regression fix 984b886: authenticated transcript data inside Suspense; authorization and owner filters retained.
- Sign-in: root redirects to /sign-in; canonical split-screen form and branding, stacked mobile layout, shared controls; successful authentication still routes to /dashboard. Invitation-only policy retained; provisional wordmark.

## Boundaries and remaining work
No intentional schema, dependency, or domain policy changes. Scope includes presentation additions (transcript counters), root redirect, app metadata, and transcript streaming boundary. Student workspace redesign, official logo asset, production transcript storage, AI Copilot, comprehensive legacy-editor styling and full accessibility certification are not delivered here. Not every nested control uses shared styles yet.

## Validation and release gate
Run from the branch with configured development/test database and environment:
```bash
npm run validate
```
This repository script runs Prisma validation/generation, Next typegen + TypeScript, ESLint, Vitest, integration tests and production build. Record exact results and commit SHA; do not infer passing tests from a successful GitHub write.
Manual smoke checks: root redirect, valid/invalid login, logout, protected route access, dashboard links and Quick add; student filters, registration/edit/status and notes; calendar month/week/list, availability, lesson drafts/publish/booking/meeting; library filters, grid/list, pagination, return state, previews and My Stuff; transcript upload/association/download/delete and no uncached-data warning. Use fictional test records. Check mobile/tablet/desktop, light/dark mode, keyboard focus, reduced motion, hover and console errors. Verify ownership and role restrictions remain intact.
At documentation time, no automated results or complete manual regression evidence have been recorded for the latest branch. Do not mark acceptance complete until results are available. Merge via reviewed PR after checks pass; retain branch until acceptance.
