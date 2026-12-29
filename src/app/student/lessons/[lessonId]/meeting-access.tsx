import { getStudentMeetingAccess } from "@/lib/meetings/student-meeting-access";

type StudentMeetingAccessProps = {
  lessonId: string;
  compact?: boolean;
};

export async function StudentMeetingAccess({
  lessonId,
  compact = false,
}: StudentMeetingAccessProps) {
  const result = await getStudentMeetingAccess({
    lessonId,
  });

  if (compact) {
    return result.success ? (
      <a href={result.data.meetingUrl} target="_blank" rel="noopener noreferrer" className="inline-flex min-h-11 w-full items-center justify-center rounded-lg bg-brand-deep-navy px-4 py-3 text-sm font-semibold text-white hover:brightness-110 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-violet dark:bg-violet-700">
        Join live class
      </a>
    ) : (
      <p role="status" className="rounded-lg border border-brand-border p-4 text-sm text-brand-muted dark:border-neutral-800 dark:text-neutral-400">Meeting access is currently unavailable.</p>
    );
  }

  return (
    <section
      aria-labelledby="meeting-access-heading"
      className="space-y-4 rounded-xl border border-brand-border bg-white p-6 dark:border-neutral-800 dark:bg-neutral-900"
    >
      <div className="space-y-1">
        <h3
          id="meeting-access-heading"
          className="text-lg font-semibold text-brand-deep-navy dark:text-neutral-100"
        >
          Online classroom
        </h3>

        <p className="text-sm text-brand-muted dark:text-neutral-400">
          Google Meet
        </p>
      </div>

      {result.success ? (
        <a
          href={result.data.meetingUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center justify-center rounded-md bg-brand-deep-navy px-4 py-2 text-sm font-medium text-white hover:brightness-110 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-violet"
        >
          Join meeting
        </a>
      ) : (
        <p
          role="status"
          className="text-sm text-brand-muted dark:text-neutral-400"
        >
          Meeting access is currently unavailable.
        </p>
      )}
    </section>
  );
}