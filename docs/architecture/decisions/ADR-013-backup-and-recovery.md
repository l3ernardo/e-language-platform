- Status: Placeholder
- Date: 2026-12-03
- Decision owners: Founders
- Related decisions: ADR-003 — Database and Data Access Strategy

Context
This decision will define how the database and learning information are protected against loss.

ADR-003 makes PostgreSQL the system of record for application data, with Prisma Migrate managing schema changes. This record is reserved for backups, restore, and how a founder recovers student profiles, lessons, feedback, and related learning records.

Decision
Not decided.

To be resolved
- How often PostgreSQL is backed up, and where copies are kept.
- How a backup is restored, and how long that restore is expected to take.
- How a restore is checked against learning records, not only against a running database.
- How media files are backed up, once file storage is decided. Until then, this record covers the database.

Does not change
- ADR-003: PostgreSQL, Prisma, and Prisma Migrate. A backup approach does not replace migrations or select another database.
