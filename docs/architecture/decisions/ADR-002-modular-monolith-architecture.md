- Status: Accepted
- Date: 2026-12-03
- Decision owners: Founders
- Related documents: ADR-001-application-technology-stack.md, docs/product/product-vision.md, docs/product/mvp-scope.md
Context
The platform needs to support two primary experiences:
- Teacher Workspace
- Individual Student Learning Space
Both experiences operate on shared learning and operational capabilities, including student information, lessons, learning materials and feedback.

The initial pilot is small. The architecture should support clear separation of responsibilities without introducing unnecessary infrastructure or distributed-system complexity.
Decision
Adopt a Modular Monolith architecture for the initial MVP.

The initial architecture will have:
- One Next.js application.
- One application deployment.
- One PostgreSQL database.
- Internally separated business modules with clear responsibilities and boundaries.
- Controlled interactions between modules.
The initial module candidates are:
- Identity & Access: users, roles and permissions.
- Student Management: student profiles and related student records.
- Learning: lessons, learning materials, teacher-created feedback and activities.
- Scheduling: availability and bookings.
These are initial module boundaries to guide implementation. Their detailed responsibilities and interfaces will be refined as the application is designed.

The Teacher Workspace and Student Learning Space will be different user experiences within the same application, using the same underlying business capabilities.

Microservices will not be introduced for the MVP.
Rationale
A modular monolith provides internal separation while keeping deployment and operations simple.

For the initial pilot, independently deployed services would add infrastructure, deployment, communication and troubleshooting complexity without a demonstrated business or technical need.

This approach allows the product to establish meaningful boundaries while retaining the option to extract a module into a separate service later if evidence justifies it.
Alternatives considered
Microservices
A microservices architecture was considered but not selected for the MVP.

It would introduce distributed-system and operational complexity that is not justified by the initial pilot's scale and requirements.
Separate applications for teacher and student experiences
Separate applications were not selected. The two experiences can initially be delivered within one application while sharing the same domain capabilities and data.
Consequences
Positive consequences
- One application and deployment to operate.
- Clear internal separation of business responsibilities.
- Shared capabilities can support both teacher and student experiences.
- Lower initial infrastructure and operational complexity.
- Future extraction of a module remains possible if justified.
Trade-offs and constraints
- Module boundaries must be respected in code; a monolith should not become an undifferentiated codebase.
- Modules need explicit ownership of business responsibilities and controlled access to one another.
- The initial shared database requires discipline around data ownership and cross-module access.
- The architecture does not imply that every proposed module must be fully implemented in the first increment.
Revisit conditions
Reconsider this decision if measurable scale, independent deployment needs, team ownership, reliability requirements or integration constraints make a separately deployable service materially beneficial.