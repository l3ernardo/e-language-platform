# AI Copilot Documentation

## 1. Purpose

This directory contains the foundational principles, governance rules, and functional guidelines for implementing AI capabilities within the language school's digital learning platform.

Its purpose is to ensure that AI features are developed consistently with the school's educational philosophy, teaching methodology, and commitment to teacher-led learning.

These documents serve as a reference for product decisions, technical specifications, AI prompts, development tasks, and automated tests.

## 2. Product Vision

The AI Copilot is designed to enhance the educational experience by supporting teachers and students through intelligent, contextual, and personalized assistance.

AI is a pedagogical support tool, not a replacement for teachers.

The platform combines:
- Live classes with qualified teachers.
- Individualized learning experiences.
- AI-supported learning activities.
- Teacher intelligence and learning progress insights.
- Continuous monitoring of student development.

The teacher remains responsible for pedagogical judgment and decisions concerning each student's learning journey.

## 3. Scope

These principles apply to all AI-assisted educational capabilities, including:

- Class transcript analysis.
- Initial student assessment.
- Ongoing class assessment.
- Student learning profiles.
- Teacher recommendations and lesson preparation.
- Student-facing learning reports.
- AI speaking and writing assistance.
- Adaptive learning recommendations.
- Personalized learning activities.

The rules apply regardless of which AI model, provider, framework, or integration is used.

## 4. Documentation Structure

| Document | Responsibility |
|---|---|
| `AI-COPILOT-PRINCIPLES.md` | Foundational principles and behavioral rules for AI. |
| `TEACHER-AUTHORITY-AND-APPROVAL.md` | Teacher control, review, and approval requirements. |
| `EVIDENCE-AND-ASSESSMENT-RULES.md` | Assessment evidence, limitations, and uncertainty. |
| `AI-OUTPUT-CONTRACTS.md` | Expected structures and formats of AI outputs. |
| `PRIVACY-AND-STUDENT-SAFETY.md` | Student privacy, security, and age-appropriate safeguards. |
| `workflows/INITIAL-ASSESSMENT.md` | AI-assisted initial student assessment workflow. |
| `workflows/ONGOING-CLASS-REVIEW.md` | AI-assisted analysis of subsequent classes and progress. |

Documents will be introduced progressively as the corresponding product decisions are defined and approved.

## 5. Governance and Rule Precedence

All AI-assisted features must follow this order of precedence:

1. Student safety, privacy, and applicable legal requirements.
2. Teacher authority and explicit teacher decisions.
3. Approved school methodology and pedagogical policies.
4. Approved student learning profile and class objectives.
5. AI-generated observations and recommendations.

AI recommendations must never override an explicit teacher decision.

When a conflict or ambiguity exists, the system must preserve the teacher's decision and flag the issue rather than silently resolving it through AI.

## 6. Approval and Change Management

The foundational principles in this directory are product and pedagogical governance rules.

Changes to these principles require explicit approval from the product owner and, where applicable, the pedagogical authority.

Developers and AI coding agents may propose improvements but must not independently change approved pedagogical rules or AI behavior requirements.

Implementation changes must remain traceable to the approved documentation.

## 7. Implementation Guidance

Before implementing an AI-assisted feature, developers and AI coding agents must:

- Review the applicable documentation.
- Identify the responsible human role.
- Define the evidence available to the AI.
- Define what the AI is allowed and not allowed to do.
- Define teacher review and approval requirements.
- Handle insufficient evidence and uncertainty explicitly.
- Define testable acceptance criteria.

AI-generated outputs must be treated as recommendations until reviewed and approved by the responsible teacher.

## 8. Foundational Statement

The AI Copilot makes the teacher better informed, not less responsible.

It provides evidence, insights, and recommendations; the teacher retains control, judgment, and final authority over the student's learning journey.