# PDR-0004: Four-stage Learning Cycle

- **Status:** Accepted
- **Date:** 2026-12-06
- **Decision owners:** Founders
- **Supersedes:** [PDR-0002 — Learning cycle](PDR-0002-learning-cycle.md)

## Context

The earlier Learning Cycle described a sequence of live lesson, personalized
feedback, targeted practice, and next lesson. The product owner approved a
broader, student-facing framework that includes discovery and asynchronous
preparation while retaining the lesson, reflection, and practice activities.

## Decision

The current pedagogical framework is a repeating four-stage cycle:

1. **Explore** — discovery, exposure, and asynchronous preparation.
2. **Connect** — live lessons, interaction, and meaningful language use.
3. **Reflect** — reflection and personalized feedback.
4. **Practise** — consolidation and individualized learning activities.

The cycle is teacher-guided and may move between stages as appropriate to the
student's learning. It describes the pedagogical framework; it does not by
itself require a particular application module, activity, or data record.

## Relationship to PDR-0002

PDR-0002 remains part of the decision history, but its sequence is no longer
the current framework:

- The previous live lesson maps to **Connect**.
- Personalized feedback maps to **Reflect**.
- Targeted practice maps to **Practise**.
- A next lesson is another **Connect** stage in the repeating cycle.
- **Explore** adds discovery, exposure, and asynchronous preparation.

This supersession changes the pedagogical framing, not the existing
authentication, authorization, provisioning, or data-model decisions.

## Consequences

- Student-facing product language should use Explore, Connect, Reflect, and
  Practise in this order.
- Teachers guide how the stages relate to each student's learning.
- The framework does not imply that lessons, materials, feedback, or practice
  features are implemented whenever a stage is described in the interface.
- Any future learning evidence and activity model still requires product and
  technical definition.

## Related

- [learning-cycle.md](../learning-cycle.md)
- [product-vision.md](../product-vision.md)
- [PDR-0002 — Learning cycle](PDR-0002-learning-cycle.md)
