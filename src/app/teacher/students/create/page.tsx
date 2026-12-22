
import { Suspense } from "react";
import Link from "next/link";

import { requireTeacher } from "@/lib/students/require-teacher";
import { StudentForm } from "../student-form";

async function CreateStudentContent() {
  await requireTeacher();

  return (
    <div className="space-y-6">
      <Link
        href="/teacher/students"
        className="text-sm font-medium text-brand-deep-navy hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-violet dark:text-neutral-100"
      >
        ← Back to students
      </Link>

      <header className="space-y-2">
        <h1 className="text-2xl font-semibold text-brand-deep-navy dark:text-neutral-100">
          Register student
        </h1>

        <p className="text-sm text-brand-muted dark:text-neutral-400">
          Create a new academic student profile.
          Platform access can be configured later.
        </p>
      </header>

      <StudentForm />
    </div>
  );
}

export default function CreateStudentPage() {
  return (
    <Suspense fallback={<p className="text-sm text-brand-muted dark:text-neutral-400">Loading registration...</p>}>
      <CreateStudentContent />
    </Suspense>
  );
}
