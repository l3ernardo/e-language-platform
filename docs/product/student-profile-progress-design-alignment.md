# Student Profile — Progress

## Status
Approved for implementation on 2026-12-16.

## Objective
Make the progress of each assigned Learning Capsule easy for teachers to scan in the Student Profile's Progress tab.

## Progress presentation
- Show one horizontal progress bar for each assigned Learning Capsule.
- Display the completion percentage beside the bar.
- Display the completed-resource count and required-resource count at the end (for example, `65% · 13/20`).
- Keep the capsule title, assignment status, Learning Cycle stages, assigned/due dates, and existing assignment-detail link.
- Keep the existing progress-state filter and assignment summary counts.

## Metric definition
- Percentage is the existing assignment `completionPercentage`.
- Count is `completedResourceCount / requiredResourceCount`.
- Both values come from the teacher-scoped assignment projection and its required-resource completion records.
- This is resource completion within one assigned capsule, not an overall student proficiency, skill score, or learning outcome.
- Do not combine separate assignments into a student-wide percentage.

## Explicitly out of scope
- No new aggregate progress score or chart.
- No progress by language skill until the platform has supported, attributable skill-level evidence.
- No attendance or assessment metrics.
- No schema migration, dependency, or new assignment workflow.

## Acceptance criteria
- Each assignment row/card shows a horizontal progress indicator.
- Percentage and completed/required resource count are visible together.
- Progress bar exposes an accessible progressbar role and its current value.
- Zero, partial, and complete assignments render correctly.
- Existing filters, summary counts, status labels, assignment metadata, and detail navigation continue to work.
- No assignment records produces the existing empty state.
