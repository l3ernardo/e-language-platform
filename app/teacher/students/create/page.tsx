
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
        className="text-sm text-neutral-500 hover:underline"
      >
        ← Back to students
      </Link>

      <header className="space-y-2 rounded-xl bg-brand-charcoal p-6 text-white">
        <h1 className="text-2xl font-semibold">
          Register student
        </h1>

        <p className="text-sm text-neutral-300">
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
    <Suspense fallback={<p>Loading registration...</p>}>
      <CreateStudentContent />
    </Suspense>
  );
}
