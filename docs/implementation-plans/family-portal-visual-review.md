# Family Portal — Visual Design Review

Base: feature/family-portal-enhancement (fcab3fdd). Visual alignment with approved Family Portal seven-screen handoff and 2WE branding. This branch is for manual validation; do not merge until the enhancement and visual review have been reconciled with main.

## Scope
- Official 2WE mark and Poppins via existing brand tokens, persistent desktop sidebar and mobile expandable navigation, active link and selected learner context.
- Overview, Progress, Attendance, Feedback & Reports, Learning at Home, Family Meetings, Family Updates.
- Keep authorization, data readers, filtering, publication and learner selection unchanged. No database or service modifications.
- Feedback shows four most recent by default; View more opens history, individual feedback expands.
- Mock values are illustrative. Attendance accounting, Learning Outcomes/rubric, snapshots/reports, recommendations and meeting scheduling still lack the necessary data/workflows; show honest empty states, no synthetic values or disabled fake actions. Family Updates continues to use existing authorized academic events.

## Manual acceptance
1. Sign in as guardian. Official branding and sidebar match the approved visual hierarchy; all seven navigation destinations work and active link is clear.
2. Select another authorized learner (if linked); navigate across sections, verify selected learner retained. Try an unlinked ID: no unauthorized data. Sign out and verify protected routes.
3. Verify Overview name, teacher, learning goals, current focus, next confirmed class and latest published feedback. No fabricated attendance/progress.
4. Publish 5 class feedbacks for a test learner. Verify latest four, View more, Show less, individual details and all available fields. Verify draft/private notes/transcripts cannot appear.
5. Confirm Progress/Attendance/Reports/Recommendations/Meetings reflect actual data availability. Family Updates uses real published feedback and confirmed upcoming class.
6. Check desktop, 768px and 390px viewport; keyboard navigation, focus indicators, mobile menu, long names, empty records and dark preference.
7. Run npm run validate in configured development environment. No schema migrations introduced by visual review.
