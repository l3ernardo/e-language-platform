import { requireParentWorkspaceAccess } from "@/lib/guardians/parent-workspace";
import { createParentModule } from "@/modules/parents/infrastructure/parent-module";

const feedbackFields = [
  ["observations", "Teacher observations"],
  ["strengths", "Strengths"],
  ["areasForImprovement", "Areas for improvement"],
  ["pronunciationNotes", "Pronunciation notes"],
  ["nextSteps", "Next steps"],
] as const;

const statusLabels = {
  ACTIVE: "Active",
  INACTIVE: "Inactive",
  ARCHIVED: "Archived",
} as const;

function ProfileField({
  label,
  value,
}: {
  label: string;
  value: string | null;
}) {
  if (!value?.trim()) return null;

  return (
    <div>
      <dt className="text-xs text-brand-muted dark:text-neutral-400">
        {label}
      </dt>
      <dd className="mt-1 text-sm font-medium text-brand-deep-navy dark:text-neutral-100">
        {value}
      </dd>
    </div>
  );
}

export default async function ParentOverviewPage() {
  const parent = await requireParentWorkspaceAccess();

  const { getParentStudentFeedback } = createParentModule();
  const students = await getParentStudentFeedback.execute(parent.id);

  return (
    <div className="space-y-8">
      <section className="space-y-2">
        <h2 className="text-2xl font-semibold tracking-tight text-brand-deep-navy dark:text-neutral-100">
          Student progress
        </h2>
        <p className="max-w-3xl leading-7 text-brand-muted dark:text-neutral-300">
          View your linked student&apos;s learning profile and academic status, and review feedback shared by their teacher after completed lessons.
        </p>
      </section>

      {students.length === 0 ? (
        <p className="rounded-xl border border-brand-border bg-white p-5 text-brand-muted dark:border-neutral-800 dark:bg-neutral-900 dark:text-neutral-300">
          No student profiles are currently linked to your account.
        </p>
      ) : (
        <div className="space-y-10">
          {students.map((student) => (
            <section key={student.id} className="space-y-5">
              <header className="flex flex-wrap items-center justify-between gap-3">
                <h3 className="text-xl font-semibold text-brand-deep-navy dark:text-neutral-100">
                  {student.name}
                </h3>
                <span className="rounded-full border border-brand-border bg-brand-surface px-3 py-1 text-xs font-medium text-brand-deep-navy dark:border-neutral-700 dark:bg-neutral-800 dark:text-neutral-100">
                  {statusLabels[student.status]}
                </span>
              </header>

              <section
                aria-label={`${student.name} learning profile`}
                className="rounded-xl border border-brand-border bg-white p-5 dark:border-neutral-800 dark:bg-neutral-900"
              >
                <h4 className="font-semibold text-brand-deep-navy dark:text-neutral-100">
                  Learning profile
                </h4>
                <dl className="mt-4 grid gap-4 sm:grid-cols-2">
                  <ProfileField label="Learning language" value={student.learningLanguage} />
                  <ProfileField label="Current level" value={student.proficiencyLevel} />
                  <ProfileField label="Learning goals" value={student.learningGoals} />
                </dl>
                {!student.learningLanguage && !student.proficiencyLevel && !student.learningGoals && (
                  <p className="mt-3 text-sm text-brand-muted dark:text-neutral-400">
                    The learning profile has not been completed yet.
                  </p>
                )}
              </section>

              <section className="space-y-4">
                <div className="space-y-1">
                  <h4 className="font-semibold text-brand-deep-navy dark:text-neutral-100">
                    Teacher feedback
                  </h4>
                  <p className="text-sm text-brand-muted dark:text-neutral-400">
                    Feedback shared after completed lessons.
                  </p>
                </div>

                {student.feedback.length === 0 ? (
                  <p className="rounded-lg border border-brand-border bg-brand-surface p-4 text-sm text-brand-muted dark:border-neutral-800 dark:bg-neutral-800 dark:text-neutral-300">
                    No teacher feedback is available yet.
                  </p>
                ) : (
                  <div className="space-y-5">
                    {student.feedback.map((item) => (
                      <article
                        key={item.id}
                        className="space-y-4 rounded-xl border border-brand-border bg-white p-5 dark:border-neutral-800 dark:bg-neutral-900"
                      >
                        <header className="space-y-1 border-b border-brand-border pb-3 dark:border-neutral-800">
                          <h5 className="font-semibold text-brand-deep-navy dark:text-neutral-100">
                            {item.lessonTitle}
                          </h5>
                          <p className="text-sm text-brand-muted dark:text-neutral-400">
                            {item.lessonDate.toLocaleDateString()}
                          </p>
                        </header>

                        <dl className="space-y-4">
                          {feedbackFields.map(([field, label]) => {
                            const value = item[field];
                            if (!value) return null;

                            return (
                              <div key={field} className="space-y-1">
                                <dt className="text-sm font-medium text-brand-muted dark:text-neutral-300">
                                  {label}
                                </dt>
                                <dd className="whitespace-pre-wrap text-sm leading-6 text-brand-text dark:text-neutral-100">
                                  {value}
                                </dd>
                              </div>
                            );
                          })}
                        </dl>
                      </article>
                    ))}
                  </div>
                )}
              </section>
            </section>
          ))}
        </div>
      )}
      <p className="border-t border-brand-border pt-5 text-xs text-brand-muted dark:border-neutral-800 dark:text-neutral-400">
        This view includes information shared with guardians. Private teacher notes and internal school records are not displayed here.
      </p>
    </div>
  );
}
