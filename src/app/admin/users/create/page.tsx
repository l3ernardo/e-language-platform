
import { Suspense } from "react";

import { requireAdmin } from "@/lib/admin/require-admin";
import { CreateTeacherForm } from "./create-teacher-form";

async function CreateTeacherContent() {
  await requireAdmin();

  return (
    <div className="space-y-6">
      <section className="space-y-2">
        <h2 className="text-2xl font-semibold tracking-tight">
          Create teacher account
        </h2>

        <p className="text-sm text-neutral-600 dark:text-neutral-400">
          Register a new teacher on the platform.
        </p>
      </section>

      <CreateTeacherForm />
    </div>
  );
}

export default function CreateTeacherPage() {
  return (
    <Suspense
      fallback={<p role="status">Loading registration...</p>}
    >
      <CreateTeacherContent />
    </Suspense>
  );
}
