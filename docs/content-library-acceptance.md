# Content Library Enhancement — Final Acceptance

## Scope

Branch: feature/enhancement-content-library

This document defines the acceptance criteria for
the CL.0–CL.6 Content Library enhancement.

## Delivered functionality

- Discover landing page and unified search.
- Dedicated Learning Capsules catalog.
- Dedicated Content Packs catalog.
- My Stuff navigation.
- Reconciled pedagogical taxonomy.
- Independent authenticity classification.
- Main and advanced filters.
- Removable filter chips.
- Catalog state persistence within the library.
- Contextual return navigation.
- Grid and list presentations.
- Enhanced capsule and pack cards.
- Deterministic text relevance sorting.
- Duration sorting for Learning Capsules.
- Capsule-count sorting for Content Packs.
- Member-derived pack pedagogical summaries.
- Dedicated pedagogical pack filters.
- Enhanced Content Pack details.

## Automated validation

- [ ] Prisma schema validation.
- [ ] Prisma client generation.
- [ ] TypeScript validation.
- [ ] ESLint validation.
- [ ] Full unit test suite.
- [ ] Isolated database integration test suite.
- [ ] Production build.
- [ ] Git diff validation.

## Browser acceptance

### Discover

- [ ] Discover is the default Content Library route.
- [ ] Results appear after applying search or filters.
- [ ] Capsules and packs appear in unified results.
- [ ] Category filtering separates capsules and packs.
- [ ] Grid and list modes work.
- [ ] Opening a result and returning preserves state.

### Learning Capsules

- [ ] Existing materials remain visible.
- [ ] New capsule creation works.
- [ ] Existing capsule editing works.
- [ ] Status, level, skill and source filters work.
- [ ] Authenticity is independent of source.
- [ ] Explicit false differs from unknown authenticity.
- [ ] Individual filter chips can be removed.
- [ ] Clear filters resets search and sorting.
- [ ] Title and duration sorting work.
- [ ] Grid/list preferences survive catalog navigation.
- [ ] Published version information remains accurate.

### Content Packs

- [ ] Existing collections remain visible.
- [ ] New pack creation works.
- [ ] Editing a pack works.
- [ ] Archiving a disposable test pack preserves capsules.
- [ ] Pack statistics match actual membership.
- [ ] Search includes member capsule metadata.
- [ ] Level, skill and audience filters work.
- [ ] Combined criteria match the same member.
- [ ] Pedagogical summaries reflect actual members.
- [ ] Pack duration is not fabricated.
- [ ] Materials are not presented as an invented sequence.
- [ ] Opening materials from packs works.
- [ ] Returning preserves top-level catalog state.

### My Stuff

- [ ] Existing managed assets remain accessible.
- [ ] Existing asset workflows are unchanged.
- [ ] Existing environment restrictions are preserved.

### Permissions and compatibility

- [ ] Unauthenticated users cannot access teacher content.
- [ ] Students cannot access teacher-only catalog pages.
- [ ] Teacher A cannot access Teacher B's private content.
- [ ] Unauthorized direct capsule URLs are rejected.
- [ ] Unauthorized direct pack URLs are rejected.
- [ ] Published capsule versions remain immutable.
- [ ] Existing assignments retain their pinned versions.
- [ ] Published capsule assignment works.
- [ ] Student access to assigned content works.
- [ ] Existing legacy metadata remains readable.

### Responsive design

- [ ] Desktop grid and list layouts.
- [ ] Tablet grid and list layouts.
- [ ] Narrow mobile viewport without horizontal overflow.
- [ ] Keyboard-accessible search and filters.
- [ ] Visible keyboard focus.
- [ ] Accessible grid/list controls.
- [ ] Light and dark mode readability.

## Known limitations

- Catalog state is held in memory within the library.
- A full browser refresh resets catalog preferences.
- Contextual return navigation targets the last
  top-level catalog, not every nested detail page.
- Pack pedagogy is derived from member capsules.
- Derived summaries may include draft and archived
  member metadata.
- Discover pack cards do not yet display all dedicated
  Content Pack pedagogical summary fields.
- Pack instructional sequencing requires a future
  data-model decision.
- Authored pack objectives and teacher guidance require
  future data-model and authoring decisions.
- Pack duration requires an approved calculation rule.
- Relevance is deterministic text matching, not AI.
- Pack relevance prioritizes title and description.
- Recently updated capsule ordering follows the
  existing database query order.
- Pack and mixed-catalog timestamp sorting are deferred.

## Deferred scope

- Content Studio.
- Build My Own expansion.
- Shared teacher libraries.
- Bookmarks and favorites.
- AI-powered discovery.
- Final Learning Outcome taxonomy.
- Final Topic taxonomy.
- Explicit Content Pack instructional sequencing.

## Release decision

Status: PENDING VALIDATION

Automated and browser checks must be completed before
marking the enhancement accepted.

Outstanding failures must be documented and evaluated
before the pull request is approved.

Do not merge into main solely because TypeScript
or targeted unit tests pass.