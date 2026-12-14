import { Suspense } from "react";

import { requireStudentWorkspaceAccess } from "@/lib/students/student-workspace";

const learningStages = [
  {
    title: "Explore",
    description:
      "Discover ideas, encounter language, and prepare asynchronously.",
  },
  {
    title: "Connect",
    description:
      "Use live lessons and interaction for meaningful language use.",
  },
  {
    title: "Reflect",
    description:
      "Notice learning through reflection and personalized feedback.",
  },
  {
    title: "Practise",
    description:
      "Consolidate learning with individualized activities.",
  },
] as const;

export default function StudentOverviewPage() {
  return (
    <Suspense fallback={<p role="status">Loading overview...</p>}>
      <StudentOverview />
    </Suspense>
  );
}

async function StudentOverview() {
  const { user } = await requireStudentWorkspaceAccess();
  const firstName = user.name.trim().split(/\s+/)[0];

  return (
    <div className="space-y-10">
      <section aria-labelledby="student-welcome-heading" className="space-y-3">
        <h2
          id="student-welcome-heading"
          className="text-2xl font-semibold tracking-tight sm:text-3xl"
        >
          {firstName ? `Welcome, ${firstName}!` : "Welcome!"}
        </h2>
        <p className="max-w-3xl text-base leading-7 text-neutral-700 dark:text-neutral-300">
          Your Learning Space supports learning before, during, and beyond
          lessons.
        </p>
      </section>

      <section
        aria-labelledby="learning-cycle-heading"
        className="space-y-5 border-t border-neutral-200 pt-8 dark:border-neutral-800"
      >
        <div className="space-y-2">
          <h2 id="learning-cycle-heading" className="text-lg font-semibold">
            The Learning Cycle
          </h2>
          <p className="max-w-3xl leading-7 text-neutral-700 dark:text-neutral-300">
            Learning grows through discovery, meaningful interaction,
            reflection, and focused practice.
          </p>
        </div>

        <ol className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          {learningStages.map((stage, index) => (
            <li
              key={stage.title}
              className="rounded-lg border border-neutral-200 bg-white p-5 dark:border-neutral-800 dark:bg-neutral-950"
            >
              <p className="text-xs font-medium uppercase tracking-wide text-neutral-500">
                Stage {index + 1}
              </p>
              <h3 className="mt-2 font-semibold">{stage.title}</h3>
              <p className="mt-2 text-sm leading-6 text-neutral-700 dark:text-neutral-300">
                {stage.description}
              </p>
            </li>
          ))}
        </ol>
      </section>

      <section
        aria-labelledby="learning-space-empty-heading"
        className="space-y-3 border-t border-neutral-200 pt-8 dark:border-neutral-800"
      >
        <h2 id="learning-space-empty-heading" className="text-lg font-semibold">
          Your learning space
        </h2>
        <p className="max-w-3xl leading-7 text-neutral-700 dark:text-neutral-300">
          Learning activities and information shared by your teacher will
          appear here when available.
        </p>
      </section>
    </div>
  );
}
