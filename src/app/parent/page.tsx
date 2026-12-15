
import { requireParentWorkspaceAccess } from "@/lib/guardians/parent-workspace";
import { createParentModule } from "@/modules/parents/infrastructure/parent-module";

const feedbackFields = [
  ["observations", "Teacher observations"],
  ["strengths", "Strengths"],
  ["areasForImprovement", "Areas for improvement"],
  ["pronunciationNotes", "Pronunciation notes"],
  ["nextSteps", "Next steps"],
] as const;

export default async function ParentOverviewPage() {
  const parent = await requireParentWorkspaceAccess();

  const { getParentStudentFeedback } = createParentModule();
  const students = await getParentStudentFeedback.execute(parent.id);

  return (
    <div className="space-y-8">
      <section className="space-y-2">
        <h2 className="text-2xl font-semibold tracking-tight">
          Student progress
        </h2>
        <p className="max-w-3xl leading-7 text-neutral-700 dark:text-neutral-300">
          Review feedback shared by your student&apos;s teacher after completed lessons.
        </p>
      </section>

      {students.length === 0 ? (
        <p className="rounded-lg border border-neutral-200 bg-white p-5 text-neutral-700 dark:border-neutral-800 dark:bg-neutral-900 dark:text-neutral-300">
          No student profiles are currently linked to your account.
        </p>
      ) : (
        <div className="space-y-10">
          {students.map((student) => (
            <section key={student.id} className="space-y-5">
              <h3 className="text-xl font-semibold">{student.name}</h3>

              {student.feedback.length === 0 ? (
                <p className="text-sm text-neutral-600 dark:text-neutral-400">
                  No teacher feedback is available yet.
                </p>
              ) : (
                <div className="space-y-5">
                  {student.feedback.map((item) => (
                    <article
                      key={item.id}
                      className="space-y-4 rounded-lg border border-neutral-200 bg-white p-5 dark:border-neutral-800 dark:bg-neutral-900"
                    >
                      <header className="space-y-1 border-b border-neutral-100 pb-3 dark:border-neutral-800">
                        <h4 className="font-semibold">{item.lessonTitle}</h4>
                        <p className="text-sm text-neutral-600 dark:text-neutral-400">
                          {item.lessonDate.toLocaleDateString()}
                        </p>
                      </header>

                      <dl className="space-y-4">
                        {feedbackFields.map(([field, label]) => {
                          const value = item[field];
                          if (!value) return null;

                          return (
                            <div key={field} className="space-y-1">
                              <dt className="text-sm font-medium text-neutral-700 dark:text-neutral-300">
                                {label}
                              </dt>
                              <dd className="whitespace-pre-wrap text-sm leading-6 text-neutral-900 dark:text-neutral-100">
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
          ))}
        </div>
      )}
    </div>
  );
}
