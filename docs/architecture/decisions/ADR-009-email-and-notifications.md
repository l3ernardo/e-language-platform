- Status: Placeholder
- Date: 2026-12-03
- Decision owners: Founders
- Related decisions: ADR-001 — Application Technology Stack; ADR-004 — Authentication and Authorization Strategy

Context
This decision will cover invitations, password recovery, and student communications.

ADR-004 requires teacher-controlled student provisioning and email/password sign-in, and it leaves the email delivery provider and the invitation and password-recovery mechanics open. This record is reserved for those messages and for other student communications the pilot needs.

Decision
Not decided.

To be resolved
- Which messages the pilot sends, including invitation and password recovery.
- Which provider delivers those messages.
- What the application stores about a sent message.
- Which communications can stay manual during the pilot.

Does not change
- ADR-004: no public self-registration, email and password only, and the teacher controls student account provisioning. This record does not choose the authentication framework.
