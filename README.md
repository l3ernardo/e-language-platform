Status                              Initial draft --- product direction
established; MVP details remain
subject to discovery

  Version                             0.2
Last updated                        2026-12-03
1. Project overview
This project aims to build a digital language-learning platform centered
on a personalized learning experience that connects teachers, students,
live lessons, and learning activities.

The product will start with a small, real-world teaching operation: one
teacher (a co-founder) and approximately 3--4 private online students.
This initial operation is the first validation environment for the
product, not the intended limit of the business.

The long-term ambition is to evolve the platform into a scalable digital
learning product. Offering the technology as a SaaS product may be
explored later, but SaaS capabilities are not an MVP requirement.
2. Product vision
Build a platform where language learning continues beyond the live
lesson.

Each student should have an individual Learning Space where they can
find upcoming lessons, join online classes, access teacher-provided
materials and activities, and review their learning history and
feedback.

The teacher should have a simple workspace to manage students,
availability, lessons, and learning materials.

Product North Star: A platform where learning continues even when
the lesson ends.

The current four-stage Learning Cycle is defined by accepted
[PDR-0004](docs/product/decisions/PDR-0004-four-stage-learning-cycle.md):

Explore → Connect → Reflect → Practise

It is a pedagogical framework, not a claim that every stage has an
implemented feature.
3. Founders and complementary capabilities
The project combines two complementary areas of experience:
- Technology and engineering: approximately 16 years of software
  development and technology experience, including engineering
  leadership, architecture, and digital product development.
- Education and educational operations: extensive
  language-teaching experience; a degree in Languages (Letras); a
  master's degree in Early Childhood Education; experience at language
  schools including Brasas and Cultura Inglesa; commercial management
  experience in an EdTech product serving partner schools;
  physical-school branch management; online-course coordination; and
  experience teaching online.
These capabilities should guide product decisions: pedagogical and
operational needs should shape the technology, rather than building
features simply because they are technically interesting.

Product and pedagogical decisions should be led by the educational and
business needs. Technical decisions should enable the agreed product
direction.
4. Initial users and pilot
Teacher
The first teacher user is a co-founder. The initial teacher workspace is
expected to support:
- Managing student profiles.
- Viewing the teaching schedule and availability.
- Viewing upcoming and completed lessons.
- Accessing the online lesson link.
- Sharing learning materials with individual students.
- Recording basic lesson history and teacher-created feedback.
Student
The first student users will be a small group of private online
students. Their Learning Space is expected to support:
- Viewing upcoming lessons.
- Accessing the online lesson.
- Finding materials shared by the teacher.
- Accessing assigned activities when available.
- Reviewing basic lesson history and teacher feedback.
The first student segment and age range have not yet been selected.

The pilot is expected to involve one teacher and approximately 3--4
students. This is a validation context, not a constraint on the
product's long-term audience or scale.
5. MVP objective and status
The initial product should help validate whether a simple, integrated
digital experience can:
1. Improve the student's experience beyond a video call and calendar
   invitation.
2. Help the teacher manage students, lessons, and learning materials in
   a coherent workflow.
3. Encourage students to use the Learning Space between live lessons.
4. Provide enough value to justify continued use and inform the next
   product iteration.
The MVP scope is preliminary. Detailed workflows, business rules,
acceptance criteria, and pilot success measures must be agreed before
implementation.

The MVP is validated through real usage and feedback---not merely
because the software has been implemented.
6. Preliminary MVP direction
The following capabilities represent the current starting direction.
They are not a substitute for detailed requirements and acceptance
criteria.
Teacher workspace
- Teacher authentication.
- Create and manage student profiles.
- View the teaching schedule.
- Manage teacher-owned availability in PostgreSQL, as defined by
  [PDR-0005](docs/product/decisions/PDR-0005-teacher-availability-source-of-truth.md).
- View scheduled lessons.
- Record lesson completion.
- Share materials with a specific student.
- Record basic lesson history and teacher-created feedback.
Student Learning Space
- Student authentication.
- Individual student dashboard.
- Upcoming lesson information.
- Link to join the online lesson.
- Access to teacher-provided materials.
- Basic lesson history.
- Basic teacher feedback or observations.
- Access to assigned activities when those activities are defined and
  available.
Scheduling and online lessons
- Configure teacher-owned availability in the platform.
- Support lesson booking.
- Define cancellation and rescheduling rules.
- Send basic booking notifications.
- Provide an online meeting link.
Task 008 implements availability settings only. Student booking,
cancellation, rescheduling, notifications, and external calendar
synchronization require separate approval. An external scheduling service
may be considered later; verify its current capabilities, plan limitations,
integration options, and suitability before committing to it.

The platform should avoid becoming a thin wrapper around third-party
tools. It should progressively own the student experience and the
educational records that create product value.
Payments and commercial operations
Payment methods, pricing, packages, payment timing, and provider
selection remain discovery topics. Do not assume that a payment
integration or a financial-management module is part of the MVP.

Where appropriate, the pilot may use a simple external or manual process
while the commercial model is being validated.
7. Explicitly out of scope for the initial MVP
Unless discovery demonstrates a critical need and the scope is
explicitly revised, do not implement these in the first version:
- AI tutor or AI-powered learning features.
- AI-generated or AI-assisted feedback reports.
- Advanced gamification.
- A full learning management system (LMS).
- A proprietary video-conferencing system.
- A marketplace of teachers.
- Multi-school administration.
- SaaS tenant management, subscriptions, or billing.
- Complex financial or school-management modules.
- Native mobile applications.
- Advanced learning analytics.
- Full Kids, Teens, and Professionals program experiences.
These are potential future capabilities, not commitments for the MVP.

AI-assisted reports are a future roadmap possibility, not an MVP
requirement. Initial feedback should be created and reviewed by the
teacher. Any future AI-assisted workflow requires separate discovery and
validation, including evidence capture, student attribution, pedagogical
reliability, privacy, and teacher review.
8. Product evolution
The following phases describe possible evolution. They are directional,
not delivery commitments.
Phase 1 --- Operational and learning foundation
Validate the core workflow with one teacher and a few students:
- Teacher workspace.
- Student Learning Space.
- Student profiles.
- Scheduling and lesson records.
- Online lesson access.
- Individual learning materials.
- Basic lesson history and teacher-created feedback.
Phase 2 --- Personalized learning experience
Potential additions, subject to validation:
- Personalized recorded videos.
- A content library.
- Interactive activities and exercises.
- Assignments between lessons.
- Structured pedagogical feedback.
- Progress tracking.
- AI-assisted reports, subject to separate pedagogical, privacy, and
  operational validation.
- Gamification.
- Age- and segment-specific experiences.
Phase 3 --- Operational expansion
Potential additions:
- Multiple teachers.
- Group classes.
- Teacher and student allocation.
- Lesson packages or credits.
- Parent/guardian experience.
- Programs and learning paths.
- More student segments and teaching modalities.
Phase 4 --- SaaS opportunity
Evaluate whether external teachers or educational organizations have a
sufficiently strong need for the platform. Only then consider
capabilities such as organization accounts, tenant isolation,
configuration, subscriptions, billing, and SaaS administration.
9. Architectural principles
The initial technical direction is a modular monolith.

Principles:
1. Start with one deployable application and a relational database
   unless evidence justifies a different approach.
2. Keep domain boundaries clear and avoid unnecessary coupling.
3. Separate the student experience from teacher-facing workflows.
4. Keep third-party integrations behind explicit adapters or provider
   boundaries.
5. Treat scheduling-provider records and internal educational records
   as distinct concepts.
6. Avoid implementing future modules before the product needs them.
7. Design for maintainability and incremental evolution, not
   hypothetical scale.
8. Do not introduce microservices or complex infrastructure for the
   initial pilot.
9. Let validated product and business rules drive technical design; do
   not let the initial architecture dictate the pedagogy or business
   model.
Candidate domain areas:
- Core: identity, authentication, users, and permissions.
- Scheduling: availability, bookings, cancellations, and
  rescheduling.
- Academic: students, lessons, lesson history, and teacher
  observations.
- Learning Hub: materials and activities.
- Progress: feedback and learning progress.
These are conceptual boundaries, not a requirement to create separate
services or fully implement every area now.
10. Initial validation signals
The team should collect qualitative feedback and a small set of
measurable signals. Quantitative success thresholds should be agreed
before the pilot; do not invent targets after observing results.
Student experience
- Can students easily find their next lesson?
- Can they access the online lesson without confusion?
- Can they find materials shared by the teacher?
- Do they return to the Learning Space between lessons?
- Do they perceive value beyond the live class?
Teacher workflow
- Can the teacher manage students and lessons in the platform?
- Is scheduling reliable and understandable?
- Is sharing materials straightforward?
- Is lesson history useful?
- Does the platform reduce fragmented work rather than add
  administrative overhead?
Product and business
- Do students want to continue using the experience?
- Which parts of the Learning Space are used repeatedly?
- What creates the strongest perceived value?
- What operational bottlenecks appear as usage grows?
- Would other teachers plausibly benefit from the same product?
11. Discovery principles and open decisions
Discovery should distinguish validated findings, assumptions, proposals,
and decisions. A proposal in a discovery document is not automatically
an approved requirement.

The following topics remain open until explicitly resolved:
- Initial student segment and age range.
- Whether the pilot is exclusively one-to-one lessons.
- Lesson frequency, duration, packages, and commercial rules.
- Cancellation, rescheduling, and make-up lesson policies.
- Whether students book directly or the teacher schedules lessons.
- Scheduling provider and calendar/video-conferencing tools.
- Authentication and student onboarding approach.
- Initial content formats and file-storage approach.
- What teacher feedback should be recorded.
- Whether guardian access is needed for the first students.
- Payment methods, provider, timing, and commercial model.
- Activity design and whether activity completion affects booking or
  progression.
- MVP validation metrics and pilot duration.
- Product name, brand, and public positioning.
Record significant product, pedagogical, and business decisions in
Product Decision Records (PDRs). Record significant technical decisions
separately in Architecture Decision Records (ADRs). Keep the two
decision types distinct.
12. Documentation
Detailed product and engineering information belongs in the
documentation under docs/. This README should remain a concise entry
point and project orientation document. The maintained documentation
index is docs/README.md.
Product documentation
- docs/product/product-vision.md --- product purpose, vision,
  principles, and long-term direction.
- docs/product/product-owner-discovery.md --- original product-owner
  discovery input; proposals are not approved requirements.
- docs/product/discovery-decisions.md --- findings, validated
  assumptions, and discovery decisions.
- docs/product/student-journey.md --- student and teacher journey
  across the service.
- docs/product/learning-cycle.md --- pedagogical learning cycle and
  responsibilities.
- docs/product/business-rules.md --- operational and pedagogical
  policies, with decision status.
- docs/product/mvp-scope.md --- agreed MVP capabilities, exclusions,
  and acceptance criteria.
- docs/product/open-questions.md --- unresolved questions and their
  owners/status.
- docs/product/decisions/ --- Product Decision Records (PDRs).
Architecture documentation
- docs/architecture/overview.md --- architecture intent, principles,
  and document map.
- docs/architecture/system-context.md --- actors, the platform, and
  external systems.
- docs/architecture/domain-model.md --- conceptual modules and
  records for the pilot.
- docs/architecture/technology-direction.md --- pointer to the
  documents above.
- docs/architecture/decisions/ --- Architecture Decision Records
  (ADRs).
- docs/architecture/decisions/ADR-001-application-technology-stack.md
  --- accepted Next.js, TypeScript, and one application deployment.
- docs/architecture/decisions/ADR-002-modular-monolith-architecture.md
  --- accepted modular monolith for the pilot.
- docs/architecture/decisions/ADR-003-database-and-data-access-strategy.md
  --- accepted PostgreSQL, Prisma, and Zod.
- docs/architecture/decisions/ADR-004-authentication-authorization-strategy.md
  --- accepted Better Auth, email and password, and teacher-controlled
  student provisioning.
- docs/architecture/decisions/ADR-005-fie-storage-media-management.md
  --- filename reserved for file storage; the current text duplicates
  ADR-004. File storage is not decided there.
- docs/architecture/decisions/ADR-006-application-structure-and-module-boundaries.md
  --- placeholder for the Next.js application structure.
- docs/architecture/decisions/ADR-007-api-and-server-communication.md
  --- placeholder for how the UI, modules, and server operations
  communicate.
- docs/architecture/decisions/ADR-008-deployment-and-hosting-strategy.md
  --- placeholder for where the application and database run.
- docs/architecture/decisions/ADR-009-email-and-notifications.md
  --- placeholder for invitations, password recovery, and student
  communications.
- docs/architecture/decisions/ADR-010-testing-strategy.md
  --- placeholder for unit, integration, and end-to-end testing.
- docs/architecture/decisions/ADR-011-security-and-data-privacy.md
  --- placeholder for protecting student information and access
  boundaries.
- docs/architecture/decisions/ADR-012-observability-and-error-handling.md
  --- placeholder for logging, monitoring, and troubleshooting.
- docs/architecture/decisions/ADR-013-backup-and-recovery.md
  --- placeholder for protecting the database and learning records.
Create or link documents as useful content becomes available. Do not
create empty documents just to fill a proposed structure. Update this
index when the repository structure changes.
13. Delivery approach and project governance
Development should follow a disciplined Research → Plan → Implement
(RPI) cycle.

For each meaningful work item:
1. Research: inspect the existing codebase, requirements,
   constraints, and relevant technical options. Record findings and
   evidence.
2. Plan: propose a bounded implementation plan, affected areas,
   risks, and validation steps. Obtain human approval before
   implementation.
3. Implement: work only within the approved scope.
4. Validate: run relevant tests and checks; capture evidence of
   outcomes.
5. Review: inspect the changes against requirements, architecture,
   and scope.
6. Close: commit, merge, and update the work item only after the
   required review and approval.
Working rules:
- Do not silently expand scope.
- Do not treat an agent's claim of completion as evidence.
- Distinguish verified facts, assumptions, and proposals.
- Preserve useful research and implementation evidence.
- Do not commit, merge, or close work without the agreed approval.
- Keep temporary experiments separate from production implementation
  and define their cleanup after review.
- Obtain approval for the plan before implementation; approval of a
  plan is not automatic approval to expand its scope.
14. Immediate next steps
1. Confirm the initial student segment and age range.
2. Confirm whether the pilot is based on one-to-one lessons.
3. Map the teacher's current workflow from student onboarding through
   lesson completion and follow-up.
4. Map the desired student journey through the Learning Space.
5. Describe the intended learning cycle and what the teacher and
   student do at each stage.
6. Resolve the key operational and commercial questions, including
   scheduling and payment approach.
7. Agree the MVP scope, acceptance criteria, and pilot validation
   measures.
8. Only then approve the initial technical design and implementation
   backlog.
Document status: This README establishes the current project
direction and working principles. It is not a final PRD, a technical
specification, or authorization to implement every capability described
above. Product proposals and preliminary scope must be validated and
approved through the project's discovery and decision-making process.