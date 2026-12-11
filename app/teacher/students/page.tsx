import { Suspense } from "react";
import Link from "next/link";
import { buttonStyles } from "@/app/components/ui/primitives";

import { getStudents } from "@/lib/students/student-management";
import { StudentsTable } from "./students-table";

async function StudentsContent() {
  const students = await getStudents();

  const listStudents = students.map((student) => ({
    id: student.id,
    name: student.name,
    preferredName: student.preferredName,
    email: student.email,
    phone: student.phone,
    learningLanguage: student.learningLanguage,
    proficiencyLevel: student.proficiencyLevel,
    status: student.status,
    statusReason: student.statusReason,
    userId: student.userId,
  }));

  return (
    <div className="min-w-0 space-y-6">
      <header className="flex flex-wrap items-center justify-between gap-5 rounded-xl bg-brand-charcoal p-6 text-white sm:p-8">
        <div className="min-w-0 space-y-2">
          <p className="text-xs font-semibold uppercase tracking-widest text-brand-accent">Academic workspace</p>
          <h1 className="text-2xl font-semibold">
            My Students
          </h1>

          <p className="text-sm text-neutral-300">
            Manage your students and their academic journey.
          </p>
        </div>

        <Link
          href="/teacher/students/create"
          className={buttonStyles.primary}
        >
          + Register student
        </Link>
      </header>

      <StudentsTable students={listStudents} />
    </div>
  );
}

export default function StudentsPage() {
  return (
    <Suspense
      fallback={
        <p role="status" aria-busy="true">
          Loading students...
        </p>
      }
    >
      <StudentsContent />
    </Suspense>
  );
}