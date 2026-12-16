# Student Dashboard integration (SD.0–SD.5)

Baseline: c96f1aa (PR #111). No schema migration.

The student workspace authorizes each request and reads only the authenticated student's profile, bookings and published assessment summaries. Dashboard and My Feedback link to the existing lesson feedback section; no duplicate assessment storage or new write path.

Class counts share the teacher/student lifecycle classifier: confirmed + completed + elapsed end; confirmed + published + future start. Ongoing lessons remain accessible in My Classes but are not counted as upcoming. Pending means REQUESTED.

Feedback preserves existing teacher publication and student detail eligibility: confirmed individual booking, elapsed end (strictly before now), non-null publishedAt. Requiring COMPLETED only on reads would diverge from the current publisher. AF-D04 revision history remains deferred; returning feedback to draft removes it from student reads.

Routes: /student, /student/materials (My Learning), /student/lessons (My Classes), /student/feedback, /student/profile. GPS and dedicated progress are deferred.

Validation: run npm run validate with the repository's isolated integration database configuration. Manually check teacher Current Focus changes, publication/draft transitions, class counts and ongoing access, two-student isolation, materials links, mobile navigation, keyboard and dark mode. Automated execution and visual review must be confirmed before merge.
