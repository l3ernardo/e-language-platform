
# Task 010 — Content Library UX Specification

Status: Proposed implementation baseline
Date: 2026-12-07
Target: February 2027 pilot

## Objective

Enable teachers to create, organize, discover, preview,
publish and reuse modular learning content.

The Content Library is part of the existing Teacher
Workspace and is not a separate application.

## Primary Navigation

- Learning Capsules — default destination
- Content Packs
- Managed Assets

## Routes

| Route | Purpose |
| --- | --- |
| /teacher/content | Capsule catalog |
| /teacher/content/capsules/new | Create capsule |
| /teacher/content/capsules/[capsuleId] | Capsule editor |
| /teacher/content/capsules/[capsuleId]/preview | Preview |
| /teacher/content/capsules/[capsuleId]/versions | Version history |
| /teacher/content/packs | Pack catalog |
| /teacher/content/packs/new | Create pack |
| /teacher/content/packs/[packId] | Pack details |
| /teacher/content/assets | Managed assets |

All routes require teacher authorization.

Entity-level authorization must be enforced independently.

## Capsule Catalog

The catalog should support:

- Title and description search
- Publication status
- Content Pack membership
- Resource type
- Pedagogical classification filters
- Estimated duration
- Pagination
- Opening capsule details
- Creating a new capsule
- Empty, loading and error states

The interface must not assume that every capsule belongs
to an English language curriculum.

## Capsule Editor

The editor consists of four sections:

1. Overview
2. Resources
3. Metadata
4. Organization

### Overview

- Title
- Description
- Lifecycle status
- Version information

### Resources

- Native text
- Managed documents
- Managed images
- Managed audio
- External video
- External activities
- Presentations

Resources must support accessible ordering controls.

Managed file availability depends on completion of
the corresponding upload security checks.

### Metadata

Use the existing pedagogical metadata contracts.

Do not hardcode CEFR or English-specific taxonomies.

Classification options must evolve with the approved
pedagogical taxonomy.

Incomplete metadata is permitted during draft authoring.

### Organization

Content Pack membership is independent of ownership
and capsule version identity.

A capsule may belong to multiple packs.

## Publication and Versioning

- Draft versions are editable.
- Published content payloads are immutable.
- Editing published content creates a separate draft.
- Only one active draft per capsule is proposed for MVP.
- New assignments resolve to the current published version.
- Historical references retain their original version.
- Archived capsules cannot receive new assignments.
- Publication is an explicit teacher operation.

Publication requires server-side authorization and
validation. UI state is never an authorization boundary.

## Preview

The teacher can preview a selected capsule version.

Draft preview is restricted to authorized teachers.

Student assignment and delivery are deferred to Task 011.

## Managed Assets

Assets are private.

The interface must not expose storage credentials,
internal storage keys or unrestricted public URLs.

Asset readiness, ownership, upload security and
deletion eligibility are enforced by the service layer.

Live AWS integration is deferred.

## Accessibility

- Keyboard-accessible navigation and forms
- Visible focus indicators
- Accessible field names
- Descriptive validation messages
- Status indicators that do not rely solely on color
- Keyboard-accessible resource ordering
- Responsive layouts
- Appropriate loading and error announcements

## Explicitly Out of Scope

- Marketplace
- Teacher-to-teacher sharing
- Advanced native activity authoring
- Automatic grading
- AI content generation
- Learning GPS recommendations
- Student assignment delivery
- Production AWS provisioning

## Acceptance Criteria

- Teacher can access the Content Library.
- Catalog supports discovery and filtering.
- Teacher can create and edit authorized drafts.
- Teacher can organize capsules into packs.
- Resources can be added and ordered.
- Metadata can be edited.
- Teacher can preview an authorized version.
- Publication preserves historical versions.
- Unauthorized requests are rejected server-side.
- Responsive and accessible navigation is verified.
- Empty, loading and error states are supported.

Functional acceptance depends on the persistence,
authorization and storage security increments.

## Open Decisions

- Final controlled pedagogical taxonomy
- Minimum pedagogical metadata for publication
- Detailed visual styling based on the existing workspace
- Final upload limits and enabled file formats
- AWS bucket configuration and live acceptance
