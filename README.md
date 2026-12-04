Digital Language Learning Platform
Project initiation document
Status: Initial draft --- product direction established, MVP
details still being validated
Version: 0.1
Date: 2026-12-03

1. Project overview
This project aims to build a digital language-learning platform centered
on a personalized learning experience that connects teachers, students,
live lessons, and learning activities.

The product will start with a small, real-world teaching operation: one
teacher (a co-founder) and approximately 3--4 private online students.
This initial operation is the first validation environment for the
product---not the intended limit of the business.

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
4. Initial users
Teacher
The first teacher user is a co-founder. The initial teacher workspace
should support:
- Managing student profiles.
- Managing availability and viewing the schedule.
- Viewing upcoming and completed lessons.
- Accessing the online lesson link.
- Sharing learning materials with individual students.
- Recording basic lesson history and feedback.
Student
The first student users will be a small group of private online
students. Their Learning Space should support:
- Viewing upcoming lessons.
- Accessing the online lesson.
- Finding materials shared by the teacher.
- Accessing assigned activities when available.
- Reviewing basic lesson history and teacher feedback.
The first student segment and age range have not yet been selected.
5. MVP objective
Validate whether a simple, integrated digital experience can:
1. Improve the student's experience beyond a video call and calendar
   invitation.
2. Help the teacher manage students, lessons, and learning materials in
   a coherent workflow.
3. Encourage students to use the platform between live lessons.
4. Provide enough value to justify continued use and inform the next
   product iteration.
The initial pilot is expected to involve one teacher and approximately
3--4 students.

The MVP is validated through real usage and feedback---not merely
because the software has been implemented.
6. Initial MVP scope
The following is the proposed starting scope. Detailed workflows and
acceptance criteria must be defined before implementation.
Teacher workspace
- Teacher authentication.
- Create and manage student profiles.
- View the teaching schedule.
- Manage or connect teacher availability.
- View scheduled lessons.
- Record lesson completion.
- Share materials with a specific student.
Student Learning Space
- Student authentication.
- Individual student dashboard.
- Upcoming lesson information.
- Link to join the online lesson.
- Access to teacher-provided materials.
- Basic lesson history.
- Basic teacher feedback or observations.
Scheduling and online lessons
- Make lesson availability discoverable.
- Allow lessons to be booked.
- Define cancellation and rescheduling rules.
- Send basic booking notifications.
- Provide an online meeting link.
An existing scheduling service (for example, Calendly) and
calendar/video-conferencing tools may be used initially. The team must
verify the selected provider's current capabilities, plan limitations,
integration options, and suitability before committing to it.

The platform should avoid becoming a thin wrapper around third-party
tools. It should progressively own the student experience and the
educational records that create product value.
7. Explicitly out of scope for the initial MVP
Unless discovery demonstrates a critical need, do not implement these in
the first version:
- AI tutor or AI-powered learning features.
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
8. Product evolution
Phase 1 --- Operational and learning foundation
Validate the core workflow with one teacher and a few students:
- Teacher workspace.
- Student Learning Space.
- Student profiles.
- Scheduling and lesson records.
- Online lesson access.
- Individual learning materials.
- Basic lesson history and feedback.
Phase 2 --- Personalized learning experience
Potential additions, subject to validation:
- Personalized recorded videos.
- A content library.
- Interactive activities and exercises.
- Assignments between lessons.
- Structured pedagogical feedback.
- Progress tracking.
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
Candidate domain areas:
- Core: identity, authentication, users, and permissions.
- Scheduling: availability, bookings, cancellations, and
  rescheduling.
- Academic: students, lessons, lesson history, and teacher
  observations.
- Learning Hub: materials and activities.
- Progress: feedback and learning progress.
These are conceptual boundaries, not a requirement to create a separate
service or fully implement every module now.
10. Initial validation signals
The team should collect qualitative feedback and a small set of
measurable signals.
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
Quantitative success thresholds should be agreed before the pilot. Do
not invent targets after observing results.
11. Open decisions --- resolve during discovery
The following decisions are intentionally not assumed:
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
- MVP validation metrics and pilot duration.
- Product name, brand, and public positioning.
Record decisions and rationale in the project documentation as they are
made.
12. Delivery approach and project governance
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
13. Suggested initial repository documentation
As the project evolves, keep durable product and engineering decisions
in documentation. A possible starting structure is:
/
├── README.md
├── docs/
│   ├── product/
│   │   ├── product-vision.md
│   │   ├── mvp-scope.md
│   │   └── discovery-decisions.md
│   ├── architecture/
│   │   └── architecture-overview.md
│   ├── research/
│   └── implementation/
└── ...
Do not create empty documents just to fill this structure. Add each
document when there is useful content to preserve.
14. Immediate next steps
1. Confirm the initial student segment and age range.
2. Confirm that the pilot is based on one-to-one lessons.
3. Map the teacher's current workflow from student onboarding through
   lesson completion and follow-up.
4. Map the desired student journey through the Learning Space.
5. Decide which scheduling and online-meeting tools to use for the
   pilot.
6. Convert the agreed workflows into a concise MVP requirements
   document.
7. Define acceptance criteria and pilot validation measures.
8. Only then approve the initial technical design and implementation
   backlog.


Document status: This README establishes the project direction and
working principles. It is not a final PRD, technical specification, or
authorization to implement every capability described above.