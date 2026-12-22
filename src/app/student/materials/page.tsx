import { Suspense } from "react";

import { requireStudentWorkspaceAccess } from "@/lib/students/student-workspace";
import { listMyAssignments } from "@/lib/assignments/list-my-assignments";
import { StudentPage } from "../components/student-page-ui";
import { MaterialList } from "./material-list";

async function MyMaterialsContent() {
  await requireStudentWorkspaceAccess();
  const result = await listMyAssignments();

  return (
    <StudentPage title="My Learning" description="Choose a learning experience and learn at your own pace." icon="learning">
      {!result.success ? (
        <p role="alert" className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700 dark:border-red-900 dark:bg-red-950 dark:text-red-300">{result.message}</p>
      ) : <MaterialList assignments={result.data} />}
    </StudentPage>
  );
}

export default function StudentMaterialsPage() {
  return (
    <Suspense fallback={<p aria-busy="true" role="status" className="text-sm text-brand-muted dark:text-neutral-400">Loading your materials...</p>}>
      <MyMaterialsContent />
    </Suspense>
  );
}
