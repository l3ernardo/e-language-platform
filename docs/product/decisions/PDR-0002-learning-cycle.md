# PDR-0002: Learning cycle

- **Status:** Superseded by [PDR-0004](PDR-0004-four-stage-learning-cycle.md)
- **Date:** 2026-12-03

## Context

In the current teaching operation, most of the learning activity sits inside the live lesson. The product exists so that learning continues afterward, with the teacher still guiding what each student does next.

## Decision

The product is organized around one cycle:

Live lesson → Personalized feedback → Targeted practice → Next lesson.

In the pilot, the teacher writes the feedback and directs the practice. The platform gives each student a place to see the lesson, the feedback, the assigned practice, and the next lesson.

The cycle describes the educational process. How each step is implemented belongs in later product and technical decisions.

## Consequences

- Product vision, the student journey, and MVP scope follow this cycle.
- The first version stores and shows teacher-written feedback and teacher-assigned practice.
- Each stage should leave information the next stage can use: what happened in the lesson, what the teacher observed, what the student practiced, and when the next lesson is. The exact fields remain a discovery item.
- Later assistance, including the roadmap in [PDR-0003](PDR-0003-ai-assisted-feedback-roadmap.md), supports this cycle and leaves the teacher in charge of what the student receives.

## Related

- [learning-cycle.md](../learning-cycle.md)
- [product-vision.md](../product-vision.md)
- [student-journey.md](../student-journey.md)
- [PDR-0004: Four-stage Learning Cycle](PDR-0004-four-stage-learning-cycle.md)
