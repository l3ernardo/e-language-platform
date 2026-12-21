
import { Suspense } from "react";

import { requireStudentWorkspaceAccess } from "@/lib/students/student-workspace";
import { listMyAssignments } from "@/lib/assignments/list-my-assignments";

import { MaterialList } from "./material-list";

async function MyMaterialsContent() {
  await requireStudentWorkspaceAccess();
  const result = await listMyAssignments();

  if (!result.success) {
    return (
      <div className="space-y-4">
        <header className="space-y-2">
          <h2 className="text-2xl font-semibold tracking-tight text-brand-deep-navy dark:text-neutral-100">
            My Learning
          </h2>
        </header>
        <p
          role="alert"
          className="rounded-lg border border-red-200 bg-red-50 p-4 text-sm text-red-700 dark:border-red-900 dark:bg-red-950 dark:text-red-300"
        >
          {result.message}
        </p>
      </div>
    );
  }

  return (
    <div className="max-w-6xl space-y-8">
      <header className="space-y-2">
        <h2 className="text-2xl font-semibold tracking-tight text-brand-deep-navy dark:text-neutral-100">
          My Learning
        </h2>
        <p className="max-w-3xl text-sm leading-6 text-brand-muted dark:text-neutral-400">
          Choose a learning experience and learn at your own pace.
        </p>
      </header>

      {result.data.length === 0 ? (
        <section className="rounded-xl border border-brand-border bg-white p-6 dark:border-neutral-800 dark:bg-neutral-900">
          <h3 className="font-semibold text-brand-deep-navy dark:text-neutral-100">
            No assigned materials yet
          </h3>
          <p className="mt-2 text-sm leading-6 text-brand-muted dark:text-neutral-300">
            When your teacher assigns Building Blocks, they will appear here.
          </p>
        </section>
      ) : (
        <MaterialList assignments={result.data} />
      )}
    </div>
  );
}

export default function StudentMaterialsPage() {
  return (
    <Suspense
      fallback={
        <p aria-busy="true" role="status" className="text-sm text-brand-muted dark:text-neutral-400">
          Loading your materials...
        </p>
      }
    >
      <MyMaterialsContent />
    </Suspense>
  );
}
