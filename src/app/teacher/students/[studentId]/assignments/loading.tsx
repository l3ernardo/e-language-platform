export default function AssignmentsLoading() {
  return (
    <p
      role="status"
      aria-busy="true"
      className="rounded-md border border-neutral-200 p-4 text-sm text-neutral-600 dark:border-neutral-800 dark:text-neutral-400"
    >
      Loading learning assignments...
    </p>
  );
}
