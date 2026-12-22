"use client";
import { useState } from "react";
import { StudentAssignmentList } from "./student-assignment-list";
import type { TeacherAssignmentDto } from "@/modules/assignments/application/dto/assignment-dto";

export function AssignedLearningFilter({ studentId, assignments }: { studentId: string; assignments: readonly TeacherAssignmentDto[] }) {
  const [filter, setFilter] = useState("ALL");
  const visible = assignments.filter(item => filter === "ALL" || (item.status === "ACTIVE" && item.progress.state === filter));
  return <div className="space-y-3">
    <label htmlFor="assigned-progress" className="block text-sm font-medium text-brand-deep-navy dark:text-neutral-100">Progress</label>
    <select id="assigned-progress" value={filter} onChange={event => setFilter(event.target.value)} className="rounded-lg border border-brand-border bg-white px-3 py-2 text-sm text-brand-text focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-violet dark:border-neutral-700 dark:bg-neutral-900 dark:text-neutral-100">
      <option value="ALL">All</option><option value="NOT_STARTED">To do</option><option value="IN_PROGRESS">In progress</option><option value="COMPLETED">Completed</option>
    </select>
    <StudentAssignmentList studentId={studentId} assignments={visible} />
  </div>;
}
