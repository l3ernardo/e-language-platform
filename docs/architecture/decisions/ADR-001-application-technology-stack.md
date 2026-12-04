- Status: Accepted
- Date: 2026-12-03
- Decision owners: Founders
- Related documents: README.md, docs/product/product-vision.md, docs/product/mvp-scope.md
Context
The project needs an application foundation for the initial MVP of a personalized digital language-learning platform.

The initial pilot is expected to support one teacher and approximately 3–4 students. The platform will provide a Teacher Workspace and an individual Student Learning Space.

The technology foundation should support the agreed MVP without introducing unnecessary deployment and operational complexity.
Decision
Adopt the following application technology stack:
- Application framework: Next.js
- Programming language: TypeScript
- Application model: One full-stack web application
- Database direction: PostgreSQL
- Frontend and backend deployment: One application, rather than separately deployed frontend and backend applications initially
The application will use Next.js full-stack capabilities for the initial product.

The following choices are intentionally not decided by this ADR:
- ORM and database migration tooling
- Hosting provider and deployment platform
- Authentication provider and implementation
- Specific API conventions and boundaries
These will be addressed by separate engineering decisions.
Rationale
A single full-stack Next.js application with TypeScript provides a straightforward foundation for the initial scale and product scope.

It avoids the additional operational complexity of maintaining separately deployed frontend and backend applications while allowing the product to evolve as requirements become clearer.

PostgreSQL is selected as the relational database direction for the application.
Alternatives considered
Separately deployed frontend and backend
A separate frontend application and backend API were considered.

This approach was not selected for the initial MVP because it would introduce additional deployment and operational complexity without a demonstrated need at the current scale.
Consequences
Positive consequences
- One application to develop and deploy initially.
- TypeScript can be used across the application.
- Reduced operational complexity compared with separate frontend and backend deployments.
- A foundation suitable for the initial Teacher Workspace and Student Learning Space.
Trade-offs and constraints
- The application must maintain clear internal boundaries as it grows.
- A single deployment does not remove the need to separate presentation, application logic and persistence responsibilities.
- Future requirements may justify separately deployable components, but that is not part of the current decision.
Revisit conditions
Reconsider this decision if concrete product or operational requirements demonstrate that a separate frontend or backend deployment is necessary, or if the selected framework no longer meets the platform's needs.