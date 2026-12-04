- Status: Placeholder
- Date: 2026-12-03
- Decision owners: Founders
- Related decisions: ADR-003 — Database and Data Access Strategy; ADR-004 — Authentication and Authorization Strategy

Context
This decision will define how student information is protected and how access boundaries are enforced beyond sign-in.

ADR-004 already decides the authentication framework, roles, teacher-controlled provisioning, and server-side authorization. This record is reserved for the privacy and protection rules that sit around that model: what student data is kept, how it is handled, and how access limits are sustained in operation.

Decision
Not decided.

To be resolved
- Which student information the pilot stores, and for how long.
- How secrets, sessions, and learning records are protected outside the authentication framework.
- How a student's records stay limited to that student and the teacher.
- Which privacy obligations apply to the pilot, and what evidence is kept.

Does not change
- ADR-004: Better Auth, email and password, teacher and student roles, and server-side authorization. This record does not select a different identity provider or role model.
