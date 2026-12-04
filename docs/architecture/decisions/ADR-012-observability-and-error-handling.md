- Status: Placeholder
- Date: 2026-12-03
- Decision owners: Founders
- Related decisions: ADR-001 — Application Technology Stack; ADR-004 — Authentication and Authorization Strategy

Context
This decision will define logging, monitoring, and troubleshooting for the pilot.

The application is one Next.js deployment used by one teacher and a few students. This record is reserved for how failures are recorded, how the founders can tell what went wrong, and what must not be written to logs.

Decision
Not decided.

To be resolved
- What the application logs, and what it must not log about students.
- How errors are shown to the teacher and to a student.
- What monitoring the pilot needs, if any.
- How a founder investigates a failed sign-in, booking, or learning-record change.

Does not change
- ADR-001: observability stays inside the one application deployment. This record does not add a separate services platform.
- ADR-004: logs and error reports do not weaken server-side authorization or expose another student's learning space.
