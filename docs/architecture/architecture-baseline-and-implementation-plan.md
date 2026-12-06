Project: Projeto Escola de Idioma — e-language-platform
Version: 0.1 — Working Draft
Date: 2026-12-03
Status: Draft for collaborative review — not approved for implementation
1. Purpose
This document consolidates architectural direction and remaining questions.
It predates accepted Task 007 and Task 008 decisions; where its draft material
differs, accepted PDRs and ADRs are authoritative. It does not authorize
implementation.

It is intended to:
- Bring the accepted Architecture Decision Records (ADRs) together into one coherent baseline.
- Identify architectural areas that still require exploration or decisions.
- Describe the proposed application shape without pretending that unresolved details are settled.
- Establish implementation phases and approval gates.
- Give the human team a clear basis for reviewing and approving work before asking a coding agent to implement it.
This document is not an implementation authorization. Accepted ADRs record approved decisions, but they do not by themselves authorize code changes. No coding agent should select unresolved technologies or architecture on its own.
2. Product and delivery context
The platform's central product principle is:
A platform where learning continues even when the lesson ends.

The current pedagogical framework is the four-stage Learning Cycle:

Explore → Connect → Reflect → Practise

The framework and its relationship to the previous sequence are defined in
[PDR-0004](../product/decisions/PDR-0004-four-stage-learning-cycle.md).
The first version is intended to support a small pilot, initially involving
one teacher and a small number of private students. The architecture should
therefore be proportionate to that scale and avoid premature
distributed-system complexity.

The two core experiences are:
- Teacher Workspace: the teacher's place to manage students, lessons, learning materials and teacher-created feedback.
- Student Learning Space: each student's individual space to access relevant learning information and materials.
These are two experiences within one application, not separate applications.

The MVP should prioritize the agreed core learning workflow. Advanced AI-generated reports and other future capabilities are not part of the MVP unless explicitly approved through a later product decision.
3. Decision baseline
The following decisions have been accepted and are the current architectural constraints.
ADR	Topic	Accepted direction
ADR-001	Application Technology Stack	Next.js, TypeScript, one full-stack web application, PostgreSQL direction
ADR-002	Modular Monolith Architecture	One application, one deployment and one PostgreSQL database, organized into internal modules; no microservices for the MVP
ADR-003	Database and Data Access Strategy	PostgreSQL, Prisma ORM, Prisma Migrate, Zod at application boundaries; persistence details should not leak into business logic
ADR-004	Authentication and Authorization	Better Auth; email/password login only; teacher-invited student accounts; application-managed roles and server-side authorization
ADR-014	Teacher-owned availability and calendar	First-party PostgreSQL availability, teacher ownership, local-time intervals, DST-aware conversion, and serialized revision-checked writes

The current pedagogical framework is defined by accepted
[PDR-0004](../product/decisions/PDR-0004-four-stage-learning-cycle.md).
Task 008's first-party availability scope is defined by accepted
[PDR-0005](../product/decisions/PDR-0005-teacher-availability-source-of-truth.md).

3.1 Important boundaries of accepted decisions
The accepted ADRs do not yet settle every implementation detail. In particular:
- Hosting and deployment provider are not selected.
- File and media storage are not selected.
- Email delivery provider is not selected.
- Detailed API conventions and server communication patterns are not fully specified.
- Exact module boundaries and internal application structure still need to be refined.
- Detailed backup, monitoring, security and testing approaches still need to be established.
Do not infer a decision from an example, a candidate technology or a draft ADR.
4. Current conceptual architecture
At a high level, the intended system is one Next.js application backed by one PostgreSQL database.
                 ┌──────────────────────────────┐
                 │        Web Application       │
                 │           Next.js            │
                 │          TypeScript          │
                 ├──────────────────────────────┤
                 │                              │
                 │       Teacher Workspace      │
                 │                              │
                 │       Student Learning      │
                 │             Space            │
                 │                              │
                 ├──────────────────────────────┤
                 │     Application Modules      │
                 │                              │
                 │   Identity & Access          │
                 │   Student Management         │
                 │   Learning                   │
                 │   Scheduling (availability)  │
                 │                              │
                 ├──────────────────────────────┤
                 │   Application Services       │
                 │   Validation / Authorization│
                 │   Data Access                │
                 └──────────────┬───────────────┘
                                │
                         Prisma ORM
                                │
                 ┌──────────────▼───────────────┐
                 │          PostgreSQL          │
                 └──────────────────────────────┘
This is a conceptual view, not a final component diagram or a specification of every runtime interaction.
4.1 Candidate module responsibilities
The following module names were identified during the modular-monolith decision. Their detailed responsibilities and boundaries remain to be refined.
Candidate module	Possible responsibility area	Current status
Identity & Access	User accounts, authentication integration, roles and access rules	Direction accepted; detailed boundaries pending
Student Management	Student profiles and related records	Candidate module
Learning	Lessons, learning materials, teacher-created feedback and activities	Candidate module
Scheduling	Teacher-owned availability; future bookings	Availability is defined by PDR-0005 and ADR-014; booking remains a separate future decision


Do not create all candidate modules or implement all listed capabilities merely because they appear here. The first implementation increment should be driven by the approved MVP workflow.
5. Architecture work still to complete
This is a working backlog, not a commitment to create one ADR per item.
Area	Question to resolve	Possible outcome
Application structure and module boundaries	How should the Next.js codebase be organized, and how are module dependencies controlled?	ADR or architecture standard
API and server communication	Which communication patterns are appropriate for UI-to-server and module interactions?	ADR or documented convention
File and media management	Are uploads required in the MVP? Where are files stored, and how is access controlled?	ADR-005 remains draft
Deployment and hosting	Where will the application and database run, and how will environments be separated?	ADR if a consequential choice is made
Email and notifications	How are invitations and password recovery delivered? Which communications are in scope?	ADR or implementation decision
Security and privacy	What data is sensitive, and what controls are required for the pilot?	Security baseline; ADRs where needed
Testing strategy	What must be covered by unit, integration and end-to-end tests?	Testing standard or ADR
Observability and error handling	What logs, diagnostics and operational signals are needed?	Operational baseline
Backup and recovery	How are database backups performed and recovery expectations defined?	Operational decision / ADR if warranted


5.1 ADR-005 — File Storage and Media Management
Status: Draft — exploration only. Not approved for implementation.

The topic remains open because the MVP learning-material workflow needs to be understood before choosing a storage design. Questions include:
- Which file types are genuinely needed in the first pilot?
- Does the teacher need to upload files directly, or can the initial workflow use external links?
- Which users may upload, view, replace or remove materials?
- Are materials private to a student, shared across students, or both?
- What basic file-size and access restrictions are required?
Do not select a storage provider or implement upload functionality until these questions have been reviewed and the decision has been approved.
6. Security and data protection baseline
The following points follow from the accepted authentication direction and should guide further design:
- Authentication and authorization are distinct concerns.
- The application, not the identity provider or browser, determines a user's platform role.
- Roles and permissions must not be trusted when supplied by the client.
- Protected operations must enforce authorization on the server, not only by hiding interface elements.
- A student should only access their own authorized learning space and records.
- A teacher should only access student records they are authorized to manage.
- A user account and a student educational profile are separate concepts and must be explicitly linked.
- Any future guardian access, child-specific safeguards or expanded organizational roles require explicit product and security review.
The detailed data classification, retention, privacy and operational controls are still open work. This section is not a complete LGPD compliance assessment.
7. Proposed implementation phases
These phases are a planning proposal. Scope and acceptance criteria must be reviewed before implementation authorization.
Phase 0 — Complete and approve the architecture baseline
Goal: Resolve the architectural questions that materially affect the first implementation.

Expected outputs:
- Review this baseline and correct any inaccurate assumptions.
- Refine the MVP workflow and identify the minimum end-to-end vertical slice.
- Resolve the architecture questions that block that slice.
- Finalize or explicitly defer relevant ADRs.
- Record dependencies, assumptions and known risks.
- Approve the architecture baseline and implementation boundaries.
Exit gate: Human approval of the architecture baseline and the first implementation scope.
Phase 1 — Repository and application foundation
Goal: Establish the minimum application foundation consistent with the accepted ADRs.

Potential scope, subject to approval:
- Next.js and TypeScript application foundation.
- Agreed project structure and module boundaries.
- PostgreSQL connection and Prisma setup.
- Version-controlled database migrations.
- Zod validation conventions.
- Better Auth email/password foundation.
- Environment configuration and basic developer instructions.
- Minimum automated checks.
Exit gate: The application can run reproducibly in the agreed development environment, with evidence that the approved foundation works.
Phase 2 — First end-to-end teacher/student workflow
Goal: Deliver one small, usable learning workflow rather than broad but disconnected features.

The exact vertical slice must be selected from the approved MVP. A candidate sequence to validate is:
1. Teacher signs in.
2. Teacher creates or manages a student account through the approved invitation process.
3. The student signs in.
4. The student can access only their own Learning Space.
5. The teacher can create or publish one agreed learning item or feedback record.
6. The student can access that item.
7. The system persists the relevant records.
This is a candidate workflow, not a finalized product specification. It intentionally avoids assuming that file uploads, scheduling, AI reports or other deferred capabilities are included.

Exit gate: The complete workflow is demonstrated and reviewed by the founders against the intended pilot experience.
Phase 3 — Pilot readiness
Goal: Make the agreed workflow reliable enough for real pilot use.

Potential areas:
- Required security and authorization checks.
- Backup and recovery arrangements.
- Error handling and basic operational visibility.
- Required email delivery.
- Deployment and environment configuration.
- Usability and accessibility review appropriate to the pilot.
- Test coverage for critical workflows.
- Data handling and privacy review.
Exit gate: Explicit approval to use the platform with pilot students.
Phase 4 — Pilot feedback and iteration
Goal: Learn from actual teacher and student use.

Potential activities:
- Observe the teacher's workflow.
- Observe whether students can use their Learning Space independently.
- Identify friction in the learning cycle.
- Review what is used, what is ignored and what is missing.
- Prioritize changes based on observed learning and operational needs.
Do not assume that every capability in the longer-term product vision belongs in the pilot.
8. Working method and change control
The project will use a human-led decision and implementation process.
1. Explore: Identify the business or technical question and gather the relevant context.
2. Decide: Discuss alternatives and tradeoffs together. The user approves the decision.
3. Document: Record consequential decisions in ADRs or architecture documentation.
4. Plan: Define the exact implementation scope, constraints, acceptance criteria and evidence required.
5. Approve: The user explicitly approves the implementation plan.
6. Implement: The coding agent executes only the approved scope.
7. Review: Inspect changes, test results and evidence; correct drift before accepting the work.
8. Commit: Commit or merge only after explicit review and approval.
The coding agent may inspect the repository for compatibility and report conflicts with approved decisions. It must not independently choose unresolved technologies, change architecture, add dependencies or expand scope without approval.
9. Open assumptions and risks
Item	Current understanding	Required action
Pilot size	Initially one teacher and approximately 3–4 private students	Confirm only if it changes technical scope
Learning materials	Core concept, but first-version delivery mechanism is unresolved	Explore before finalizing ADR-005
Scheduling	Identified as a possible module; exact MVP need is not settled here	Confirm against the pilot workflow
Email delivery	Needed if invitations and password recovery use email	Select provider or delivery approach before implementation requiring it
Hosting	Not selected	Decide before deployment work
Student age range	The broader business concept includes different age groups; initial pilot details are not established in this baseline	Review privacy and account requirements before onboarding children
AI capabilities	Advanced AI-generated reports are deferred from MVP	Keep outside implementation scope unless explicitly approved


10. Decisions required to approve this baseline
Before Phase 1 begins, review and explicitly approve:
- The intended first end-to-end teacher/student workflow.
- Which unresolved architecture areas block that workflow.
- Which topics can safely remain deferred.
- The exact Phase 1 scope and acceptance criteria.
- The evidence expected from the coding agent.
- The rule that no implementation begins without explicit approval.
11. Current status
Architecture decisions: ADR-001 through ADR-004 are recorded as accepted in the current project context.
Open architecture work: ADR-005 is a draft; other candidate topics remain to be explored.
Implementation: Not authorized by this document.
Next action: Review this baseline collaboratively, correct assumptions and identify the minimum decisions needed to approve the first implementation phase.
This is a working architecture document. Update its version and status as decisions are reviewed and approved. Do not silently convert proposed items into accepted decisions.